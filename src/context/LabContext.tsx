import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import type {
  DemandCluster,
  DemandSubmission,
  LabDatabase,
  MenuExperiment,
  ResearchRecord,
  RoleId,
  ToastMessage,
} from '../types/cml';
import {
  buildClusters,
  cloneSeed,
  extractTags,
  scoreFor,
  simulateMetrics,
  STORAGE_KEY,
  validateImportedDb,
} from '../lib/domain';
import {
  ADMIN_EMAIL,
  auth,
  createCloudExperiment,
  createCloudResearch,
  createCloudSubmission,
  createCloudVote,
  createPilotFeedback,
  deleteCloudVote,
  deletePilotFeedback,
  fetchPilotFeedback,
  fetchUserCloudWorkspace,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
  type PilotFeedbackRecord,
  type PilotFeedbackRole,
} from '../lib/firebase';

export type AppView = 'landing' | 'dashboard';

interface LabContextValue {
  view: AppView;
  setView: (v: AppView) => void;
  launchDashboard: (targetRole?: RoleId, targetPage?: string) => void;
  db: LabDatabase;
  clusters: DemandCluster[];
  role: RoleId;
  page: string;
  switchRole: (r: RoleId) => void;
  go: (p: string) => void;
  pendingExpKey: string | null;
  setPendingExpKey: (k: string | null) => void;
  proposeExperiment: (key: string) => void;
  submitDemand: (input: {
    food: string;
    cuisine: DemandSubmission['cuisine'];
    diet: DemandSubmission['diet'];
    min: number;
    max: number;
    meal: DemandSubmission['meal'];
    zone: DemandSubmission['zone'];
    time: string;
    fulfil: DemandSubmission['fulfil'];
    willingness: number;
    problem: string;
    didInstead: string;
    anonymous: boolean;
  }) => Promise<boolean>;
  deleteSubmission: (id: string) => void;
  toggleVote: (clusterKey: string) => Promise<void>;
  createExperiment: (input: {
    name: string;
    restaurant: string;
    price: number;
    days: number;
    cuisine: string;
    meal: string;
    zone?: string;
  }) => Promise<void>;
  addResearch: (input: Omit<ResearchRecord, 'id' | 'cloudId'>) => Promise<void>;
  exportData: () => void;
  importData: (file: File) => Promise<void>;
  resetDemo: () => void;
  toasts: ToastMessage[];
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: number) => void;
  // Auth & cloud sync
  user: User | null;
  authReady: boolean;
  cloudSyncing: boolean;
  isAdminUser: boolean;
  pilotFeedback: PilotFeedbackRecord[];
  feedbackLoading: boolean;
  submitPilotFeedback: (input: {
    authorName: string;
    role: PilotFeedbackRole;
    zone: PilotFeedbackRecord['zone'];
    rating: number;
    message: string;
  }) => Promise<boolean>;
  removePilotFeedback: (id: string) => Promise<void>;
  refreshPilotFeedback: () => Promise<void>;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  syncCloud: () => Promise<void>;
}

const LabContext = createContext<LabContextValue | null>(null);

function loadInitialDb(): LabDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneSeed();
    return validateImportedDb(JSON.parse(raw));
  } catch {
    return cloneSeed();
  }
}

export function LabProvider({ children }: { children: React.ReactNode }) {
  const [view, setView] = useState<AppView>('landing');
  const [db, setDb] = useState<LabDatabase>(loadInitialDb);
  const [role, setRole] = useState<RoleId>('student');
  const [page, setPage] = useState<string>('overview');
  const [pendingExpKey, setPendingExpKey] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [cloudSyncing, setCloudSyncing] = useState<boolean>(false);
  const [pilotFeedback, setPilotFeedback] = useState<PilotFeedbackRecord[]>([]);
  const [feedbackLoading, setFeedbackLoading] = useState<boolean>(false);
  const voteDocIdsRef = useRef<Record<string, string>>({});
  const toastSeqRef = useRef(1);
  const isAdminUser = Boolean(
    user?.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'neutral') => {
    const id = toastSeqRef.current++;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  // Persist to localStorage whenever db changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Storage quota exceeded or disabled
    }
  }, [db]);

  // Boot Firestore connection check and Auth listener
  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const syncCloudForUser = useCallback(
    async (uid: string) => {
      setCloudSyncing(true);
      try {
        const cloud = await fetchUserCloudWorkspace(uid);
        const voteMap: Record<string, string> = {};
        for (const v of cloud.votes) {
          voteMap[v.clusterKey] = v.docId;
        }
        voteDocIdsRef.current = voteMap;

        setDb((prev) => {
          const localSubs = prev.submissions.filter((s) => s.source !== 'Cloud synced');
          const localExps = prev.experiments.filter((e) => !e.cloudId);
          const localRes = prev.research.filter((r) => !r.cloudId);
          const mergedVotes = Array.from(
            new Set([...prev.userVotes, ...cloud.votes.map((v) => v.clusterKey)])
          );
          return {
            ...prev,
            submissions: [...cloud.submissions, ...localSubs],
            experiments: [...cloud.experiments, ...localExps],
            research: [...cloud.research, ...localRes],
            userVotes: mergedVotes,
          };
        });
      } catch (err) {
        console.error('Cloud sync failed:', err);
        notify('Could not sync cloud workspace. Local demo mode remains active.', 'error');
      } finally {
        setCloudSyncing(false);
      }
    },
    [notify]
  );

  const refreshPilotFeedback = useCallback(async () => {
    if (!user?.uid) {
      setPilotFeedback([]);
      return;
    }
    setFeedbackLoading(true);
    try {
      const rows = await fetchPilotFeedback(user.uid, isAdminUser);
      setPilotFeedback(rows);
    } catch (err) {
      console.error('Failed to load pilot feedback:', err);
    } finally {
      setFeedbackLoading(false);
    }
  }, [isAdminUser, user?.uid]);

  useEffect(() => {
    if (authReady && user?.uid) {
      void syncCloudForUser(user.uid);
      void refreshPilotFeedback();
    } else if (authReady && !user) {
      setPilotFeedback([]);
    }
  }, [authReady, user, syncCloudForUser, refreshPilotFeedback]);

  const clusters = useMemo(
    () => buildClusters(db.submissions, db.userVotes),
    [db.submissions, db.userVotes]
  );

  const switchRole = useCallback((r: RoleId) => {
    setRole(r);
    setPage(r === 'restaurant' ? 'opps' : 'overview');
    setPendingExpKey(null);
  }, []);

  const go = useCallback((p: string) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const launchDashboard = useCallback(
    (targetRole?: RoleId, targetPage?: string) => {
      if (targetRole) {
        setRole(targetRole);
        setPage(targetPage || (targetRole === 'restaurant' ? 'opps' : 'overview'));
      }
      setView('dashboard');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    []
  );

  const proposeExperiment = useCallback((key: string) => {
    setPendingExpKey(key);
    setRole('restaurant');
    setPage('experiments');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const submitDemand = useCallback(
    async (input: {
      food: string;
      cuisine: DemandSubmission['cuisine'];
      diet: DemandSubmission['diet'];
      min: number;
      max: number;
      meal: DemandSubmission['meal'];
      zone: DemandSubmission['zone'];
      time: string;
      fulfil: DemandSubmission['fulfil'];
      willingness: number;
      problem: string;
      didInstead: string;
      anonymous: boolean;
    }): Promise<boolean> => {
      if (input.max < input.min) {
        notify('Maximum budget must be at least the minimum budget.', 'error');
        return false;
      }
      if (!input.food.trim()) {
        notify('Please enter the food or dish you wanted.', 'error');
        return false;
      }

      const sub: DemandSubmission = {
        id: Date.now(),
        food: input.food.trim(),
        cuisine: input.cuisine,
        diet: input.diet,
        min: input.min,
        max: input.max,
        meal: input.meal,
        zone: input.zone,
        time: input.time,
        fulfil: input.fulfil,
        willingness: input.willingness,
        problem: input.problem.trim(),
        didInstead: input.didInstead.trim(),
        votes: 0,
        user: input.anonymous ? 'Anonymous' : user ? user.displayName || 'You' : 'You',
        source: user ? 'Cloud synced' : 'Current session',
        created: 'Just now',
      };

      if (user) {
        try {
          const cloudId = await createCloudSubmission(user.uid, input);
          sub.cloudId = cloudId;
        } catch (err) {
          console.error('Failed to persist submission to Firestore:', err);
          sub.source = 'Current session';
          notify('Saved locally. Cloud save was unavailable.', 'error');
        }
      }

      setDb((prev) => ({
        ...prev,
        submissions: [sub, ...prev.submissions],
      }));

      const tags = extractTags(sub);
      notify(`Demand recorded. Demo NLP tags: ${tags.join(', ')}.`, 'success');
      setPage('feed');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return true;
    },
    [notify, user]
  );

  const toggleVote = useCallback(
    async (clusterKey: string) => {
      const exists = db.userVotes.includes(clusterKey);
      setDb((prev) => ({
        ...prev,
        userVotes: exists
          ? prev.userVotes.filter((k) => k !== clusterKey)
          : [...prev.userVotes, clusterKey],
      }));

      if (user) {
        try {
          if (exists) {
            const docId = voteDocIdsRef.current[clusterKey];
            if (docId) {
              await deleteCloudVote(docId);
              delete voteDocIdsRef.current[clusterKey];
            }
          } else {
            const docId = await createCloudVote(user.uid, clusterKey);
            voteDocIdsRef.current[clusterKey] = docId;
          }
        } catch (err) {
          console.error('Cloud vote sync failed:', err);
          notify('Vote updated locally; cloud sync encountered an error.', 'error');
        }
      }
    },
    [db.userVotes, notify, user]
  );

  const createExperiment = useCallback(
    async (input: {
      name: string;
      restaurant: string;
      price: number;
      days: number;
      cuisine: string;
      meal: string;
      zone?: string;
    }) => {
      const targetCluster =
        (pendingExpKey && clusters.find((c) => c.key === pendingExpKey)) ||
        clusters.find((c) => c.cuisine === input.cuisine && c.meal === input.meal) ||
        clusters[0];
      const D = targetCluster ? scoreFor(targetCluster, db.menu).D : 50;
      const days = Math.max(3, input.days || 14);
      const targetLabel = `${input.cuisine} · ${input.meal}${input.zone ? ` · ${input.zone}` : ''}`;

      const exp: MenuExperiment = {
        id: Date.now(),
        name: input.name.trim(),
        restaurant: input.restaurant,
        price: input.price,
        target: targetLabel,
        days,
        ageDays: 1,
        status: 'running',
        simulated: true,
        live: simulateMetrics(D, input.price, days, 1),
      };

      if (user) {
        try {
          const cloudId = await createCloudExperiment(user.uid, exp);
          exp.cloudId = cloudId;
        } catch (err) {
          console.error('Cloud experiment save failed:', err);
          notify('Experiment saved locally. Cloud save was unavailable.', 'error');
        }
      }

      setDb((prev) => ({
        ...prev,
        experiments: [exp, ...prev.experiments],
      }));
      setPendingExpKey(null);
      notify(`Simulated experiment launched (${days}-day window).`, 'success');
    },
    [clusters, db.menu, notify, pendingExpKey, user]
  );

  const addResearch = useCallback(
    async (input: Omit<ResearchRecord, 'id' | 'cloudId'>) => {
      const rec: ResearchRecord = {
        id: Date.now(),
        ...input,
      };

      if (user) {
        try {
          const cloudId = await createCloudResearch(user.uid, input);
          rec.cloudId = cloudId;
        } catch (err) {
          console.error('Cloud research save failed:', err);
          notify('Evidence saved locally. Cloud save was unavailable.', 'error');
        }
      }

      setDb((prev) => ({
        ...prev,
        research: [rec, ...prev.research],
      }));
      notify('Evidence record saved (manually entered, unverified).', 'success');
    },
    [notify, user]
  );

  const exportData = useCallback(() => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'campus-menu-lab-data.json';
    a.click();
    URL.revokeObjectURL(url);
    notify('Dataset exported as JSON.', 'success');
  }, [db, notify]);

  const importData = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = validateImportedDb(JSON.parse(text));
        setDb(parsed);
        notify('Dataset imported successfully.', 'success');
      } catch (err) {
        notify(`Import failed: ${err instanceof Error ? err.message : 'invalid JSON'}`, 'error');
      }
    },
    [notify]
  );

  const deleteSubmission = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        submissions: prev.submissions.filter((s) => s.id !== id),
      }));
      notify('Submission removed from workspace.');
    },
    [notify]
  );

  const resetDemo = useCallback(() => {
    setDb(cloneSeed());
    setPendingExpKey(null);
    notify('Demo data reset to original synthetic seed.');
  }, [notify]);

  const signIn = useCallback(async () => {
    try {
      const u = await signInWithGoogle();
      notify(`Signed in as ${u.displayName || 'Google user'}. Cloud sync active.`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled';
      if (!msg.includes('popup-closed-by-user')) {
        notify(`Google sign-in failed: ${msg}`, 'error');
      }
    }
  }, [notify]);

  const signOut = useCallback(async () => {
    try {
      await signOutUser();
      voteDocIdsRef.current = {};
      notify('Signed out. Local browser storage remains available.');
    } catch (err) {
      notify(`Sign-out error: ${err instanceof Error ? err.message : 'unknown'}`, 'error');
    }
  }, [notify]);

  const submitPilotFeedback = useCallback(
    async (input: {
      authorName: string;
      role: PilotFeedbackRole;
      zone: PilotFeedbackRecord['zone'];
      rating: number;
      message: string;
    }): Promise<boolean> => {
      if (!user?.uid) {
        notify('Sign in with Google first to save feedback to the live pilot database.', 'error');
        return false;
      }
      if (!input.message.trim()) {
        notify('Please write a brief feedback note before submitting.', 'error');
        return false;
      }
      try {
        const id = await createPilotFeedback(user.uid, input);
        const optimistic: PilotFeedbackRecord = {
          id,
          ownerId: user.uid,
          authorName: input.authorName.trim() || user.displayName || 'Campus user',
          role: input.role,
          zone: input.zone,
          rating: input.rating,
          message: input.message.trim(),
          createdAtLabel: 'Just now',
        };
        setPilotFeedback((prev) => [optimistic, ...prev]);
        notify('Pilot feedback saved to Firestore.', 'success');
        return true;
      } catch (err) {
        console.error('Failed to save pilot feedback:', err);
        notify('Could not save feedback to Firestore right now.', 'error');
        return false;
      }
    },
    [notify, user]
  );

  const removePilotFeedback = useCallback(
    async (id: string) => {
      try {
        await deletePilotFeedback(id);
        setPilotFeedback((prev) => prev.filter((item) => item.id !== id));
        notify('Feedback record deleted.');
      } catch (err) {
        console.error('Failed to delete pilot feedback:', err);
        notify('Could not delete that feedback record.', 'error');
      }
    },
    [notify]
  );

  const syncCloud = useCallback(async () => {
    if (!user?.uid) return;
    await Promise.all([syncCloudForUser(user.uid), refreshPilotFeedback()]);
    notify('Workspace synced with Firestore.', 'success');
  }, [notify, refreshPilotFeedback, syncCloudForUser, user?.uid]);

  return (
    <LabContext.Provider
      value={{
        view,
        setView,
        launchDashboard,
        db,
        clusters,
        role,
        page,
        switchRole,
        go,
        pendingExpKey,
        setPendingExpKey,
        proposeExperiment,
        submitDemand,
        deleteSubmission,
        toggleVote,
        createExperiment,
        addResearch,
        exportData,
        importData,
        resetDemo,
        toasts,
        notify,
        dismissToast,
        user,
        authReady,
        cloudSyncing,
        isAdminUser,
        pilotFeedback,
        feedbackLoading,
        submitPilotFeedback,
        removePilotFeedback,
        refreshPilotFeedback,
        signIn,
        signOut,
        syncCloud,
      }}
    >
      {children}
    </LabContext.Provider>
  );
}

export function useLab() {
  const ctx = useContext(LabContext);
  if (!ctx) throw new Error('useLab must be used inside LabProvider');
  return ctx;
}
