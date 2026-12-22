import { forwardRef, lazy, Suspense, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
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
import { useEditorialTheme } from '../../context/ThemeContext';
import { useNarration } from '../../context/NarrationContext';
import { scoreFor } from '../../lib/domain';
import type { RoleId } from '../../types/cml';
import {
  AvatarFan,
  DepthCarousel,
  NumberOdometer,
} from '../ui/CraftInteractions';
import {
  BlurMorphIcon,
  EditorialHeadline,
  EditorialImageReveal,
  GlideTabBar,
  MICRO_FAST,
  SkeletonHandoff,
  STATE_SNAP,
} from '../ui/MotionPrimitives';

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
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: false, amount: 'some' as const },
  transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] as const },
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
    const { theme } = useEditorialTheme();
    const isLight = theme === 'light';
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const conceptTimerRef = useRef<number | null>(null);
    const conceptAutoTriggeredRef = useRef(false);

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

            // Morph the concept graph on every scroll entry (both down and up)
            if (id === 'concept') {
              if (!entry.isIntersecting) {
                if (conceptTimerRef.current !== null) {
                  window.clearTimeout(conceptTimerRef.current);
                  conceptTimerRef.current = null;
                }
                conceptAutoTriggeredRef.current = false;
                setConceptMode('scattered');
              } else if (entry.intersectionRatio > 0.3 && !conceptAutoTriggeredRef.current) {
                conceptAutoTriggeredRef.current = true;
                conceptTimerRef.current = window.setTimeout(() => {
                  setConceptMode('structured');
                  conceptTimerRef.current = null;
                }, 520);
              }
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
          threshold: [0, 0.15, 0.3, 0.55, 0.75],
          rootMargin: '-12% 0px -18% 0px',
        }
      );

      nodes.forEach((n) => io.observe(n));
      return () => {
        if (conceptTimerRef.current !== null) {
          window.clearTimeout(conceptTimerRef.current);
          conceptTimerRef.current = null;
        }
        io.disconnect();
      };
    }, [onChapterChange]);

    useImperativeHandle(ref, () => ({
      scrollToChapter: (chapterId: ChapterId) => {
        const el = document.querySelector(`[data-story-chapter="${chapterId}"]`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
    }));

    const panelClass =
      'scroll-mt-14 w-full flex items-center px-4 sm:px-10 lg:px-16 py-14 sm:py-20 lg:py-24 lg:min-h-[88svh]';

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
        className="relative w-full bg-[var(--cml-bg)] text-[var(--cml-ink)] transition-colors duration-300"
      >
        <div className="flex flex-col">
          {/* ================================================= CHAPTER 01: THE PROBLEM */}
          <article
            data-story-chapter="problem"
            id="chapter-problem"
            className={`${panelClass} bg-[var(--cml-bg-alt)] text-[var(--cml-ink)] transition-colors duration-300`}
          >
            <motion.div
              {...REVEAL_PROPS}
              className="mx-auto grid w-full max-w-[1260px] grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14"
            >
              <div className="lg:col-span-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cml-line)] pb-3">
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--cml-accent)]">
                    Chapter 01 · The Problem
                  </span>
                  <ChapterNarrationBtn chapterId="problem" />
                </div>

                <EditorialHeadline
                  text="A daily decision."
                  italicText="A bigger problem."
                  className="mt-6 font-display text-[32px] font-normal leading-[1.06] tracking-[-0.025em] text-[var(--cml-ink)] sm:text-[48px] lg:text-[52px]"
                />

                <p className="mt-4 max-w-[520px] text-[15px] leading-[1.65] text-[var(--cml-muted)] sm:mt-5">
                  Every evening across campus hostels, students ask the same question. Yet when the right meal is missing or priced out of reach, that unmet demand disappears without informing kitchens.
                </p>

                {/* Interactive Student Scenarios — Tap pill glide (front edge moves first) */}
                <div className="mt-6 max-w-full overflow-x-auto pb-1 sm:mt-7">
                  <GlideTabBar
                    options={STUDENT_SCENARIOS.map((s) => ({
                      id: s.id,
                      label: s.label,
                    }))}
                    activeId={activeScenario.id}
                    onSelect={(id) => {
                      const idx = STUDENT_SCENARIOS.findIndex((s) => s.id === id);
                      if (idx >= 0) setScenarioIdx(idx);
                    }}
                    containerClassName="border border-[var(--cml-line)] bg-[var(--cml-surface)] p-0.5 rounded-none"
                    pillClassName="bg-[var(--cml-ink)] rounded-none"
                    activeTextClassName="text-[var(--cml-bg)]"
                    inactiveTextClassName="text-[var(--cml-muted)] hover:text-[var(--cml-ink)]"
                    buttonClassName="min-h-[40px] px-3 sm:px-4 py-2 text-xs font-medium"
                  />
                </div>

                <div className="mt-5">
                  <DepthCarousel
                    tone={isLight ? 'light' : 'dark'}
                    activeIndex={scenarioIdx}
                    onChangeIndex={setScenarioIdx}
                    items={STUDENT_SCENARIOS.map((s) => ({
                      id: s.id,
                      eyebrow: s.context,
                      title: s.headline,
                      body: s.detail,
                      footnote: s.gapSignal,
                    }))}
                  />
                </div>
              </div>

              <div className="lg:col-span-6">
                <EditorialImageReveal
                  src={CH1_MEDIA}
                  alt="Warm university campus evening dining space under amber lights"
                  direction="left"
                  delay={0.12}
                  className="aspect-[4/3] w-full bg-[var(--cml-surface)] shadow-lg"
                >
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0A09]/60 via-transparent to-transparent" />
                  <div className="pointer-events-none absolute bottom-4 left-5 right-5 flex items-end justify-between text-[#FAF8F3]">
                    <span className="text-xs font-medium">Campus dining atmosphere</span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#FAF8F3]/80">
                      Illustrative scene
                    </span>
                  </div>
                </EditorialImageReveal>
              </div>
            </motion.div>
          </article>

          {/* ================================================= CHAPTER 02: THE GAP */}
          <article
            data-story-chapter="gap"
            id="chapter-gap"
            className={`${panelClass} bg-[var(--cml-bg)] text-[var(--cml-ink)] transition-colors duration-300`}
          >
            <motion.div
              {...REVEAL_PROPS}
              className="mx-auto grid w-full max-w-[1260px] grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14"
            >
              <div className="order-2 lg:order-1 lg:col-span-5">
                <EditorialImageReveal
                  src={CH2_MEDIA}
                  alt="Culinary research notebook, stoneware tasting bowls, and brass spoon on travertine"
                  direction="right"
                  delay={0.08}
                  className="aspect-[4/3] w-full bg-[var(--cml-surface)] shadow-lg"
                />
              </div>

              <div className="order-1 lg:order-2 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cml-line)] pb-3">
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--cml-accent)]">
                    Chapter 02 · Understanding the Gap
                  </span>
                  <ChapterNarrationBtn chapterId="gap" />
                </div>

                <EditorialHeadline
                  text="Before building the solution,"
                  italicText="understand the problem."
                  className="mt-6 font-display text-[32px] font-normal leading-[1.06] tracking-[-0.025em] text-[var(--cml-ink)] sm:text-[48px] lg:text-[50px]"
                />

                <p className="mt-4 max-w-[580px] text-[15px] leading-[1.65] text-[var(--cml-muted)]">
                  A credible food-tech pilot never disguises mock data as validated research. Campus Menu Lab keeps synthetic workspace records separate from real, manually logged field observations.
                </p>

                {/* Honest Validation Status Grid */}
                <div className="mt-7 grid grid-cols-1 divide-y divide-[var(--cml-line)] border-y border-[var(--cml-line)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  <div className="py-5 sm:pr-5">
                    <div className="font-mono text-2xl font-medium tabular-nums text-[var(--cml-ink)]">
                      <NumberOdometer value={stats.signals} />
                    </div>
                    <div className="mt-1 text-xs font-medium text-[var(--cml-ink)]">
                      Prototype demand signals
                    </div>
                    <div className="mt-0.5 text-[11.5px] text-[var(--cml-muted)]">
                      Synthetic seed + local entries
                    </div>
                  </div>
                  <div className="py-5 sm:px-5">
                    <div className="font-mono text-2xl font-medium tabular-nums text-[var(--cml-accent)]">
                      <NumberOdometer value={stats.researchRecords} />
                    </div>
                    <div className="mt-1 text-xs font-medium text-[var(--cml-ink)]">
                      Evidence register entries
                    </div>
                    <div className="mt-0.5 text-[11.5px] text-[var(--cml-muted)]">
                      Tracked inside Admin view
                    </div>
                  </div>
                  <div className="py-5 sm:pl-5">
                    <div className="font-mono text-2xl font-medium text-[var(--cml-ink)]">
                      Pending
                    </div>
                    <div className="mt-1 text-xs font-medium text-[var(--cml-ink)]">
                      Live campus pilot status
                    </div>
                    <div className="mt-0.5 text-[11.5px] text-[var(--cml-muted)]">
                      No live orders claimed
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-6">
                  <button
                    type="button"
                    onClick={() => launchDashboard('admin', 'evidence')}
                    className="inline-flex cursor-pointer items-center gap-2 bg-[var(--cml-ink)] px-5 py-2.5 text-xs font-medium text-[var(--cml-bg)] transition hover:bg-[var(--cml-accent)] hover:text-[#FAF8F3]"
                  >
                    <span>Inspect Evidence Register</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-xs text-[var(--cml-muted)]">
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
            className={`${panelClass} bg-[var(--cml-bg-alt)] text-[var(--cml-ink)] transition-colors duration-300`}
          >
            <motion.div
              {...REVEAL_PROPS}
              className="mx-auto grid w-full max-w-[1260px] grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14"
            >
              <div className="lg:col-span-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cml-line)] pb-3">
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--cml-accent)]">
                    Chapter 03 · The Concept
                  </span>
                  <ChapterNarrationBtn chapterId="concept" />
                </div>

                <EditorialHeadline
                  text="What if campus food could be"
                  italicText="understood differently?"
                  className="mt-6 font-display text-[32px] font-normal leading-[1.06] tracking-[-0.025em] text-[var(--cml-ink)] sm:text-[48px] lg:text-[50px]"
                />

                <p className="mt-4 max-w-[520px] text-[15px] leading-[1.65] text-[var(--cml-muted)] sm:mt-5">
                  Campus Menu Lab transforms scattered individual cravings into structured, explainable menu opportunities — linking students, kitchens, business analysts, and campus administrators around one shared model.
                </p>

                <div className="mt-6 max-w-full overflow-x-auto pb-1 sm:mt-7">
                  <GlideTabBar
                    options={[
                      { id: 'scattered', label: 'Raw Unstructured' },
                      { id: 'structured', label: 'Opportunity Graph' },
                    ]}
                    activeId={conceptMode}
                    onSelect={setConceptMode}
                    containerClassName="border border-[var(--cml-line)] bg-[var(--cml-surface)] p-0.5 rounded-none"
                    pillClassName="bg-[var(--cml-accent)] rounded-none"
                    activeTextClassName="text-[#FAF8F3]"
                    inactiveTextClassName="text-[var(--cml-muted)] hover:text-[var(--cml-ink)]"
                    buttonClassName="min-h-[42px] px-3 sm:px-4 py-2 text-xs font-medium"
                  />
                </div>

                <p className="mt-4 max-w-[480px] text-xs leading-relaxed text-[var(--cml-muted)]">
                  {conceptMode === 'structured'
                    ? 'Structured view: Live campus demand clusters organize into three rings — Unmatched Gap, Price Gap, and Served — converging into transparent 0–100 priority scoring.'
                    : 'Raw view: Individual student cravings vanish in isolation before kitchens can detect recurring patterns.'}
                </p>
              </div>

              <div className="lg:col-span-6">
                <div className="h-[340px] w-full overflow-hidden border border-[#F5F1E8]/12 bg-[#181613] sm:h-[430px]">
                  <Suspense
                    fallback={
                      <div className="flex h-full items-center justify-center text-xs text-[#C9C1B4]">
                        Loading interactive demand map…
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
            className={`${panelClass} bg-[var(--cml-bg)] text-[var(--cml-ink)] transition-colors duration-300`}
          >
            <motion.div
              {...REVEAL_PROPS}
              className="mx-auto w-full max-w-[1260px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--cml-line)] pb-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--cml-accent)]">
                  Chapter 04 · The Product Experience
                </span>
                <ChapterNarrationBtn chapterId="product" />
              </div>

              <div className="mt-6 grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
                <div className="lg:col-span-5">
                  <EditorialHeadline
                    text="From an idea"
                    italicText="to an experience."
                    className="font-display text-[36px] font-normal leading-[1.06] tracking-[-0.025em] text-[var(--cml-ink)] sm:text-[46px]"
                  />
                  <p className="mt-4 text-[14.5px] leading-[1.65] text-[var(--cml-muted)]">
                    Every workflow below is live inside this application today — switch roles to preview what each stakeholder sees.
                  </p>

                  {/* Avatar fan out — hover spreads stacked role badges apart */}
                  <div className="mt-5">
                    <AvatarFan
                      onSelect={(id) => setProductTab(id as RoleId)}
                      items={[
                        {
                          id: 'student',
                          initials: 'S',
                          label: 'Student',
                          bg: '#D95F24',
                          fg: '#F5F1E8',
                          active: productTab === 'student',
                        },
                        {
                          id: 'restaurant',
                          initials: 'R',
                          label: 'Restaurant Partner',
                          bg: '#11100E',
                          fg: '#F5F1E8',
                          active: productTab === 'restaurant',
                        },
                        {
                          id: 'swiggy',
                          initials: 'B',
                          label: 'Swiggy Business',
                          bg: '#4A4339',
                          fg: '#F5F1E8',
                          active: productTab === 'swiggy',
                        },
                        {
                          id: 'admin',
                          initials: 'A',
                          label: 'Campus Administrator',
                          bg: '#C9C1B4',
                          fg: '#11100E',
                          active: productTab === 'admin',
                        },
                      ]}
                    />
                  </div>

                  <div className="mt-5 divide-y divide-[var(--cml-line)] border-y border-[var(--cml-line)]">
                    {(['student', 'restaurant', 'swiggy', 'admin'] as RoleId[]).map((r) => {
                      const active = productTab === r;
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setProductTab(r)}
                          className={`relative flex min-h-[48px] w-full cursor-pointer items-center justify-between py-3.5 pl-3 text-left text-sm font-medium transition-opacity ${
                            active
                              ? 'text-[var(--cml-accent)] opacity-100'
                              : 'text-[var(--cml-ink)] opacity-60 hover:text-[var(--cml-accent)] hover:opacity-100'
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
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F5F1E8]/12 bg-[#1B1915] px-4 py-3 sm:px-5">
                      <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#C9C1B4] sm:text-[10.5px]">
                        Campus Menu Lab · {currentProduct.label} View
                      </span>
                      <span className="font-mono text-[10px] text-[#D95F24]">
                        Live Interactive Build
                      </span>
                    </div>

                    <div className="p-5 sm:p-8">
                      <SkeletonHandoff contentKey={productTab} tone="dark">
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
                      </SkeletonHandoff>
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
            className={`${panelClass} bg-[var(--cml-bg-alt)] text-[var(--cml-ink)] transition-colors duration-300`}
          >
            <motion.div
              {...REVEAL_PROPS}
              className="mx-auto w-full max-w-[1260px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--cml-line)] pb-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--cml-accent)]">
                  Chapter 05 · Under the Hood
                </span>
                <ChapterNarrationBtn chapterId="architecture" />
              </div>

              <div className="mt-6 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                <EditorialHeadline
                  text="The thinking behind"
                  italicText="the experience."
                  className="max-w-[660px] font-display text-[36px] font-normal leading-[1.06] tracking-[-0.025em] text-[var(--cml-ink)] sm:text-[48px]"
                />
                <p className="max-w-[380px] text-sm leading-relaxed text-[var(--cml-muted)]">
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
                        className={`relative flex cursor-pointer flex-col justify-between border p-5 text-left transition-all ${
                          active
                            ? 'border-transparent bg-[var(--cml-surface-elevated)] text-[var(--cml-ink)] opacity-100'
                            : 'border-[var(--cml-line)] bg-[var(--cml-surface)] text-[var(--cml-muted)] opacity-70 hover:border-[var(--cml-line-strong)] hover:opacity-100'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="arch-active-frame"
                            transition={STATE_SNAP}
                            className="pointer-events-none absolute inset-0 border border-[var(--cml-accent)]"
                          />
                        )}
                        <div className="relative z-10">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--cml-accent)]">
                              {node.layer}
                            </span>
                            <Icon className="h-4 w-4 text-[var(--cml-muted)]" />
                          </div>
                          <h3 className="mt-3 font-display text-xl font-normal text-[var(--cml-ink)]">
                            {node.name}
                          </h3>
                        </div>
                        <div className="relative z-10 mt-4 font-mono text-[11px] text-[var(--cml-muted)]">
                          {node.role}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <SkeletonHandoff
                  contentKey={activeArch.id}
                  tone={isLight ? 'light' : 'dark'}
                  className="flex flex-col justify-between border border-[var(--cml-line)] bg-[var(--cml-surface)] p-5 sm:p-7 lg:col-span-5"
                >
                  <div>
                    <div className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-[var(--cml-accent)]">
                      {activeArch.layer} · {activeArch.role}
                    </div>
                    <h3 className="mt-3 font-display text-2xl font-normal text-[var(--cml-ink)]">
                      {activeArch.name}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--cml-muted)]">
                      {activeArch.detail}
                    </p>
                  </div>

                  <div className="mt-6 space-y-3 border-t border-[var(--cml-line)] pt-5">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--cml-muted)]">
                        Implemented Stack
                      </div>
                      <div className="mt-1 font-mono text-xs text-[var(--cml-ink)]">{activeArch.tech}</div>
                    </div>
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--cml-muted)]">
                        Key Modules
                      </div>
                      <div className="mt-1 font-mono text-xs text-[var(--cml-accent)]">
                        {activeArch.fileHint}
                      </div>
                    </div>
                  </div>
                </SkeletonHandoff>
              </div>
            </motion.div>
          </article>

          {/* ================================================= CHAPTER 06: IMPACT */}
          <article
            data-story-chapter="impact"
            id="chapter-impact"
            className={`${panelClass} bg-[var(--cml-bg)] text-[var(--cml-ink)] transition-colors duration-300`}
          >
            <motion.div
              {...REVEAL_PROPS}
              className="mx-auto w-full max-w-[1260px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--cml-line)] pb-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--cml-accent)]">
                  Chapter 06 · Impact & Possibilities
                </span>
                <ChapterNarrationBtn chapterId="impact" />
              </div>

              <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
                <div className="lg:col-span-5">
                  <EditorialHeadline
                    text="A better way to think about"
                    italicText="campus food."
                    className="font-display text-[36px] font-normal leading-[1.06] tracking-[-0.025em] text-[var(--cml-ink)] sm:text-[48px]"
                  />
                  <p className="mt-5 text-[15px] leading-[1.65] text-[var(--cml-muted)]">
                    We intentionally separate <strong className="font-medium text-[var(--cml-ink)]">potential value</strong> from <strong className="font-medium text-[var(--cml-ink)]">measured impact</strong>. No live order uplift, revenue gain, or student satisfaction numbers are claimed before a real campus pilot runs.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
                  <div className="border border-[var(--cml-line)] bg-[var(--cml-surface)] p-6 transition-colors duration-300">
                    <Users className="h-5 w-5 text-[var(--cml-accent)]" />
                    <h3 className="mt-4 font-display text-xl font-normal text-[var(--cml-ink)]">
                      Potential value for students
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--cml-muted)]">
                      A clear channel to surface missing dishes, budget ceilings, and dietary needs rather than settling silently for available defaults.
                    </p>
                  </div>
                  <div className="border border-[var(--cml-line)] bg-[var(--cml-surface)] p-6 transition-colors duration-300">
                    <FlaskConical className="h-5 w-5 text-[var(--cml-accent)]" />
                    <h3 className="mt-4 font-display text-xl font-normal text-[var(--cml-ink)]">
                      Potential value for kitchens
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--cml-muted)]">
                      Structured evidence before committing ingredients, staff shifts, or permanent menu slots to untested campus recipes.
                    </p>
                  </div>
                  <div className="border border-[var(--cml-line)] bg-[var(--cml-surface)] p-6 transition-colors duration-300">
                    <BarChart3 className="h-5 w-5 text-[var(--cml-accent)]" />
                    <h3 className="mt-4 font-display text-xl font-normal text-[var(--cml-ink)]">
                      Better discovery decisions
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--cml-muted)]">
                      Shifts product thinking from broad cuisine trends to specific meal-time, zone, and price-band gaps around campus.
                    </p>
                  </div>
                  <div className="border border-[var(--cml-ink)] bg-[var(--cml-ink)] p-6 text-[var(--cml-bg)] transition-colors duration-300">
                    <ShieldCheck className="h-5 w-5 text-[var(--cml-accent)]" />
                    <h3 className="mt-4 font-display text-xl font-normal text-[var(--cml-bg)]">
                      Measured impact today
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed opacity-80">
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
            className={`${panelClass} relative overflow-hidden bg-[var(--cml-bg-alt)] text-[var(--cml-ink)] transition-colors duration-300`}
          >
            <motion.img
              src={CH6_MEDIA}
              alt="Minimalist modern test kitchen pass with stoneware bowls under warm spotlights"
              loading="eager"
              decoding="async"
              initial={{ scale: 1.09 }}
              whileInView={{ scale: 1.01 }}
              viewport={{ once: false, amount: 'some' }}
              transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${
                isLight ? 'opacity-36' : 'opacity-48'
              }`}
            />
            <div
              className="pointer-events-none absolute inset-0 transition-colors duration-300"
              style={{
                background:
                  'linear-gradient(90deg, var(--cml-scrim-strong) 0%, var(--cml-scrim-mid) 56%, var(--cml-scrim-soft) 100%)',
              }}
            />

            <motion.div
              {...REVEAL_PROPS}
              className="relative z-10 mx-auto w-full max-w-[1260px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--cml-line)] pb-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--cml-accent)]">
                  Chapter 07 · The Future
                </span>
                <ChapterNarrationBtn chapterId="future" />
              </div>

              <div className="mt-6 grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <EditorialHeadline
                    text="This is only"
                    italicText="the beginning."
                    className="font-display text-[38px] font-normal leading-[1.04] tracking-[-0.025em] text-[var(--cml-ink)] sm:text-[52px]"
                  />
                  <p className="mt-4 text-[15px] leading-[1.65] text-[var(--cml-muted)]">
                    Roadmap items are clearly marked as implemented, planned, or concept milestones — never overstated as completed integrations.
                  </p>
                  <button
                    type="button"
                    onClick={() => launchDashboard('student')}
                    className="mt-8 inline-flex cursor-pointer items-center gap-2.5 bg-[var(--cml-accent)] px-6 py-3 text-sm font-medium text-[#FAF8F3] transition hover:bg-[var(--cml-accent-hover)]"
                  >
                    <span>Explore Campus Menu Lab</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
                  {ROADMAP_MILESTONES.map((item) => (
                    <div
                      key={item.phase}
                      className="border border-[var(--cml-line)] bg-[var(--cml-surface)]/92 p-5 backdrop-blur-sm transition-colors duration-300"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono uppercase tracking-[0.09em]">
                        <span className="text-[var(--cml-muted)]">{item.phase}</span>
                        <span
                          className={
                            item.status === 'Implemented'
                              ? 'text-[var(--cml-accent)]'
                              : 'text-[var(--cml-gold)]'
                          }
                        >
                          {item.status}
                        </span>
                      </div>
                      <h3 className="mt-3 font-display text-lg font-normal text-[var(--cml-ink)]">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-[var(--cml-muted)]">{item.desc}</p>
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
