import React, { useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Compass,
  Download,
  FileSearch,
  FlaskConical,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { useLab } from '../../context/LabContext';
import { useSwiggyMcp } from '../../context/SwiggyMcpContext';
import { useEditorialTheme } from '../../context/ThemeContext';
import { SwiggyMcpPanel } from '../mcp/SwiggyMcpPanel';
import type { RoleId } from '../../types/cml';
import { StudentDashboard } from './StudentDashboard';
import { RestaurantDashboard } from './RestaurantDashboard';
import { SwiggyDashboard } from './SwiggyDashboard';
import { AdminDashboard } from './AdminDashboard';
import { IntelligenceHub } from './IntelligenceHub';
import {
  HoldToConfirmButton,
  OriginMenu,
  ProgressMorphButton,
} from '../ui/MotionPrimitives';

interface NavEntry {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ROLE_NAVS: Record<RoleId, NavEntry[]> = {
  student: [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'submit', label: 'Submit demand', icon: Plus },
    { id: 'feed', label: 'Demand feed', icon: Activity },
    { id: 'discovery', label: 'Discovery', icon: Search },
    { id: 'activity', label: 'My activity', icon: ClipboardList },
    { id: 'intelligence', label: 'Docs & analysis', icon: FileSearch },
  ],
  restaurant: [
    { id: 'opps', label: 'Opportunities', icon: Sparkles },
    { id: 'experiments', label: 'Experiments', icon: FlaskConical },
    { id: 'analytics', label: 'Demand analytics', icon: BarChart3 },
    { id: 'intelligence', label: 'Docs & analysis', icon: FileSearch },
  ],
  swiggy: [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'econ', label: 'Economics', icon: TrendingUp },
    { id: 'exps', label: 'Experiments & results', icon: Compass },
    { id: 'intelligence', label: 'Docs & analysis', icon: FileSearch },
  ],
  admin: [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'evidence', label: 'Evidence register', icon: ClipboardList },
    { id: 'pilot', label: 'Pilot scorecard', icon: BarChart3 },
    { id: 'status', label: 'Evidence status', icon: CheckCircle2 },
    { id: 'intelligence', label: 'Docs & analysis', icon: FileSearch },
  ],
};

const ROLE_LABELS: Record<RoleId, string> = {
  student: 'Student',
  restaurant: 'Restaurant partner',
  swiggy: 'Swiggy business',
  admin: 'Campus administrator',
};

const ROLE_DESC: Record<RoleId, string> = {
  student: 'Student experience · DIT University pilot',
  restaurant: 'Restaurant partner workspace · Demo merchant',
  swiggy: 'Swiggy business intelligence · Concept view',
  admin: 'Campus administrator · DIT University',
};

const PAGE_TITLES: Record<string, [string, string]> = {
  overview: ['Overview', 'Your workspace at a glance'],
  submit: ['Submit demand', 'Report what you wanted to eat and what was missing.'],
  feed: ['Demand feed', 'Aggregated clusters with interest voting.'],
  discovery: ['Discovery', 'Demo menu plus live (simulated) experiments.'],
  activity: ['My activity', 'Your submissions and votes in this workspace.'],
  opps: ['Opportunities', 'Scored, gap-checked demand clusters.'],
  experiments: ['Experiments', 'Build and track menu experiments (simulated).'],
  analytics: ['Demand analytics', 'Aggregate patterns around your service area.'],
  econ: ['Economics', 'Model the incremental opportunity (illustrative).'],
  exps: ['Experiments & results', 'Leaderboard across pilot experiments.'],
  evidence: ['Evidence register', 'Separate hypotheses from recorded evidence.'],
  pilot: ['Pilot scorecard', 'Measurement framework for the DIT pilot.'],
  status: ['Evidence status', 'What is proven, and what still needs proof.'],
  intelligence: ['Docs & analysis', 'Upload research files or run high-thinking demand analysis.'],
};

export function DashboardShell() {
  const {
    setView,
    role,
    page,
    switchRole,
    go,
    exportData,
    importData,
    resetDemo,
    user,
    cloudSyncing,
    signIn,
    signOut,
    syncCloud,
  } = useLab();
  const { theme, toggleTheme } = useEditorialTheme();
  const { status: mcpStatus } = useSwiggyMcp();
  const isLight = theme === 'light';

  const handleThemeToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    toggleTheme({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  };

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [dataMenuOpen, setDataMenuOpen] = useState(false);
  const [exportState, setExportState] = useState<'idle' | 'loading' | 'done'>('idle');
  const [exportProgress, setExportProgress] = useState(0);

  const navItems = ROLE_NAVS[role];
  const [title, subtitle] = PAGE_TITLES[page] || ['Overview', ''];

  const handleExport = () => {
    setExportState('loading');
    setExportProgress(0.32);
    window.setTimeout(() => setExportProgress(0.85), 160);
    window.setTimeout(() => {
      exportData();
      setExportProgress(1);
      setExportState('done');
      window.setTimeout(() => {
        setExportState('idle');
        setExportProgress(0);
      }, 1300);
    }, 360);
  };

  const handleImportChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void importData(file);
    }
    e.target.value = '';
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#11100E] text-[#EAE2D3] p-4 border-r border-[#EAE2D3]/12">
      <div className="flex items-center justify-between gap-2 px-2 pt-1 pb-4">
        <button
          type="button"
          onClick={() => setView('landing')}
          className="flex items-center gap-2.5 text-left cursor-pointer group"
        >
          <span className="font-display font-normal text-[18px] tracking-[-0.02em] text-[#EAE2D3] group-hover:text-[#D95F24] transition-colors whitespace-nowrap">
            Campus Menu Lab
          </span>
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 text-[#EAE2D3]/70 hover:text-[#EAE2D3] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => setView('landing')}
        className="flex items-center gap-1.5 px-2.5 py-1.5 mb-4 text-xs text-[#EAE2D3]/68 hover:text-[#D95F24] transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to landing page
      </button>

      {/* Experience Mode Switcher */}
      <div className="rounded-xl bg-[#1B1915] border border-[#F5F1E8]/14 p-3 mb-5">
        <label className="block font-mono text-[10px] uppercase tracking-[0.09em] text-[#D95F24] mb-1.5">
          Experience mode
        </label>
        <select
          aria-label="Experience mode"
          value={role}
          onChange={(e) => {
            switchRole(e.target.value as RoleId);
            setSidebarOpen(false);
          }}
          className="w-full bg-transparent text-[#EAE2D3] text-sm font-medium outline-none cursor-pointer"
        >
          <option value="student" className="text-[#11100E]">
            Student
          </option>
          <option value="restaurant" className="text-[#11100E]">
            Restaurant partner
          </option>
          <option value="swiggy" className="text-[#11100E]">
            Swiggy business
          </option>
          <option value="admin" className="text-[#11100E]">
            Campus administrator
          </option>
        </select>
      </div>

      {/* Navigation */}
      <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#EAE2D3]/52 px-2.5 mb-2">
        Workspace
      </div>
      <nav className="space-y-1 flex-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = page === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                go(item.id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#D95F24] text-[#F5F1E8] font-semibold'
                  : 'text-[#EAE2D3]/78 hover:bg-[#B84D1B] hover:text-[#EAE2D3]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Firebase Auth & Cloud Sync Panel */}
      <div className="mt-4 pt-4 border-t border-[#EAE2D3]/14 space-y-3">
        {user ? (
          <div className="rounded-xl bg-[#1B1915] border border-[#F5F1E8]/14 p-3">
            <div className="text-xs font-semibold text-[#EAE2D3] truncate">
              {user.displayName || 'Signed in'}
            </div>
            <div className="text-[11px] text-[#EAE2D3]/68 mt-0.5 truncate">
              Firestore cloud sync active
            </div>
            <div className="flex items-center gap-2 mt-2.5">
              <button
                type="button"
                onClick={() => void syncCloud()}
                disabled={cloudSyncing}
                className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#11100E] hover:bg-[#1B1915] text-[#EAE2D3] rounded-md cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3 h-3 ${cloudSyncing ? 'animate-spin' : ''}`} />
                Sync
              </button>
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#EAE2D3]/25 hover:border-[#EAE2D3]/60 text-[#EAE2D3]/85 rounded-md cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
                Out
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void signIn()}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#EAE2D3] text-[#11100E] text-xs font-semibold hover:bg-[#D95F24] hover:text-[#F5F1E8] transition-colors cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign in with Google to sync
          </button>
        )}

        <SwiggyMcpPanel compact />

        <div className="text-[11px] text-[#EAE2D3]/55 leading-relaxed px-1">
          {mcpStatus?.connected
            ? 'Demo data active alongside Live Swiggy MCP read-only discovery.'
            : 'Simulated demo data active. Connect Swiggy MCP above for live read-only menu discovery.'}
        </div>
      </div>
    </div>
  );

  return (
    <div className="cml-dashboard min-h-screen bg-[var(--cml-bg)] text-[var(--cml-ink)] flex transition-colors duration-300">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#0B0A09]/70 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Hidden JSON import input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleImportChange}
        className="hidden"
      />

      {/* Main Content */}
      <div className="flex-1 lg:ml-64 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-[var(--cml-header-bg)] backdrop-blur-md border-b border-[var(--cml-line)] transition-colors duration-300">
          <div className="max-w-[1400px] mx-auto px-3.5 sm:px-8 h-[60px] sm:h-[68px] flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open menu"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden inline-flex flex-col items-center justify-center gap-0.5 w-11 h-11 rounded-lg border border-[var(--cml-line)] bg-[var(--cml-surface)] text-[var(--cml-ink)] shrink-0 cursor-pointer"
              >
                <Menu className="w-4 h-4" />
                <span className="text-[8.5px] font-medium leading-none tracking-[0.02em]">Menu</span>
              </button>
              <div className="text-xs sm:text-sm text-[var(--cml-muted)] truncate">
                <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-[0.06em]">{ROLE_LABELS[role]}</span>
                <span className="hidden sm:inline mx-2 text-[var(--cml-line-strong)]">/</span>
                <span className="font-medium text-[var(--cml-ink)]">{title}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Dual Obsidian / Alabaster Theme Toggle */}
              <button
                type="button"
                onClick={handleThemeToggle}
                aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
                className="inline-flex min-h-[44px] min-w-[46px] flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 text-xs font-medium bg-[var(--cml-surface)] border border-[var(--cml-line)] rounded-lg text-[var(--cml-ink)] hover:border-[var(--cml-accent)] whitespace-nowrap cursor-pointer transition-colors"
              >
                {isLight ? (
                  <Moon className="w-3.5 h-3.5 text-[var(--cml-muted)]" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-[var(--cml-gold)]" />
                )}
                <span className="text-[9px] font-medium leading-none tracking-[0.02em]">
                  {isLight ? 'Dark' : 'Light'}
                </span>
              </button>

              <div className="w-[72px] sm:w-[96px]">
                <ProgressMorphButton
                  state={exportState}
                  progress={exportProgress}
                  onClick={handleExport}
                  idleLabel={
                    <span className="inline-flex flex-col items-center justify-center gap-0.5 py-0.5">
                      <Download className="w-3.5 h-3.5" />
                      <span className="text-[9px] font-medium leading-none tracking-[0.02em]">
                        Export
                      </span>
                    </span>
                  }
                  doneLabel="Saved"
                  loadingLabel="Exporting snapshot…"
                  barTrackClass="bg-[var(--cml-surface-elevated)]"
                  barFillClass="bg-[var(--cml-accent)]"
                  className="bg-[var(--cml-surface)] border border-[var(--cml-line)] rounded-lg text-[var(--cml-ink)] hover:border-[var(--cml-accent)]"
                />
              </div>

              <OriginMenu
                open={dataMenuOpen}
                onClose={() => setDataMenuOpen(false)}
                origin="top right"
                panelClassName="right-0 top-full mt-2 w-60 rounded-xl border border-[var(--cml-line)] bg-[var(--cml-surface)] p-2 shadow-xl"
                trigger={
                  <button
                    type="button"
                    onClick={() => setDataMenuOpen((v) => !v)}
                    aria-label="Open data menu"
                    className="inline-flex min-h-[44px] min-w-[46px] flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 text-xs font-medium bg-[var(--cml-surface)] border border-[var(--cml-line)] rounded-lg text-[var(--cml-ink)] hover:border-[var(--cml-accent)] whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[var(--cml-muted)]" />
                    <span className="text-[9px] font-medium leading-none tracking-[0.02em]">
                      Data
                    </span>
                  </button>
                }
              >
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setDataMenuOpen(false);
                      fileInputRef.current?.click();
                    }}
                    className="w-full inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[var(--cml-ink)] rounded-lg hover:bg-[var(--cml-surface-elevated)] cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[var(--cml-accent)]" />
                    Import JSON snapshot
                  </button>
                  <div className="pt-1 border-t border-[var(--cml-line)]">
                    <HoldToConfirmButton
                      onConfirm={() => {
                        resetDemo();
                        setDataMenuOpen(false);
                      }}
                      label="Hold to reset demo data"
                      holdingLabel="Keep holding to reset…"
                      confirmedLabel="Dataset reset"
                      holdMs={950}
                      className="w-full rounded-lg border-[var(--cml-danger-border)] bg-[var(--cml-danger-bg)] text-[var(--cml-danger-text)]"
                      fillClassName="bg-[#9E2D2A]/28"
                    />
                  </div>
                </div>
              </OriginMenu>
            </div>
          </div>
          {/* Mobile quick-tab bar so switching sections takes one thumb tap */}
          <nav
            aria-label="Dashboard sections"
            className="lg:hidden flex items-center gap-1.5 overflow-x-auto border-t border-[var(--cml-line)] px-3.5 py-2"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => go(item.id)}
                  className={`inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[var(--cml-accent)] text-[#FAF8F3]'
                      : 'border border-[var(--cml-line)] bg-[var(--cml-surface)] text-[var(--cml-muted)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </header>

        {/* Page Body */}
        <main className="max-w-[1400px] w-full mx-auto px-3.5 sm:px-8 py-5 sm:py-8 pb-[calc(1.75rem+env(safe-area-inset-bottom))] sm:pb-8 flex-1">
          <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-6 pb-4 sm:pb-5 border-b border-[var(--cml-line)]">
            <div>
              <h1 className="font-display font-light text-[26px] sm:text-4xl tracking-[-0.025em] text-[var(--cml-ink)]">
                {title}
              </h1>
              <p className="text-sm text-[var(--cml-muted)] mt-1">{subtitle}</p>
            </div>
            <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[var(--cml-muted)]">
              <strong className="text-[var(--cml-accent)] font-semibold">{ROLE_DESC[role]}</strong>
              <span className="mx-2 text-[var(--cml-line-strong)]">·</span>
              <span>Demo + live Firestore feedback</span>
            </div>
          </div>

          {page === 'intelligence' ? (
            <IntelligenceHub />
          ) : role === 'student' ? (
            <StudentDashboard />
          ) : role === 'restaurant' ? (
            <RestaurantDashboard />
          ) : role === 'swiggy' ? (
            <SwiggyDashboard />
          ) : (
            <AdminDashboard />
          )}
        </main>
      </div>

      {/* In-page reset confirmation modal (never window.confirm) */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#11100E]/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
        >
          <div className="bg-[var(--cml-surface)] border border-[var(--cml-line)] rounded-2xl p-6 max-w-md w-full shadow-xl">
            <h2
              id="reset-dialog-title"
              className="font-display font-normal text-xl text-[var(--cml-ink)]"
            >
              Reset demo dataset?
            </h2>
            <p className="text-sm text-[var(--cml-muted)] mt-2 leading-relaxed">
              This will reset local submissions, votes, experiments, and research records back to the original synthetic seed dataset in this browser.
            </p>
            <div className="flex items-center justify-end gap-2.5 mt-6">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2 text-sm font-medium bg-[var(--cml-surface-elevated)] border border-[var(--cml-line)] rounded-lg text-[var(--cml-ink)] hover:border-[var(--cml-accent)] cursor-pointer"
              >
                Cancel
              </button>
              <HoldToConfirmButton
                onConfirm={() => {
                  resetDemo();
                  setConfirmResetOpen(false);
                }}
                label="Hold to reset demo data"
                holdingLabel="Keep holding…"
                confirmedLabel="Reset complete"
                holdMs={950}
                className="rounded-lg bg-[#2A1716] text-[#F5E6DC]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
