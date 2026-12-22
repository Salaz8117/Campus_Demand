export type ChapterId =
  | 'hero'
  | 'problem'
  | 'gap'
  | 'concept'
  | 'product'
  | 'architecture'
  | 'impact'
  | 'future';

export interface NarrationChapter {
  id: ChapterId;
  code: string;
  title: string;
  shortLabel: string;
  sentences: string[];
}

import heroEditorialDining from '../assets/images/hero_editorial_dining_1797780184703.jpg';
import ch1CampusEvening from '../assets/images/ch1_campus_evening_1797780184836.jpg';
import ch2CulinaryResearch from '../assets/images/ch2_culinary_research_1797780185483.jpg';
import ch6FutureKitchen from '../assets/images/ch6_future_kitchen_1797780185663.jpg';

export const HERO_MEDIA = heroEditorialDining;
export const CH1_MEDIA = ch1CampusEvening;
export const CH2_MEDIA = ch2CulinaryResearch;
export const CH6_MEDIA = ch6FutureKitchen;

export const NARRATION_CHAPTERS: NarrationChapter[] = [
  {
    id: 'hero',
    code: 'Intro',
    title: 'Campus Food Deserves Better Thinking',
    shortLabel: 'Introduction',
    sentences: [
      'Every day, students make decisions about what to eat, where to eat, and whether the food available on campus is actually worth it.',
      'But behind those everyday decisions lies a bigger question: can we make the campus food experience smarter?',
      "That's where Campus Menu Lab begins.",
    ],
  },
  {
    id: 'problem',
    code: '01',
    title: 'A daily decision. A bigger problem.',
    shortLabel: 'The Problem',
    sentences: [
      'When a student craves a specific meal late at night and cannot find it within budget, that request rarely leaves a trace.',
      'They either settle for something less satisfying or close the app completely.',
      'For nearby restaurants, that means menus are designed with guesswork rather than clear evidence of unmet demand.',
    ],
  },
  {
    id: 'gap',
    code: '02',
    title: 'Before building the solution, understand the problem.',
    shortLabel: 'The Gap',
    sentences: [
      'Campus Menu Lab starts from a strict discipline: separate hypotheses from verified field evidence.',
      'Seed records inside this prototype are synthetic demonstration data meant to test workflows, not real student surveys or restaurant interviews.',
      'As genuine interviews and observations are logged in the evidence register, the pilot scorecard reflects real validation progress.',
    ],
  },
  {
    id: 'concept',
    code: '03',
    title: 'What if campus food could be understood differently?',
    shortLabel: 'The Concept',
    sentences: [
      'Instead of relying on static suggestions or loud polls, the concept captures structured craving signals.',
      'Each submission pairs a dish with a budget ceiling, dietary preference, meal period, and campus zone.',
      'Signals cluster automatically into transparent opportunities that kitchens can test through short, low-risk menu experiments.',
    ],
  },
  {
    id: 'product',
    code: '04',
    title: 'From an idea to an experience.',
    shortLabel: 'The Product',
    sentences: [
      'The working application brings four connected perspectives around one shared demand dataset.',
      'Students submit missing dishes and vote on clusters, while restaurant partners inspect gap scores and propose time-boxed pilots.',
      'Business and campus administrator views keep conversion assumptions, simulated economics, and evidence logs open to scrutiny.',
    ],
  },
  {
    id: 'architecture',
    code: '05',
    title: 'The thinking behind the experience.',
    shortLabel: 'Under the Hood',
    sentences: [
      'The interface runs on React 19, TypeScript, Vite, Tailwind CSS, Three.js, Framer Motion, and GSAP ScrollTrigger.',
      'An Express server handles protected server-side Gemini analysis routes for demand questions and uploaded research documents.',
      'Workspace data persists locally in the browser with optional Google sign-in and Cloud Firestore synchronization.',
    ],
  },
  {
    id: 'impact',
    code: '06',
    title: 'A better way to think about campus food.',
    shortLabel: 'Impact',
    sentences: [
      'If validated through a live pilot, students could gain menus tailored to their real schedules and budgets.',
      'Partner kitchens could reduce trial-and-error risk before investing in new ingredients or late-night prep shifts.',
      'Until live ordering data exists, every projected benefit remains clearly labeled as potential impact rather than measured fact.',
    ],
  },
  {
    id: 'future',
    code: '07',
    title: 'This is only the beginning.',
    shortLabel: 'The Future',
    sentences: [
      'Next milestones focus on real student interviews at DIT University, partner kitchen discovery conversations, and verified small-batch pilot runs.',
      'From there, the roadmap considers menu-feed integrations and feedback loops anchored in actual repeat orders.',
      'Explore Campus Menu Lab to inspect every dashboard, test the workflows, and challenge the assumptions yourself.',
    ],
  },
];

export const STUDENT_SCENARIOS = [
  {
    id: 'late-night',
    label: 'After 10 PM',
    context: 'Hostel Zone A · Late Night · ₹100–₹180',
    headline: 'High-protein meals vanish after mess hours.',
    detail:
      'Students finishing lab reports or exam prep often find only fried snacks or heavy fast food open. Preferences for warm bowls, egg wraps, or light dal meals disappear as silent app exits.',
    gapSignal: 'Illustrative craving pattern — unverified until campus interviews complete.',
  },
  {
    id: 'budget',
    label: 'Budget Ceiling',
    context: 'Academic Block · Lunch · ₹80–₹140',
    headline: 'Good options exist, just past everyday student budgets.',
    detail:
      'Delivery fees, packaging, and oversized portions push single meals past what students spend on a weekday afternoon, creating a price-band gap even when cuisine supply looks dense.',
    gapSignal: 'Modeled inside the platform as a Budget gap classification.',
  },
  {
    id: 'dietary',
    label: 'Dietary Fit',
    context: 'Hostel Zone B · Dinner · Vegetarian / Jain',
    headline: 'Specific dietary preferences get drowned in broad listings.',
    detail:
      'Filtering menus for Jain, vegan, or high-protein vegetarian dishes often requires manual scrolling through menus built around generic combos rather than clear student intent.',
    gapSignal: 'Captured as a first-class attribute inside every demand submission.',
  },
];

export interface ArchNode {
  id: string;
  layer: string;
  name: string;
  role: string;
  tech: string;
  detail: string;
  fileHint: string;
}

export const ARCHITECTURE_NODES: ArchNode[] = [
  {
    id: 'frontend',
    layer: 'Presentation',
    name: 'Interactive Documentary & 4 Dashboards',
    role: 'Client SPA',
    tech: 'React 19 · TypeScript · Vite · Tailwind CSS v4',
    detail:
      'Renders the editorial horizontal storytelling journey, role-aware dashboards (Student, Restaurant Partner, Swiggy Business, Campus Administrator), and client-side clustering and scoring logic.',
    fileHint: 'src/App.tsx · src/components/dashboards/',
  },
  {
    id: 'spatial',
    layer: 'Visual & Voice',
    name: '3D Scenes, Scroll Choreography & Narration',
    role: 'Browser Graphics & Studio Audio',
    tech: 'Three.js · GSAP ScrollTrigger · Framer Motion · Studio TTS',
    detail:
      'Studio PBR floating dining tray with mouse parallax, scroll-scrubbed horizontal chapters, software-WebGL protection, reduced-motion fallbacks, and human-grade server-side documentary narration.',
    fileHint: 'src/components/three/ · src/context/NarrationContext.tsx · server.ts',
  },
  {
    id: 'server',
    layer: 'Backend Proxy',
    name: 'Express API & AI Analysis',
    role: 'Server Runtime',
    tech: 'Node.js · Express · @google/genai (gemini-helium)',
    detail:
      'Exposes /api/health, /api/analyze-demand, and /api/analyze-document. Keeps API keys strictly server-side with structured JSON outputs for uploaded menus, PDFs, spreadsheets, and notes.',
    fileHint: 'server.ts',
  },
  {
    id: 'persistence',
    layer: 'Persistence',
    name: 'Local-First Storage & Cloud Sync',
    role: 'Data Layer',
    tech: 'localStorage · JSON Import/Export · Firebase Auth & Firestore',
    detail:
      'Starts immediately offline using browser localStorage with full JSON snapshot export/import/reset. When signed in with Google, workspace records sync to Cloud Firestore under authenticated security rules.',
    fileHint: 'src/context/LabContext.tsx · src/lib/firebase.ts · firestore.rules',
  },
];

export const ROADMAP_MILESTONES = [
  {
    phase: 'Now · Prototype',
    status: 'Implemented',
    title: 'Interactive Workspace & Concept Documentary',
    desc: 'Four functional dashboards, transparent rule-based scoring, JSON snapshot portability, optional Firestore sync, and server-side document analysis running on synthetic demo data.',
  },
  {
    phase: 'Next · Field Discovery',
    status: 'Planned',
    title: 'Structured Student & Kitchen Interviews',
    desc: 'Conduct documented DIT University student surveys and conversations with nearby restaurant operators to replace synthetic seed assumptions inside the Evidence Register.',
  },
  {
    phase: 'Later · Pilot Test',
    status: 'Planned',
    title: 'Time-Boxed Menu Experiment',
    desc: 'Coordinate one or two small-batch dishes with a participating kitchen to measure real conversion, repeat orders, kitchen prep speed, and post-meal feedback.',
  },
  {
    phase: 'Future · Integration',
    status: 'Concept',
    title: 'Live Menu & Ordering Feedback Loops',
    desc: 'Explore partnerships and real platform feeds only after pilot demand and unit economics are genuinely proven outside a prototype sandbox.',
  },
];
