import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, PlugZap } from 'lucide-react';
import { useLab } from '../../context/LabContext';
import { useSwiggyMcp } from '../../context/SwiggyMcpContext';
import {
  bandBudgets,
  countBy,
  FIELD_LIMITS,
  formatINR,
  gapFor,
  MEALS,
  scoreFor,
} from '../../lib/domain';
import {
  BarChart,
  ExperimentCard,
  HonestyNotice,
  ScoreBreakdown,
  StatusText,
} from '../ui/Primitives';
import { CampusZoneHeatmap } from './CampusZoneHeatmap';

export function RestaurantDashboard() {
  const {
    db,
    clusters,
    page,
    go,
    pendingExpKey,
    proposeExperiment,
    createExperiment,
    notify,
  } = useLab();
  const {
    status: mcpStatus,
    gapChecks,
    runGapCheck,
    connect: connectMcp,
    connecting: mcpConnecting,
  } = useSwiggyMcp();
  const [checkingKey, setCheckingKey] = useState<string | null>(null);
  const [expandedGapKey, setExpandedGapKey] = useState<string | null>(null);

  const restaurants = useMemo(
    () => Array.from(new Set(db.menu.map((m) => m.restaurant))),
    [db.menu]
  );

  const uniqueCuisines = useMemo(
    () => Array.from(new Set(db.submissions.map((s) => s.cuisine))),
    [db.submissions]
  );

  // Experiment creation form state
  const [name, setName] = useState('');
  const [restaurant, setRestaurant] = useState(restaurants[0] || 'Campus Bites (demo)');
  const [price, setPrice] = useState(139);
  const [days, setDays] = useState(14);
  const [cuisine, setCuisine] = useState<string>(uniqueCuisines[0] || 'North Indian');
  const [meal, setMeal] = useState<string>('Dinner');
  const [zone, setZone] = useState<string>('');
  const [launching, setLaunching] = useState(false);

  // Fix HTML prototype prefill bug cleanly via reactive state
  useEffect(() => {
    if (!pendingExpKey) return;
    const c = clusters.find((x) => x.key === pendingExpKey);
    if (!c) return;
    setName(`Campus ${c.cuisine} ${c.meal} Combo`);
    setPrice(Math.round((c.min + c.max) / 2));
    setCuisine(c.cuisine);
    setMeal(c.meal);
    setZone(c.zone);
  }, [pendingExpKey, clusters]);

  const scoredOpportunities = useMemo(
    () => clusters.filter((c) => scoreFor(c, db.menu).D >= 30),
    [clusters, db.menu]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLaunching(true);
    await createExperiment({
      name: name.trim() || `Campus ${cuisine} ${meal} Combo`,
      restaurant,
      price: Number(price),
      days: Number(days),
      cuisine,
      meal,
      zone: zone || undefined,
    });
    setLaunching(false);
    setName('');
    setZone('');
  };

  if (page === 'opps') {
    return (
      <div className="space-y-5">
        <div className="bg-white border border-[#DDD4C2] rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h3 className="font-display font-normal text-base text-[#11100E]">
              Demand opportunities around your service area
            </h3>
            <StatusText text="Rule-based scoring · demo" tone="orange" />
          </div>
          <p className="text-xs text-[#5E574C] leading-relaxed mb-6">
            Aggregated demo clusters scored with synthetic interest, browser-local votes, stated willingness, and the limited demo menu subset. Feasibility stays neutral until operators validate kitchen costs.
          </p>

          <div className="space-y-5">
            {scoredOpportunities.map((c) => {
              const g = gapFor(c, db.menu);
              const tone =
                g.status === 'served'
                  ? 'green'
                  : g.status === 'price'
                  ? 'orange'
                  : 'red';
              return (
                <div
                  key={c.key}
                  className="border border-[#DDD4C2] rounded-xl p-5 bg-[#FAFAFB]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h4 className="font-display font-normal text-base text-[#11100E]">
                        {c.food} · {c.cuisine} · {c.meal}
                        {c.diet !== 'No preference' ? ` · ${c.diet}` : ''}
                      </h4>
                      <p className="text-xs text-[#5E574C] mt-1 tabular-nums">
                        {c.count} signal(s) · interest {c.interest} ·{' '}
                        {formatINR(c.min)}–{formatINR(c.max)} · {c.time} · {c.zone}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {mcpStatus?.connected ? (
                        <button
                          type="button"
                          disabled={checkingKey === c.key}
                          onClick={() => {
                            setCheckingKey(c.key);
                            void runGapCheck(c.key, {
                              query: c.food,
                              minPrice: c.min,
                              maxPrice: c.max,
                              zone: c.zone,
                            })
                              .then(() => {
                                setExpandedGapKey(c.key);
                                notify(`Live Swiggy supply checked for "${c.food}".`, 'success');
                              })
                              .catch((err) => {
                                notify(
                                  err instanceof Error ? err.message : 'Live supply check failed.',
                                  'error'
                                );
                              })
                              .finally(() => setCheckingKey(null));
                          }}
                          className="inline-flex min-h-[38px] items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[var(--cml-line)] bg-[var(--cml-surface)] text-[var(--cml-ink)] rounded-lg hover:border-[var(--cml-accent)] cursor-pointer disabled:opacity-60"
                        >
                          {checkingKey === c.key ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <PlugZap className="w-3.5 h-3.5 text-[var(--cml-accent)]" />
                          )}
                          Check live Swiggy
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={mcpConnecting}
                          onClick={() => void connectMcp()}
                          className="inline-flex min-h-[38px] items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[var(--cml-line)] bg-[var(--cml-surface)] text-[var(--cml-muted)] rounded-lg hover:border-[var(--cml-accent)] hover:text-[var(--cml-ink)] cursor-pointer disabled:opacity-60"
                        >
                          <PlugZap className="w-3.5 h-3.5" />
                          Connect Swiggy MCP
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => proposeExperiment(c.key)}
                        className="min-h-[38px] px-4 py-2 text-xs font-semibold bg-[#D95F24] text-white rounded-lg hover:bg-[#11100E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Build experiment
                      </button>
                    </div>
                  </div>

                  <ScoreBreakdown cluster={c} menu={db.menu} />

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-4 text-xs">
                    <StatusText text={g.label} tone={tone} />
                    {g.matches.length > 0 && (
                      <>
                        <span className="text-[#DDD4C2]">·</span>
                        <span className="text-[#5E574C]">
                          Closest:{' '}
                          {g.matches
                            .slice(0, 2)
                            .map((m) => `${m.dish} (${formatINR(m.price)})`)
                            .join(', ')}
                        </span>
                      </>
                    )}
                  </div>

                  {gapChecks[c.key] && (
                    <div className="mt-3 rounded-xl border border-[var(--cml-line)] bg-[var(--cml-surface)] p-3.5 text-xs space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusText
                            text={
                              gapChecks[c.key].summaryStatus === 'matched_in_budget'
                                ? `Live Swiggy MCP: ${gapChecks[c.key].priceStats.inBudgetCount} in budget`
                                : gapChecks[c.key].summaryStatus === 'price_gap_observed'
                                ? 'Live Swiggy MCP: price gap observed'
                                : 'Live Swiggy MCP: raw snapshot'
                            }
                            tone={
                              gapChecks[c.key].summaryStatus === 'matched_in_budget'
                                ? 'green'
                                : gapChecks[c.key].summaryStatus === 'price_gap_observed'
                                ? 'orange'
                                : 'blue'
                            }
                          />
                          {gapChecks[c.key].priceStats.observedMin !== null && (
                            <span className="font-mono text-[11px] text-[var(--cml-muted)]">
                              Observed {formatINR(gapChecks[c.key].priceStats.observedMin!)}–
                              {formatINR(
                                gapChecks[c.key].priceStats.observedMax ??
                                  gapChecks[c.key].priceStats.observedMin!
                              )}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedGapKey((prev) => (prev === c.key ? null : c.key))
                          }
                          className="text-[11px] font-medium text-[var(--cml-accent)] underline cursor-pointer"
                        >
                          {expandedGapKey === c.key ? 'Hide output' : 'View output'}
                        </button>
                      </div>
                      {expandedGapKey === c.key && (
                        <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-[var(--cml-line)] bg-[var(--cml-bg-alt)] p-2.5 font-mono text-[10.5px] text-[var(--cml-ink)]">
                          {gapChecks[c.key].excerpt}
                        </pre>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (page === 'experiments') {
    return (
      <div className="space-y-6">
        <div className="grid lg:grid-cols-[1.05fr_1fr] gap-6">
          <div className="bg-white border border-[#DDD4C2] rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <h3 className="font-display font-normal text-base text-[#11100E]">
                Create a menu experiment
              </h3>
              <StatusText text="Simulated launch" tone="orange" />
            </div>

            <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block sm:col-span-2">
                  <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                    Experiment name
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.expNameMax}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Campus North Indian Dinner Combo"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] focus:border-[#D95F24] outline-none"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                    Restaurant partner
                  </span>
                  <select
                    value={restaurant}
                    onChange={(e) => setRestaurant(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] focus:border-[#D95F24] outline-none"
                  >
                    {restaurants.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                    Target price (₹)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    required
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] focus:border-[#D95F24] outline-none"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                    Test window (days)
                  </span>
                  <input
                    type="number"
                    min={3}
                    max={365}
                    required
                    value={days}
                    onChange={(e) => setDays(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] focus:border-[#D95F24] outline-none"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                    Target cuisine
                  </span>
                  <select
                    value={cuisine}
                    onChange={(e) => setCuisine(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] focus:border-[#D95F24] outline-none"
                  >
                    {uniqueCuisines.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                    Meal period
                  </span>
                  <select
                    value={meal}
                    onChange={(e) => setMeal(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] focus:border-[#D95F24] outline-none"
                  >
                    {MEALS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {zone && (
                <p className="text-xs text-[#1e4d6b]">
                  Pre-filled from opportunity zone: {zone}
                </p>
              )}

              <button
                type="submit"
                disabled={launching}
                className="w-full sm:w-auto px-5 py-2.5 text-sm font-semibold bg-[#D95F24] text-white rounded-lg hover:bg-[#11100E] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {launching ? 'Launching...' : 'Launch simulated experiment'}
              </button>
            </form>

            <div className="mt-5">
              <HonestyNotice>
                Launching records a simulated experiment with projected metrics derived from the cluster demand score. Nothing is published to Swiggy.
              </HonestyNotice>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-normal text-base text-[#11100E]">
                Your experiments ({db.experiments.length})
              </h3>
              <StatusText text="All results simulated" tone="orange" />
            </div>
            {db.experiments.map((ex) => (
              <ExperimentCard key={ex.id} experiment={ex} />
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#DDD4C2] rounded-2xl p-6">
          <h3 className="font-display font-normal text-base text-[#11100E] mb-3">
            How to read these numbers
          </h3>
          <ul className="space-y-2 text-sm text-[#5E574C] list-disc pl-5">
            <li>
              <strong className="text-[#11100E]">Orders</strong> are simulated order counts for the test window, not Swiggy transactions.
            </li>
            <li>
              <strong className="text-[#11100E]">Conversion</strong> equals simulated order volume divided by simulated discovery exposure.
            </li>
            <li>
              <strong className="text-[#11100E]">Repeat purchases</strong> only populate once the experiment window completes.
            </li>
            <li>
              <strong className="text-[#11100E]">Contribution/order</strong> assumes a 22% contribution margin — replace with actual ingredient and packaging costs before operational decisions.
            </li>
          </ul>
        </div>
      </div>
    );
  }

  // Analytics view
  return (
    <div className="space-y-6">
      <CampusZoneHeatmap
        actionLabel="Review zone opportunities"
        onSelectAction={() => go('opps')}
      />

      <div className="bg-[var(--cml-surface)] border border-[var(--cml-line)] rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <h3 className="font-display font-normal text-base text-[var(--cml-ink)]">
            Demand analytics around your area
          </h3>
          <StatusText text="Aggregate only" tone="blue" />
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <div>
            <h4 className="font-display font-normal text-sm text-[var(--cml-ink)] mb-4">
              Cuisine demand
            </h4>
            <BarChart data={countBy(db.submissions, 'cuisine')} />
          </div>
          <div>
            <h4 className="font-display font-normal text-sm text-[var(--cml-ink)] mb-4">
              Meal period
            </h4>
            <BarChart data={countBy(db.submissions, 'meal')} />
          </div>
          <div>
            <h4 className="font-display font-normal text-sm text-[var(--cml-ink)] mb-4">
              Budget bands
            </h4>
            <BarChart data={bandBudgets(db.submissions)} />
          </div>
          <div>
            <h4 className="font-display font-normal text-sm text-[var(--cml-ink)] mb-4">
              Campus zones
            </h4>
            <BarChart data={countBy(db.submissions, 'zone')} />
          </div>
        </div>
      </div>

      <HonestyNotice>
        No live sales, competitor coverage, or incremental-order data is connected. Demand signals are not purchase guarantees.
      </HonestyNotice>
    </div>
  );
}
