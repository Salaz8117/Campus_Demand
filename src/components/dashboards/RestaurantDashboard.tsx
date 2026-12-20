import React, { useEffect, useMemo, useState } from 'react';
import { useLab } from '../../context/LabContext';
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

export function RestaurantDashboard() {
  const {
    db,
    clusters,
    page,
    pendingExpKey,
    proposeExperiment,
    createExperiment,
  } = useLab();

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
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h3 className="font-display font-semibold text-base text-[#14171D]">
              Demand opportunities around your service area
            </h3>
            <StatusText text="Rule-based scoring · demo" tone="orange" />
          </div>
          <p className="text-xs text-[#5E6673] leading-relaxed mb-6">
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
                  className="border border-[#E5E7EB] rounded-xl p-5 bg-[#FAFAFB]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h4 className="font-display font-semibold text-base text-[#14171D]">
                        {c.food} · {c.cuisine} · {c.meal}
                        {c.diet !== 'No preference' ? ` · ${c.diet}` : ''}
                      </h4>
                      <p className="text-xs text-[#5E6673] mt-1 tabular-nums">
                        {c.count} signal(s) · interest {c.interest} ·{' '}
                        {formatINR(c.min)}–{formatINR(c.max)} · {c.time} · {c.zone}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => proposeExperiment(c.key)}
                      className="px-4 py-2 text-xs font-semibold bg-[#F36B24] text-white rounded-lg hover:bg-[#DC5A17] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Build experiment
                    </button>
                  </div>

                  <ScoreBreakdown cluster={c} menu={db.menu} />

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-4 text-xs">
                    <StatusText text={g.label} tone={tone} />
                    {g.matches.length > 0 && (
                      <>
                        <span className="text-[#D1D5DB]">·</span>
                        <span className="text-[#5E6673]">
                          Closest:{' '}
                          {g.matches
                            .slice(0, 2)
                            .map((m) => `${m.dish} (${formatINR(m.price)})`)
                            .join(', ')}
                        </span>
                      </>
                    )}
                  </div>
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
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <h3 className="font-display font-semibold text-base text-[#14171D]">
                Create a menu experiment
              </h3>
              <StatusText text="Simulated launch" tone="orange" />
            </div>

            <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block sm:col-span-2">
                  <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                    Experiment name
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.expNameMax}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Campus North Indian Dinner Combo"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                    Restaurant partner
                  </span>
                  <select
                    value={restaurant}
                    onChange={(e) => setRestaurant(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
                  >
                    {restaurants.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                    Target price (₹)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    required
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                    Test window (days)
                  </span>
                  <input
                    type="number"
                    min={3}
                    max={365}
                    required
                    value={days}
                    onChange={(e) => setDays(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                    Target cuisine
                  </span>
                  <select
                    value={cuisine}
                    onChange={(e) => setCuisine(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
                  >
                    {uniqueCuisines.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                    Meal period
                  </span>
                  <select
                    value={meal}
                    onChange={(e) => setMeal(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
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
                <p className="text-xs text-[#2C5BA8]">
                  Pre-filled from opportunity zone: {zone}
                </p>
              )}

              <button
                type="submit"
                disabled={launching}
                className="w-full sm:w-auto px-5 py-2.5 text-sm font-semibold bg-[#F36B24] text-white rounded-lg hover:bg-[#DC5A17] disabled:opacity-60 transition-colors cursor-pointer"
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
              <h3 className="font-display font-semibold text-base text-[#14171D]">
                Your experiments ({db.experiments.length})
              </h3>
              <StatusText text="All results simulated" tone="orange" />
            </div>
            {db.experiments.map((ex) => (
              <ExperimentCard key={ex.id} experiment={ex} />
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
          <h3 className="font-display font-semibold text-base text-[#14171D] mb-3">
            How to read these numbers
          </h3>
          <ul className="space-y-2 text-sm text-[#5E6673] list-disc pl-5">
            <li>
              <strong className="text-[#14171D]">Orders</strong> are simulated order counts for the test window, not Swiggy transactions.
            </li>
            <li>
              <strong className="text-[#14171D]">Conversion</strong> equals simulated order volume divided by simulated discovery exposure.
            </li>
            <li>
              <strong className="text-[#14171D]">Repeat purchases</strong> only populate once the experiment window completes.
            </li>
            <li>
              <strong className="text-[#14171D]">Contribution/order</strong> assumes a 22% contribution margin — replace with actual ingredient and packaging costs before operational decisions.
            </li>
          </ul>
        </div>
      </div>
    );
  }

  // Analytics view
  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <h3 className="font-display font-semibold text-base text-[#14171D]">
            Demand analytics around your area
          </h3>
          <StatusText text="Aggregate only" tone="blue" />
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <div>
            <h4 className="font-display font-semibold text-sm text-[#14171D] mb-4">
              Cuisine demand
            </h4>
            <BarChart data={countBy(db.submissions, 'cuisine')} />
          </div>
          <div>
            <h4 className="font-display font-semibold text-sm text-[#14171D] mb-4">
              Meal period
            </h4>
            <BarChart data={countBy(db.submissions, 'meal')} />
          </div>
          <div>
            <h4 className="font-display font-semibold text-sm text-[#14171D] mb-4">
              Budget bands
            </h4>
            <BarChart data={bandBudgets(db.submissions)} />
          </div>
          <div>
            <h4 className="font-display font-semibold text-sm text-[#14171D] mb-4">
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
