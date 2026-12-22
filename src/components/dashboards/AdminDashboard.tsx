import React, { useMemo, useState } from 'react';
import { LogIn, RefreshCw, Star, Trash2 } from 'lucide-react';
import { useLab } from '../../context/LabContext';
import { useSwiggyMcp } from '../../context/SwiggyMcpContext';
import {
  countBy,
  FIELD_LIMITS,
  matchCoverage,
  RESEARCH_METHODS,
} from '../../lib/domain';
import { BarChart, HonestyNotice, KpiCard, StatusText } from '../ui/Primitives';
import { CampusZoneHeatmap } from './CampusZoneHeatmap';
import type { ResearchMethod } from '../../types/cml';

const EVIDENCE_MATRIX: {
  component: string;
  status: string;
  tone: 'green' | 'orange' | 'red' | 'neutral';
}[] = [
  { component: 'Core concept + 4 user roles', status: 'Defined', tone: 'green' },
  { component: 'Live pilot feedback (Firestore)', status: 'Active & rule-hardened', tone: 'green' },
  { component: 'Student submission + demand clustering', status: 'Working in prototype (demo NLP)', tone: 'orange' },
  { component: 'Menu gap detection', status: 'Working against demo menu subset', tone: 'orange' },
  { component: 'Document analysis (Gemini Helium)', status: 'Active server-side endpoint', tone: 'green' },
  { component: 'Deep Research web agent', status: 'Disabled (paid API key declined)', tone: 'neutral' },
  { component: 'Live menu / Swiggy order data', status: 'Not connected', tone: 'red' },
  { component: 'Restaurant partnerships', status: 'Not validated', tone: 'red' },
  { component: 'Student demand (research-confirmed)', status: 'Not yet established', tone: 'red' },
  { component: 'Incremental order impact', status: 'Hypothesis', tone: 'red' },
  { component: 'Multi-campus scalability', status: 'Future', tone: 'neutral' },
];

export function AdminDashboard() {
  const {
    db,
    clusters,
    page,
    go,
    addResearch,
    user,
    isAdminUser,
    signIn,
    pilotFeedback,
    feedbackLoading,
    refreshPilotFeedback,
    removePilotFeedback,
  } = useLab();
  const { status: mcpStatus, tools: mcpTools } = useSwiggyMcp();

  const [method, setMethod] = useState<ResearchMethod>('Student interview');
  const [sample, setSample] = useState<number>(10);
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [finding, setFinding] = useState<string>('');
  const [limits, setLimits] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const totalSamples = useMemo(
    () => db.research.reduce((acc, r) => acc + (r.sample || 0), 0),
    [db.research]
  );

  const coverage = useMemo(
    () => matchCoverage(clusters, db.menu),
    [clusters, db.menu]
  );

  const handleSaveResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await addResearch({
      method,
      sample: Number(sample),
      date,
      finding: finding.trim(),
      limits: limits.trim(),
    });
    setSaving(false);
    setFinding('');
    setLimits('');
  };

  if (page === 'overview') {
    return (
      <div className="space-y-6">
        <div className="bg-[var(--cml-surface)] border border-[var(--cml-line)] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-xs font-semibold text-[var(--cml-status-blue)] mb-2">
              Campus Operations · DIT University
            </p>
            <h2 className="font-display font-normal text-2xl sm:text-3xl tracking-tight text-[var(--cml-ink)]">
              Your campus <span className="text-[var(--cml-accent)]">food pulse.</span>
            </h2>
            <p className="mt-2.5 text-sm text-[var(--cml-muted)] leading-relaxed">
              Monitor aggregated demand trends, inspect real DIT pilot feedback stored in Firestore, and evaluate pilot measurement quality without exposing individual student activity.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => go('evidence')}
                className="px-4 py-2.5 text-sm font-semibold bg-[var(--cml-accent)] text-[#FAF8F3] rounded-lg hover:bg-[var(--cml-accent-hover)] transition-colors cursor-pointer"
              >
                Open evidence register
              </button>
              <button
                type="button"
                onClick={() => go('status')}
                className="px-4 py-2.5 text-sm font-semibold bg-[var(--cml-surface-elevated)] text-[var(--cml-ink)] border border-[var(--cml-line)] rounded-lg hover:border-[var(--cml-accent)] transition-colors cursor-pointer"
              >
                Evidence status
              </button>
            </div>
          </div>
          <div className="hidden lg:block text-right shrink-0 pl-6 border-l border-[var(--cml-line)]">
            <div className="font-mono text-4xl font-semibold text-[var(--cml-ink)] tabular-nums">
              {coverage}%
            </div>
            <div className="text-xs text-[var(--cml-muted)] mt-1">Demo match coverage</div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard label="Demand records" value={db.submissions.length} hint="Demo records in workspace" />
          <KpiCard label="Real feedback" value={user ? pilotFeedback.length : '—'} hint="Live Firestore entries" />
          <KpiCard label="Research samples" value={totalSamples} hint="Manually entered evidence" />
          <KpiCard label="Match coverage" value={`${coverage}%`} hint="Against demo menu subset" />
        </div>

        <CampusZoneHeatmap
          actionLabel="Open evidence register"
          onSelectAction={() => go('evidence')}
        />

        {/* Real Pilot Feedback (Firestore) — strictly separated from synthetic demo data */}
        <section className="bg-[var(--cml-surface)] border border-[var(--cml-line)] rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display font-normal text-lg text-[var(--cml-ink)]">
                  Real pilot feedback
                </h3>
                <StatusText
                  text={user ? 'Live Firestore' : 'Sign in required'}
                  tone={user ? 'green' : 'blue'}
                />
              </div>
              <p className="text-xs text-[var(--cml-muted)] mt-1">
                {isAdminUser
                  ? 'Admin view: showing all verified submissions from the landing page feedback form.'
                  : 'Showing feedback entries saved by your signed-in account.'}
              </p>
            </div>
            {user && (
              <button
                type="button"
                onClick={() => void refreshPilotFeedback()}
                disabled={feedbackLoading}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--cml-line)] bg-[var(--cml-surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--cml-ink)] hover:border-[var(--cml-accent)] cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${feedbackLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            )}
          </div>

          {!user ? (
            <div className="rounded-xl border border-dashed border-[var(--cml-line-strong)] bg-[var(--cml-bg-alt)] p-6 text-center">
              <p className="text-sm text-[var(--cml-muted)] max-w-md mx-auto">
                Sign in with Google to view or moderate real pilot feedback submitted to Firestore. Demo charts above remain completely separate.
              </p>
              <button
                type="button"
                onClick={() => void signIn()}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--cml-accent)] px-4 py-2.5 text-sm font-semibold text-[#FAF8F3] hover:bg-[var(--cml-accent-hover)] transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Sign in with Google
              </button>
            </div>
          ) : pilotFeedback.length === 0 ? (
            <div className="rounded-xl border border-[var(--cml-line)] bg-[var(--cml-bg-alt)] p-6 text-center text-sm text-[var(--cml-muted)]">
              {feedbackLoading
                ? 'Loading live feedback from Firestore…'
                : 'No real pilot feedback saved yet. Submit an entry using the landing page feedback form to see it appear here.'}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3.5">
              {pilotFeedback.map((fb) => (
                <article
                  key={fb.id}
                  className="rounded-xl border border-[var(--cml-line)] bg-[var(--cml-bg-alt)] p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[var(--cml-ink)] truncate">
                          {fb.authorName}
                        </div>
                        <div className="font-mono text-[10.5px] text-[var(--cml-muted)] mt-0.5">
                          {fb.role} · {fb.zone}
                        </div>
                      </div>
                      <div className="inline-flex items-center gap-1 shrink-0 font-mono text-xs font-semibold text-[var(--cml-gold)]">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        <span>{fb.rating}/5</span>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-[var(--cml-ink-soft)] leading-relaxed whitespace-pre-wrap">
                      {fb.message}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--cml-line)] text-[11px] text-[var(--cml-muted)]">
                    <span>{fb.createdAtLabel}</span>
                    {(isAdminUser || fb.ownerId === user.uid) && (
                      <button
                        type="button"
                        onClick={() => void removePilotFeedback(fb.id)}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-[var(--cml-status-red)] hover:bg-[var(--cml-danger-bg)] cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-[var(--cml-surface)] border border-[var(--cml-line)] rounded-2xl p-6">
            <h3 className="font-display font-normal text-base text-[var(--cml-ink)] mb-4">
              Cuisine demand (demo)
            </h3>
            <BarChart data={countBy(db.submissions, 'cuisine')} />
          </div>
          <div className="bg-[var(--cml-surface)] border border-[var(--cml-line)] rounded-2xl p-6">
            <h3 className="font-display font-normal text-base text-[var(--cml-ink)] mb-4">
              Zone demand (demo)
            </h3>
            <BarChart data={countBy(db.submissions, 'zone')} />
          </div>
        </div>

        <HonestyNotice>
          Only aggregated cluster-level metrics are displayed for demo data. Real pilot feedback entries are stored separately in Firestore and omit email addresses to protect participant privacy.
        </HonestyNotice>
      </div>
    );
  }

  if (page === 'evidence') {
    return (
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-[var(--cml-surface)] border border-[var(--cml-line)] rounded-2xl p-6">
          <h3 className="font-display font-normal text-base text-[var(--cml-ink)] mb-5">
            Record primary research
          </h3>
          <form onSubmit={(e) => void handleSaveResearch(e)} className="space-y-4">
            <label className="block">
              <span className="block text-xs font-medium text-[var(--cml-muted)] mb-1.5">
                Method
              </span>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as ResearchMethod)}
                className="w-full px-3.5 py-2.5 text-sm border border-[var(--cml-line)] rounded-lg bg-[var(--cml-bg)] text-[var(--cml-ink)] focus:border-[var(--cml-accent)] outline-none"
              >
                {RESEARCH_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-4">
              <label className="block">
                <span className="block text-xs font-medium text-[var(--cml-muted)] mb-1.5">
                  Sample size
                </span>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  required
                  value={sample}
                  onChange={(e) => setSample(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[var(--cml-line)] rounded-lg bg-[var(--cml-bg)] text-[var(--cml-ink)] focus:border-[var(--cml-accent)] outline-none"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-[var(--cml-muted)] mb-1.5">
                  Evidence date
                </span>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[var(--cml-line)] rounded-lg bg-[var(--cml-bg)] text-[var(--cml-ink)] focus:border-[var(--cml-accent)] outline-none"
                />
              </label>
            </div>

            <label className="block">
              <span className="block text-xs font-medium text-[var(--cml-muted)] mb-1.5">
                Observation / finding
              </span>
              <textarea
                rows={3}
                required
                maxLength={FIELD_LIMITS.findingMax}
                value={finding}
                onChange={(e) => setFinding(e.target.value)}
                placeholder="Record what was actually observed."
                className="w-full px-3.5 py-2.5 text-sm border border-[var(--cml-line)] rounded-lg bg-[var(--cml-bg)] text-[var(--cml-ink)] placeholder:text-[var(--cml-muted)]/60 focus:border-[var(--cml-accent)] outline-none resize-y"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[var(--cml-muted)] mb-1.5">
                Limitations
              </span>
              <textarea
                rows={2}
                maxLength={FIELD_LIMITS.limitsMax}
                value={limits}
                onChange={(e) => setLimits(e.target.value)}
                placeholder="Sampling bias, missing hostel zones, small sample..."
                className="w-full px-3.5 py-2.5 text-sm border border-[var(--cml-line)] rounded-lg bg-[var(--cml-bg)] text-[var(--cml-ink)] placeholder:text-[var(--cml-muted)]/60 focus:border-[var(--cml-accent)] outline-none resize-y"
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-semibold bg-[var(--cml-accent)] text-[#FAF8F3] rounded-lg hover:bg-[var(--cml-accent-hover)] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save evidence record'}
            </button>
          </form>

          <div className="mt-5">
            <HonestyNotice>
              Evidence records are user-entered and labelled unverified to keep hypotheses strictly separated from real research.
            </HonestyNotice>
          </div>
        </div>

        <div className="bg-[var(--cml-surface)] border border-[var(--cml-line)] rounded-2xl p-6">
          <h3 className="font-display font-normal text-base text-[var(--cml-ink)] mb-4">
            Evidence register ({db.research.length})
          </h3>
          {db.research.length ? (
            <div className="divide-y divide-[var(--cml-line)]">
              {db.research.map((r) => (
                <div key={r.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="font-semibold text-sm text-[var(--cml-ink)]">
                      {r.method} · n={r.sample}
                    </div>
                    <StatusText text="Manually entered · unverified" tone="blue" />
                  </div>
                  <p className="text-xs text-[var(--cml-muted)] mt-1">{r.date}</p>
                  <p className="text-sm text-[var(--cml-ink-soft)] mt-2 leading-relaxed">{r.finding}</p>
                  <p className="text-xs text-[var(--cml-muted)] mt-1.5">
                    Limitations: {r.limits || 'Not specified'}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-12 text-center text-sm text-[var(--cml-muted)]">
              No research entered yet. Do not present synthetic seed data as validation.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (page === 'pilot') {
    return (
      <div className="space-y-6">
        <div className="bg-[var(--cml-surface)] border border-[var(--cml-line)] rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <h3 className="font-display font-normal text-base text-[var(--cml-ink)]">
              Pilot scorecard — measurement framework
            </h3>
            <StatusText text="Framework, not results" tone="blue" />
          </div>

          <div className="grid sm:grid-cols-3 gap-4 mb-6">
            <KpiCard label="Participation sample" value={totalSamples} hint="Sum of entered research" />
            <KpiCard label="Match coverage" value={`${coverage}%`} hint="Demo menu subset only" />
            <KpiCard label="Repeat engagement" value="Not measured" hint="Requires longitudinal pilot" />
          </div>

          <h4 className="font-display font-normal text-sm text-[var(--cml-ink)] mb-3">
            Recommended pilot measures
          </h4>
          <ul className="space-y-2 text-sm text-[var(--cml-muted)] list-disc pl-5">
            <li>Recruit participants across multiple campus zones, not a single hostel block.</li>
            <li>Interview 5–8 restaurant operators on kitchen capacity, food cost, and minimum viable daily volume.</li>
            <li>Track eligible recommendation views, clicks, and verified completed orders as separate events.</li>
            <li>Compare experiment windows against a baseline window before claiming incremental lift.</li>
            <li>Calibrate demand-score weights (0.30 / 0.25 / 0.20 / 0.15 / 0.10) with real pilot outcomes — current weights are proposed, not validated.</li>
          </ul>
        </div>
      </div>
    );
  }

  // Evidence Status
  return (
    <div className="space-y-5">
      <div className="bg-[var(--cml-surface)] border border-[var(--cml-line)] rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <h3 className="font-display font-normal text-base text-[var(--cml-ink)]">
            Evidence status — proven vs. unvalidated
          </h3>
          <StatusText text="Honesty layer" tone="blue" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--cml-line)] text-xs font-semibold text-[var(--cml-muted)]">
                <th className="py-2.5 pr-4">Component</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cml-line)] text-sm">
              {EVIDENCE_MATRIX.map((row) => {
                const isSwiggyRow = row.component === 'Live menu / Swiggy order data';
                const statusText =
                  isSwiggyRow && mcpStatus?.connected
                    ? `MCP connected · read-only (${mcpTools.filter((t) => t.readOnlyAllowed).length} tools); no order data`
                    : isSwiggyRow
                    ? 'MCP OAuth ready · awaiting sign-in / allowlist'
                    : row.status;
                const statusTone =
                  isSwiggyRow && mcpStatus?.connected ? 'orange' : row.tone;
                return (
                  <tr key={row.component}>
                    <td className="py-3 pr-4 text-[var(--cml-ink)] font-medium">
                      {row.component}
                    </td>
                    <td className="py-3">
                      <StatusText text={statusText} tone={statusTone} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <HonestyNotice tone="info">
        Judging note: this prototype demonstrates the end-to-end demand-to-experiment journey. Every simulated figure is explicitly labelled. Real pilot feedback submissions are persisted in Firestore separately from synthetic seed data.
      </HonestyNotice>
    </div>
  );
}
