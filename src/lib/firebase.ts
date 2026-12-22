import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  DemandSubmission,
  MenuExperiment,
  ResearchRecord,
  RoleId,
} from '../types/cml';
import { FIELD_LIMITS } from './domain';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;
export async function testFirestoreConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
    // Permission denied on test/connection probe is expected under zero-trust rules.
  }
}

export async function signInWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  const user = cred.user;
  // Sync private profile preferences doc (no email PII stored inside Firestore doc)
  const profilePath = `users/${user.uid}`;
  try {
    await setDoc(
      doc(db, 'users', user.uid),
      {
        ownerId: user.uid,
        displayName: (user.displayName || 'Campus User').slice(0, FIELD_LIMITS.displayNameMax),
        preferredRole: 'student' satisfies RoleId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: false }
    );
  } catch {
    // Existing profile or already created; ignore duplicate create rejection safely
    try {
      await setDoc(
        doc(db, 'users', user.uid),
        {
          displayName: (user.displayName || 'Campus User').slice(0, FIELD_LIMITS.displayNameMax),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (innerErr) {
      // Non-fatal on read-only fallback; log structured info without breaking login
      console.warn('Profile sync skipped:', profilePath, innerErr);
    }
  }
  return user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export interface CloudWorkspaceData {
  submissions: DemandSubmission[];
  votes: { docId: string; clusterKey: string }[];
  experiments: MenuExperiment[];
  research: ResearchRecord[];
}

export async function fetchUserCloudWorkspace(uid: string): Promise<CloudWorkspaceData> {
  const submissions: DemandSubmission[] = [];
  const votes: { docId: string; clusterKey: string }[] = [];
  const experiments: MenuExperiment[] = [];
  const research: ResearchRecord[] = [];

  try {
    const qSub = query(collection(db, 'submissions'), where('ownerId', '==', uid), limit(100));
    const subSnap = await getDocs(qSub);
    subSnap.forEach((d) => {
      const data = d.data();
      submissions.push({
        id: `cloud_${d.id}`,
        cloudId: d.id,
        food: String(data.food || ''),
        cuisine: data.cuisine,
        diet: data.diet,
        min: Number(data.min || 0),
        max: Number(data.max || 0),
        meal: data.meal,
        zone: data.zone,
        time: String(data.time || ''),
        fulfil: data.fulfil,
        willingness: Number(data.willingness || 3),
        problem: String(data.problem || ''),
        didInstead: String(data.didInstead || ''),
        votes: 0,
        user: data.anonymous ? 'Anonymous' : 'You (cloud)',
        source: 'Cloud synced',
        created: 'Synced',
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'submissions');
  }

  try {
    const qVotes = query(collection(db, 'votes'), where('ownerId', '==', uid), limit(200));
    const voteSnap = await getDocs(qVotes);
    voteSnap.forEach((d) => {
      const data = d.data();
      if (typeof data.clusterKey === 'string') {
        votes.push({ docId: d.id, clusterKey: data.clusterKey });
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'votes');
  }

  try {
    const qExp = query(collection(db, 'experiments'), where('ownerId', '==', uid), limit(50));
    const expSnap = await getDocs(qExp);
    expSnap.forEach((d) => {
      const data = d.data();
      const status = data.status === 'completed' ? 'completed' : 'running';
      const metricsObj = {
        orders: Number(data.orders || 0),
        conversion: Number(data.conversion || 0),
        repeat: status === 'completed' ? 14 : null,
        rating: Number(data.rating || 4.0),
        contribution: +(Number(data.price || 0) * 0.22).toFixed(1),
      };
      experiments.push({
        id: `cloud_${d.id}`,
        cloudId: d.id,
        name: String(data.name || ''),
        restaurant: String(data.restaurant || ''),
        price: Number(data.price || 0),
        target: String(data.target || ''),
        days: Number(data.days || 14),
        ageDays: Number(data.ageDays || 1),
        status,
        simulated: true,
        ...(status === 'completed' ? { metrics: metricsObj } : { live: metricsObj }),
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'experiments');
  }

  try {
    const qRes = query(collection(db, 'research'), where('ownerId', '==', uid), limit(50));
    const resSnap = await getDocs(qRes);
    resSnap.forEach((d) => {
      const data = d.data();
      research.push({
        id: `cloud_${d.id}`,
        cloudId: d.id,
        method: data.method,
        sample: Number(data.sample || 1),
        date: String(data.date || ''),
        finding: String(data.finding || ''),
        limits: String(data.limits || ''),
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'research');
  }

  return { submissions, votes, experiments, research };
}

export async function createCloudSubmission(
  uid: string,
  sub: Omit<DemandSubmission, 'id' | 'cloudId' | 'votes' | 'user' | 'source' | 'created'> & { anonymous: boolean }
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'submissions'), {
      ownerId: uid,
      food: sub.food.slice(0, FIELD_LIMITS.foodMax),
      cuisine: sub.cuisine,
      diet: sub.diet,
      min: Number(sub.min),
      max: Number(sub.max),
      meal: sub.meal,
      zone: sub.zone,
      time: sub.time.slice(0, FIELD_LIMITS.timeMax),
      fulfil: sub.fulfil,
      willingness: Number(sub.willingness || 3),
      problem: (sub.problem || '').slice(0, FIELD_LIMITS.problemMax),
      didInstead: (sub.didInstead || '').slice(0, FIELD_LIMITS.didInsteadMax),
      anonymous: Boolean(sub.anonymous),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'submissions');
  }
}

export async function createCloudVote(uid: string, clusterKey: string): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'votes'), {
      ownerId: uid,
      clusterKey: clusterKey.slice(0, FIELD_LIMITS.clusterKeyMax),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'votes');
  }
}

export async function deleteCloudVote(docId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'votes', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `votes/${docId}`);
  }
}

export async function createCloudExperiment(uid: string, exp: MenuExperiment): Promise<string> {
  const m = exp.status === 'completed' ? exp.metrics : exp.live;
  try {
    const ref = await addDoc(collection(db, 'experiments'), {
      ownerId: uid,
      name: exp.name.slice(0, FIELD_LIMITS.expNameMax),
      restaurant: exp.restaurant.slice(0, FIELD_LIMITS.restaurantMax),
      price: Number(exp.price),
      target: exp.target.slice(0, FIELD_LIMITS.targetMax),
      days: Number(exp.days),
      ageDays: Number(exp.ageDays),
      status: exp.status,
      simulated: true,
      orders: Number(m?.orders || 0),
      conversion: Number(m?.conversion || 0),
      rating: Number(m?.rating || 4.0),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'experiments');
  }
}

export async function createCloudResearch(uid: string, rec: Omit<ResearchRecord, 'id' | 'cloudId'>): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'research'), {
      ownerId: uid,
      method: rec.method,
      sample: Number(rec.sample),
      date: rec.date.slice(0, 32),
      finding: rec.finding.slice(0, FIELD_LIMITS.findingMax),
      limits: (rec.limits || '').slice(0, FIELD_LIMITS.limitsMax),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'research');
  }
}

export type PilotFeedbackRole =
  | 'Student'
  | 'Restaurant partner'
  | 'Campus administrator'
  | 'Swiggy / business'
  | 'Visitor';

export const PILOT_FEEDBACK_ROLES: PilotFeedbackRole[] = [
  'Student',
  'Restaurant partner',
  'Campus administrator',
  'Swiggy / business',
  'Visitor',
];

export const PILOT_FEEDBACK_LIMITS = {
  authorNameMax: 80,
  messageMax: 1000,
} as const;

export const ADMIN_EMAIL = 'rss26022105@gmail.com';

export interface PilotFeedbackRecord {
  id: string;
  ownerId: string;
  authorName: string;
  role: PilotFeedbackRole;
  zone: 'Hostel Zone A' | 'Hostel Zone B' | 'Academic Block' | 'Main Gate' | 'Library Zone';
  rating: number;
  message: string;
  createdAtLabel: string;
}

export async function createPilotFeedback(
  uid: string,
  input: {
    authorName: string;
    role: PilotFeedbackRole;
    zone: PilotFeedbackRecord['zone'];
    rating: number;
    message: string;
  }
): Promise<string> {
  const safeName = input.authorName.trim().slice(0, PILOT_FEEDBACK_LIMITS.authorNameMax) || 'Campus user';
  const safeMessage = input.message.trim().slice(0, PILOT_FEEDBACK_LIMITS.messageMax);
  const safeRating = Math.min(5, Math.max(1, Math.round(Number(input.rating) || 4)));

  try {
    const ref = await addDoc(collection(db, 'pilotFeedback'), {
      ownerId: uid,
      authorName: safeName,
      role: input.role,
      zone: input.zone,
      rating: safeRating,
      message: safeMessage,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'pilotFeedback');
  }
}

export async function fetchPilotFeedback(
  uid: string,
  isAdminUser: boolean
): Promise<PilotFeedbackRecord[]> {
  try {
    const qFb = isAdminUser
      ? query(collection(db, 'pilotFeedback'), limit(100))
      : query(collection(db, 'pilotFeedback'), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(qFb);
    const rows: PilotFeedbackRecord[] = [];
    snap.forEach((d) => {
      const data = d.data();
      const ts = data.createdAt?.toDate ? data.createdAt.toDate() : null;
      rows.push({
        id: d.id,
        ownerId: String(data.ownerId || ''),
        authorName: String(data.authorName || 'Campus user'),
        role: data.role as PilotFeedbackRole,
        zone: data.zone as PilotFeedbackRecord['zone'],
        rating: Number(data.rating || 4),
        message: String(data.message || ''),
        createdAtLabel: ts
          ? ts.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
          : 'Just now',
      });
    });
    return rows.reverse();
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'pilotFeedback');
  }
}

export async function deletePilotFeedback(feedbackId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'pilotFeedback', feedbackId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `pilotFeedback/${feedbackId}`);
  }
}

