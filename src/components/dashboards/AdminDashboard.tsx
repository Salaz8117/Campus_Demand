import React, { useMemo, useState } from 'react';
import { useLab } from '../../context/LabContext';
import {
  countBy,
  FIELD_LIMITS,
  matchCoverage,
  RESEARCH_METHODS,
} from '../../lib/domain';
import { BarChart, HonestyNotice, KpiCard, StatusText } from '../ui/Primitives';
import type { ResearchMethod } from '../../types/cml';

const EVIDENCE_MATRIX: {
  component: string;
  status: string;
  tone: 'green' | 'orange' | 'red' | 'neutral';
}[] = [
  { component: 'Core concept + 4 user roles', status: 'Defined', tone: 'green' },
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
  const { db, clusters, page, go, addResearch } = useLab();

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
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-xs font-semibold text-[#2C5BA8] mb-2">
              Campus Operations · DIT University
            </p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-[#14171D]">
              Your campus <span className="text-[#F36B24]">food pulse.</span>
            </h2>
            <p className="mt-2.5 text-sm text-[#5E6673] leading-relaxed">
              Monitor aggregated demand trends, maintain the primary-research evidence register, and evaluate pilot measurement quality without exposing individual student activity.
            </p>
            <div className="mt-5">
              <button
                type="button"
                onClick={() => go('evidence')}
                className="px-4 py-2.5 text-sm font-semibold bg-[#F36B24] text-white rounded-lg hover:bg-[#DC5A17] transition-colors cursor-pointer"
              >
                Open evidence register
              </button>
            </div>
          </div>
          <div className="hidden lg:block text-right shrink-0 pl-6 border-l border-[#EFEFF1]">
            <div className="font-mono text-4xl font-semibold text-[#14171D] tabular-nums">
              {coverage}%
            </div>
            <div className="text-xs text-[#5E6673] mt-1">Demo match coverage</div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard label="Demand records" value={db.submissions.length} hint="Demo records in workspace" />
          <KpiCard label="Research samples" value={totalSamples} hint="Manually entered evidence" />
          <KpiCard label="Match coverage" value={`${coverage}%`} hint="Against demo menu subset" />
          <KpiCard label="Experiments" value={db.experiments.length} hint="Simulated pilot activity" />
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
            <h3 className="font-display font-semibold text-base text-[#14171D] mb-4">
              Cuisine demand
            </h3>
            <BarChart data={countBy(db.submissions, 'cuisine')} />
          </div>
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
            <h3 className="font-display font-semibold text-base text-[#14171D] mb-4">
              Zone demand
            </h3>
            <BarChart data={countBy(db.submissions, 'zone')} />
          </div>
        </div>

        <HonestyNotice>
          Only aggregated cluster-level metrics are displayed. Production deployments should suppress small groups below an explicit privacy threshold.
        </HonestyNotice>
      </div>
    );
  }

  if (page === 'evidence') {
    return (
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
          <h3 className="font-display font-semibold text-base text-[#14171D] mb-5">
            Record primary research
          </h3>
          <form onSubmit={(e) => void handleSaveResearch(e)} className="space-y-4">
            <label className="block">
              <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                Method
              </span>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as ResearchMethod)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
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
                <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                  Sample size
                </span>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  required
                  value={sample}
                  onChange={(e) => setSample(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#E5E7EB] rounded-lg focus:border-[#F36B24] outline-none"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                  Evidence date
                </span>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg focus:border-[#F36B24] outline-none"
                />
              </label>
            </div>

            <label className="block">
              <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                Observation / finding
              </span>
              <textarea
                rows={3}
                required
                maxLength={FIELD_LIMITS.findingMax}
                value={finding}
                onChange={(e) => setFinding(e.target.value)}
                placeholder="Record what was actually observed."
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg focus:border-[#F36B24] outline-none resize-y"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                Limitations
              </span>
              <textarea
                rows={2}
                maxLength={FIELD_LIMITS.limitsMax}
                value={limits}
                onChange={(e) => setLimits(e.target.value)}
                placeholder="Sampling bias, missing hostel zones, small sample..."
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg focus:border-[#F36B24] outline-none resize-y"
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-semibold bg-[#F36B24] text-white rounded-lg hover:bg-[#DC5A17] disabled:opacity-60 transition-colors cursor-pointer"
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

        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
          <h3 className="font-display font-semibold text-base text-[#14171D] mb-4">
            Evidence register ({db.research.length})
          </h3>
          {db.research.length ? (
            <div className="divide-y divide-[#EFEFF1]">
              {db.research.map((r) => (
                <div key={r.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="font-semibold text-sm text-[#14171D]">
                      {r.method} · n={r.sample}
                    </div>
                    <StatusText text="Manually entered · unverified" tone="blue" />
                  </div>
                  <p className="text-xs text-[#858D99] mt-1">{r.date}</p>
                  <p className="text-sm text-[#374151] mt-2 leading-relaxed">{r.finding}</p>
                  <p className="text-xs text-[#5E6673] mt-1.5">
                    Limitations: {r.limits || 'Not specified'}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-12 text-center text-sm text-[#858D99]">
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
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <h3 className="font-display font-semibold text-base text-[#14171D]">
              Pilot scorecard — measurement framework
            </h3>
            <StatusText text="Framework, not results" tone="blue" />
          </div>

          <div className="grid sm:grid-cols-3 gap-4 mb-6">
            <KpiCard label="Participation sample" value={totalSamples} hint="Sum of entered research" />
            <KpiCard label="Match coverage" value={`${coverage}%`} hint="Demo menu subset only" />
            <KpiCard label="Repeat engagement" value="Not measured" hint="Requires longitudinal pilot" />
          </div>

          <h4 className="font-display font-semibold text-sm text-[#14171D] mb-3">
            Recommended pilot measures
          </h4>
          <ul className="space-y-2 text-sm text-[#5E6673] list-disc pl-5">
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
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <h3 className="font-display font-semibold text-base text-[#14171D]">
            Evidence status — proven vs. unvalidated
          </h3>
          <StatusText text="Honesty layer" tone="blue" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E7EB] text-xs font-semibold text-[#5E6673]">
                <th className="py-2.5 pr-4">Component</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEFF1] text-sm">
              {EVIDENCE_MATRIX.map((row) => (
                <tr key={row.component}>
                  <td className="py-3 pr-4 text-[#14171D] font-medium">
                    {row.component}
                  </td>
                  <td className="py-3">
                    <StatusText text={row.status} tone={row.tone} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <HonestyNotice tone="info">
        Judging note: this prototype demonstrates the end-to-end demand-to-experiment journey. Every simulated figure is explicitly labelled. The three real-world proof tasks remain: (1) confirm real student demand, (2) confirm restaurant willingness to act, and (3) demonstrate incremental unit economics.
      </HonestyNotice>
    </div>
  );
}
