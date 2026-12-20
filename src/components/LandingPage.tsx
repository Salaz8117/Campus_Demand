import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, Headphones, Menu, X } from 'lucide-react';
import { HERO_MEDIA, type ChapterId } from '../data/storyContent';
import { useLab } from '../context/LabContext';
import { useNarration } from '../context/NarrationContext';
import { HeroTrayScene } from './three/HeroTrayScene';
import {
  HorizontalJourney,
  type HorizontalJourneyHandle,
} from './story/HorizontalJourney';
import { NarrationDock } from './narration/NarrationDock';

const TOP_NAV: { label: string; chapter: ChapterId }[] = [
  { label: 'Problem', chapter: 'problem' },
  { label: 'Concept', chapter: 'concept' },
  { label: 'Product', chapter: 'product' },
  { label: 'Technology', chapter: 'architecture' },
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
  const { launchDashboard, notify } = useLab();
  const {
    activeChapterId,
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

  // Closing collaboration note form state
  const [noteName, setNoteName] = useState('');
  const [noteEmail, setNoteEmail] = useState('');
  const [noteMessage, setNoteMessage] = useState('');
  const [noteSent, setNoteSent] = useState(false);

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

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteName.trim() || !noteEmail.trim() || !noteEmail.includes('@')) {
      notify('Please enter your name and a valid email address.', 'error');
      return;
    }
    setNoteSent(true);
    notify('Note saved locally for this demo session (no email server connected).', 'success');
  };

  return (
    <div id="top" className="min-h-screen bg-[#11100E] text-[#F5F1E8]">
      {/* ================================================= 3-ZONE TOP BAR */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-200 ${
          scrolled
            ? 'border-b border-[#F5F1E8]/12 bg-[#11100E]/96'
            : 'bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-6 md:px-10">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => navigateToChapter('hero')}
            className="cursor-pointer font-display text-lg font-medium tracking-[-0.02em] text-[#F5F1E8] whitespace-nowrap shrink-0"
          >
            Campus Menu Lab
          </button>

          {/* Zone 2: 5 concise single-line links */}
          <nav className="hidden items-center gap-7 md:flex" aria-label="Story chapters">
            {TOP_NAV.map((item) => {
              const active = activeChapterId === item.chapter;
              return (
                <button
                  key={item.chapter}
                  type="button"
                  onClick={() => navigateToChapter(item.chapter)}
                  className={`nav-link cursor-pointer text-[13px] font-medium whitespace-nowrap shrink-0 transition ${
                    active ? 'text-[#D95F24]' : 'text-[#EAE2D3]/82 hover:text-[#F5F1E8]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => launchDashboard('student')}
              className="hidden cursor-pointer bg-[#D95F24] px-4 py-2 text-xs font-medium text-[#F5F1E8] whitespace-nowrap transition hover:bg-[#B84D1B] md:inline-flex"
            >
              Open Lab
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-[#F5F1E8]/22 text-[#F5F1E8] md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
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

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#F5F1E8]/12 bg-[#11100E] px-6 py-4 md:hidden">
            <div className="flex flex-col gap-1">
              {TOP_NAV.map((item) => (
                <button
                  key={item.chapter}
                  type="button"
                  onClick={() => navigateToChapter(item.chapter)}
                  className="cursor-pointer border-b border-[#F5F1E8]/10 py-3 text-left text-sm text-[#F5F1E8]"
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
                className="mt-3 cursor-pointer bg-[#D95F24] px-4 py-2.5 text-center text-sm font-medium text-[#F5F1E8]"
              >
                Open Campus Menu Lab
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Subtle right-edge chapter jump rail for single-page navigation */}
      <nav
        aria-label="Jump to chapter"
        className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-2.5 xl:flex"
      >
        {CHAPTER_RAIL.map((item) => {
          const active = activeChapterId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateToChapter(item.id)}
              title={`${item.code} · ${item.label}`}
              className="group flex cursor-pointer items-center gap-2.5"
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
                    : 'h-2 w-2 border-[#F5F1E8]/45 bg-[#11100E]/60 group-hover:border-[#D95F24]'
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* ================================================= CINEMATIC 3D HERO */}
      <section className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[#11100E] pt-24 pb-24 lg:pt-20">
        {/* Atmospheric editorial food photography backdrop with measured scrim */}
        <img
          src={HERO_MEDIA}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-32"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#11100E] via-[#11100E]/82 to-[#11100E]/48"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#11100E] via-transparent to-[#11100E]/68"
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto my-auto grid w-full max-w-[1360px] grid-cols-1 items-center gap-10 px-6 md:px-10 lg:grid-cols-12 lg:gap-8">
          {/* Editorial Copy Left */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="mb-5 text-xs font-medium tracking-[0.04em] text-[#D95F24]">
              DIT University Pilot Concept · Interactive Product Documentary
            </div>

            <h1 className="font-display text-[40px] font-normal leading-[1.03] tracking-[-0.025em] text-[#F5F1E8] sm:text-[54px] lg:text-[64px]">
              Campus Food Deserves <em className="italic">Better Thinking.</em>
            </h1>

            <p className="mt-6 max-w-[520px] text-[15.5px] leading-[1.65] text-[#C9C1B4] sm:text-[17px]">
              Meet Campus Menu Lab — exploring a smarter way to understand, improve and experience campus food.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigateToChapter('problem')}
                className="inline-flex cursor-pointer items-center gap-2.5 bg-[#D95F24] px-6 py-3 text-sm font-medium text-[#F5F1E8] whitespace-nowrap transition hover:bg-[#B84D1B]"
              >
                <span>Explore the Experience</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => navigateToChapter('gap')}
                className="inline-flex cursor-pointer items-center gap-2 border border-[#F5F1E8]/28 bg-transparent px-5 py-3 text-sm font-medium text-[#F5F1E8] whitespace-nowrap transition hover:border-[#F5F1E8]"
              >
                <span>Discover the Problem</span>
              </button>
            </div>

            {/* Quiet Audio Narration Launch Control */}
            <div className="mt-7 flex flex-wrap items-center gap-4 text-xs text-[#C9C1B4]">
              <button
                type="button"
                onClick={() =>
                  isPlaying && activeChapterId === 'hero'
                    ? togglePlayPause()
                    : playChapter('hero', 0)
                }
                className="inline-flex cursor-pointer items-center gap-2 border-b border-[#F5F1E8]/30 pb-1 font-medium text-[#F5F1E8] transition hover:border-[#D95F24] hover:text-[#D95F24]"
              >
                <Headphones className="h-3.5 w-3.5 text-[#D95F24]" />
                <span>
                  {isPlaying && activeChapterId === 'hero'
                    ? 'Pause opening narration'
                    : 'Listen to the opening narration'}
                </span>
              </button>
              <span className="text-[#A89F92]">User-triggered voice guide · Never autoplays</span>
            </div>
          </motion.div>

          {/* 3D Floating Dining Tray Right */}
          <div className="relative h-[340px] w-full sm:h-[440px] lg:col-span-6 lg:h-[540px]">
            <HeroTrayScene paused={heroPaused} />
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="relative z-10 mx-auto mt-4 flex w-full max-w-[1360px] items-center justify-between px-6 md:px-10">
          <button
            type="button"
            onClick={() => navigateToChapter('problem')}
            className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#C9C1B4] transition hover:text-[#F5F1E8]"
          >
            <ArrowDown className="h-3.5 w-3.5 text-[#D95F24]" />
            <span>Scroll down to explore all 7 chapters</span>
          </button>
          <span className="hidden font-mono text-[10.5px] uppercase tracking-[0.09em] text-[#A89F92] sm:inline">
            Synthetic demo data · Honest pilot prototype
          </span>
        </div>
      </section>

      {/* ================================================= 7-CHAPTER HORIZONTAL JOURNEY */}
      <HorizontalJourney ref={journeyRef} onChapterChange={handleChapterChange} />

      {/* ================================================= CLOSING & FOOTER */}
      <section
        id="contact"
        className="border-t border-[#F5F1E8]/12 bg-[#11100E] px-6 py-24 pb-32 text-[#F5F1E8] md:px-10"
      >
        <div className="mx-auto max-w-[1260px]">
          <div className="grid grid-cols-1 gap-12 border-b border-[#F5F1E8]/12 pb-16 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#D95F24]">
                Closing Note
              </div>
              <h2 className="mt-4 max-w-[680px] font-display text-[36px] font-normal leading-[1.06] tracking-[-0.025em] text-[#F5F1E8] sm:text-[50px]">
                Rethinking the campus food experience, <em className="italic">one idea at a time.</em>
              </h2>
              <p className="mt-5 max-w-[540px] text-[15px] leading-[1.65] text-[#C9C1B4]">
                Campus Menu Lab is an independent concept prototype designed around DIT University. All seed submissions, menu items, and experiment numbers remain synthetic demonstration data until real field research and pilot partnerships take place.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => launchDashboard('student')}
                  className="inline-flex cursor-pointer items-center gap-2 bg-[#D95F24] px-6 py-3 text-sm font-medium text-[#F5F1E8] transition hover:bg-[#B84D1B]"
                >
                  <span>Explore Campus Menu Lab</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => launchDashboard('admin', 'intelligence')}
                  className="cursor-pointer border border-[#F5F1E8]/24 px-5 py-3 text-sm font-medium text-[#F5F1E8] transition hover:border-[#F5F1E8]"
                >
                  Open Docs & Analysis
                </button>
              </div>
            </div>

            {/* Collaboration / Feedback Form */}
            <div className="border border-[#F5F1E8]/14 bg-[#191714] p-7 lg:col-span-5">
              <h3 className="font-display text-2xl font-normal text-[#F5F1E8]">
                Share feedback or pilot interest
              </h3>
              <p className="mt-1.5 text-xs text-[#C9C1B4]">
                Leave a local session note for this prototype preview (no external email service is wired).
              </p>

              {noteSent ? (
                <div className="mt-6 border border-[#D95F24]/40 bg-[#D95F24]/10 p-4 text-sm text-[#F5F1E8]">
                  Thank you, {noteName}. Your feedback note has been recorded in this session preview.
                  <button
                    type="button"
                    onClick={() => {
                      setNoteSent(false);
                      setNoteName('');
                      setNoteEmail('');
                      setNoteMessage('');
                    }}
                    className="mt-3 block cursor-pointer text-xs font-medium text-[#D95F24] underline"
                  >
                    Write another note
                  </button>
                </div>
              ) : (
                <form onSubmit={handleNoteSubmit} className="mt-5 space-y-3.5">
                  <div>
                    <label className="mb-1 block text-xs text-[#C9C1B4]">Name</label>
                    <input
                      type="text"
                      value={noteName}
                      onChange={(e) => setNoteName(e.target.value)}
                      placeholder="Your name"
                      className="w-full border border-[#F5F1E8]/18 bg-[#11100E] px-3.5 py-2.5 text-sm text-[#F5F1E8] placeholder:text-[#7A7265] focus:border-[#D95F24] outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[#C9C1B4]">Email</label>
                    <input
                      type="email"
                      value={noteEmail}
                      onChange={(e) => setNoteEmail(e.target.value)}
                      placeholder="you@campus.edu"
                      className="w-full border border-[#F5F1E8]/18 bg-[#11100E] px-3.5 py-2.5 text-sm text-[#F5F1E8] placeholder:text-[#7A7265] focus:border-[#D95F24] outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[#C9C1B4]">Note</label>
                    <textarea
                      rows={3}
                      value={noteMessage}
                      onChange={(e) => setNoteMessage(e.target.value)}
                      placeholder="Questions, campus observations, or kitchen feedback"
                      className="w-full resize-none border border-[#F5F1E8]/18 bg-[#11100E] px-3.5 py-2.5 text-sm text-[#F5F1E8] placeholder:text-[#7A7265] focus:border-[#D95F24] outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full cursor-pointer bg-[#F5F1E8] px-4 py-2.5 text-xs font-semibold text-[#11100E] transition hover:bg-[#D95F24] hover:text-[#F5F1E8]"
                  >
                    Save note
                  </button>
                </form>
              )}
            </div>
          </div>

          <footer className="flex flex-col justify-between gap-6 pt-8 text-xs text-[#A89F92] sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-display text-base text-[#F5F1E8]">Campus Menu Lab</span>
              <span>·</span>
              <span>Independent DIT University pilot concept</span>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              {TOP_NAV.map((item) => (
                <button
                  key={item.chapter}
                  type="button"
                  onClick={() => navigateToChapter(item.chapter)}
                  className="cursor-pointer transition hover:text-[#F5F1E8]"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </footer>
        </div>
      </section>

      {/* Interactive Explainer Voice Dock */}
      <NarrationDock />
    </div>
  );
}
