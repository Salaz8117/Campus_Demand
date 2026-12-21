import { forwardRef, lazy, Suspense, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Database,
  FlaskConical,
  Loader2,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  ARCHITECTURE_NODES,
  CH1_MEDIA,
  CH2_MEDIA,
  CH6_MEDIA,
  ROADMAP_MILESTONES,
  STUDENT_SCENARIOS,
  type ChapterId,
} from '../../data/storyContent';
import { useLab } from '../../context/LabContext';
import { useNarration } from '../../context/NarrationContext';
import { scoreFor } from '../../lib/domain';
import type { RoleId } from '../../types/cml';
import { BlurMorphIcon, MaskReveal, MICRO_FAST, STATE_SNAP } from '../ui/MotionPrimitives';

const ConceptDataMorph = lazy(() =>
  import('../three/ConceptDataMorph').then((m) => ({ default: m.ConceptDataMorph }))
);

const CHAPTER_ORDER: ChapterId[] = [
  'problem',
  'gap',
  'concept',
  'product',
  'architecture',
  'impact',
  'future',
];

const REVEAL_PROPS = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.14 },
  transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
};

export interface HorizontalJourneyHandle {
  scrollToChapter: (chapterId: ChapterId) => void;
}

interface HorizontalJourneyProps {
  onChapterChange: (chapterId: ChapterId, index: number, progress: number) => void;
}

function ChapterNarrationBtn({ chapterId }: { chapterId: ChapterId }) {
  const { playingChapterId, loadingChapterId, isPlaying, playChapter, togglePlayPause } =
    useNarration();
  const isThisPlaying = isPlaying && playingChapterId === chapterId;
  const isThisLoading = loadingChapterId === chapterId;
  const stateKey = isThisLoading ? 'loading' : isThisPlaying ? 'pause' : 'play';

  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      transition={MICRO_FAST}
      type="button"
      onClick={() => (isThisPlaying ? togglePlayPause() : playChapter(chapterId, 0))}
      className={`inline-flex min-h-[38px] cursor-pointer items-center gap-2 border-b px-1 pb-1 text-xs font-medium whitespace-nowrap transition-colors ${
        isThisPlaying || isThisLoading
          ? 'border-[#D95F24] text-[#D95F24]'
          : 'border-current hover:border-[#D95F24] hover:text-[#D95F24]'
      }`}
    >
      <BlurMorphIcon iconKey={stateKey} className="inline-flex h-3.5 w-3.5 items-center justify-center">
        {isThisLoading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : isThisPlaying ? (
          <Pause className="h-3 w-3" />
        ) : (
          <Play className="h-3 w-3" />
        )}
      </BlurMorphIcon>
      <span>
        {isThisLoading
          ? 'Preparing audio…'
          : isThisPlaying
          ? 'Pause narration'
          : 'Listen to this chapter'}
      </span>
    </motion.button>
  );
}

export const HorizontalJourney = forwardRef<HorizontalJourneyHandle, HorizontalJourneyProps>(
  function HorizontalJourney({ onChapterChange }, ref) {
    const { db, clusters, launchDashboard } = useLab();
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const hasAutoStructuredRef = useRef(false);

    // Interactive state inside chapters
    const [scenarioIdx, setScenarioIdx] = useState(0);
    const [conceptMode, setConceptMode] = useState<'scattered' | 'structured'>('scattered');
    const [productTab, setProductTab] = useState<RoleId>('student');
    const [activeArchId, setActiveArchId] = useState<string>('frontend');

    const stats = useMemo(() => {
      const topScore = clusters.reduce((m, c) => Math.max(m, scoreFor(c, db.menu).D), 0);
      const restaurants = new Set(db.menu.map((m) => m.restaurant)).size;
      const userAddedSubmissions = db.submissions.filter((s) => s.source !== 'Synthetic seed').length;
      return {
        signals: db.submissions.length,
        userAddedSubmissions,
        clusters: clusters.length,
        experiments: db.experiments.length,
        restaurants,
        researchRecords: db.research.length,
        topScore,
      };
    }, [clusters, db]);

    const activeScenario = STUDENT_SCENARIOS[scenarioIdx] || STUDENT_SCENARIOS[0];
    const activeArch =
      ARCHITECTURE_NODES.find((n) => n.id === activeArchId) || ARCHITECTURE_NODES[0];

    // Reliable single-page IntersectionObserver tracking for all 7 chapters
    useEffect(() => {
      const nodes = Array.from(
        document.querySelectorAll<HTMLElement>('[data-story-chapter]')
      );
      if (!nodes.length) return;

      const ratios = new Map<string, number>();

      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const id = entry.target.getAttribute('data-story-chapter');
            if (!id) continue;
            ratios.set(id, entry.isIntersecting ? entry.intersectionRatio : 0);

            // Morph the 3D concept graph once when Chapter 03 comes into view
            if (
              id === 'concept' &&
              entry.isIntersecting &&
              entry.intersectionRatio > 0.35 &&
              !hasAutoStructuredRef.current
            ) {
              hasAutoStructuredRef.current = true;
              window.setTimeout(() => setConceptMode('structured'), 650);
            }
          }

          let bestId: ChapterId | null = null;
          let bestRatio = 0;
          for (const id of CHAPTER_ORDER) {
            const r = ratios.get(id) ?? 0;
            if (r > bestRatio) {
              bestRatio = r;
              bestId = id;
            }
          }

          if (bestId && bestRatio > 0.15) {
            const idx = CHAPTER_ORDER.indexOf(bestId);
            if (idx >= 0) {
              onChapterChange(bestId, idx, (idx + 1) / CHAPTER_ORDER.length);
            }
          }
        },
        {
          threshold: [0, 0.15, 0.35, 0.55, 0.75],
          rootMargin: '-12% 0px -18% 0px',
        }
      );

      nodes.forEach((n) => io.observe(n));
      return () => io.disconnect();
    }, [onChapterChange]);

    useImperativeHandle(ref, () => ({
      scrollToChapter: (chapterId: ChapterId) => {
        const el = document.querySelector(`[data-story-chapter="${chapterId}"]`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
    }));

    const panelClass =
      'scroll-mt-16 w-full flex items-center px-6 sm:px-10 lg:px-16 py-20 lg:py-24 lg:min-h-[88svh]';

    const productMeta: Record<
      RoleId,
      { label: string; title: string; summary: string; points: string[]; cta: string; page: string }
    > = {
      student: {
        label: 'Student',
        title: 'Submit cravings and vote on shared campus demand.',
        summary:
          'Students report missing dishes with price ceiling, meal period, dietary preference, and campus zone, then upvote clustered demand signals.',
        points: [
          `${stats.signals} total demand records currently loaded (${stats.userAddedSubmissions} added beyond seed)`,
          'Real-time demand clustering with interactive voting persisted locally or in Firestore',
          'Discovery feed showing demo menu listings alongside active simulated pilots',
        ],
        cta: 'Open student dashboard',
        page: 'overview',
      },
      restaurant: {
        label: 'Restaurant Partner',
        title: 'Evaluate opportunity scores before launching a pilot.',
        summary:
          'Partner kitchens review scored demand clusters, inspect rule-based menu gaps, and build low-risk time-boxed menu experiments.',
        points: [
          `${stats.restaurants} illustrative kitchens modeled for menu gap checks`,
          'Transparent 5-factor formula (interest, volume proxy, intent, gap, feasibility)',
          `${stats.experiments} simulated experiments configured with target price and duration`,
        ],
        cta: 'Open partner dashboard',
        page: 'opps',
      },
      swiggy: {
        label: 'Swiggy Business',
        title: 'Model demand-to-commerce conversion with clear caveats.',
        summary:
          'Track the conceptual demand funnel, compare experiment performance, and adjust unit economics assumptions interactively.',
        points: [
          'Side-by-side funnel separating stated signals from simulated order conversion',
          'Interactive margin & contribution sensitivity calculator',
          'Server-side demand synthesis via gemini-helium (explicitly labeled synthetic)',
        ],
        cta: 'Open business dashboard',
        page: 'overview',
      },
      admin: {
        label: 'Campus Administrator',
        title: 'Audit research evidence and pilot readiness.',
        summary:
          'Maintain honest separation between hypotheses and real campus interviews, monitor zone coverage, and manage full JSON snapshots.',
        points: [
          `${stats.researchRecords} records currently inside the Evidence Register`,
          'Full localStorage persistence with JSON export, import, and seed reset',
          'Optional Google Sign-In + Cloud Firestore workspace sync',
        ],
        cta: 'Open admin dashboard',
        page: 'overview',
      },
    };

    const currentProduct = productMeta[productTab];

    return (
      <div
        ref={wrapperRef}
        id="story-journey"
        className="relative w-full bg-[#11100E]"
      >
        <div className="flex flex-col">
          {/* ================================================= CHAPTER 01: THE PROBLEM */}
          <article
            data-story-chapter="problem"
            id="chapter-problem"
            className={`${panelClass} bg-[#F5F1E8] text-[#11100E]`}
          >
            <motion.div
              {...REVEAL_PROPS}
              className="mx-auto grid w-full max-w-[1260px] grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14"
            >
              <div className="lg:col-span-6">
                <div className="flex items-center justify-between border-b border-[#11100E]/14 pb-3">
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#D95F24]">
                    Chapter 01 · The Problem
                  </span>
                  <ChapterNarrationBtn chapterId="problem" />
                </div>

                <MaskReveal>
                  <h2 className="mt-6 font-display text-[36px] font-normal leading-[1.06] tracking-[-0.025em] text-[#11100E] sm:text-[48px] lg:text-[52px]">
                    A daily decision. <em className="italic">A bigger problem.</em>
                  </h2>
                </MaskReveal>

                <p className="mt-5 max-w-[520px] text-[15px] leading-[1.65] text-[#5E574C]">
                  Every evening across campus hostels, students ask the same question. Yet when the right meal is missing or priced out of reach, that unmet demand disappears without informing kitchens.
                </p>

                {/* Interactive Student Scenarios — layoutId pill + Stage the Focus */}
                <div className="mt-7 flex flex-wrap gap-2">
                  {STUDENT_SCENARIOS.map((s, idx) => {
                    const active = idx === scenarioIdx;
                    return (
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        transition={MICRO_FAST}
                        key={s.id}
                        type="button"
                        onClick={() => setScenarioIdx(idx)}
                        className={`relative min-h-[40px] cursor-pointer border px-4 py-2 text-xs font-medium whitespace-nowrap transition-opacity ${
                          active
                            ? 'border-[#11100E] text-[#F5F1E8] opacity-100'
                            : 'border-[#11100E]/18 bg-transparent text-[#5E574C] opacity-60 hover:border-[#11100E] hover:text-[#11100E] hover:opacity-100'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="scenario-active-pill"
                            transition={STATE_SNAP}
                            className="absolute inset-0 bg-[#11100E]"
                          />
                        )}
                        <span className="relative z-10">{s.label}</span>
                      </motion.button>
                    );
                  })}
                </div>

                <div className="mt-5 min-h-[126px] border-t border-[#11100E]/14 pt-4">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeScenario.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={STATE_SNAP}
                    >
                      <div className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#D95F24]">
                        {activeScenario.context}
                      </div>
                      <h3 className="mt-1.5 font-display text-xl font-normal text-[#11100E]">
                        {activeScenario.headline}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#5E574C]">
                        {activeScenario.detail}
                      </p>
                      <p className="mt-2 text-xs italic text-[#7A7265]">{activeScenario.gapSignal}</p>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              <div className="lg:col-span-6">
                <MaskReveal direction="left" delay={0.1}>
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#24211C]">
                    <img
                      src={CH1_MEDIA}
                      alt="Warm university campus evening dining space under amber lights"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#11100E]/55 via-transparent to-transparent" />
                    <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between text-[#F5F1E8]">
                      <span className="text-xs font-medium">Campus dining atmosphere</span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#F5F1E8]/78">
                        Illustrative scene
                      </span>
                    </div>
                  </div>
                </MaskReveal>
              </div>
            </motion.div>
          </article>

          {/* ================================================= CHAPTER 02: THE GAP */}
          <article
            data-story-chapter="gap"
            id="chapter-gap"
            className={`${panelClass} bg-[#EAE2D3] text-[#11100E]`}
          >
            <motion.div
              {...REVEAL_PROPS}
              className="mx-auto grid w-full max-w-[1260px] grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14"
            >
              <div className="order-2 lg:order-1 lg:col-span-5">
                <MaskReveal direction="right" delay={0.08}>
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#D5CBB7]">
                    <img
                      src={CH2_MEDIA}
                      alt="Culinary research notebook, stoneware tasting bowls, and brass spoon on travertine"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </MaskReveal>
              </div>

              <div className="order-1 lg:order-2 lg:col-span-7">
                <div className="flex items-center justify-between border-b border-[#11100E]/14 pb-3">
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#D95F24]">
                    Chapter 02 · Understanding the Gap
                  </span>
                  <ChapterNarrationBtn chapterId="gap" />
                </div>

                <MaskReveal>
                  <h2 className="mt-6 font-display text-[36px] font-normal leading-[1.06] tracking-[-0.025em] text-[#11100E] sm:text-[48px] lg:text-[50px]">
                    Before building the solution, <em className="italic">understand the problem.</em>
                  </h2>
                </MaskReveal>

                <p className="mt-4 max-w-[580px] text-[15px] leading-[1.65] text-[#5E574C]">
                  A credible food-tech pilot never disguises mock data as validated research. Campus Menu Lab keeps synthetic workspace records separate from real, manually logged field observations.
                </p>

                {/* Honest Validation Status Grid */}
                <div className="mt-7 grid grid-cols-1 divide-y divide-[#11100E]/14 border-y border-[#11100E]/14 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  <div className="py-5 sm:pr-5">
                    <div className="font-mono text-2xl font-medium tabular-nums text-[#11100E]">
                      {stats.signals}
                    </div>
                    <div className="mt-1 text-xs font-medium text-[#11100E]">
                      Prototype demand signals
                    </div>
                    <div className="mt-0.5 text-[11.5px] text-[#5E574C]">
                      Synthetic seed + local entries
                    </div>
                  </div>
                  <div className="py-5 sm:px-5">
                    <div className="font-mono text-2xl font-medium tabular-nums text-[#D95F24]">
                      {stats.researchRecords}
                    </div>
                    <div className="mt-1 text-xs font-medium text-[#11100E]">
                      Evidence register entries
                    </div>
                    <div className="mt-0.5 text-[11.5px] text-[#5E574C]">
                      Tracked inside Admin view
                    </div>
                  </div>
                  <div className="py-5 sm:pl-5">
                    <div className="font-mono text-2xl font-medium text-[#11100E]">
                      Pending
                    </div>
                    <div className="mt-1 text-xs font-medium text-[#11100E]">
                      Live campus pilot status
                    </div>
                    <div className="mt-0.5 text-[11.5px] text-[#5E574C]">
                      No live orders claimed
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-6">
                  <button
                    type="button"
                    onClick={() => launchDashboard('admin', 'evidence')}
                    className="inline-flex cursor-pointer items-center gap-2 bg-[#11100E] px-5 py-2.5 text-xs font-medium text-[#F5F1E8] transition hover:bg-[#D95F24]"
                  >
                    <span>Inspect Evidence Register</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-xs text-[#5E574C]">
                    Log real interviews and survey counts directly inside the workspace.
                  </span>
                </div>
              </div>
            </motion.div>
          </article>

          {/* ================================================= CHAPTER 03: THE CONCEPT */}
          <article
            data-story-chapter="concept"
            id="chapter-concept"
            className={`${panelClass} bg-[#11100E] text-[#F5F1E8]`}
          >
            <motion.div
              {...REVEAL_PROPS}
              className="mx-auto grid w-full max-w-[1260px] grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14"
            >
              <div className="lg:col-span-6">
                <div className="flex items-center justify-between border-b border-[#F5F1E8]/14 pb-3">
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#D95F24]">
                    Chapter 03 · The Concept
                  </span>
                  <ChapterNarrationBtn chapterId="concept" />
                </div>

                <MaskReveal>
                  <h2 className="mt-6 font-display text-[36px] font-normal leading-[1.06] tracking-[-0.025em] text-[#F5F1E8] sm:text-[48px] lg:text-[50px]">
                    What if campus food could be <em className="italic">understood differently?</em>
                  </h2>
                </MaskReveal>

                <p className="mt-5 max-w-[520px] text-[15px] leading-[1.65] text-[#C9C1B4]">
                  Campus Menu Lab transforms scattered individual cravings into structured, explainable menu opportunities — linking students, kitchens, business analysts, and campus administrators around one shared model.
                </p>

                <div className="mt-7 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConceptMode('scattered')}
                    className={`cursor-pointer border px-4 py-2 text-xs font-medium transition ${
                      conceptMode === 'scattered'
                        ? 'border-[#D95F24] bg-[#D95F24] text-[#F5F1E8]'
                        : 'border-[#F5F1E8]/22 text-[#C9C1B4] hover:border-[#F5F1E8]/55 hover:text-[#F5F1E8]'
                    }`}
                  >
                    Raw Unstructured Cravings
                  </button>
                  <button
                    type="button"
                    onClick={() => setConceptMode('structured')}
                    className={`cursor-pointer border px-4 py-2 text-xs font-medium transition ${
                      conceptMode === 'structured'
                        ? 'border-[#D95F24] bg-[#D95F24] text-[#F5F1E8]'
                        : 'border-[#F5F1E8]/22 text-[#C9C1B4] hover:border-[#F5F1E8]/55 hover:text-[#F5F1E8]'
                    }`}
                  >
                    Structured Opportunity Graph
                  </button>
                </div>

                <p className="mt-4 max-w-[480px] text-xs leading-relaxed text-[#A89F92]">
                  {conceptMode === 'structured'
                    ? 'Structured view: Signals cluster into three concentric bands by dish intent, budget ceiling, and meal period, feeding transparent 0–100 priority scoring.'
                    : 'Raw view: Individual student cravings vanish in isolation before kitchens can detect recurring patterns.'}
                </p>
              </div>

              <div className="lg:col-span-6">
                <div className="h-[340px] w-full overflow-hidden border border-[#F5F1E8]/12 bg-[#181613] sm:h-[420px]">
                  <Suspense
                    fallback={
                      <div className="flex h-full items-center justify-center text-xs text-[#C9C1B4]">
                        Loading interactive 3D concept model…
                      </div>
                    }
                  >
                    <ConceptDataMorph mode={conceptMode} />
                  </Suspense>
                </div>
              </div>
            </motion.div>
          </article>

          {/* ================================================= CHAPTER 04: THE PRODUCT */}
          <article
            data-story-chapter="product"
            id="chapter-product"
            className={`${panelClass} bg-[#F5F1E8] text-[#11100E]`}
          >
            <motion.div
              {...REVEAL_PROPS}
              className="mx-auto w-full max-w-[1260px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#11100E]/14 pb-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#D95F24]">
                  Chapter 04 · The Product Experience
                </span>
                <ChapterNarrationBtn chapterId="product" />
              </div>

              <div className="mt-6 grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
                <div className="lg:col-span-5">
                  <MaskReveal>
                    <h2 className="font-display text-[36px] font-normal leading-[1.06] tracking-[-0.025em] text-[#11100E] sm:text-[46px]">
                      From an idea <em className="italic">to an experience.</em>
                    </h2>
                  </MaskReveal>
                  <p className="mt-4 text-[14.5px] leading-[1.65] text-[#5E574C]">
                    Every workflow below is live inside this application today — switch roles to preview what each stakeholder sees.
                  </p>

                  <div className="mt-7 divide-y divide-[#11100E]/12 border-y border-[#11100E]/12">
                    {(['student', 'restaurant', 'swiggy', 'admin'] as RoleId[]).map((r) => {
                      const active = productTab === r;
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setProductTab(r)}
                          className={`relative flex min-h-[48px] w-full cursor-pointer items-center justify-between py-3.5 pl-3 text-left text-sm font-medium transition-opacity ${
                            active
                              ? 'text-[#D95F24] opacity-100'
                              : 'text-[#11100E] opacity-55 hover:text-[#D95F24] hover:opacity-100'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="product-role-indicator"
                              transition={STATE_SNAP}
                              className="absolute bottom-2 left-0 top-2 w-[2px] bg-[#D95F24]"
                            />
                          )}
                          <span>{productMeta[r].label}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Interactive Device Preview */}
                <div className="lg:col-span-7">
                  <motion.div
                    layout
                    transition={STATE_SNAP}
                    className="overflow-hidden border border-[#11100E]/16 bg-[#11100E] text-[#F5F1E8] shadow-xl"
                  >
                    <div className="flex items-center justify-between border-b border-[#F5F1E8]/12 bg-[#1B1915] px-5 py-3">
                      <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#C9C1B4]">
                        Campus Menu Lab · {currentProduct.label} View
                      </span>
                      <span className="font-mono text-[10px] text-[#D95F24]">
                        Live Interactive Build
                      </span>
                    </div>

                    <div className="p-6 sm:p-8">
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={productTab}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={STATE_SNAP}
                        >
                          <h3 className="font-display text-2xl font-normal leading-snug text-[#F5F1E8] sm:text-3xl">
                            {currentProduct.title}
                          </h3>
                          <p className="mt-3 text-sm leading-relaxed text-[#C9C1B4]">
                            {currentProduct.summary}
                          </p>

                          <ul className="mt-6 space-y-2.5 border-t border-[#F5F1E8]/12 pt-5 text-sm text-[#EAE2D3]">
                            {currentProduct.points.map((pt, i) => (
                              <li key={i} className="flex items-start gap-2.5">
                                <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-[#D95F24]" />
                                <span>{pt}</span>
                              </li>
                            ))}
                          </ul>

                          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#F5F1E8]/12 pt-5">
                            <div className="font-mono text-xs tabular-nums text-[#C9C1B4]">
                              {stats.clusters} clusters · Top score {stats.topScore} / 100
                            </div>
                            <motion.button
                              whileTap={{ scale: 0.96 }}
                              transition={MICRO_FAST}
                              type="button"
                              onClick={() => launchDashboard(productTab, currentProduct.page)}
                              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 bg-[#D95F24] px-5 py-2.5 text-xs font-medium text-[#F5F1E8] transition-colors hover:bg-[#B84D1B]"
                            >
                              <span>{currentProduct.cta}</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </motion.button>
                          </div>
                        </motion.div>
                      </AnimatePresence>
                    </div>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </article>

          {/* ================================================= CHAPTER 05: UNDER THE HOOD */}
          <article
            data-story-chapter="architecture"
            id="chapter-architecture"
            className={`${panelClass} bg-[#181613] text-[#F5F1E8]`}
          >
            <motion.div
              {...REVEAL_PROPS}
              className="mx-auto w-full max-w-[1260px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F5F1E8]/14 pb-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#D95F24]">
                  Chapter 05 · Under the Hood
                </span>
                <ChapterNarrationBtn chapterId="architecture" />
              </div>

              <div className="mt-6 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                <h2 className="max-w-[660px] font-display text-[36px] font-normal leading-[1.06] tracking-[-0.025em] text-[#F5F1E8] sm:text-[48px]">
                  The thinking behind <em className="italic">the experience.</em>
                </h2>
                <p className="max-w-[380px] text-sm leading-relaxed text-[#C9C1B4]">
                  Every technology listed below is actually running in this repository. Select a layer to inspect its real role and data flow.
                </p>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
                  {ARCHITECTURE_NODES.map((node, idx) => {
                    const active = node.id === activeArchId;
                    const Icon =
                      idx === 0
                        ? BarChart3
                        : idx === 1
                        ? Sparkles
                        : idx === 2
                        ? FlaskConical
                        : Database;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => setActiveArchId(node.id)}
                        className={`relative flex cursor-pointer flex-col justify-between border p-5 text-left transition-opacity ${
                          active
                            ? 'border-transparent bg-[#24211C] text-[#F5F1E8] opacity-100'
                            : 'border-[#F5F1E8]/14 bg-[#11100E] text-[#C9C1B4] opacity-55 hover:border-[#F5F1E8]/35 hover:opacity-100'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="arch-active-frame"
                            transition={STATE_SNAP}
                            className="pointer-events-none absolute inset-0 border border-[#D95F24]"
                          />
                        )}
                        <div className="relative z-10">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#D95F24]">
                              {node.layer}
                            </span>
                            <Icon className="h-4 w-4 text-[#C9C1B4]" />
                          </div>
                          <h3 className="mt-3 font-display text-xl font-normal text-[#F5F1E8]">
                            {node.name}
                          </h3>
                        </div>
                        <div className="relative z-10 mt-4 font-mono text-[11px] text-[#A89F92]">
                          {node.role}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col justify-between border border-[#F5F1E8]/18 bg-[#11100E] p-7 lg:col-span-5">
                  <div>
                    <div className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#D95F24]">
                      {activeArch.layer} · {activeArch.role}
                    </div>
                    <h3 className="mt-3 font-display text-2xl font-normal text-[#F5F1E8]">
                      {activeArch.name}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#C9C1B4]">
                      {activeArch.detail}
                    </p>
                  </div>

                  <div className="mt-6 space-y-3 border-t border-[#F5F1E8]/12 pt-5">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#A89F92]">
                        Implemented Stack
                      </div>
                      <div className="mt-1 font-mono text-xs text-[#F5F1E8]">{activeArch.tech}</div>
                    </div>
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#A89F92]">
                        Key Modules
                      </div>
                      <div className="mt-1 font-mono text-xs text-[#D95F24]">
                        {activeArch.fileHint}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </article>

          {/* ================================================= CHAPTER 06: IMPACT */}
          <article
            data-story-chapter="impact"
            id="chapter-impact"
            className={`${panelClass} bg-[#EAE2D3] text-[#11100E]`}
          >
            <motion.div
              {...REVEAL_PROPS}
              className="mx-auto w-full max-w-[1260px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#11100E]/14 pb-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#D95F24]">
                  Chapter 06 · Impact & Possibilities
                </span>
                <ChapterNarrationBtn chapterId="impact" />
              </div>

              <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
                <div className="lg:col-span-5">
                  <h2 className="font-display text-[36px] font-normal leading-[1.06] tracking-[-0.025em] text-[#11100E] sm:text-[48px]">
                    A better way to think about <em className="italic">campus food.</em>
                  </h2>
                  <p className="mt-5 text-[15px] leading-[1.65] text-[#5E574C]">
                    We intentionally separate <strong className="font-medium text-[#11100E]">potential value</strong> from <strong className="font-medium text-[#11100E]">measured impact</strong>. No live order uplift, revenue gain, or student satisfaction numbers are claimed before a real campus pilot runs.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
                  <div className="border border-[#11100E]/14 bg-[#F5F1E8] p-6">
                    <Users className="h-5 w-5 text-[#D95F24]" />
                    <h3 className="mt-4 font-display text-xl font-normal text-[#11100E]">
                      Potential value for students
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#5E574C]">
                      A clear channel to surface missing dishes, budget ceilings, and dietary needs rather than settling silently for available defaults.
                    </p>
                  </div>
                  <div className="border border-[#11100E]/14 bg-[#F5F1E8] p-6">
                    <FlaskConical className="h-5 w-5 text-[#D95F24]" />
                    <h3 className="mt-4 font-display text-xl font-normal text-[#11100E]">
                      Potential value for kitchens
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#5E574C]">
                      Structured evidence before committing ingredients, staff shifts, or permanent menu slots to untested campus recipes.
                    </p>
                  </div>
                  <div className="border border-[#11100E]/14 bg-[#F5F1E8] p-6">
                    <BarChart3 className="h-5 w-5 text-[#D95F24]" />
                    <h3 className="mt-4 font-display text-xl font-normal text-[#11100E]">
                      Better discovery decisions
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#5E574C]">
                      Shifts product thinking from broad cuisine trends to specific meal-time, zone, and price-band gaps around campus.
                    </p>
                  </div>
                  <div className="border border-[#11100E] bg-[#11100E] p-6 text-[#F5F1E8]">
                    <ShieldCheck className="h-5 w-5 text-[#D95F24]" />
                    <h3 className="mt-4 font-display text-xl font-normal text-[#F5F1E8]">
                      Measured impact today
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#C9C1B4]">
                      Zero live order metrics yet. This prototype validates workflow clarity and scoring transparency prior to real field execution.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </article>

          {/* ================================================= CHAPTER 07: THE FUTURE */}
          <article
            data-story-chapter="future"
            id="chapter-future"
            className={`${panelClass} relative overflow-hidden bg-[#11100E] text-[#F5F1E8]`}
          >
            <img
              src={CH6_MEDIA}
              alt="Minimalist modern test kitchen pass with stoneware bowls under warm spotlights"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-28"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#11100E]/92 via-[#11100E]/82 to-[#11100E]/68" />

            <motion.div
              {...REVEAL_PROPS}
              className="relative z-10 mx-auto w-full max-w-[1260px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F5F1E8]/16 pb-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#D95F24]">
                  Chapter 07 · The Future
                </span>
                <ChapterNarrationBtn chapterId="future" />
              </div>

              <div className="mt-6 grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="font-display text-[38px] font-normal leading-[1.04] tracking-[-0.025em] text-[#F5F1E8] sm:text-[52px]">
                    This is only <em className="italic">the beginning.</em>
                  </h2>
                  <p className="mt-4 text-[15px] leading-[1.65] text-[#C9C1B4]">
                    Roadmap items are clearly marked as implemented, planned, or concept milestones — never overstated as completed integrations.
                  </p>
                  <button
                    type="button"
                    onClick={() => launchDashboard('student')}
                    className="mt-8 inline-flex cursor-pointer items-center gap-2.5 bg-[#D95F24] px-6 py-3 text-sm font-medium text-[#F5F1E8] transition hover:bg-[#B84D1B]"
                  >
                    <span>Explore Campus Menu Lab</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
                  {ROADMAP_MILESTONES.map((item) => (
                    <div
                      key={item.phase}
                      className="border border-[#F5F1E8]/16 bg-[#11100E]/82 p-5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono uppercase tracking-[0.09em]">
                        <span className="text-[#C9C1B4]">{item.phase}</span>
                        <span
                          className={
                            item.status === 'Implemented'
                              ? 'text-[#D95F24]'
                              : 'text-[#EAE2D3]/70'
                          }
                        >
                          {item.status}
                        </span>
                      </div>
                      <h3 className="mt-3 font-display text-lg font-normal text-[#F5F1E8]">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-[#C9C1B4]">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </article>
        </div>
      </div>
    );
  }
);
