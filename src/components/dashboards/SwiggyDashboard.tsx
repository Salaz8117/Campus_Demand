import { useMemo, useState } from 'react';
import { useLab } from '../../context/LabContext';
import { formatINR, gapFor } from '../../lib/domain';
import { BarChart, HonestyNotice, KpiCard, StatusText } from '../ui/Primitives';
import { SwiggyMcpPanel } from '../mcp/SwiggyMcpPanel';

export function SwiggyDashboard() {
  const { db, clusters, page, go } = useLab();

  // Economics calculator inputs
  const [restaurants, setRestaurants] = useState(5);
  const [ordersPerDay, setOrdersPerDay] = useState(20);
  const [aov, setAov] = useState(150);
  const [days, setDays] = useState(30);

  const simOrders = useMemo(
    () =>
      db.experiments.reduce((acc, e) => {
        const m = e.status === 'completed' ? e.metrics : e.live;
        return acc + (m ? m.orders : 0);
      }, 0),
    [db.experiments]
  );

  const uniqueDemoUsers = useMemo(
    () => new Set(db.submissions.map((s) => s.user)).size,
    [db.submissions]
  );

  const gapStats = useMemo<[string, number][]>(
    () => [
      ['Served in demo menu', clusters.filter((c) => gapFor(c, db.menu).status === 'served').length],
      ['Budget gap', clusters.filter((c) => gapFor(c, db.menu).status === 'price').length],
      ['No demo match', clusters.filter((c) => gapFor(c, db.menu).status === 'unmatched').length],
    ],
    [clusters, db.menu]
  );

  const monthlyGOV = Math.max(0, restaurants) * Math.max(0, ordersPerDay) * Math.max(0, aov) * Math.max(0, days);
  const estContribution = Math.round(monthlyGOV * 0.22);

  if (page === 'overview') {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-[#DDD4C2] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-xs font-semibold text-[#D95F24] mb-2">
              Swiggy Business Intelligence · Concept View
            </p>
            <h2 className="font-display font-normal text-2xl sm:text-3xl tracking-tight text-[#11100E]">
              Where is demand <span className="text-[#D95F24]">not converting?</span>
            </h2>
            <p className="mt-2.5 text-sm text-[#5E574C] leading-relaxed">
              Campus Menu Lab links structured student demand signals to merchant menu experiments so business teams can evaluate where to test new supply before scaling.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => go('econ')}
                className="px-4 py-2.5 text-sm font-semibold bg-[#D95F24] text-white rounded-lg hover:bg-[#11100E] transition-colors cursor-pointer"
              >
                Model the economics
              </button>
              <button
                type="button"
                onClick={() => go('exps')}
                className="px-4 py-2.5 text-sm font-semibold bg-white text-[#11100E] border border-[#DDD4C2] rounded-lg hover:bg-[#F5F1E8] transition-colors cursor-pointer"
              >
                Experiment results
              </button>
            </div>
          </div>
          <div className="hidden lg:block text-right shrink-0 pl-6 border-l border-[#EAE2D3]">
            <div className="font-mono text-4xl font-semibold text-[#11100E] tabular-nums">
              {simOrders}
            </div>
            <div className="text-xs text-[#5E574C] mt-1">Simulated orders</div>
            <div className="text-xs text-[#7A7265] mt-0.5">
              Across {db.experiments.length} experiments
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard label="Demand signals" value={db.submissions.length} hint="Synthetic + session records" />
          <KpiCard label="Unique demo users" value={uniqueDemoUsers} hint="Not verified unique students" />
          <KpiCard label="Qualified clusters" value={clusters.length} hint="Structured signal groups" />
          <KpiCard label="Simulated orders" value={simOrders} hint="Across demo experiments" />
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#DDD4C2] rounded-2xl p-6">
            <h3 className="font-display font-normal text-base text-[#11100E] mb-4">
              Demand-to-commerce funnel
            </h3>
            <div className="space-y-2.5">
              {[
                { label: 'Demand signals', val: db.submissions.length, bg: 'bg-[var(--cml-warm-bg)] border-[var(--cml-warm-border)] text-[var(--cml-accent)]' },
                { label: 'Qualified clusters', val: clusters.length, bg: 'bg-[var(--cml-surface-elevated)] border-[var(--cml-line)] text-[var(--cml-accent)]' },
                { label: 'Menu experiments', val: db.experiments.length, bg: 'bg-[var(--cml-surface-elevated)] border-[var(--cml-line)] text-[var(--cml-ink)]' },
                { label: 'Simulated paid orders', val: simOrders, bg: 'bg-[var(--cml-success-bg)] border-[var(--cml-success-border)] text-[var(--cml-status-accent)]' },
              ].map((step) => (
                <div
                  key={step.label}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium ${step.bg}`}
                >
                  <span>{step.label}</span>
                  <span className="font-mono font-semibold tabular-nums">{step.val}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-[#7A7265] mt-3 leading-relaxed">
              In a live integration, simulated orders would be replaced by verified Swiggy transactions. Stated demand, clicks, and paid orders remain separate events.
            </p>
          </div>

          <div className="bg-white border border-[#DDD4C2] rounded-2xl p-6">
            <h3 className="font-display font-normal text-base text-[#11100E] mb-4">
              Menu gap classification
            </h3>
            <BarChart data={gapStats} />
            <p className="text-xs text-[#7A7265] mt-4 leading-relaxed">
              Gap status is evaluated strictly against the synthetic demo menu subset, not the live marketplace. A gap here is a testable hypothesis.
            </p>
          </div>
        </div>

        <SwiggyMcpPanel showToolCatalog />

        <HonestyNotice>
          Simulated order counts and scenario projections remain strictly separate from Live Swiggy MCP discovery. Do not present demo figures as marketplace performance.
        </HonestyNotice>
      </div>
    );
  }

  if (page === 'econ') {
    return (
      <div className="grid lg:grid-cols-[1.2fr_1fr] gap-6">
        <div className="bg-white border border-[#DDD4C2] rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <h3 className="font-display font-normal text-base text-[#11100E]">
              Incremental opportunity model
            </h3>
            <StatusText text="Illustrative scenario" tone="orange" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                Restaurants
              </span>
              <input
                type="number"
                min={0}
                value={restaurants}
                onChange={(e) => setRestaurants(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DDD4C2] rounded-lg focus:border-[#D95F24] outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                Incr. orders / day
              </span>
              <input
                type="number"
                min={0}
                value={ordersPerDay}
                onChange={(e) => setOrdersPerDay(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DDD4C2] rounded-lg focus:border-[#D95F24] outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                Avg order value (₹)
              </span>
              <input
                type="number"
                min={0}
                value={aov}
                onChange={(e) => setAov(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DDD4C2] rounded-lg focus:border-[#D95F24] outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                Days
              </span>
              <input
                type="number"
                min={0}
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DDD4C2] rounded-lg focus:border-[#D95F24] outline-none"
              />
            </label>
          </div>

          <div className="mt-8 pt-6 border-t border-[#EAE2D3]">
            <p className="text-xs font-medium text-[#5E574C]">
              Estimated period incremental gross order value (GOV)
            </p>
            <div className="font-display font-normal text-4xl sm:text-5xl tracking-tight text-[#D95F24] tabular-nums mt-2">
              {formatINR(monthlyGOV)}
            </div>
            <p className="text-sm text-[#5E574C] mt-2 tabular-nums">
              Estimated incremental contribution (assumed 22% margin):{' '}
              <strong className="text-[#11100E]">{formatINR(estContribution)}</strong> / period
            </p>
          </div>

          <div className="mt-6">
            <HonestyNotice>
              This is a scenario model based on editable inputs, not a revenue forecast or validated Swiggy result. GOV is distinct from platform revenue, and cannibalised or switched orders must be netted out.
            </HonestyNotice>
          </div>
        </div>

        <div className="bg-white border border-[#DDD4C2] rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display font-normal text-base text-[#11100E] mb-4">
              What a credible model must answer
            </h3>
            <ul className="space-y-2.5 text-sm text-[#5E574C] list-disc pl-5">
              <li>Incremental versus switched orders (cannibalisation rate)</li>
              <li>Restaurant contribution margin on the new SKU</li>
              <li>Swiggy-applicable take rate and promotional cost per order</li>
              <li>Delivery and packaging cost by fulfilment mode</li>
              <li>Repeat purchase retention after the pilot window ends</li>
              <li>New-customer acquisition attribution for first-time buyers</li>
            </ul>
          </div>
          <div className="mt-6">
            <HonestyNotice tone="info">
              In a real pilot, each experiment window is matched against a baseline window before making expansion decisions.
            </HonestyNotice>
          </div>
        </div>
      </div>
    );
  }

  // Experiments leaderboard
  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#DDD4C2] rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <h3 className="font-display font-normal text-base text-[#11100E]">
            Experiment leaderboard
          </h3>
          <StatusText text="All results simulated" tone="orange" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DDD4C2] text-xs font-semibold text-[#5E574C]">
                <th className="py-2.5 pr-4">Experiment</th>
                <th className="py-2.5 pr-4">Restaurant</th>
                <th className="py-2.5 pr-4 text-right">Price</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4 text-right">Orders</th>
                <th className="py-2.5 pr-4 text-right">Conversion</th>
                <th className="py-2.5 pr-4 text-right">Repeat</th>
                <th className="py-2.5 text-right">Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE2D3] text-sm">
              {db.experiments.length ? (
                db.experiments.map((e) => {
                  const m = e.status === 'completed' ? e.metrics : e.live;
                  return (
                    <tr key={e.id} className="hover:bg-[#FAFAFB]">
                      <td className="py-3.5 pr-4">
                        <div className="font-semibold text-[#11100E]">{e.name}</div>
                        <div className="text-xs text-[#7A7265]">{e.target}</div>
                      </td>
                      <td className="py-3.5 pr-4 text-[#5E574C]">{e.restaurant}</td>
                      <td className="py-3.5 pr-4 text-right font-mono tabular-nums text-[#11100E]">
                        {formatINR(e.price)}
                      </td>
                      <td className="py-3.5 pr-4">
                        <StatusText
                          text={
                            e.status === 'completed'
                              ? 'Completed'
                              : `Day ${e.ageDays}/${e.days}`
                          }
                          tone={e.status === 'completed' ? 'green' : 'orange'}
                        />
                      </td>
                      <td className="py-3.5 pr-4 text-right font-mono tabular-nums text-[#11100E]">
                        {m ? m.orders : '—'}
                      </td>
                      <td className="py-3.5 pr-4 text-right font-mono tabular-nums text-[#11100E]">
                        {m && m.conversion != null ? `${m.conversion}%` : '—'}
                      </td>
                      <td className="py-3.5 pr-4 text-right font-mono tabular-nums text-[#11100E]">
                        {m && m.repeat != null ? `${m.repeat}%` : '—'}
                      </td>
                      <td className="py-3.5 text-right font-mono tabular-nums text-[#11100E]">
                        {m && m.rating ? m.rating : '—'}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-[#7A7265]">
                    No experiments recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <HonestyNotice>
        A strong experiment is not simply the one with the most votes — it is the one that generates profitable, repeatable orders. All figures above are simulated.
      </HonestyNotice>
    </div>
  );
}
