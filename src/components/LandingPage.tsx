import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowRight, Headphones, Loader2, LogIn, Menu, Moon, Pause, Star, Sun, X } from 'lucide-react';
import { HERO_MEDIA, type ChapterId } from '../data/storyContent';
import { useLab } from '../context/LabContext';
import { useNarration } from '../context/NarrationContext';
import { useEditorialTheme } from '../context/ThemeContext';
import { ZONES } from '../lib/domain';
import {
  PILOT_FEEDBACK_LIMITS,
  PILOT_FEEDBACK_ROLES,
  type PilotFeedbackRole,
} from '../lib/firebase';
import type { ZoneType } from '../types/cml';
import { fuzzyMatches } from '../lib/fuzzy';
import { HeroTrayScene } from './three/HeroTrayScene';
import {
  HorizontalJourney,
  type HorizontalJourneyHandle,
} from './story/HorizontalJourney';
import { NarrationDock } from './narration/NarrationDock';
import { CheckmarkDraw, TextDecode } from './ui/CraftInteractions';
import {
  BlurMorphIcon,
  ExpandableSearch,
  LiquidHeartButton,
  MagneticButton,
  MaskReveal,
  MICRO_FAST,
  OriginMenu,
  ProgressMorphButton,
  STATE_SNAP,
} from './ui/MotionPrimitives';

// Hick's Law: keep primary header concise and scannable (4 chapter anchors + 1 primary CTA)
const TOP_NAV: { label: string; chapter: ChapterId }[] = [
  { label: 'Problem', chapter: 'problem' },
  { label: 'Concept', chapter: 'concept' },
  { label: 'Product', chapter: 'product' },
  { label: 'Future', chapter: 'future' },
];

const CHAPTER_RAIL: { id: ChapterId; code: string; label: string }[] = [
  { id: 'hero', code: '00', label: 'Introduction' },
  { id: 'problem', code: '01', label: 'The Problem' },
  { id: 'gap', code: '02', label: 'The Gap' },
  { id: 'concept', code: '03', label: 'The Concept' },
  { id: 'product', code: '04', label: 'The Product' },
  { id: 'architecture', code: '05', label: 'Under the Hood' },
  { id: 'impact', code: '06', label: 'Impact' },
  { id: 'future', code: '07', label: 'The Future' },
];

export function LandingPage() {
  const { launchDashboard, notify, user, signIn, submitPilotFeedback } = useLab();
  const { theme, toggleTheme } = useEditorialTheme();
  const isLight = theme === 'light';
  const {
    visibleChapterId,
    playingChapterId,
    loadingChapterId,
    setActiveChapterId,
    isPlaying,
    playChapter,
    togglePlayPause,
  } = useNarration();

  const journeyRef = useRef<HorizontalJourneyHandle | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [heroPaused, setHeroPaused] = useState(false);
  const [journeyProgress, setJourneyProgress] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Closing pilot feedback form (real Firestore when signed in, zero email PII stored)
  const [noteName, setNoteName] = useState('');
  const [noteRole, setNoteRole] = useState<PilotFeedbackRole>('Student');
  const [noteZone, setNoteZone] = useState<ZoneType>('Hostel Zone A');
  const [noteRating, setNoteRating] = useState<number>(4);
  const [noteMessage, setNoteMessage] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [msgTouched, setMsgTouched] = useState(false);
  const [noteState, setNoteState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [savedDestination, setSavedDestination] = useState<'firestore' | 'local'>('local');
  const [saveProgress, setSaveProgress] = useState(0);

  const isNameValid = noteName.trim().length >= 2;
  const isMsgValid = noteMessage.trim().length >= 8;

  // Header expandable chapter search
  const [searchQuery, setSearchQuery] = useState('');

  // Persisted liquid heart appreciation state
  const [conceptLiked, setConceptLiked] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('cml_concept_hearted_v1') === '1';
    } catch {
      return false;
    }
  });

  const matchedChapters = searchQuery.trim()
    ? CHAPTER_RAIL.filter((c) => fuzzyMatches(`${c.code} ${c.label}`, searchQuery))
    : [];

  const toggleConceptLike = () => {
    setConceptLiked((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('cml_concept_hearted_v1', next ? '1' : '0');
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      setScrolled(y > 40);
      setHeroPaused(y > window.innerHeight * 1.1);
      setJourneyProgress(Math.max(0, Math.min(1, y / maxScroll)));
      if (y < window.innerHeight * 0.45) {
        setActiveChapterId('hero');
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [setActiveChapterId]);

  const handleChapterChange = useCallback(
    (id: ChapterId) => {
      setActiveChapterId(id);
    },
    [setActiveChapterId]
  );

  const navigateToChapter = (id: ChapterId) => {
    setMobileMenuOpen(false);
    if (id === 'hero') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    journeyRef.current?.scrollToChapter(id);
  };

  const handleThemeToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    toggleTheme({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  };

  const handleNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNameTouched(true);
    setMsgTouched(true);
    if (!isNameValid || !isMsgValid) {
      return;
    }

    setNoteState('saving');
    setSaveProgress(0.32);

    if (user) {
      const ok = await submitPilotFeedback({
        authorName: noteName.trim(),
        role: noteRole,
        zone: noteZone,
        rating: noteRating,
        message: noteMessage.trim(),
      });
      if (ok) {
        setSaveProgress(1);
        setSavedDestination('firestore');
        window.setTimeout(() => setNoteState('saved'), 220);
      } else {
        setNoteState('idle');
        setSaveProgress(0);
      }
      return;
    }

    // Honest local session preview fallback when visitor has not signed in
    window.setTimeout(() => setSaveProgress(0.75), 180);
    window.setTimeout(() => setSaveProgress(1), 380);
    window.setTimeout(() => {
      setSavedDestination('local');
      setNoteState('saved');
      notify('Preview note saved locally (sign in with Google to save to Firestore).', 'neutral');
    }, 600);
  };

  return (
    <div
      id="top"
      className="min-h-screen bg-[var(--cml-bg)] text-[var(--cml-ink)] transition-colors duration-300"
    >
      {/* ================================================= 3-ZONE TOP BAR */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
          scrolled
            ? 'border-b border-[var(--cml-line)] bg-[var(--cml-header-bg)] backdrop-blur-md'
            : 'bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-[60px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:h-[68px] sm:gap-6 sm:px-6 md:px-10">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => navigateToChapter('hero')}
            className={`cursor-pointer font-display text-[17px] sm:text-lg font-medium tracking-[-0.02em] whitespace-nowrap shrink-0 ${
              isLight ? 'text-[#11100E]' : 'text-[#F5F1E8]'
            }`}
          >
            Campus Menu Lab
          </button>

          {/* Zone 2: 4 concise single-line links (Hick's Law) */}
          <nav className="hidden items-center gap-7 md:flex" aria-label="Story chapters">
            {TOP_NAV.map((item) => {
              const active = visibleChapterId === item.chapter;
              return (
                <button
                  key={item.chapter}
                  type="button"
                  onClick={() => navigateToChapter(item.chapter)}
                  className={`nav-link cursor-pointer text-[13px] font-medium whitespace-nowrap shrink-0 transition ${
                    active
                      ? 'text-[#D95F24] opacity-100'
                      : isLight
                      ? 'text-[#2D2924] opacity-72 hover:opacity-100'
                      : 'text-[#EAE2D3] opacity-72 hover:opacity-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Fuzzy Expandable Search + Ink-Wipe Theme Toggle + Pinned Open Lab CTA + Mobile Menu */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden flex-col items-center gap-0.5 sm:flex">
              <ExpandableSearch
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search chapters (typos ok)…"
                tone={isLight ? 'light' : 'dark'}
                expandedWidth={224}
                onSubmitFirst={() => {
                  if (matchedChapters[0]) {
                    navigateToChapter(matchedChapters[0].id);
                    setSearchQuery('');
                  }
                }}
                results={
                  searchQuery.trim() ? (
                    matchedChapters.length ? (
                      <div className="flex flex-col">
                        {matchedChapters.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              navigateToChapter(c.id);
                              setSearchQuery('');
                            }}
                            className="flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-xs text-[#F5F1E8] transition-colors hover:bg-[#D95F24]/20"
                          >
                            <span>{c.label}</span>
                            <span className="font-mono text-[10px] text-[#D95F24]">{c.code}</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="px-3 py-2 text-xs text-[#A89F92]">No matching chapter</div>
                    )
                  ) : null
                }
              />
              <span
                className={`text-[9px] font-medium leading-none tracking-[0.03em] ${
                  isLight ? 'text-[#5E574C]' : 'text-[#C9C1B4]/80'
                }`}
              >
                Search
              </span>
            </div>

            {/* Dark mode ink wipe toggle with tiny label */}
            <button
              type="button"
              onClick={handleThemeToggle}
              aria-label={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
              title={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
              className={`inline-flex h-[46px] w-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border transition-colors ${
                isLight
                  ? 'border-[#11100E]/16 bg-white/75 text-[#11100E] hover:border-[#D95F24]'
                  : 'border-[#F5F1E8]/18 bg-transparent text-[#EAE2D3] hover:border-[#D95F24]'
              }`}
            >
              <BlurMorphIcon iconKey={isLight ? 'moon' : 'sun'}>
                {isLight ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
              </BlurMorphIcon>
              <span className="text-[9px] font-medium leading-none tracking-[0.03em]">
                {isLight ? 'Dark' : 'Light'}
              </span>
            </button>

            <MagneticButton
              onClick={() => launchDashboard('student')}
              className="hidden min-h-[40px] cursor-pointer items-center bg-[#D95F24] px-4 py-2 text-xs font-medium text-[#F5F1E8] whitespace-nowrap transition-colors hover:bg-[#B84D1B] md:inline-flex"
            >
              Open Lab
            </MagneticButton>

            <div className="md:hidden">
              <OriginMenu
                open={mobileMenuOpen}
                onClose={() => setMobileMenuOpen(false)}
                origin="top right"
                panelClassName="right-0 top-full mt-2 w-[min(264px,calc(100vw-2rem))] rounded-xl border border-[var(--cml-line-strong)] bg-[var(--cml-surface)] p-3 shadow-2xl"
                trigger={
                  <motion.button
                    whileTap={{ scale: 0.93 }}
                    transition={MICRO_FAST}
                    type="button"
                    onClick={() => setMobileMenuOpen((v) => !v)}
                    aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                    className={`inline-flex h-[46px] w-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border ${
                      isLight
                        ? 'border-[#11100E]/20 bg-white/75 text-[#11100E]'
                        : 'border-[#F5F1E8]/22 text-[#F5F1E8]'
                    }`}
                  >
                    <BlurMorphIcon iconKey={mobileMenuOpen ? 'close' : 'menu'}>
                      {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                    </BlurMorphIcon>
                    <span className="text-[9px] font-medium leading-none tracking-[0.03em]">
                      {mobileMenuOpen ? 'Close' : 'Menu'}
                    </span>
                  </motion.button>
                }
              >
                <div className="flex flex-col gap-0.5">
                  {TOP_NAV.map((item) => (
                    <button
                      key={item.chapter}
                      type="button"
                      onClick={() => navigateToChapter(item.chapter)}
                      className="min-h-[44px] cursor-pointer border-b border-[var(--cml-line)] px-2.5 py-2.5 text-left text-sm font-medium text-[var(--cml-ink)] transition-colors hover:text-[var(--cml-accent)]"
                    >
                      {item.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      launchDashboard('student');
                    }}
                    className="mt-3 min-h-[46px] cursor-pointer rounded-lg bg-[var(--cml-accent)] px-4 py-2.5 text-center text-xs font-semibold text-[#FAF8F3] transition-colors hover:bg-[var(--cml-accent-hover)]"
                  >
                    Open Campus Menu Lab
                  </button>
                </div>
              </OriginMenu>
            </div>
          </div>
        </div>

        {/* Hairline journey progress indicator */}
        {journeyProgress > 0 && (
          <div className="h-[2px] w-full bg-[#F5F1E8]/10">
            <div
              className="h-full bg-[#D95F24] transition-[width] duration-150"
              style={{ width: `${Math.min(100, Math.round(journeyProgress * 100))}%` }}
            />
          </div>
        )}
      </header>

      {/* Subtle right-edge chapter jump rail for single-page navigation (Stage the Focus) */}
      <nav
        aria-label="Jump to chapter"
        className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-2.5 xl:flex"
      >
        {CHAPTER_RAIL.map((item) => {
          const active = visibleChapterId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateToChapter(item.id)}
              title={`${item.code} · ${item.label}`}
              className={`group flex cursor-pointer items-center gap-2.5 transition-opacity ${
                active ? 'opacity-100' : 'opacity-45 hover:opacity-100'
              }`}
            >
              <span
                className={`rounded-full bg-[#11100E]/88 px-2 py-0.5 font-mono text-[10px] tracking-[0.06em] transition ${
                  active
                    ? 'text-[#F5F1E8] opacity-100'
                    : 'text-[#C9C1B4] opacity-0 group-hover:opacity-100'
                }`}
              >
                {item.code} · {item.label}
              </span>
              <span
                className={`block rounded-full border transition-all ${
                  active
                    ? 'h-2.5 w-2.5 border-[#D95F24] bg-[#D95F24]'
                    : 'h-2 w-2 border-[#F5F1E8]/55 bg-[#11100E]/60 group-hover:border-[#D95F24]'
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* ================================================= CINEMATIC 3D HERO */}
      <section className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[var(--cml-bg)] pt-20 pb-20 transition-colors duration-300 sm:pt-24 sm:pb-24 lg:pt-20">
        {/* Atmospheric editorial food photography backdrop with cinematic Ken Burns drift */}
        <motion.img
          src={HERO_MEDIA}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          initial={{ scale: 1.12, opacity: isLight ? 0.25 : 0.35 }}
          animate={{
            scale: [1.06, 1.02, 1.06],
            y: [0, -8, 0],
            opacity: isLight ? 0.38 : 0.54,
          }}
          transition={{
            scale: { duration: 18, repeat: Infinity, ease: 'easeInOut' },
            y: { duration: 18, repeat: Infinity, ease: 'easeInOut' },
            opacity: { duration: 1.1, ease: [0.16, 1, 0.3, 1] },
          }}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="pointer-events-none absolute inset-0 transition-colors duration-300"
          style={{
            background:
              'linear-gradient(90deg, var(--cml-scrim-strong) 0%, var(--cml-scrim-mid) 52%, var(--cml-scrim-soft) 100%)',
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 transition-colors duration-300"
          style={{
            background:
              'linear-gradient(180deg, var(--cml-scrim-mid) 0%, transparent 28%, transparent 72%, var(--cml-bg) 100%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto my-auto grid w-full max-w-[1360px] grid-cols-1 items-center gap-6 px-4 sm:gap-10 sm:px-6 md:px-10 lg:grid-cols-12 lg:gap-8">
          {/* Editorial Copy Left */}
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 'some' }}
              transition={{ duration: 0.6, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
              className="mb-4 flex items-center gap-2 text-[11px] font-medium tracking-[0.04em] text-[var(--cml-accent)] sm:mb-5 sm:gap-2.5 sm:text-xs"
            >
              <motion.span
                aria-hidden="true"
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: false, amount: 'some' }}
                transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformOrigin: 'left center' }}
                className="inline-block h-px w-5 shrink-0 bg-[var(--cml-gold)] sm:w-6"
              />
              <span>DIT University Pilot Concept · Interactive Product Documentary</span>
            </motion.div>

            <MaskReveal inView={true} delay={0.1}>
              <h1 className="font-display text-[34px] font-normal leading-[1.04] tracking-[-0.025em] text-[var(--cml-ink)] sm:text-[54px] lg:text-[64px]">
                Campus Food Deserves{' '}
                <em className="italic text-[var(--cml-ink)]">
                  <TextDecode text="Better Thinking." durationMs={920} />
                </em>
              </h1>
            </MaskReveal>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 'some' }}
              transition={{ duration: 0.72, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="mt-4 max-w-[520px] text-[15px] leading-[1.6] text-[var(--cml-muted)] sm:mt-6 sm:text-[17px] sm:leading-[1.65]"
            >
              Meet Campus Menu Lab — exploring a smarter way to understand, improve and experience campus food.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 'some' }}
              transition={{ duration: 0.72, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="mt-6 flex flex-col items-stretch gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4"
            >
              <MagneticButton
                onClick={() => navigateToChapter('problem')}
                className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2.5 bg-[var(--cml-accent)] px-6 py-3 text-sm font-medium text-[#FAF8F3] whitespace-nowrap transition-colors hover:bg-[var(--cml-accent-hover)] sm:w-auto"
              >
                <span>Explore the Experience</span>
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>

              <motion.button
                whileTap={{ scale: 0.965 }}
                transition={MICRO_FAST}
                type="button"
                onClick={() => navigateToChapter('gap')}
                className={`inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 border bg-transparent px-5 py-3 text-sm font-medium whitespace-nowrap transition-colors sm:w-auto ${
                  isLight
                    ? 'border-[#11100E]/28 text-[#11100E] hover:border-[#11100E]'
                    : 'border-[#F5F1E8]/28 text-[#F5F1E8] hover:border-[#F5F1E8]'
                }`}
              >
                <span>Discover the Problem</span>
              </motion.button>
            </motion.div>

            {/* Quiet Audio Narration Launch Control + Liquid Heart Appreciation */}
            <div
              className="mt-7 flex flex-wrap items-center gap-4 text-xs text-[var(--cml-muted)]"
            >
              <motion.button
                whileTap={{ scale: 0.96 }}
                transition={MICRO_FAST}
                type="button"
                onClick={() =>
                  isPlaying && playingChapterId === 'hero'
                    ? togglePlayPause()
                    : playChapter('hero', 0)
                }
                className={`inline-flex min-h-[38px] cursor-pointer items-center gap-2 border-b pb-1 font-medium transition-colors hover:border-[#D95F24] hover:text-[#D95F24] ${
                  isLight
                    ? 'border-[#11100E]/30 text-[#11100E]'
                    : 'border-[#F5F1E8]/30 text-[#F5F1E8]'
                }`}
              >
                <BlurMorphIcon
                  iconKey={
                    loadingChapterId === 'hero'
                      ? 'loading'
                      : isPlaying && playingChapterId === 'hero'
                      ? 'pause'
                      : 'headphones'
                  }
                >
                  {loadingChapterId === 'hero' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D95F24]" />
                  ) : isPlaying && playingChapterId === 'hero' ? (
                    <Pause className="h-3.5 w-3.5 text-[#D95F24]" />
                  ) : (
                    <Headphones className="h-3.5 w-3.5 text-[#D95F24]" />
                  )}
                </BlurMorphIcon>
                <span>
                  {loadingChapterId === 'hero'
                    ? 'Preparing studio narration…'
                    : isPlaying && playingChapterId === 'hero'
                    ? 'Pause opening narration'
                    : 'Listen to the opening narration'}
                </span>
              </motion.button>

              <LiquidHeartButton
                active={conceptLiked}
                onToggle={toggleConceptLike}
                label={conceptLiked ? 'Saved' : 'Save concept'}
                tone={isLight ? 'light' : 'dark'}
              />
            </div>
          </div>

          {/* 3D Floating Dining Tray Right */}
          <div className="relative h-[285px] w-full sm:h-[420px] lg:col-span-6 lg:h-[540px]">
            <HeroTrayScene paused={heroPaused} />
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="relative z-10 mx-auto mt-2 flex w-full max-w-[1360px] items-center justify-between px-4 sm:mt-4 sm:px-6 md:px-10">
          <button
            type="button"
            onClick={() => navigateToChapter('problem')}
            className={`inline-flex cursor-pointer items-center gap-2 text-xs transition ${
              isLight
                ? 'text-[#5E574C] hover:text-[#11100E]'
                : 'text-[#C9C1B4] hover:text-[#F5F1E8]'
            }`}
          >
            <ArrowDown className="h-3.5 w-3.5 text-[#D95F24]" />
            <span>Scroll down to explore all 7 chapters</span>
          </button>
          <span
            className={`hidden font-mono text-[10.5px] uppercase tracking-[0.09em] sm:inline ${
              isLight ? 'text-[#5E574C]' : 'text-[#A89F92]'
            }`}
          >
            Synthetic demo data · Honest pilot prototype
          </span>
        </div>
      </section>

      {/* ================================================= 7-CHAPTER HORIZONTAL JOURNEY */}
      <HorizontalJourney ref={journeyRef} onChapterChange={handleChapterChange} />

      {/* ================================================= CLOSING & FOOTER */}
      <section
        id="contact"
        className="border-t border-[var(--cml-line)] bg-[var(--cml-bg)] px-4 py-16 pb-36 text-[var(--cml-ink)] transition-colors duration-300 sm:px-6 sm:py-24 sm:pb-32 md:px-10"
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 'some' }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-[1260px]"
        >
          <div className="grid grid-cols-1 gap-10 border-b border-[var(--cml-line)] pb-12 sm:gap-12 sm:pb-16 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--cml-accent)]">
                Closing Note
              </div>
              <MaskReveal inView={true} delay={0.05}>
                <h2 className="mt-4 max-w-[680px] font-display text-[32px] font-normal leading-[1.06] tracking-[-0.025em] text-[var(--cml-ink)] sm:text-[50px]">
                  Rethinking the campus food experience, <em className="italic">one idea at a time.</em>
                </h2>
              </MaskReveal>
              <p className="mt-5 max-w-[540px] text-[15px] leading-[1.65] text-[var(--cml-muted)]">
                Campus Menu Lab is an independent concept prototype designed around DIT University. All seed submissions, menu items, and experiment numbers remain synthetic demonstration data until real field research and pilot partnerships take place.
              </p>

              <div className="mt-7 flex flex-col items-stretch gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                <MagneticButton
                  onClick={() => launchDashboard('student')}
                  className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 bg-[var(--cml-accent)] px-6 py-3 text-sm font-medium text-[#FAF8F3] transition-colors hover:bg-[var(--cml-accent-hover)] sm:w-auto"
                >
                  <span>Explore Campus Menu Lab</span>
                  <ArrowRight className="h-4 w-4" />
                </MagneticButton>
                <button
                  type="button"
                  onClick={() => launchDashboard('admin', 'intelligence')}
                  className="min-h-[48px] w-full cursor-pointer border border-[var(--cml-line-strong)] px-5 py-3 text-sm font-medium text-[var(--cml-ink)] transition hover:border-[var(--cml-accent)] sm:w-auto"
                >
                  Open Docs & Analysis
                </button>
              </div>
            </div>

            {/* Collaboration / Feedback Form — Expand the same element + Pause to confirm success */}
            <motion.div
              layout
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 'some' }}
              transition={{ layout: STATE_SNAP, opacity: { duration: 0.55 }, y: { duration: 0.55, ease: [0.16, 1, 0.3, 1] } }}
              className="border border-[var(--cml-line)] bg-[var(--cml-surface)] p-5 shadow-sm transition-colors duration-300 sm:p-7 lg:col-span-5"
            >
              <h3 className="font-display text-2xl font-normal text-[var(--cml-ink)]">
                Share feedback or pilot interest
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--cml-muted)]">
                {user
                  ? `Signed in as ${user.displayName || 'Campus user'} — saved directly to the live Firestore pilot database (no email stored).`
                  : 'Sign in with Google to save directly to the live pilot database, or leave a local preview note below.'}
              </p>

              {!user && noteState !== 'saved' && (
                <button
                  type="button"
                  onClick={() => void signIn()}
                  className="mt-3.5 inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 border border-[var(--cml-line-strong)] bg-[var(--cml-bg)] px-3.5 py-2 text-xs font-medium text-[var(--cml-ink)] transition hover:border-[var(--cml-accent)]"
                >
                  <LogIn className="h-3.5 w-3.5 text-[var(--cml-accent)]" />
                  <span>Sign in with Google to save to pilot database</span>
                </button>
              )}

              <AnimatePresence mode="wait">
                {noteState === 'saved' ? (
                  <motion.div
                    key="note-confirmed"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={STATE_SNAP}
                    className="mt-6 border border-[#D95F24]/45 bg-[#D95F24]/12 p-5 text-sm text-[var(--cml-ink)]"
                  >
                    <div className="flex items-center gap-2.5 font-medium text-[var(--cml-ink)]">
                      <CheckmarkDraw size={24} color="var(--cml-accent)" />
                      <span>
                        {savedDestination === 'firestore'
                          ? 'Saved to pilot database (Firestore)'
                          : 'Saved locally for this preview'}
                      </span>
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-[var(--cml-muted)]">
                      Thank you, {noteName} ({noteRole} · {noteZone}, {noteRating}/5).{' '}
                      {savedDestination === 'firestore'
                        ? 'Your entry is now visible in the Campus Administrator dashboard.'
                        : 'Sign in with Google next time to store entries persistently in Firestore.'}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() => {
                          setNoteState('idle');
                          setSaveProgress(0);
                          setNoteName('');
                          setNoteMessage('');
                          setNameTouched(false);
                          setMsgTouched(false);
                        }}
                        className="cursor-pointer text-xs font-medium text-[var(--cml-accent)] underline"
                      >
                        Write another note
                      </button>
                      {savedDestination === 'firestore' && (
                        <button
                          type="button"
                          onClick={() => launchDashboard('admin', 'overview')}
                          className="cursor-pointer text-xs font-medium text-[var(--cml-ink)] underline"
                        >
                          View in Admin dashboard
                        </button>
                      )}
                    </div>
                  </motion.div>
                ) : (
                  <motion.form
                    key="note-form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={STATE_SNAP}
                    noValidate
                    onSubmit={(e) => void handleNoteSubmit(e)}
                    className="mt-5 space-y-3.5"
                  >
                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-xs text-[var(--cml-muted)]">Name</label>
                        {nameTouched && isNameValid && <CheckmarkDraw size={16} color="var(--cml-accent)" />}
                      </div>
                      <input
                        type="text"
                        maxLength={PILOT_FEEDBACK_LIMITS.authorNameMax}
                        value={noteName}
                        onBlur={() => setNameTouched(true)}
                        onChange={(e) => setNoteName(e.target.value)}
                        placeholder={user?.displayName || 'Your name'}
                        className={`w-full border bg-[var(--cml-bg)] px-3.5 py-2.5 text-sm text-[var(--cml-ink)] placeholder:text-[var(--cml-muted)]/60 outline-none transition-colors ${
                          nameTouched && !isNameValid
                            ? 'border-[#C85A48]'
                            : 'border-[var(--cml-line)] focus:border-[var(--cml-accent)]'
                        }`}
                      />
                      {nameTouched && !isNameValid && (
                        <p className="mt-1 text-[11px] text-[#C85A48]">
                          Please enter at least 2 characters.
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className="mb-1 block text-xs text-[var(--cml-muted)]">Role</span>
                        <select
                          value={noteRole}
                          onChange={(e) => setNoteRole(e.target.value as PilotFeedbackRole)}
                          className="w-full min-h-[44px] border border-[var(--cml-line)] bg-[var(--cml-bg)] px-3 py-2 text-sm text-[var(--cml-ink)] focus:border-[var(--cml-accent)] outline-none"
                        >
                          {PILOT_FEEDBACK_ROLES.map((r) => (
                            <option key={r} value={r} className="bg-[var(--cml-surface)] text-[var(--cml-ink)]">
                              {r}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-xs text-[var(--cml-muted)]">Campus zone</span>
                        <select
                          value={noteZone}
                          onChange={(e) => setNoteZone(e.target.value as ZoneType)}
                          className="w-full min-h-[44px] border border-[var(--cml-line)] bg-[var(--cml-bg)] px-3 py-2 text-sm text-[var(--cml-ink)] focus:border-[var(--cml-accent)] outline-none"
                        >
                          {ZONES.map((z) => (
                            <option key={z} value={z} className="bg-[var(--cml-surface)] text-[var(--cml-ink)]">
                              {z}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div>
                      <span className="mb-1.5 block text-xs text-[var(--cml-muted)]">
                        Pilot readiness / usefulness rating
                      </span>
                      <div className="grid grid-cols-5 gap-1.5" role="group" aria-label="Rating from 1 to 5">
                        {[1, 2, 3, 4, 5].map((star) => {
                          const active = star <= noteRating;
                          return (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setNoteRating(star)}
                              aria-label={`Rate ${star} out of 5`}
                              className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 border text-xs font-mono transition ${
                                active
                                  ? 'border-[var(--cml-gold)] bg-[var(--cml-gold)]/16 text-[var(--cml-gold)]'
                                  : 'border-[var(--cml-line)] bg-[var(--cml-bg)] text-[var(--cml-muted)] hover:border-[var(--cml-line-strong)]'
                              }`}
                            >
                              <Star className={`h-3.5 w-3.5 ${active ? 'fill-current' : ''}`} />
                              <span>{star}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-xs text-[var(--cml-muted)]">Feedback</label>
                        {msgTouched && isMsgValid && <CheckmarkDraw size={16} color="var(--cml-accent)" />}
                      </div>
                      <textarea
                        rows={3}
                        maxLength={PILOT_FEEDBACK_LIMITS.messageMax}
                        value={noteMessage}
                        onBlur={() => setMsgTouched(true)}
                        onChange={(e) => setNoteMessage(e.target.value)}
                        placeholder="Real campus observations, missing dishes, or pilot questions"
                        className={`w-full resize-none border bg-[var(--cml-bg)] px-3.5 py-2.5 text-sm text-[var(--cml-ink)] placeholder:text-[var(--cml-muted)]/60 outline-none transition-colors ${
                          msgTouched && !isMsgValid
                            ? 'border-[#C85A48]'
                            : 'border-[var(--cml-line)] focus:border-[var(--cml-accent)]'
                        }`}
                      />
                      {msgTouched && !isMsgValid && (
                        <p className="mt-1 text-[11px] text-[#C85A48]">
                          Please share at least 8 characters of feedback.
                        </p>
                      )}
                    </div>

                    <div className="pt-1 flex justify-center">
                      <ProgressMorphButton
                        type="submit"
                        state={noteState === 'saving' ? 'loading' : 'idle'}
                        progress={saveProgress}
                        idleLabel={
                          <span>{user ? 'Submit to pilot database' : 'Save preview note'}</span>
                        }
                        loadingLabel={user ? 'Saving to Firestore…' : 'Saving note…'}
                        className="w-full sm:w-auto bg-[var(--cml-ink)] px-5 text-[var(--cml-bg)] hover:bg-[var(--cml-accent)] hover:text-[#FAF8F3]"
                      />
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          <footer className="flex flex-col justify-between gap-6 pt-8 text-xs text-[var(--cml-muted)] sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-display text-base text-[var(--cml-ink)]">Campus Menu Lab</span>
              <span>·</span>
              <span>Independent DIT University pilot concept</span>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              {TOP_NAV.map((item) => (
                <button
                  key={item.chapter}
                  type="button"
                  onClick={() => navigateToChapter(item.chapter)}
                  className="cursor-pointer transition hover:text-[var(--cml-ink)]"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </footer>
        </motion.div>
      </section>

      {/* Interactive Explainer Voice Dock */}
      <NarrationDock />
    </div>
  );
}
