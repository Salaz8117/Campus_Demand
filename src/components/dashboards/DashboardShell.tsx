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
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { useLab } from '../../context/LabContext';
import type { RoleId } from '../../types/cml';
import { StudentDashboard } from './StudentDashboard';
import { RestaurantDashboard } from './RestaurantDashboard';
import { SwiggyDashboard } from './SwiggyDashboard';
import { AdminDashboard } from './AdminDashboard';
import { IntelligenceHub } from './IntelligenceHub';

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

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const navItems = ROLE_NAVS[role];
  const [title, subtitle] = PAGE_TITLES[page] || ['Overview', ''];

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

        <div className="text-[11px] text-[#EAE2D3]/55 leading-relaxed px-1">
          Simulated demo data active. No live Swiggy, restaurant, or student systems are connected.
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F1E8] text-[#11100E] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#11100E]/60 backdrop-blur-xs"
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
        <header className="sticky top-0 z-20 bg-[#F5F1E8]/95 backdrop-blur-sm border-b border-[#DDD4C2]">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open menu"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#DDD4C2] bg-white text-[#11100E] shrink-0 cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="text-xs sm:text-sm text-[#5E574C] truncate">
                <span className="font-mono text-[11px] uppercase tracking-[0.06em]">{ROLE_LABELS[role]}</span>
                <span className="mx-2 text-[#DDD4C2]">/</span>
                <span className="font-medium text-[#11100E]">{title}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={exportData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#DDD4C2] rounded-lg text-[#11100E] hover:border-[#D95F24] whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Export</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#DDD4C2] rounded-lg text-[#11100E] hover:border-[#D95F24] whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Import</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#DDD4C2] rounded-lg text-[#5E574C] hover:text-[#11100E] hover:border-[#D95F24] whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="max-w-[1400px] w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 flex-1">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6 pb-5 border-b border-[#DDD4C2]">
            <div>
              <h1 className="font-display font-light text-3xl sm:text-4xl tracking-[-0.025em] text-[#11100E]">
                {title}
              </h1>
              <p className="text-sm text-[#5E574C] mt-1">{subtitle}</p>
            </div>
            <div className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#5E574C]">
              <strong className="text-[#D95F24] font-semibold">{ROLE_DESC[role]}</strong>
              <span className="mx-2 text-[#DDD4C2]">·</span>
              <span>Synthetic demo data</span>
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
          <div className="bg-white border border-[#DDD4C2] rounded-2xl p-6 max-w-md w-full shadow-xl">
            <h2
              id="reset-dialog-title"
              className="font-display font-normal text-xl text-[#11100E]"
            >
              Reset demo dataset?
            </h2>
            <p className="text-sm text-[#5E574C] mt-2 leading-relaxed">
              This will reset local submissions, votes, experiments, and research records back to the original synthetic seed dataset in this browser.
            </p>
            <div className="flex items-center justify-end gap-2.5 mt-6">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2 text-sm font-medium bg-white border border-[#DDD4C2] rounded-lg text-[#11100E] hover:bg-[#F5F1E8] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  resetDemo();
                  setConfirmResetOpen(false);
                }}
                className="px-4 py-2 text-sm font-semibold bg-[#9E2D2A] text-white rounded-lg hover:bg-[#7F2220] cursor-pointer"
              >
                Reset demo data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
