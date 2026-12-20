import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, ArrowDown, Menu, X } from 'lucide-react';
import { useLab } from '../context/LabContext';
import type { RoleId } from '../types/cml';

gsap.registerPlugin(ScrollTrigger);

const CampusNetworkScene = lazy(() =>
  import('./three/CampusNetworkScene').then((m) => ({
    default: m.CampusNetworkScene,
  }))
);

const SCROLL_STAGES = [
  {
    index: '01',
    title: 'Student Demand',
    desc: 'Individual cravings, budget ceilings, dietary needs, and hostel time windows enter as structured signals rather than invisible bounce rates.',
  },
  {
    index: '02',
    title: 'Demand Intelligence',
    desc: 'Dish-specific signals cluster by meal period, price band, and campus zone. Rule-based gap checks flag unmet needs against available menus.',
  },
  {
    index: '03',
    title: 'Restaurant Experiments',
    desc: 'Merchant partners review aggregated opportunity scores and launch time-boxed menu pilots without guessing inventory or pricing blindly.',
  },
  {
    index: '04',
    title: 'Order Validation',
    desc: 'Stated interest stays separate from actual revenue. Pilot outcomes evaluate conversion, repeat behaviour, and incremental contribution.',
  },
];

const STAKEHOLDERS: {
  role: RoleId;
  name: string;
  headline: string;
  desc: string;
  cta: string;
}[] = [
  {
    role: 'student',
    name: 'Students',
    headline: 'Make your food preferences count.',
    desc: 'Submit missing dishes, set your budget ceiling, browse active menu pilots, and vote on shared campus demand clusters.',
    cta: 'Open student view',
  },
  {
    role: 'restaurant',
    name: 'Restaurant Partners',
    headline: 'Discover what students actually want to buy.',
    desc: 'Inspect scored opportunities around your delivery radius, see menu gap classifications, and build simulated experiments.',
    cta: 'Open partner view',
  },
  {
    role: 'swiggy',
    name: 'Swiggy Business',
    headline: 'Turn demand signals into measurable opportunities.',
    desc: 'Track the demand-to-commerce funnel, compare experiment performance, and model incremental order economics safely.',
    cta: 'Open business view',
  },
  {
    role: 'admin',
    name: 'Campus Administrators',
    headline: 'Monitor pilot quality, research, and outcomes.',
    desc: 'Review aggregate zone trends, maintain an honest primary-research evidence register, and evaluate pilot readiness.',
    cta: 'Open admin view',
  },
];

export function LandingPage() {
  const { launchDashboard, db, clusters } = useLab();
  const scrollProgressRef = useRef<number>(0);
  const darkSectionRef = useRef<HTMLDivElement | null>(null);
  const [activeStage, setActiveStage] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const el = darkSectionRef.current;
    if (!el) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.35,
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
          const idx = Math.min(
            SCROLL_STAGES.length - 1,
            Math.floor(self.progress * SCROLL_STAGES.length)
          );
          setActiveStage(idx);
        },
      });
    }, el);

    return () => {
      ctx.revert();
    };
  }, []);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#14171D]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="fixed top-0 inset-x-0 z-40 h-16 bg-[#14171D]/95 border-b border-white/10">
        <div className="max-w-[1360px] mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display font-bold text-lg tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Campus Menu Lab
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#B8C0CC]">
            <button
              type="button"
              onClick={() => scrollToSection('problem')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Product
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              How it works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('stakeholders')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Stakeholders
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pilot')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Pilot
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => launchDashboard('student', 'overview')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#F36B24] rounded-lg hover:bg-[#DC5A17] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Launch App
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden inline-flex items-center justify-center w-10 h-10 text-white rounded-lg border border-white/15 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#14171D] border-b border-white/10 px-5 py-4 space-y-2">
            {[
              ['Product', 'problem'],
              ['How it works', 'how-it-works'],
              ['Features', 'features'],
              ['Stakeholders', 'stakeholders'],
              ['Pilot', 'pilot'],
            ].map(([label, id]) => (
              <button
                key={id}
                type="button"
                onClick={() => scrollToSection(id)}
                className="block w-full text-left py-2.5 text-sm font-medium text-[#D1D5DB] hover:text-white cursor-pointer"
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                launchDashboard('student', 'overview');
              }}
              className="w-full mt-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#F36B24] rounded-lg cursor-pointer"
            >
              Launch App
            </button>
          </div>
        )}
      </header>

      {/* DARK 3D SCROLL EXPERIENCE (Hero + Scroll-Driven Ecosystem Journey) */}
      <div id="top" ref={darkSectionRef} className="relative bg-[#14171D] text-white">
        {/* Sticky 3D Viewport */}
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          <Suspense
            fallback={
              <div className="w-full h-full bg-[#14171D] flex items-center justify-center">
                <span className="text-xs text-[#8A93A0]">Loading 3D intelligence network</span>
              </div>
            }
          >
            <CampusNetworkScene scrollProgressRef={scrollProgressRef} />
          </Suspense>

          {/* Subtle directional contrast scrim keeping right-side 3D unobstructed */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#14171D]/90 via-[#14171D]/45 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#14171D] to-transparent"
          />
        </div>

        {/* Scrolling Content Overlays on top of Sticky 3D Scene */}
        <div className="relative z-10 -mt-[100vh]">
          {/* HERO */}
          <section className="min-h-screen max-w-[1360px] mx-auto px-5 sm:px-8 pt-28 pb-16 flex flex-col justify-between">
            <div className="my-auto max-w-2xl">
              <p className="text-sm font-medium text-[#F59E6C] mb-4">
                DIT University Pilot Concept · Independent Prototype
              </p>
              <h1
                className="font-display font-bold tracking-tight text-white leading-[1.06]"
                style={{ fontSize: 'clamp(2.5rem, 5vw, 4.25rem)' }}
              >
                Turn Campus Cravings Into Real Opportunities.
              </h1>
              <p className="mt-6 text-base sm:text-lg text-[#C7CED8] leading-relaxed max-w-xl">
                A student-powered food intelligence platform connecting unmet campus demand with restaurant innovation and measurable business outcomes.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => launchDashboard('student', 'overview')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#F36B24] rounded-lg hover:bg-[#DC5A17] transition-colors cursor-pointer"
                >
                  Explore the Platform
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('how-it-works')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white border border-white/25 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                >
                  See How It Works
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-12 border-t border-white/10 text-xs text-[#9AA3B0]">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
                <span>{db.submissions.length} synthetic demand signals</span>
                <span aria-hidden="true">·</span>
                <span>{clusters.length} active clusters</span>
                <span aria-hidden="true">·</span>
                <span>{db.experiments.length} simulated experiments</span>
                <span aria-hidden="true">·</span>
                <span>4 interactive dashboards</span>
              </div>
              <button
                type="button"
                onClick={() => scrollToSection('scroll-story')}
                className="inline-flex items-center gap-1.5 text-[#D1D5DB] hover:text-white cursor-pointer"
              >
                Scroll to explore
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>

          {/* SCROLL-DRIVEN 3D STORY STAGES */}
          <div id="scroll-story" className="max-w-[1360px] mx-auto px-5 sm:px-8 pb-28">
            <div className="space-y-28 sm:space-y-44 py-12">
              {SCROLL_STAGES.map((stage, i) => {
                const isActive = activeStage === i;
                return (
                  <div
                    key={stage.index}
                    className={`max-w-lg rounded-2xl p-7 sm:p-8 border transition-colors duration-300 ${
                      isActive
                        ? 'bg-[#14171D]/92 border-[#F36B24]/60'
                        : 'bg-[#14171D]/78 border-white/10'
                    }`}
                  >
                    <p className="font-mono text-xs text-[#F59E6C] tabular-nums mb-2">
                      Stage {stage.index} of 04
                    </p>
                    <h2 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">
                      {stage.title}
                    </h2>
                    <p className="mt-3 text-sm sm:text-base text-[#C7CED8] leading-relaxed">
                      {stage.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* PROBLEM SECTION */}
      <section id="problem" className="max-w-[1360px] mx-auto px-5 sm:px-8 py-24">
        <div className="max-w-2xl mb-14">
          <p className="text-sm font-medium text-[#C24910] mb-3">The Problem</p>
          <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-[#14171D] leading-tight">
            Students know what they want. Existing menus don&apos;t always know.
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              num: '01',
              title: 'Unmet demand',
              body: 'Students struggle to find protein-rich, budget-friendly, Jain, or late-night meals inside their ₹80–₹150 target window — leading them to skip meals or leave the platform.',
            },
            {
              num: '02',
              title: 'Fragmented signals',
              body: 'Individual cravings are scattered across word of mouth, failed searches, and hostel chats. Restaurants rarely see consolidated dish-level demand by zone and meal period.',
            },
            {
              num: '03',
              title: 'Unvalidated opportunities',
              body: 'Adding a new menu SKU carries prep, sourcing, and packaging risk. Operators need structured evidence and low-cost pilot windows before committing permanently.',
            },
          ].map((item) => (
            <div
              key={item.num}
              className="bg-white border border-[#E5E7EB] rounded-2xl p-7 flex flex-col"
            >
              <span className="font-mono text-xs text-[#858D99] tabular-nums mb-5">
                {item.num}
              </span>
              <h3 className="font-display font-semibold text-xl text-[#14171D]">
                {item.title}
              </h3>
              <p className="mt-3 text-sm text-[#5E6673] leading-relaxed">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section
        id="how-it-works"
        className="border-y border-[#E5E7EB] bg-white py-24"
      >
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-14">
            <p className="text-sm font-medium text-[#C24910] mb-3">How It Works</p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-[#14171D]">
              From individual craving to measured menu pilot
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                step: '01. Capture Demand',
                desc: 'Students submit specific dishes, budgets, meal windows, dietary notes, and what they did instead.',
              },
              {
                step: '02. Discover Opportunities',
                desc: 'Signals cluster into dish-specific groups scored by interest, volume, intent, and demo menu gaps.',
              },
              {
                step: '03. Run Experiments',
                desc: 'Restaurant partners launch scoped menu experiments with target price points and fixed test windows.',
              },
              {
                step: '04. Measure Outcomes',
                desc: 'Business teams evaluate conversion, repeat orders, rating, and estimated contribution economics.',
              },
            ].map((s, idx) => (
              <div
                key={s.step}
                className="relative pt-6 border-t-2 border-[#E5E7EB]"
              >
                <div className="text-xs font-mono text-[#F36B24] mb-3 tabular-nums">
                  Step 0{idx + 1}
                </div>
                <h3 className="font-display font-semibold text-lg text-[#14171D]">
                  {s.step}
                </h3>
                <p className="mt-2 text-sm text-[#5E6673] leading-relaxed">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PLATFORM FEATURES (Asymmetric Bento Grid) */}
      <section id="features" className="max-w-[1360px] mx-auto px-5 sm:px-8 py-24">
        <div className="flex flex-wrap items-end justify-between gap-6 mb-14">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#C24910] mb-3">
              Platform Capabilities
            </p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-[#14171D]">
              One shared dataset across four operational lenses
            </h2>
          </div>
          <button
            type="button"
            onClick={() => launchDashboard('student', 'overview')}
            className="text-sm font-semibold text-[#C24910] hover:text-[#14171D] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            Open interactive workspace
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-white border border-[#E5E7EB] rounded-2xl p-8">
            <p className="text-xs font-medium text-[#5E6673] mb-2">
              Demand Clustering &amp; Scoring
            </p>
            <h3 className="font-display font-semibold text-2xl text-[#14171D]">
              Dish-Specific Demand Intelligence
            </h3>
            <p className="mt-3 text-sm text-[#5E6673] max-w-xl leading-relaxed">
              Normalises free-text dishes, groups submissions by meal period, cuisine, dietary preference, campus zone, and ₹50 budget band, then computes the transparent demand score D = 0.30V + 0.25R + 0.20W + 0.15G + 0.10F.
            </p>
            <div className="mt-6 pt-5 border-t border-[#EFEFF1] grid grid-cols-3 gap-4 text-xs">
              <div>
                <div className="font-mono font-semibold text-lg text-[#14171D] tabular-nums">
                  {db.submissions.length}
                </div>
                <div className="text-[#858D99]">Seed + session signals</div>
              </div>
              <div>
                <div className="font-mono font-semibold text-lg text-[#14171D] tabular-nums">
                  {clusters.length}
                </div>
                <div className="text-[#858D99]">Demand clusters</div>
              </div>
              <div>
                <div className="font-mono font-semibold text-lg text-[#14171D] tabular-nums">
                  {db.menu.length}
                </div>
                <div className="text-[#858D99]">Demo menu items</div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8">
            <p className="text-xs font-medium text-[#5E6673] mb-2">
              Supply Audit
            </p>
            <h3 className="font-display font-semibold text-xl text-[#14171D]">
              Menu Gap Detection
            </h3>
            <p className="mt-3 text-sm text-[#5E6673] leading-relaxed">
              Compares every demand cluster against the demo menu to classify whether items are served, priced outside student budget, or unmatched.
            </p>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8">
            <p className="text-xs font-medium text-[#5E6673] mb-2">
              Merchant Workflow
            </p>
            <h3 className="font-display font-semibold text-xl text-[#14171D]">
              Experiment Builder
            </h3>
            <p className="mt-3 text-sm text-[#5E6673] leading-relaxed">
              One-click prefill from any scored opportunity into a simulated menu experiment tracking order count, conversion, repeat rate, and rating.
            </p>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8">
            <p className="text-xs font-medium text-[#5E6673] mb-2">
              Scenario Planning
            </p>
            <h3 className="font-display font-semibold text-xl text-[#14171D]">
              Business Economics Model
            </h3>
            <p className="mt-3 text-sm text-[#5E6673] leading-relaxed">
              Interactive calculator for incremental orders, average order value, and estimated contribution — clearly separating assumptions from validated results.
            </p>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8">
            <p className="text-xs font-medium text-[#5E6673] mb-2">
              Evidence Integrity
            </p>
            <h3 className="font-display font-semibold text-xl text-[#14171D]">
              Pilot Evidence Tracker
            </h3>
            <p className="mt-3 text-sm text-[#5E6673] leading-relaxed">
              Dedicated register for manually entered student surveys, restaurant interviews, and field notes, plus uploaded document analysis.
            </p>
          </div>
        </div>
      </section>

      {/* STAKEHOLDERS */}
      <section
        id="stakeholders"
        className="border-t border-[#E5E7EB] bg-white py-24"
      >
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-14">
            <p className="text-sm font-medium text-[#C24910] mb-3">
              Four Role Dashboards
            </p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-[#14171D]">
              Switch perspectives instantly inside the live prototype
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STAKEHOLDERS.map((s) => (
              <div
                key={s.role}
                className="bg-[#F7F7F5] border border-[#E5E7EB] rounded-2xl p-6 flex flex-col justify-between"
              >
                <div>
                  <p className="text-xs font-semibold text-[#C24910] mb-2">
                    {s.name}
                  </p>
                  <h3 className="font-display font-semibold text-lg text-[#14171D] leading-snug">
                    {s.headline}
                  </h3>
                  <p className="mt-3 text-sm text-[#5E6673] leading-relaxed">
                    {s.desc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => launchDashboard(s.role)}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#14171D] hover:text-[#F36B24] transition-colors cursor-pointer"
                >
                  {s.cta}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PILOT & HONESTY SECTION */}
      <section id="pilot" className="max-w-[1360px] mx-auto px-5 sm:px-8 py-24">
        <div className="bg-[#14171D] text-white rounded-3xl p-8 sm:p-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-10">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#F59E6C] mb-3">
              DIT University Pilot Concept
            </p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight leading-tight">
              Build better campus food experiences through real demand.
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#B8C0CC] leading-relaxed">
              This working prototype demonstrates the complete demand-to-experiment loop using clearly labelled synthetic seed data, optional Google Sign-In cloud sync, and document analysis. No live Swiggy APIs, restaurant POS systems, or real student research are connected.
            </p>
          </div>
          <button
            type="button"
            onClick={() => launchDashboard('student', 'overview')}
            className="shrink-0 inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold text-white bg-[#F36B24] rounded-lg hover:bg-[#DC5A17] transition-colors cursor-pointer"
          >
            Launch Campus Menu Lab
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* QUIET FOOTER */}
      <footer className="border-t border-[#E5E7EB] bg-white">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5E6673]">
          <div>
            <span className="font-display font-semibold text-[#14171D]">
              Campus Menu Lab
            </span>
            <span className="mx-2 text-[#D1D5DB]">·</span>
            <span>Swiggy Food for Thought 2.0</span>
            <span className="mx-2 text-[#D1D5DB]">·</span>
            <span>DIT University Pilot Concept</span>
          </div>
          <div>
            Independent concept prototype. Not officially endorsed by or connected to Swiggy.
          </div>
        </div>
      </footer>
    </div>
  );
}
