import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, Reorder } from 'framer-motion';
import { Clock, GripVertical, Loader2, Minus, PlugZap, Plus, Search, X } from 'lucide-react';
import { useLab } from '../../context/LabContext';
import { useSwiggyMcp, type SwiggyGapCheckResult } from '../../context/SwiggyMcpContext';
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
import { fuzzyScore } from '../../lib/fuzzy';
import {
  AddressAutocomplete,
  CheckmarkDraw,
  NumberOdometer,
  SwipeActionRow,
  type CampusAddressPreset,
} from '../ui/CraftInteractions';
import {
  ClusterRow,
  ExperimentCard,
  HonestyNotice,
  KpiCard,
  StatusText,
} from '../ui/Primitives';
import { CampusZoneHeatmap } from './CampusZoneHeatmap';
import type {
  CuisineType,
  DietType,
  FulfilmentType,
  MealType,
  ZoneType,
} from '../../types/cml';

const DELIVERY_FEE_EST = 20;
const PACKAGING_FEE_EST = 10;
const RECENT_STORAGE_KEY = 'cml_recent_dishes_v1';
const PRIORITY_ORDER_KEY = 'cml_priority_order_v1';

type PlanTier = 'value' | 'recommended' | 'group';

const PLAN_OPTIONS: { id: PlanTier; label: string; note: string; multiplier: number }[] = [
  { id: 'value', label: 'Single takeaway', note: 'No delivery fee', multiplier: 0 },
  {
    id: 'recommended',
    label: 'Full meal + delivery',
    note: 'Recommended · balanced value',
    multiplier: 1,
  },
  { id: 'group', label: 'Hostel group drop', note: 'Split delivery ₹10 est.', multiplier: 0.5 },
];

interface RecentDishRecord {
  id: string;
  kind: 'menu' | 'experiment';
  name: string;
  restaurant: string;
  price: number;
  tag: string;
}

function readRecentDishes(): RecentDishRecord[] {
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
  } catch {
    return [];
  }
}

function readPriorityOrder(): string[] {
  try {
    const raw = window.localStorage.getItem(PRIORITY_ORDER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function StudentDashboard() {
  const { db, clusters, page, go, submitDemand, deleteSubmission, toggleVote, notify } = useLab();
  const { status: mcpStatus, connecting: mcpConnecting, connect: connectMcp, runGapCheck } = useSwiggyMcp();
  const [liveSearchLoading, setLiveSearchLoading] = useState(false);
  const [liveSearchResult, setLiveSearchResult] = useState<SwiggyGapCheckResult | null>(null);
  const [liveSearchError, setLiveSearchError] = useState<string | null>(null);

  // Feed filters
  const [feedMeal, setFeedMeal] = useState<string>('All meals');
  const [feedCuisine, setFeedCuisine] = useState<string>('All cuisines');

  // Discovery filters + recently viewed + preview drawer
  const [discSearch, setDiscSearch] = useState<string>('');
  const [discMax, setDiscMax] = useState<number>(250);
  const [discMeal, setDiscMeal] = useState<string>('All');
  const [recentDishes, setRecentDishes] = useState<RecentDishRecord[]>(readRecentDishes);
  const [previewDish, setPreviewDish] = useState<RecentDishRecord | null>(null);
  const [previewQty, setPreviewQty] = useState<number>(1);

  // Demand submission state (smart defaults pre-filled: Country=India, Quantity=1, Recommended plan)
  const [food, setFood] = useState('');
  const [cuisine, setCuisine] = useState<CuisineType>('North Indian');
  const [diet, setDiet] = useState<DietType>('No preference');
  const [meal, setMeal] = useState<MealType>('Dinner');
  const [minBudget, setMinBudget] = useState<number>(100);
  const [maxBudget, setMaxBudget] = useState<number>(150);
  const [quantity, setQuantity] = useState<number>(1);
  const [plan, setPlan] = useState<PlanTier>('recommended');
  const [street, setStreet] = useState('Mussoorie Diversion Rd, Hostel Zone A');
  const [zone, setZone] = useState<ZoneType>('Hostel Zone A');
  const [city, setCity] = useState('Dehradun');
  const [stateName, setStateName] = useState('Uttarakhand');
  const [pin, setPin] = useState('248009');
  const [country, setCountry] = useState('India');
  const [time, setTime] = useState<string>('7 PM–9 PM');
  const [fulfil, setFulfil] = useState<FulfilmentType>('Delivery');
  const [willingness, setWillingness] = useState<number>(3);
  const [problem, setProblem] = useState('');
  const [didInstead, setDidInstead] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastRecordedDish, setLastRecordedDish] = useState<string | null>(null);

  // Per-field onBlur validation (no wall of red on submit)
  const [touched, setTouched] = useState<{
    food: boolean;
    minBudget: boolean;
    maxBudget: boolean;
    pin: boolean;
  }>({ food: false, minBudget: false, maxBudget: false, pin: false });

  const isFoodValid = food.trim().length >= 2;
  const isMinValid = Number.isFinite(minBudget) && minBudget >= 0;
  const isMaxValid = Number.isFinite(maxBudget) && maxBudget >= Math.max(1, minBudget);
  const isPinValid = /^\d{6}$/.test(pin.trim());

  // Live real total calculation (transparent shipping/delivery + packaging)
  const selectedPlan = PLAN_OPTIONS.find((p) => p.id === plan) || PLAN_OPTIONS[1];
  const deliveryEst =
    fulfil === 'Takeaway' || fulfil === 'Dine-out'
      ? 0
      : Math.round(DELIVERY_FEE_EST * selectedPlan.multiplier);
  const packagingEst = quantity * PACKAGING_FEE_EST;
  const subtotalEst = Math.max(0, Number(maxBudget) || 0) * quantity;
  const realTotalEst = subtotalEst + deliveryEst + packagingEst;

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

  // Reorderable drag-lift queue (uses personal submissions if any, else top 4 clusters)
  const prioritySource = useMemo(() => {
    if (mySubmissions.length > 0) {
      return mySubmissions.map((s) => ({
        id: `sub_${s.id}`,
        title: s.food,
        meta: `${s.meal} · ${s.zone}`,
        price: `${formatINR(s.min)}–${formatINR(s.max)}`,
        tag: s.source === 'Cloud synced' ? 'Cloud' : 'Local',
      }));
    }
    return clusters.slice(0, 4).map((c) => ({
      id: `clu_${c.key}`,
      title: c.food,
      meta: `${c.meal} · ${c.zone}`,
      price: `${formatINR(c.min)}–${formatINR(c.max)}`,
      tag: `${c.interest} votes`,
    }));
  }, [mySubmissions, clusters]);

  const [priorityOrder, setPriorityOrder] = useState<string[]>(readPriorityOrder);

  const orderedPriorityItems = useMemo(() => {
    const map = new Map(prioritySource.map((i) => [i.id, i]));
    const kept = priorityOrder.filter((id) => map.has(id));
    const missing = prioritySource.map((i) => i.id).filter((id) => !kept.includes(id));
    return [...kept, ...missing].map((id) => map.get(id)!);
  }, [prioritySource, priorityOrder]);

  const handleReorderPriority = (nextIds: string[]) => {
    setPriorityOrder(nextIds);
    try {
      window.localStorage.setItem(PRIORITY_ORDER_KEY, JSON.stringify(nextIds));
    } catch {
      // Ignore storage error
    }
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(recentDishes));
    } catch {
      // Ignore storage error
    }
  }, [recentDishes]);

  const recordRecentDish = (entry: RecentDishRecord) => {
    setPreviewDish(entry);
    setPreviewQty(1);
    setRecentDishes((prev) => {
      const next = [entry, ...prev.filter((p) => p.id !== entry.id)];
      return next.slice(0, 6);
    });
  };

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

  // Typo-forgiving fuzzy search in Discovery (e.g. "paner" -> "paneer", "biriyani" -> "biryani")
  const discoveryItems = useMemo(() => {
    const q = discSearch.trim();
    const menuMatches = db.menu
      .map((m) => ({
        type: 'menu' as const,
        item: m,
        score: q ? fuzzyScore(`${m.dish} ${m.restaurant} ${m.cuisine} ${m.diet}`, q) : 1,
      }))
      .filter(
        (row) =>
          row.score > 0 &&
          row.item.price <= (discMax || 99999) &&
          (discMeal === 'All' || row.item.meal === discMeal)
      );

    const expMatches = db.experiments
      .map((e) => {
        const mealPart = e.target.split('·')[1]?.trim() || e.target;
        const mealOk =
          discMeal === 'All' || mealPart.includes(discMeal) || e.target.includes(discMeal);
        const score = q ? fuzzyScore(`${e.name} ${e.restaurant} ${e.target}`, q) : 1;
        const priceOk = e.price <= (discMax || 99999);
        return {
          type: 'experiment' as const,
          item: e,
          score: mealOk && priceOk ? score : 0,
        };
      })
      .filter((row) => row.score > 0);

    return [...menuMatches, ...expMatches].sort((a, b) => b.score - a.score);
  }, [db.menu, db.experiments, discSearch, discMax, discMeal]);

  const handleAddressPick = (preset: CampusAddressPreset) => {
    setStreet(preset.street);
    setZone(preset.zone);
    setCity(preset.city);
    setStateName(preset.state);
    setPin(preset.pin);
    setTouched((prev) => ({ ...prev, pin: true }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ food: true, minBudget: true, maxBudget: true, pin: true });
    if (!isFoodValid || !isMinValid || !isMaxValid) return;

    setSubmitting(true);
    const dishLabel = food.trim();
    const ok = await submitDemand({
      food: quantity > 1 ? `${dishLabel} (×${quantity})` : dishLabel,
      cuisine,
      diet,
      min: Number(minBudget),
      max: Number(maxBudget),
      meal,
      zone,
      time,
      fulfil,
      willingness: Number(willingness),
      problem: problem || `${selectedPlan.label} · ${city}, ${country}`,
      didInstead,
      anonymous,
    });
    setSubmitting(false);
    if (ok) {
      setLastRecordedDish(dishLabel);
      setFood('');
      setProblem('');
      setDidInstead('');
      setQuantity(1);
      setAnonymous(false);
      setTouched({ food: false, minBudget: false, maxBudget: false, pin: false });
    }
  };

  if (page === 'overview') {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-[#DDD4C2] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-xs font-semibold text-[#D95F24] mb-2">
              DIT University · Student Workspace
            </p>
            <h2 className="font-display font-normal text-2xl sm:text-3xl tracking-tight text-[#11100E]">
              What are you <span className="text-[#D95F24]">craving today?</span>
            </h2>
            <p className="mt-2.5 text-sm text-[#5E574C] leading-relaxed">
              Submit what you wanted to eat, your budget ceiling, and meal window. Campus Menu Lab groups these signals, checks demo menu gaps, and surfaces opportunities to restaurant partners.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => go('submit')}
                className="px-4 py-2.5 text-sm font-semibold bg-[#D95F24] text-white rounded-lg hover:bg-[#11100E] transition-colors cursor-pointer"
              >
                Submit demand
              </button>
              <button
                type="button"
                onClick={() => go('feed')}
                className="px-4 py-2.5 text-sm font-semibold bg-white text-[#11100E] border border-[#DDD4C2] rounded-lg hover:bg-[#F5F1E8] transition-colors cursor-pointer"
              >
                Browse demand feed
              </button>
            </div>
          </div>
          <div className="hidden lg:block text-right shrink-0 pl-6 border-l border-[#EAE2D3]">
            <div className="font-mono text-4xl font-semibold text-[#11100E] tabular-nums">
              {clusters[0] ? <NumberOdometer value={clusters[0].interest} /> : '—'}
            </div>
            <div className="text-xs text-[#5E574C] mt-1">Top cluster interest</div>
            <div className="text-xs text-[#7A7265] mt-0.5 max-w-[180px] truncate">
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
          <div className="bg-white border border-[#DDD4C2] rounded-2xl p-6">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h3 className="font-display font-normal text-base text-[#11100E]">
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
              <h3 className="font-display font-normal text-base text-[#11100E]">
                Menu experiments on campus
              </h3>
              <StatusText text="Simulated" tone="orange" />
            </div>
            {db.experiments.slice(0, 2).map((ex) => (
              <ExperimentCard key={ex.id} experiment={ex} />
            ))}
          </div>
        </div>

        <CampusZoneHeatmap
          compact
          actionLabel="Submit demand for this zone"
          onSelectAction={(z) => {
            setZone(z);
            go('submit');
          }}
        />

        <HonestyNotice>
          Privacy note: only aggregated, cluster-level signals are surfaced to restaurant dashboards. Individual submissions and votes are kept out of partner views.
        </HonestyNotice>
      </div>
    );
  }

  if (page === 'submit') {
    return (
      <div className="space-y-5">
        {lastRecordedDish && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D95F24]/40 bg-[#FDF6F2] px-5 py-4">
            <div className="flex items-center gap-3">
              <CheckmarkDraw size={24} color="#D95F24" />
              <div className="text-sm text-[#11100E]">
                Recorded <strong>{lastRecordedDish}</strong> in your campus demand feed.
              </div>
            </div>
            <button
              type="button"
              onClick={() => go('activity')}
              className="text-xs font-semibold text-[#D95F24] underline cursor-pointer"
            >
              View in My activity
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_0.95fr] gap-6 items-start">
          {/* Left: Form with per-field blur checks, smart defaults, and sticky submit bar */}
          <form
            noValidate
            onSubmit={(e) => void handleSubmit(e)}
            className="bg-white border border-[#DDD4C2] rounded-2xl p-5 sm:p-7 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#EAE2D3]">
              <h3 className="font-display font-normal text-lg text-[#11100E]">
                Report a food demand
              </h3>
              <StatusText text="Live total updates on the right" tone="blue" />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {/* Dish input with onBlur check + CheckmarkDraw */}
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-[#5E574C]">
                    Food / dish you wanted
                  </label>
                  {touched.food && isFoodValid && <CheckmarkDraw size={16} color="#2F6F4E" />}
                </div>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.foodMax}
                  value={food}
                  onBlur={() => setTouched((prev) => ({ ...prev, food: true }))}
                  onChange={(e) => setFood(e.target.value)}
                  placeholder="e.g. high-protein chicken rice bowl"
                  className={`w-full px-3.5 py-2.5 text-sm border rounded-lg bg-white text-[#11100E] outline-none transition-colors ${
                    touched.food && !isFoodValid
                      ? 'border-[#C85A48]'
                      : 'border-[#DDD4C2] focus:border-[#D95F24]'
                  }`}
                />
                {touched.food && !isFoodValid && (
                  <p className="mt-1 text-[11px] text-[#B34232]">
                    Enter at least 2 characters for the dish name.
                  </p>
                )}
              </div>

              <label className="block">
                <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                  Cuisine / category
                </span>
                <select
                  value={cuisine}
                  onChange={(e) => setCuisine(e.target.value as CuisineType)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] focus:border-[#D95F24] outline-none"
                >
                  {CUISINES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                  Dietary preference
                </span>
                <select
                  value={diet}
                  onChange={(e) => setDiet(e.target.value as DietType)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] focus:border-[#D95F24] outline-none"
                >
                  {DIETS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>

              {/* Quantity stepper — pre-filled to 1 */}
              <div>
                <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                  Quantity (pre-filled)
                </span>
                <div className="inline-flex h-[42px] w-full items-center justify-between rounded-lg border border-[#DDD4C2] bg-[#FAF8F4] px-2">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md bg-white border border-[#DDD4C2] text-[#11100E] hover:border-[#D95F24]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-sm font-semibold text-[#11100E]">
                    <NumberOdometer value={quantity} />
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md bg-white border border-[#DDD4C2] text-[#11100E] hover:border-[#D95F24]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <label className="block">
                <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                  Meal period
                </span>
                <select
                  value={meal}
                  onChange={(e) => setMeal(e.target.value as MealType)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] focus:border-[#D95F24] outline-none"
                >
                  {MEALS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>

              {/* Min & Max budget with per-field blur checks */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-[#5E574C]">Min budget (₹)</label>
                  {touched.minBudget && isMinValid && <CheckmarkDraw size={15} color="#2F6F4E" />}
                </div>
                <input
                  type="number"
                  min={0}
                  max={10000}
                  value={minBudget}
                  onBlur={() => setTouched((prev) => ({ ...prev, minBudget: true }))}
                  onChange={(e) => setMinBudget(Number(e.target.value))}
                  className={`w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border rounded-lg bg-white text-[#11100E] outline-none ${
                    touched.minBudget && !isMinValid
                      ? 'border-[#C85A48]'
                      : 'border-[#DDD4C2] focus:border-[#D95F24]'
                  }`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-[#5E574C]">
                    Max budget per dish (₹)
                  </label>
                  {touched.maxBudget && isMaxValid && <CheckmarkDraw size={15} color="#2F6F4E" />}
                </div>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={maxBudget}
                  onBlur={() => setTouched((prev) => ({ ...prev, maxBudget: true }))}
                  onChange={(e) => setMaxBudget(Number(e.target.value))}
                  className={`w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border rounded-lg bg-white text-[#11100E] outline-none ${
                    touched.maxBudget && !isMaxValid
                      ? 'border-[#C85A48]'
                      : 'border-[#DDD4C2] focus:border-[#D95F24]'
                  }`}
                />
                {touched.maxBudget && !isMaxValid && (
                  <p className="mt-1 text-[11px] text-[#B34232]">
                    Max budget must be greater than or equal to min budget.
                  </p>
                )}
              </div>
            </div>

            {/* Recommended plan pre-selected */}
            <div>
              <span className="block text-xs font-medium text-[#5E574C] mb-2">
                Estimated fulfilment plan (recommended selected)
              </span>
              <div className="grid sm:grid-cols-3 gap-2.5">
                {PLAN_OPTIONS.map((opt) => {
                  const selected = plan === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setPlan(opt.id);
                        if (opt.id === 'value') setFulfil('Takeaway');
                        else setFulfil('Delivery');
                      }}
                      className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#D95F24] bg-[#FDF6F2]'
                          : 'border-[#DDD4C2] bg-white hover:border-[#D95F24]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#11100E]">{opt.label}</span>
                        {selected && <CheckmarkDraw size={14} color="#D95F24" />}
                      </div>
                      <p className="mt-1 text-[11px] text-[#5E574C]">{opt.note}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Street autocomplete that auto-fills Zone, City, State, and PIN */}
            <div className="space-y-3 pt-2 border-t border-[#EAE2D3]">
              <span className="block text-xs font-medium text-[#5E574C]">
                Campus street / drop point (pick one to auto-fill address)
              </span>
              <AddressAutocomplete
                street={street}
                onStreetChange={setStreet}
                onPick={handleAddressPick}
              />

              <div className="grid sm:grid-cols-4 gap-3">
                <label className="block sm:col-span-2">
                  <span className="block text-[11px] text-[#5E574C] mb-1">Zone</span>
                  <select
                    value={zone}
                    onChange={(e) => setZone(e.target.value as ZoneType)}
                    className="w-full px-3 py-2 text-xs border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] outline-none focus:border-[#D95F24]"
                  >
                    {ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="block text-[11px] text-[#5E574C] mb-1">City</span>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#DDD4C2] rounded-lg bg-[#FAF8F4] text-[#11100E] outline-none focus:border-[#D95F24]"
                  />
                </label>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] text-[#5E574C]">PIN</label>
                    {touched.pin && isPinValid && <CheckmarkDraw size={13} color="#2F6F4E" />}
                  </div>
                  <input
                    type="text"
                    value={pin}
                    maxLength={6}
                    onBlur={() => setTouched((prev) => ({ ...prev, pin: true }))}
                    onChange={(e) => setPin(e.target.value)}
                    className={`w-full px-3 py-2 text-xs font-mono border rounded-lg bg-[#FAF8F4] text-[#11100E] outline-none ${
                      touched.pin && !isPinValid
                        ? 'border-[#C85A48]'
                        : 'border-[#DDD4C2] focus:border-[#D95F24]'
                    }`}
                  />
                </div>

                <label className="block sm:col-span-2">
                  <span className="block text-[11px] text-[#5E574C] mb-1">State</span>
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#DDD4C2] rounded-lg bg-[#FAF8F4] text-[#11100E] outline-none focus:border-[#D95F24]"
                  />
                </label>

                {/* Pre-filled Country */}
                <label className="block sm:col-span-2">
                  <span className="block text-[11px] text-[#5E574C] mb-1">
                    Country (pre-filled)
                  </span>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#DDD4C2] rounded-lg bg-[#FAF8F4] text-[#11100E] outline-none focus:border-[#D95F24]"
                  >
                    <option value="India">India</option>
                    <option value="Nepal">Nepal</option>
                    <option value="Bhutan">Bhutan</option>
                    <option value="Other">Other</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <label className="block">
                <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                  Time window
                </span>
                <select
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] focus:border-[#D95F24] outline-none"
                >
                  {TIME_WINDOWS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                  Fulfilment
                </span>
                <select
                  value={fulfil}
                  onChange={(e) => setFulfil(e.target.value as FulfilmentType)}
                  className="w-full px-3 py-2.5 text-xs border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] focus:border-[#D95F24] outline-none"
                >
                  {FULFILMENTS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                  Buy intent
                </span>
                <select
                  value={willingness}
                  onChange={(e) => setWillingness(Number(e.target.value))}
                  className="w-full px-3 py-2.5 text-xs border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] focus:border-[#D95F24] outline-none"
                >
                  <option value={1}>1 — Very unlikely</option>
                  <option value={2}>2 — Unlikely</option>
                  <option value={3}>3 — Maybe</option>
                  <option value={4}>4 — Likely</option>
                  <option value={5}>5 — Very likely</option>
                </select>
              </label>
            </div>

            <label className="block">
              <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                What did you fail to find? (optional)
              </span>
              <textarea
                rows={2}
                maxLength={FIELD_LIMITS.problemMax}
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
                placeholder="e.g. protein-rich meals under my ceiling…"
                className="w-full px-3.5 py-2.5 text-sm border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] focus:border-[#D95F24] outline-none resize-y"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                What did you do instead? (optional)
              </span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.didInsteadMax}
                value={didInstead}
                onChange={(e) => setDidInstead(e.target.value)}
                placeholder="Ordered elsewhere / local vendor / skipped meal…"
                className="w-full px-3.5 py-2.5 text-sm border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] focus:border-[#D95F24] outline-none"
              />
            </label>

            <label className="flex items-center gap-2.5 text-sm text-[#5E574C] cursor-pointer">
              <input
                type="checkbox"
                checked={anonymous}
                onChange={(e) => setAnonymous(e.target.checked)}
                className="w-4 h-4 accent-[#D95F24]"
              />
              Share anonymously in aggregated insights
            </label>

            {/* Sticky bottom submit bar — keeps ONE primary button pinned while scrolling */}
            <div className="sticky bottom-0 -mx-5 sm:-mx-7 -mb-5 sm:-mb-7 mt-4 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 rounded-b-2xl border-t border-[#DDD4C2] bg-[#FAF8F4]/96 px-5 sm:px-7 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-sm">
              <div className="text-xs text-[#5E574C]">
                Est. real total:{' '}
                <strong className="text-[#11100E] text-sm">
                  <NumberOdometer value={realTotalEst} prefix="₹" />
                </strong>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setFood('');
                    setProblem('');
                    setDidInstead('');
                    setMinBudget(100);
                    setMaxBudget(150);
                    setQuantity(1);
                    setTouched({ food: false, minBudget: false, maxBudget: false, pin: false });
                  }}
                  className="px-3.5 py-2 text-xs font-medium bg-white border border-[#DDD4C2] text-[#11100E] rounded-lg hover:bg-[#F5F1E8] transition-colors cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 text-sm font-semibold bg-[#D95F24] text-white rounded-lg hover:bg-[#11100E] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? 'Recording…' : 'Record demand'}
                </button>
              </div>
            </div>
          </form>

          {/* Right: Live Result Preview + Always-visible Delivery & Real Total */}
          <aside className="lg:sticky lg:top-24 space-y-4">
            <div className="bg-[#11100E] text-[#F5F1E8] rounded-2xl p-6 shadow-xl border border-[#11100E]">
              <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono uppercase tracking-[0.09em] text-[#D95F24]">
                <span>Live Preview</span>
                <span>Updates as you edit</span>
              </div>

              <h4 className="mt-3 font-display text-2xl font-normal leading-snug text-[#F5F1E8]">
                {food.trim() || 'Your campus dish craving'}
              </h4>
              <p className="mt-1 text-xs text-[#C9C1B4]">
                {cuisine} · {diet} · {meal} ({time})
              </p>

              <div className="mt-4 rounded-xl bg-[#1B1915] border border-[#F5F1E8]/12 p-3.5 text-xs text-[#EAE2D3]">
                <div className="font-medium">{zone}</div>
                <div className="text-[#A89F92] mt-0.5">
                  {street || 'Select a campus street'} · {city}, {stateName} {pin} ({country})
                </div>
              </div>

              {/* Honest, upfront fee breakdown (zero surprise fees) */}
              <div className="mt-5 space-y-2 border-t border-[#F5F1E8]/14 pt-4 text-xs">
                <div className="flex justify-between text-[#C9C1B4]">
                  <span>
                    Dish ceiling (×{quantity})
                  </span>
                  <NumberOdometer value={subtotalEst} prefix="₹" className="text-[#F5F1E8]" />
                </div>
                <div className="flex justify-between text-[#C9C1B4]">
                  <span>Est. delivery ({selectedPlan.label})</span>
                  <NumberOdometer value={deliveryEst} prefix="₹" className="text-[#F5F1E8]" />
                </div>
                <div className="flex justify-between text-[#C9C1B4]">
                  <span>Est. packaging (₹{PACKAGING_FEE_EST}/item)</span>
                  <NumberOdometer value={packagingEst} prefix="₹" className="text-[#F5F1E8]" />
                </div>
                <div className="flex items-baseline justify-between border-t border-[#F5F1E8]/14 pt-3 text-sm font-semibold text-[#F5F1E8]">
                  <span>Real estimated total</span>
                  <NumberOdometer value={realTotalEst} prefix="₹" className="text-xl text-[#D95F24]" />
                </div>
              </div>

              <p className="mt-3 text-[10.5px] leading-relaxed text-[#A89F92]">
                Illustrative campus fee estimate shown upfront for planning — no payment or live checkout occurs here.
              </p>
            </div>

            <HonestyNotice>
              Free-text submissions use demo keyword extraction. Street presets are illustrative DIT University locations; no GPS permission is requested.
            </HonestyNotice>
          </aside>
        </div>
      </div>
    );
  }

  if (page === 'feed') {
    return (
      <div className="space-y-5">
        <div className="bg-white border border-[#DDD4C2] rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <h3 className="font-display font-normal text-base text-[#11100E]">
              Aggregated demand feed
            </h3>
            <StatusText text="One demo vote per cluster per browser" tone="blue" />
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-3 mb-4 pb-4 border-b border-[#EAE2D3]">
            <select
              aria-label="Filter by meal period"
              value={feedMeal}
              onChange={(e) => setFeedMeal(e.target.value)}
              className="w-full sm:w-auto px-3.5 py-2.5 sm:py-2 text-sm border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] sm:min-w-[170px]"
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
              className="w-full sm:w-auto px-3.5 py-2.5 sm:py-2 text-sm border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] sm:min-w-[170px]"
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
            <p className="py-10 text-center text-sm text-[#7A7265]">
              No demand clusters match these filters.
            </p>
          )}

          <p className="text-xs text-[#7A7265] mt-4">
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
    const previewSubtotal = (previewDish?.price || 0) * previewQty;
    const previewTotal = previewSubtotal + DELIVERY_FEE_EST + previewQty * PACKAGING_FEE_EST;

    return (
      <div className="space-y-5">
        {/* Recently viewed strip (one tap back to any inspected item) */}
        {recentDishes.length > 0 && (
          <div className="bg-white border border-[#DDD4C2] rounded-2xl px-5 py-3.5">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.08em] text-[#5E574C] mb-2.5">
              <Clock className="h-3.5 w-3.5 text-[#D95F24]" />
              <span>Recently viewed</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {recentDishes.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => recordRecentDish(item)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#DDD4C2] bg-[#FAF8F4] px-3 py-1.5 text-xs text-[#11100E] transition hover:border-[#D95F24]"
                >
                  <span className="font-medium">{item.name}</span>
                  <span className="font-mono text-[10.5px] text-[#D95F24]">
                    {formatINR(item.price + DELIVERY_FEE_EST + PACKAGING_FEE_EST)} total
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Live Swiggy Food MCP discovery (strictly separated from synthetic demo menu) */}
        <section className="bg-[var(--cml-surface)] border border-[var(--cml-line)] rounded-2xl p-5 sm:p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display font-normal text-base text-[var(--cml-ink)] flex items-center gap-2">
                  <PlugZap className="w-4 h-4 text-[var(--cml-accent)]" />
                  Live Swiggy Food search
                </h3>
                <StatusText
                  text={mcpStatus?.connected ? 'Live Swiggy MCP' : 'Not connected'}
                  tone={mcpStatus?.connected ? 'green' : 'neutral'}
                />
              </div>
              <p className="text-xs text-[var(--cml-muted)] mt-1">
                Compare your search query against real Swiggy listings near DIT University Dehradun (read-only, no orders placed).
              </p>
            </div>
            {mcpStatus?.connected ? (
              <button
                type="button"
                disabled={liveSearchLoading}
                onClick={() => {
                  const q = discSearch.trim() || 'paneer rice bowl';
                  setLiveSearchLoading(true);
                  setLiveSearchError(null);
                  void runGapCheck(`disc:${q}`, {
                    query: q,
                    minPrice: 0,
                    maxPrice: discMax || 250,
                    zone: 'DIT University',
                  })
                    .then((res) => {
                      setLiveSearchResult(res);
                      notify(`Checked live Swiggy MCP for "${q}".`, 'success');
                    })
                    .catch((err) => {
                      const msg = err instanceof Error ? err.message : 'Live search failed.';
                      setLiveSearchError(msg);
                      notify(msg, 'error');
                    })
                    .finally(() => setLiveSearchLoading(false));
                }}
                className="inline-flex min-h-[42px] items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--cml-accent)] text-[#FAF8F3] hover:bg-[var(--cml-accent-hover)] disabled:opacity-60 cursor-pointer"
              >
                {liveSearchLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Search className="w-3.5 h-3.5" />
                )}
                {liveSearchLoading ? 'Searching Swiggy…' : `Search "${discSearch.trim() || 'paneer rice bowl'}"`}
              </button>
            ) : (
              <button
                type="button"
                disabled={mcpConnecting}
                onClick={() => void connectMcp()}
                className="inline-flex min-h-[42px] items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--cml-ink)] text-[var(--cml-bg)] hover:bg-[var(--cml-accent)] hover:text-[#FAF8F3] disabled:opacity-60 cursor-pointer"
              >
                {mcpConnecting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <PlugZap className="w-3.5 h-3.5" />
                )}
                {mcpConnecting ? 'Connecting…' : 'Connect Swiggy MCP'}
              </button>
            )}
          </div>

          {liveSearchError && (
            <div className="rounded-lg border border-[var(--cml-danger-border)] bg-[var(--cml-danger-bg)] px-3.5 py-2.5 text-xs text-[var(--cml-danger-text)]">
              {liveSearchError}
            </div>
          )}

          {liveSearchResult && (
            <div className="rounded-xl border border-[var(--cml-line)] bg-[var(--cml-bg-alt)] p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-[var(--cml-ink)]">
                  Query: &ldquo;{liveSearchResult.query}&rdquo; · via{' '}
                  <code className="font-mono text-[var(--cml-accent)]">{liveSearchResult.toolUsed}</code>
                </div>
                <StatusText
                  text={
                    liveSearchResult.summaryStatus === 'matched_in_budget'
                      ? `${liveSearchResult.priceStats.inBudgetCount} price match(es) ≤ ${formatINR(liveSearchResult.priceStats.requestedMax)}`
                      : liveSearchResult.summaryStatus === 'price_gap_observed'
                      ? 'Price gap observed in live results'
                      : 'Review raw live output'
                  }
                  tone={
                    liveSearchResult.summaryStatus === 'matched_in_budget'
                      ? 'green'
                      : liveSearchResult.summaryStatus === 'price_gap_observed'
                      ? 'orange'
                      : 'blue'
                  }
                />
              </div>
              {liveSearchResult.priceStats.observedMin !== null && (
                <div className="font-mono text-[11px] text-[var(--cml-muted)]">
                  Observed prices: {formatINR(liveSearchResult.priceStats.observedMin)}–
                  {formatINR(liveSearchResult.priceStats.observedMax ?? liveSearchResult.priceStats.observedMin)}{' '}
                  ({liveSearchResult.priceStats.observedCount} INR value(s) parsed)
                </div>
              )}
              <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-[var(--cml-line)] bg-[var(--cml-surface)] p-3 font-mono text-[11px] text-[var(--cml-ink)]">
                {liveSearchResult.excerpt}
              </pre>
            </div>
          )}
        </section>

        <div className="bg-white border border-[#DDD4C2] rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <h3 className="font-display font-normal text-base text-[#11100E]">
              Discovery — demo menu and active experiments
            </h3>
            <StatusText text="Typo-forgiving search · All fees shown" tone="orange" />
          </div>

          <div className="grid sm:grid-cols-3 gap-4 mb-6">
            <label className="block">
              <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                Search dish or kitchen (typos ok)
              </span>
              <input
                type="text"
                value={discSearch}
                onChange={(e) => setDiscSearch(e.target.value)}
                placeholder="Try 'paner', 'biriyani', 'momoz'…"
                className="w-full px-3.5 py-2 text-sm border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] focus:border-[#D95F24] outline-none"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                Max dish price (₹)
              </span>
              <input
                type="number"
                value={discMax}
                onChange={(e) => setDiscMax(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] focus:border-[#D95F24] outline-none"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#5E574C] mb-1.5">
                Meal period
              </span>
              <select
                value={discMeal}
                onChange={(e) => setDiscMeal(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#DDD4C2] rounded-lg bg-white text-[#11100E] focus:border-[#D95F24] outline-none"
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
                  const estTotal = e.price + DELIVERY_FEE_EST + PACKAGING_FEE_EST;
                  return (
                    <button
                      key={`exp_${e.id}`}
                      type="button"
                      onClick={() =>
                        recordRecentDish({
                          id: `exp_${e.id}`,
                          kind: 'experiment',
                          name: e.name,
                          restaurant: e.restaurant,
                          price: e.price,
                          tag: 'Pilot experiment',
                        })
                      }
                      className="cursor-pointer text-left border border-[#E5B293] bg-[#F5F1E8] rounded-xl p-5 flex flex-col justify-between transition hover:border-[#D95F24]"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#D95F24] mb-1.5">
                          Menu experiment (simulated)
                        </p>
                        <h4 className="font-display font-normal text-base text-[#11100E]">
                          {e.name}
                        </h4>
                        <p className="text-xs text-[#5E574C] mt-1">{e.restaurant}</p>
                        <p className="text-xs text-[#7A7265] mt-2 leading-relaxed">
                          {e.target}. Tap to inspect total cost breakdown.
                        </p>
                      </div>
                      <div className="pt-4 mt-4 border-t border-[#DDD4C2]">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-base text-[#11100E] tabular-nums">
                            {formatINR(estTotal)} est. total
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
                        <div className="mt-1 font-mono text-[10.5px] text-[#5E574C]">
                          {formatINR(e.price)} dish + ₹{DELIVERY_FEE_EST} deliv. + ₹{PACKAGING_FEE_EST} pack.
                        </div>
                      </div>
                    </button>
                  );
                }

                const m = entry.item;
                const estTotal = m.price + DELIVERY_FEE_EST + PACKAGING_FEE_EST;
                return (
                  <button
                    key={`menu_${m.id}`}
                    type="button"
                    onClick={() =>
                      recordRecentDish({
                        id: `menu_${m.id}`,
                        kind: 'menu',
                        name: m.dish,
                        restaurant: m.restaurant,
                        price: m.price,
                        tag: `${m.cuisine} · ${m.meal}`,
                      })
                    }
                    className="cursor-pointer text-left border border-[#DDD4C2] bg-white rounded-xl p-5 flex flex-col justify-between transition hover:border-[#D95F24]"
                  >
                    <div>
                      <p className="text-xs text-[#5E574C] mb-1.5">
                        {m.cuisine} · {m.meal}
                      </p>
                      <h4 className="font-display font-normal text-base text-[#11100E]">
                        {m.dish}
                      </h4>
                      <p className="text-xs text-[#5E574C] mt-1">{m.restaurant}</p>
                      <p className="text-xs text-[#7A7265] mt-2">
                        {m.diet} · {m.zone}
                      </p>
                    </div>
                    <div className="pt-4 mt-4 border-t border-[#EAE2D3]">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold text-base text-[#11100E] tabular-nums">
                          {formatINR(estTotal)} est. total
                        </span>
                        <StatusText
                          text={m.available ? 'Demo available' : 'Unavailable'}
                          tone={m.available ? 'green' : 'neutral'}
                        />
                      </div>
                      <div className="mt-1 font-mono text-[10.5px] text-[#5E574C]">
                        {formatINR(m.price)} dish + ₹{DELIVERY_FEE_EST} deliv. + ₹{PACKAGING_FEE_EST} pack.
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-[#7A7265]">
              No demo matches found. This does not prove such an option is absent on Swiggy.
            </p>
          )}
        </div>

        {/* Inline dish preview modal with live Quantity stepper & real total odometer */}
        <AnimatePresence>
          {previewDish && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#11100E]/55 p-4 backdrop-blur-xs">
              <div className="w-full max-w-md rounded-2xl border border-[#DDD4C2] bg-white p-6 shadow-2xl">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#D95F24]">
                      {previewDish.tag}
                    </div>
                    <h4 className="mt-1 font-display text-2xl font-normal text-[#11100E]">
                      {previewDish.name}
                    </h4>
                    <p className="text-xs text-[#5E574C]">{previewDish.restaurant}</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close dish preview"
                    onClick={() => setPreviewDish(null)}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#5E574C] hover:bg-[#F5F1E8]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-5 flex items-center justify-between rounded-xl border border-[#DDD4C2] bg-[#FAF8F4] px-3.5 py-2.5">
                  <span className="text-xs font-medium text-[#5E574C]">Quantity</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPreviewQty((q) => Math.max(1, q - 1))}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#DDD4C2] bg-white"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <NumberOdometer value={previewQty} className="text-sm font-semibold" />
                    <button
                      type="button"
                      onClick={() => setPreviewQty((q) => Math.min(8, q + 1))}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#DDD4C2] bg-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 border-t border-[#EAE2D3] pt-4 text-xs text-[#5E574C]">
                  <div className="flex justify-between">
                    <span>Dish price (×{previewQty})</span>
                    <NumberOdometer value={previewSubtotal} prefix="₹" className="text-[#11100E]" />
                  </div>
                  <div className="flex justify-between">
                    <span>Est. delivery fee</span>
                    <NumberOdometer value={DELIVERY_FEE_EST} prefix="₹" className="text-[#11100E]" />
                  </div>
                  <div className="flex justify-between">
                    <span>Est. packaging (₹{PACKAGING_FEE_EST}/item)</span>
                    <NumberOdometer
                      value={previewQty * PACKAGING_FEE_EST}
                      prefix="₹"
                      className="text-[#11100E]"
                    />
                  </div>
                  <div className="flex items-baseline justify-between border-t border-[#EAE2D3] pt-3 text-sm font-semibold text-[#11100E]">
                    <span>Real estimated total</span>
                    <NumberOdometer value={previewTotal} prefix="₹" className="text-xl text-[#D95F24]" />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setFood(previewDish.name);
                    setMaxBudget(previewDish.price);
                    setMinBudget(Math.max(40, previewDish.price - 30));
                    setQuantity(previewQty);
                    setPreviewDish(null);
                    go('submit');
                  }}
                  className="mt-5 w-full cursor-pointer rounded-lg bg-[#D95F24] py-2.5 text-sm font-semibold text-white transition hover:bg-[#11100E]"
                >
                  Request this dish in demand form
                </button>
              </div>
            </div>
          )}
        </AnimatePresence>

        <HonestyNotice>
          Demo menu cards and delivery/packaging estimates remain illustrative synthetic entries. When connected, Live Swiggy Food search fetches real read-only listings via Swiggy MCP — no checkout or order placement occurs here.
        </HonestyNotice>
      </div>
    );
  }

  // Activity view: Drag-lift reorderable Priority Queue + Swipe-to-delete collapse rows
  return (
    <div className="space-y-6">
      {/* Drag lift reorderable priority queue */}
      <div className="bg-white border border-[#DDD4C2] rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-display font-normal text-base text-[#11100E]">
              Craving priority queue
            </h3>
            <p className="text-xs text-[#5E574C] mt-0.5">
              Drag any card to lift and reorder — the list parts smoothly around it.
            </p>
          </div>
          <StatusText text="Drag to reorder" tone="blue" />
        </div>

        <Reorder.Group
          axis="y"
          values={orderedPriorityItems.map((i) => i.id)}
          onReorder={handleReorderPriority}
          className="space-y-2.5"
        >
          {orderedPriorityItems.map((item, idx) => (
            <Reorder.Item
              key={item.id}
              value={item.id}
              whileDrag={{
                scale: 1.03,
                boxShadow: '0 18px 34px -10px rgba(17, 16, 14, 0.24)',
                zIndex: 30,
              }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="flex cursor-grab items-center justify-between gap-3 rounded-xl border border-[#DDD4C2] bg-[#FAF8F4] px-4 py-3 select-none active:cursor-grabbing"
            >
              <div className="flex min-w-0 items-center gap-3">
                <GripVertical className="h-4 w-4 shrink-0 text-[#8E8577]" />
                <span className="font-mono text-xs font-semibold text-[#D95F24]">
                  #{idx + 1}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-[#11100E]">{item.title}</div>
                  <div className="truncate text-[11px] text-[#5E574C]">{item.meta}</div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="hidden font-mono text-xs text-[#11100E] sm:inline">
                  {item.price}
                </span>
                <span className="rounded-full border border-[#DDD4C2] bg-white px-2.5 py-0.5 text-[10.5px] font-medium text-[#5E574C]">
                  {item.tag}
                </span>
              </div>
            </Reorder.Item>
          ))}
        </Reorder.Group>
      </div>

      {/* Swipe actions + Delete collapse list */}
      <div className="bg-white border border-[#DDD4C2] rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-display font-normal text-base text-[#11100E]">
              My demand submissions
            </h3>
            <p className="text-xs text-[#5E574C] mt-0.5">
              Swipe a row left or tap Remove to fold it away cleanly.
            </p>
          </div>
          <StatusText text={`${mySubmissions.length} saved`} tone="orange" />
        </div>

        {mySubmissions.length ? (
          <div className="space-y-2.5">
            <AnimatePresence initial={false}>
              {mySubmissions.map((s) => (
                <SwipeActionRow
                  key={s.id}
                  onDelete={() => deleteSubmission(String(s.id))}
                  deleteLabel="Remove"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#11100E] truncate">{s.food}</div>
                      <div className="text-xs text-[#5E574C]">
                        {s.meal} · {s.zone} · {formatINR(s.min)}–{formatINR(s.max)}
                      </div>
                    </div>
                    <StatusText
                      text={s.source === 'Cloud synced' ? 'Cloud synced' : 'Local session'}
                      tone={s.source === 'Cloud synced' ? 'green' : 'blue'}
                    />
                  </div>
                </SwipeActionRow>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#DDD4C2] py-8 text-center">
            <p className="text-sm text-[#7A7265]">
              You have not submitted any demand signals yet.
            </p>
            <button
              type="button"
              onClick={() => go('submit')}
              className="mt-3 cursor-pointer text-xs font-semibold text-[#D95F24] underline"
            >
              Submit your first demand signal
            </button>
          </div>
        )}

        <div className="mt-6 pt-5 border-t border-[#EAE2D3]">
          <h4 className="font-display font-normal text-sm text-[#11100E] mb-2">
            My voted clusters ({db.userVotes.length})
          </h4>
          {db.userVotes.length ? (
            <ul className="space-y-1.5 text-sm text-[#5E574C]">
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
            <p className="text-xs text-[#7A7265]">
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
