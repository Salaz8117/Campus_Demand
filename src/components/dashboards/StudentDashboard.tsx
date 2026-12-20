import React, { useMemo, useState } from 'react';
import { useLab } from '../../context/LabContext';
import {
  CUISINES,
  DIETS,
  FIELD_LIMITS,
  formatINR,
  FULFILMENTS,
  MEALS,
  TIME_WINDOWS,
  ZONES,
} from '../../lib/domain';
import {
  ClusterRow,
  ExperimentCard,
  HonestyNotice,
  KpiCard,
  StatusText,
} from '../ui/Primitives';
import type {
  CuisineType,
  DietType,
  FulfilmentType,
  MealType,
  ZoneType,
} from '../../types/cml';

export function StudentDashboard() {
  const { db, clusters, page, go, submitDemand, toggleVote } = useLab();

  // Feed filters
  const [feedMeal, setFeedMeal] = useState<string>('All meals');
  const [feedCuisine, setFeedCuisine] = useState<string>('All cuisines');

  // Discovery filters
  const [discSearch, setDiscSearch] = useState<string>('');
  const [discMax, setDiscMax] = useState<number>(250);
  const [discMeal, setDiscMeal] = useState<string>('All');

  // Demand submission state
  const [food, setFood] = useState('');
  const [cuisine, setCuisine] = useState<CuisineType>('North Indian');
  const [diet, setDiet] = useState<DietType>('No preference');
  const [meal, setMeal] = useState<MealType>('Dinner');
  const [minBudget, setMinBudget] = useState<number>(100);
  const [maxBudget, setMaxBudget] = useState<number>(150);
  const [zone, setZone] = useState<ZoneType>('Hostel Zone A');
  const [time, setTime] = useState<string>('7 PM–9 PM');
  const [fulfil, setFulfil] = useState<FulfilmentType>('Delivery');
  const [willingness, setWillingness] = useState<number>(3);
  const [problem, setProblem] = useState('');
  const [didInstead, setDidInstead] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const mySubmissions = useMemo(
    () =>
      db.submissions.filter(
        (s) =>
          s.source === 'Current session' ||
          s.source === 'Cloud synced' ||
          s.user === 'You'
      ),
    [db.submissions]
  );

  const uniqueCuisines = useMemo(
    () => Array.from(new Set(db.submissions.map((s) => s.cuisine))),
    [db.submissions]
  );

  const filteredClusters = useMemo(() => {
    return clusters.filter((c) => {
      if (feedMeal !== 'All meals' && c.meal !== feedMeal) return false;
      if (feedCuisine !== 'All cuisines' && c.cuisine !== feedCuisine) return false;
      return true;
    });
  }, [clusters, feedMeal, feedCuisine]);

  const discoveryItems = useMemo(() => {
    const q = discSearch.trim().toLowerCase();
    const menuMatches = db.menu
      .filter(
        (m) =>
          `${m.dish} ${m.restaurant} ${m.cuisine}`.toLowerCase().includes(q) &&
          m.price <= (discMax || 99999) &&
          (discMeal === 'All' || m.meal === discMeal)
      )
      .map((m) => ({ type: 'menu' as const, item: m }));

    const expMatches = db.experiments
      .filter((e) => {
        const mealPart = e.target.split('·')[1]?.trim() || e.target;
        const mealOk = discMeal === 'All' || mealPart.includes(discMeal) || e.target.includes(discMeal);
        const searchOk = !q || `${e.name} ${e.restaurant} ${e.target}`.toLowerCase().includes(q);
        const priceOk = e.price <= (discMax || 99999);
        return mealOk && searchOk && priceOk;
      })
      .map((e) => ({ type: 'experiment' as const, item: e }));

    return [...menuMatches, ...expMatches];
  }, [db.menu, db.experiments, discSearch, discMax, discMeal]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const ok = await submitDemand({
      food,
      cuisine,
      diet,
      min: Number(minBudget),
      max: Number(maxBudget),
      meal,
      zone,
      time,
      fulfil,
      willingness: Number(willingness),
      problem,
      didInstead,
      anonymous,
    });
    setSubmitting(false);
    if (ok) {
      setFood('');
      setProblem('');
      setDidInstead('');
      setAnonymous(false);
    }
  };

  if (page === 'overview') {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-xs font-semibold text-[#C24910] mb-2">
              DIT University · Student Workspace
            </p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-[#14171D]">
              What are you <span className="text-[#F36B24]">craving today?</span>
            </h2>
            <p className="mt-2.5 text-sm text-[#5E6673] leading-relaxed">
              Submit what you wanted to eat, your budget ceiling, and meal window. Campus Menu Lab groups these signals, checks demo menu gaps, and surfaces opportunities to restaurant partners.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => go('submit')}
                className="px-4 py-2.5 text-sm font-semibold bg-[#F36B24] text-white rounded-lg hover:bg-[#DC5A17] transition-colors cursor-pointer"
              >
                Submit demand
              </button>
              <button
                type="button"
                onClick={() => go('feed')}
                className="px-4 py-2.5 text-sm font-semibold bg-white text-[#14171D] border border-[#E5E7EB] rounded-lg hover:bg-[#F7F7F5] transition-colors cursor-pointer"
              >
                Browse demand feed
              </button>
            </div>
          </div>
          <div className="hidden lg:block text-right shrink-0 pl-6 border-l border-[#EFEFF1]">
            <div className="font-mono text-4xl font-semibold text-[#14171D] tabular-nums">
              {clusters[0] ? clusters[0].interest : '—'}
            </div>
            <div className="text-xs text-[#5E6673] mt-1">Top cluster interest</div>
            <div className="text-xs text-[#858D99] mt-0.5 max-w-[180px] truncate">
              {clusters[0] ? clusters[0].food : 'No clusters yet'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Demand signals"
            value={db.submissions.length}
            hint="Synthetic seed + session"
          />
          <KpiCard
            label="Active clusters"
            value={clusters.length}
            hint="Meal, cuisine, budget, zone"
          />
          <KpiCard
            label="Top cluster interest"
            value={clusters[0] ? clusters[0].interest : '—'}
            hint="Sum of demo interest"
          />
          <KpiCard
            label="My submissions"
            value={mySubmissions.length}
            hint="Saved in this workspace"
          />
        </div>

        <div className="grid lg:grid-cols-[1.3fr_1fr] gap-6">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h3 className="font-display font-semibold text-base text-[#14171D]">
                Top demand clusters on campus
              </h3>
              <StatusText text="Vote to signal interest" tone="blue" />
            </div>
            <div>
              {clusters.slice(0, 4).map((c) => (
                <ClusterRow
                  key={c.key}
                  cluster={c}
                  menu={db.menu}
                  voted={db.userVotes.includes(c.key)}
                  onVote={(k) => void toggleVote(k)}
                />
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-semibold text-base text-[#14171D]">
                Menu experiments on campus
              </h3>
              <StatusText text="Simulated" tone="orange" />
            </div>
            {db.experiments.slice(0, 2).map((ex) => (
              <ExperimentCard key={ex.id} experiment={ex} />
            ))}
          </div>
        </div>

        <HonestyNotice>
          Privacy note: only aggregated, cluster-level signals are surfaced to restaurant dashboards. Individual submissions and votes are kept out of partner views.
        </HonestyNotice>
      </div>
    );
  }

  if (page === 'submit') {
    return (
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <h3 className="font-display font-semibold text-lg text-[#14171D]">
            Report a food demand
          </h3>
          <StatusText text="Takes ~45 seconds" tone="blue" />
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                Food / dish you wanted
              </span>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.foodMax}
                value={food}
                onChange={(e) => setFood(e.target.value)}
                placeholder="e.g. high-protein chicken rice bowl"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                Cuisine / category
              </span>
              <select
                value={cuisine}
                onChange={(e) => setCuisine(e.target.value as CuisineType)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
              >
                {CUISINES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                Dietary preference (optional)
              </span>
              <select
                value={diet}
                onChange={(e) => setDiet(e.target.value as DietType)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
              >
                {DIETS.map((d) => (
                  <option key={d} value={d}>
                    {d}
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
                onChange={(e) => setMeal(e.target.value as MealType)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
              >
                {MEALS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                Minimum budget (₹)
              </span>
              <input
                type="number"
                min={0}
                max={10000}
                required
                value={minBudget}
                onChange={(e) => setMinBudget(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                Maximum budget (₹)
              </span>
              <input
                type="number"
                min={1}
                max={10000}
                required
                value={maxBudget}
                onChange={(e) => setMaxBudget(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                Campus zone
              </span>
              <select
                value={zone}
                onChange={(e) => setZone(e.target.value as ZoneType)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
              >
                {ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                Preferred time window
              </span>
              <select
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
              >
                {TIME_WINDOWS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                Fulfilment preference
              </span>
              <select
                value={fulfil}
                onChange={(e) => setFulfil(e.target.value as FulfilmentType)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
              >
                {FULFILMENTS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                Likelihood to buy at this budget
              </span>
              <select
                value={willingness}
                onChange={(e) => setWillingness(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
              >
                <option value={1}>1 — Very unlikely</option>
                <option value={2}>2 — Unlikely</option>
                <option value={3}>3 — Not sure / maybe</option>
                <option value={4}>4 — Likely</option>
                <option value={5}>5 — Very likely</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
              What did you fail to find?
            </span>
            <textarea
              rows={3}
              maxLength={FIELD_LIMITS.problemMax}
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              placeholder="e.g. protein-rich meals above my budget; closest options cost ₹200+..."
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none resize-y"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
              What did you do instead?
            </span>
            <input
              type="text"
              maxLength={FIELD_LIMITS.didInsteadMax}
              value={didInstead}
              onChange={(e) => setDidInstead(e.target.value)}
              placeholder="Ordered elsewhere / local vendor / skipped meal..."
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
            />
          </label>

          <label className="flex items-center gap-2.5 text-sm text-[#4B5563] cursor-pointer">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={(e) => setAnonymous(e.target.checked)}
              className="w-4 h-4 accent-[#F36B24]"
            />
            Share anonymously in aggregated insights
          </label>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 text-sm font-semibold bg-[#F36B24] text-white rounded-lg hover:bg-[#DC5A17] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Recording...' : 'Record demand'}
            </button>
            <button
              type="button"
              onClick={() => {
                setFood('');
                setProblem('');
                setDidInstead('');
                setMinBudget(100);
                setMaxBudget(150);
              }}
              className="px-4 py-2.5 text-sm font-semibold bg-white border border-[#E5E7EB] text-[#14171D] rounded-lg hover:bg-[#F7F7F5] transition-colors cursor-pointer"
            >
              Clear form
            </button>
          </div>
        </form>

        <div className="mt-6">
          <HonestyNotice>
            Free-text submissions are tagged using demo-grade keyword extraction (no GPS permission is requested). Sign in with Google in the sidebar if you want your submissions synced to Firestore.
          </HonestyNotice>
        </div>
      </div>
    );
  }

  if (page === 'feed') {
    return (
      <div className="space-y-5">
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <h3 className="font-display font-semibold text-base text-[#14171D]">
              Aggregated demand feed
            </h3>
            <StatusText text="One demo vote per cluster per browser" tone="blue" />
          </div>

          <div className="flex flex-wrap gap-3 mb-4 pb-4 border-b border-[#EFEFF1]">
            <select
              aria-label="Filter by meal period"
              value={feedMeal}
              onChange={(e) => setFeedMeal(e.target.value)}
              className="px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] min-w-[170px]"
            >
              <option>All meals</option>
              {MEALS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>

            <select
              aria-label="Filter by cuisine"
              value={feedCuisine}
              onChange={(e) => setFeedCuisine(e.target.value)}
              className="px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] min-w-[170px]"
            >
              <option>All cuisines</option>
              {uniqueCuisines.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>

          {filteredClusters.length ? (
            <div>
              {filteredClusters.map((c) => (
                <ClusterRow
                  key={c.key}
                  cluster={c}
                  menu={db.menu}
                  voted={db.userVotes.includes(c.key)}
                  onVote={(k) => void toggleVote(k)}
                />
              ))}
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-[#858D99]">
              No demand clusters match these filters.
            </p>
          )}

          <p className="text-xs text-[#858D99] mt-4">
            {filteredClusters.length} cluster(s) shown, sorted by interest.
          </p>
        </div>

        <HonestyNotice>
          Seed interest counts are synthetic. Your vote is stored locally (and optionally synced to your signed-in Firestore workspace). A vote or stated willingness is not a purchase commitment.
        </HonestyNotice>
      </div>
    );
  }

  if (page === 'discovery') {
    return (
      <div className="space-y-5">
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <h3 className="font-display font-semibold text-base text-[#14171D]">
              Discovery — demo menu and active experiments
            </h3>
            <StatusText text="Synthetic menu subset" tone="orange" />
          </div>

          <div className="grid sm:grid-cols-3 gap-4 mb-6">
            <label className="block">
              <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                Search dish or restaurant
              </span>
              <input
                type="text"
                value={discSearch}
                onChange={(e) => setDiscSearch(e.target.value)}
                placeholder="paneer, noodles, idli..."
                className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                Max budget (₹)
              </span>
              <input
                type="number"
                value={discMax}
                onChange={(e) => setDiscMax(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
                Meal period
              </span>
              <select
                value={discMeal}
                onChange={(e) => setDiscMeal(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#14171D] focus:border-[#F36B24] outline-none"
              >
                <option value="All">All meals</option>
                {MEALS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {discoveryItems.length ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {discoveryItems.map((entry) => {
                if (entry.type === 'experiment') {
                  const e = entry.item;
                  return (
                    <div
                      key={`exp_${e.id}`}
                      className="border border-[#FCD5BE] bg-[#FFF7F1] rounded-xl p-5 flex flex-col justify-between"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#C24910] mb-1.5">
                          Menu experiment (simulated)
                        </p>
                        <h4 className="font-display font-semibold text-base text-[#14171D]">
                          {e.name}
                        </h4>
                        <p className="text-xs text-[#5E6673] mt-1">{e.restaurant}</p>
                        <p className="text-xs text-[#858D99] mt-2 leading-relaxed">
                          {e.target}. Demand-backed pilot item with simulated metrics.
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-4 mt-4 border-t border-[#FCDFC9]">
                        <span className="font-mono font-semibold text-base text-[#14171D] tabular-nums">
                          {formatINR(e.price)}
                        </span>
                        <StatusText
                          text={
                            e.status === 'completed'
                              ? 'Completed'
                              : `Day ${e.ageDays}/${e.days}`
                          }
                          tone={e.status === 'completed' ? 'green' : 'orange'}
                        />
                      </div>
                    </div>
                  );
                }

                const m = entry.item;
                return (
                  <div
                    key={`menu_${m.id}`}
                    className="border border-[#E5E7EB] bg-white rounded-xl p-5 flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-xs text-[#5E6673] mb-1.5">
                        {m.cuisine} · {m.meal}
                      </p>
                      <h4 className="font-display font-semibold text-base text-[#14171D]">
                        {m.dish}
                      </h4>
                      <p className="text-xs text-[#5E6673] mt-1">{m.restaurant}</p>
                      <p className="text-xs text-[#858D99] mt-2">
                        {m.diet} · {m.zone}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-4 mt-4 border-t border-[#EFEFF1]">
                      <span className="font-mono font-semibold text-base text-[#14171D] tabular-nums">
                        {formatINR(m.price)}
                      </span>
                      <StatusText
                        text={m.available ? 'Demo available' : 'Unavailable'}
                        tone={m.available ? 'green' : 'neutral'}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-[#858D99]">
              No demo matches found. This does not prove such an option is absent on Swiggy.
            </p>
          )}
        </div>

        <HonestyNotice>
          Menu items are fictional demonstration entries. No live Swiggy search, real-time pricing, or merchant availability API is connected.
        </HonestyNotice>
      </div>
    );
  }

  // Activity view
  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
        <h3 className="font-display font-semibold text-base text-[#14171D] mb-4">
          My demand submissions
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E7EB] text-xs font-semibold text-[#5E6673]">
                <th className="py-2.5 pr-4">Dish</th>
                <th className="py-2.5 pr-4">Meal</th>
                <th className="py-2.5 pr-4">Budget</th>
                <th className="py-2.5 pr-4">Did instead</th>
                <th className="py-2.5">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEFF1] text-sm">
              {mySubmissions.length ? (
                mySubmissions.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 pr-4 font-medium text-[#14171D]">
                      {s.food}
                    </td>
                    <td className="py-3 pr-4 text-[#5E6673]">{s.meal}</td>
                    <td className="py-3 pr-4 font-mono text-xs tabular-nums text-[#14171D]">
                      {formatINR(s.min)}–{formatINR(s.max)}
                    </td>
                    <td className="py-3 pr-4 text-[#5E6673]">
                      {s.didInstead || '—'}
                    </td>
                    <td className="py-3">
                      <StatusText
                        text={s.source === 'Cloud synced' ? 'Cloud synced' : 'Local session'}
                        tone={s.source === 'Cloud synced' ? 'green' : 'blue'}
                      />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-[#858D99]">
                    You have not submitted any demand signals yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-6 pt-5 border-t border-[#EFEFF1]">
          <h4 className="font-display font-semibold text-sm text-[#14171D] mb-2">
            My voted clusters ({db.userVotes.length})
          </h4>
          {db.userVotes.length ? (
            <ul className="space-y-1.5 text-sm text-[#5E6673]">
              {db.userVotes.map((k) => {
                const c = clusters.find((x) => x.key === k);
                if (!c) return null;
                return (
                  <li key={k}>
                    {c.food} · {c.cuisine} · {c.meal}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-xs text-[#858D99]">
              You have not voted on any cluster yet.
            </p>
          )}
        </div>
      </div>

      <HonestyNotice>
        These are demand records, not placed food orders. No checkout or payment occurs in this prototype.
      </HonestyNotice>
    </div>
  );
}
