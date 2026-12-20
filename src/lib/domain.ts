import type {
  CuisineType,
  DemandCluster,
  DemandScore,
  DemandSubmission,
  DietType,
  ExperimentMetrics,
  FulfilmentType,
  GapAssessment,
  LabDatabase,
  MealType,
  MenuItem,
  ResearchMethod,
  ZoneType,
} from '../types/cml';

export const STORAGE_KEY = 'cml_v2';

export const CUISINES: CuisineType[] = [
  'North Indian',
  'South Indian',
  'Chinese',
  'Italian',
  'Fast Food',
  'Street Food',
  'Desserts',
  'Other',
];

export const DIETS: DietType[] = [
  'No preference',
  'Vegetarian',
  'Vegan',
  'Non-vegetarian',
  'Eggetarian',
  'Jain',
];

export const MEALS: MealType[] = [
  'Breakfast',
  'Lunch',
  'Evening Snacks',
  'Dinner',
  'Late Night',
];

export const ZONES: ZoneType[] = [
  'Hostel Zone A',
  'Hostel Zone B',
  'Academic Block',
  'Main Gate',
  'Library Zone',
];

export const TIME_WINDOWS = [
  '7 AM–9 AM',
  '9 AM–11 AM',
  '1 PM–3 PM',
  '5 PM–7 PM',
  '7 PM–9 PM',
  '10 PM–12 AM',
];

export const FULFILMENTS: FulfilmentType[] = ['Delivery', 'Takeaway', 'Dine-out'];

export const RESEARCH_METHODS: ResearchMethod[] = [
  'Student interview',
  'Student survey',
  'Restaurant interview',
  'Campus observation',
  'Prototype feedback',
];

// Validation boundaries synced verbatim with firebase-blueprint.json
export const FIELD_LIMITS = {
  foodMax: 160,
  timeMax: 60,
  problemMax: 1200,
  didInsteadMax: 300,
  clusterKeyMax: 400,
  expNameMax: 160,
  restaurantMax: 160,
  targetMax: 240,
  findingMax: 2000,
  limitsMax: 1000,
  displayNameMax: 120,
} as const;

export const SEED_DB: LabDatabase = {
  submissions: [
    { id: 1, food: 'Affordable paneer meal', cuisine: 'North Indian', diet: 'Vegetarian', min: 100, max: 150, meal: 'Dinner', zone: 'Hostel Zone A', time: '7 PM–9 PM', fulfil: 'Delivery', problem: 'Existing options are above my budget.', didInstead: 'Ordered a thali from another app', votes: 38, user: 'Demo Student 01', source: 'Synthetic seed', created: 'Seeded' },
    { id: 2, food: 'Veg thali, filling', cuisine: 'North Indian', diet: 'Vegetarian', min: 100, max: 150, meal: 'Dinner', zone: 'Hostel Zone A', time: '7 PM–9 PM', fulfil: 'Takeaway', problem: 'Want a filling meal below ₹150.', didInstead: 'Cooked in hostel mess', votes: 24, user: 'Demo Student 02', source: 'Synthetic seed', created: 'Seeded' },
    { id: 3, food: 'Dal rice combo', cuisine: 'North Indian', diet: 'Vegetarian', min: 80, max: 130, meal: 'Dinner', zone: 'Hostel Zone A', time: '7 PM–9 PM', fulfil: 'Delivery', problem: 'Few cheap dinner choices appear in search.', didInstead: 'Skipped dinner', votes: 31, user: 'Demo Student 03', source: 'Synthetic seed', created: 'Seeded' },
    { id: 4, food: 'Paneer rice bowl', cuisine: 'North Indian', diet: 'Vegetarian', min: 110, max: 150, meal: 'Dinner', zone: 'Hostel Zone A', time: '7 PM–9 PM', fulfil: 'Delivery', problem: 'Prefer a combo at this price point.', didInstead: 'Ordered a thali elsewhere', votes: 27, user: 'Demo Student 04', source: 'Synthetic seed', created: 'Seeded' },
    { id: 5, food: 'Momos', cuisine: 'Street Food', diet: 'Vegetarian', min: 50, max: 100, meal: 'Evening Snacks', zone: 'Academic Block', time: '5 PM–7 PM', fulfil: 'Takeaway', problem: 'Quick snack between classes is hard to find.', didInstead: 'Campus canteen item', votes: 19, user: 'Demo Student 05', source: 'Synthetic seed', created: 'Seeded' },
    { id: 6, food: 'Cold coffee', cuisine: 'Desserts', diet: 'Vegetarian', min: 50, max: 100, meal: 'Evening Snacks', zone: 'Academic Block', time: '5 PM–7 PM', fulfil: 'Takeaway', problem: 'A low-cost evening drink.', didInstead: 'Made it in the hostel', votes: 12, user: 'Demo Student 06', source: 'Synthetic seed', created: 'Seeded' },
    { id: 7, food: 'Veg noodles', cuisine: 'Chinese', diet: 'Vegetarian', min: 90, max: 140, meal: 'Lunch', zone: 'Academic Block', time: '1 PM–3 PM', fulfil: 'Dine-out', problem: 'Looking for a quick lunch option.', didInstead: 'Campus canteen', votes: 16, user: 'Demo Student 07', source: 'Synthetic seed', created: 'Seeded' },
    { id: 8, food: 'Budget burger', cuisine: 'Fast Food', diet: 'No preference', min: 80, max: 130, meal: 'Late Night', zone: 'Hostel Zone B', time: '10 PM–12 AM', fulfil: 'Delivery', problem: 'Few late-night choices appear in search.', didInstead: 'Street vendor near gate', votes: 22, user: 'Demo Student 08', source: 'Synthetic seed', created: 'Seeded' },
    { id: 9, food: 'Sandwich', cuisine: 'Street Food', diet: 'Vegetarian', min: 60, max: 100, meal: 'Late Night', zone: 'Hostel Zone B', time: '10 PM–12 AM', fulfil: 'Takeaway', problem: 'Want a snack after study hours.', didInstead: 'Skipped', votes: 14, user: 'Demo Student 09', source: 'Synthetic seed', created: 'Seeded' },
    { id: 10, food: 'Idli sambar', cuisine: 'South Indian', diet: 'Vegan', min: 40, max: 80, meal: 'Breakfast', zone: 'Hostel Zone A', time: '7 AM–9 AM', fulfil: 'Takeaway', problem: 'Affordable breakfast before classes.', didInstead: 'Skipped breakfast', votes: 29, user: 'Demo Student 10', source: 'Synthetic seed', created: 'Seeded' },
    { id: 11, food: 'Poha', cuisine: 'South Indian', diet: 'Vegetarian', min: 40, max: 70, meal: 'Breakfast', zone: 'Hostel Zone A', time: '7 AM–9 AM', fulfil: 'Takeaway', problem: 'Light, cheap breakfast.', didInstead: 'Campus canteen', votes: 17, user: 'Demo Student 11', source: 'Synthetic seed', created: 'Seeded' },
    { id: 12, food: 'Jain thali', cuisine: 'North Indian', diet: 'Jain', min: 120, max: 170, meal: 'Dinner', zone: 'Hostel Zone B', time: '7 PM–9 PM', fulfil: 'Delivery', problem: 'No clearly labelled Jain options nearby.', didInstead: 'Ordered a non-Jain thali', votes: 18, user: 'Demo Student 12', source: 'Synthetic seed', created: 'Seeded' },
    { id: 13, food: 'High-protein chicken meal', cuisine: 'North Indian', diet: 'Non-vegetarian', min: 120, max: 150, meal: 'Dinner', zone: 'Hostel Zone A', time: '7 PM–9 PM', fulfil: 'Delivery', problem: 'Protein-rich meals in this budget are scarce.', didInstead: 'Ordered regular biryani (above budget)', votes: 41, user: 'Demo Student 13', source: 'Synthetic seed', created: 'Seeded' },
    { id: 14, food: 'High-protein vegetarian meal', cuisine: 'North Indian', diet: 'Vegetarian', min: 120, max: 150, meal: 'Dinner', zone: 'Hostel Zone A', time: '7 PM–9 PM', fulfil: 'Delivery', problem: 'Wish there were protein-focused veg options at student prices.', didInstead: 'Skipped the extra protein', votes: 26, user: 'Demo Student 14', source: 'Synthetic seed', created: 'Seeded' },
  ],
  menu: [
    { id: 1, restaurant: 'Campus Bites (demo)', dish: 'Paneer Rice Bowl', cuisine: 'North Indian', price: 179, diet: 'Vegetarian', meal: 'Dinner', zone: 'Hostel Zone A', available: true },
    { id: 2, restaurant: 'Campus Bites (demo)', dish: 'Veg Thali', cuisine: 'North Indian', price: 159, diet: 'Vegetarian', meal: 'Dinner', zone: 'Hostel Zone A', available: true },
    { id: 3, restaurant: 'Campus Bites (demo)', dish: 'Chicken Biryani', cuisine: 'North Indian', price: 199, diet: 'Non-vegetarian', meal: 'Dinner', zone: 'Hostel Zone A', available: true },
    { id: 4, restaurant: 'Campus Bites (demo)', dish: 'Paneer Wrap', cuisine: 'North Indian', price: 149, diet: 'Vegetarian', meal: 'Lunch', zone: 'Hostel Zone A', available: true },
    { id: 5, restaurant: 'Wok Express (demo)', dish: 'Veg Hakka Noodles', cuisine: 'Chinese', price: 139, diet: 'Vegetarian', meal: 'Lunch', zone: 'Academic Block', available: true },
    { id: 6, restaurant: 'Wok Express (demo)', dish: 'Chicken Fried Rice', cuisine: 'Chinese', price: 189, diet: 'Non-vegetarian', meal: 'Dinner', zone: 'Academic Block', available: true },
    { id: 7, restaurant: 'South Corner (demo)', dish: 'Idli Sambar', cuisine: 'South Indian', price: 69, diet: 'Vegan', meal: 'Breakfast', zone: 'Hostel Zone A', available: true },
    { id: 8, restaurant: 'South Corner (demo)', dish: 'Poha', cuisine: 'South Indian', price: 59, diet: 'Vegetarian', meal: 'Breakfast', zone: 'Hostel Zone A', available: true },
    { id: 9, restaurant: 'South Corner (demo)', dish: 'Jain Thali', cuisine: 'North Indian', price: 149, diet: 'Jain', meal: 'Dinner', zone: 'Hostel Zone B', available: true },
    { id: 10, restaurant: 'Campus Bites (demo)', dish: 'Classic Burger', cuisine: 'Fast Food', price: 149, diet: 'No preference', meal: 'Late Night', zone: 'Hostel Zone B', available: false },
  ],
  experiments: [
    {
      id: 1,
      name: 'Student Paneer Meal Bowl',
      restaurant: 'Campus Bites (demo)',
      price: 129,
      target: 'Dinner · North Indian · Hostel Zone A',
      days: 14,
      ageDays: 14,
      status: 'completed',
      simulated: true,
      metrics: { orders: 187, conversion: 11.4, repeat: 22, rating: 4.3, contribution: 28.4 },
    },
    {
      id: 2,
      name: 'Budget Breakfast Combo',
      restaurant: 'South Corner (demo)',
      price: 89,
      target: 'Breakfast · South Indian · Hostel Zone A',
      days: 14,
      ageDays: 4,
      status: 'running',
      simulated: true,
      live: { orders: 38, conversion: 9.1, repeat: null, rating: 4.1 },
    },
  ],
  research: [],
  userVotes: [],
};

export function cloneSeed(): LabDatabase {
  return JSON.parse(JSON.stringify(SEED_DB)) as LabDatabase;
}

export function formatINR(n: number): string {
  return '₹' + Number(n || 0).toLocaleString('en-IN');
}

export function priceBand(n: number): number {
  return Math.round(n / 50) * 50;
}

export function normaliseFood(food: string): string {
  return String(food || '')
    .normalize('NFKC')
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function clusterKey(s: Pick<DemandSubmission, 'food' | 'meal' | 'cuisine' | 'diet' | 'zone' | 'min' | 'max' | 'time'>): string {
  return [
    normaliseFood(s.food),
    s.meal,
    s.cuisine,
    s.diet,
    s.zone,
    priceBand(s.min),
    priceBand(s.max),
    s.time,
  ]
    .join('|')
    .slice(0, FIELD_LIMITS.clusterKeyMax);
}

export function buildClusters(submissions: DemandSubmission[], userVotes: string[]): DemandCluster[] {
  const map: Record<string, DemandCluster> = {};
  for (const s of submissions) {
    const k = clusterKey(s);
    if (!map[k]) {
      map[k] = {
        key: k,
        food: s.food,
        meal: s.meal,
        cuisine: s.cuisine,
        diet: s.diet,
        zone: s.zone,
        min: s.min,
        max: s.max,
        time: s.time,
        count: 0,
        items: [],
        baseVotes: 0,
        interest: 0,
      };
    }
    map[k].count += 1;
    map[k].items.push(s);
    map[k].baseVotes += s.votes || 0;
  }

  const out = Object.values(map);
  for (const c of out) {
    c.interest = c.baseVotes + (userVotes.includes(c.key) ? 1 : 0);
  }
  out.sort((a, b) => b.interest - a.interest);
  return out;
}

export function gapFor(c: DemandCluster, menu: MenuItem[]): GapAssessment {
  const eligible = menu.filter(
    (m) =>
      m.cuisine === c.cuisine &&
      m.meal === c.meal &&
      m.price >= c.min &&
      m.price <= c.max &&
      m.available
  );
  if (eligible.length) {
    return { status: 'served', label: 'Served in demo menu', matches: eligible };
  }
  const similar = menu.filter((m) => m.cuisine === c.cuisine && m.meal === c.meal && m.available);
  if (similar.length) {
    return { status: 'price', label: 'Menu found, outside requested budget', matches: similar };
  }
  return { status: 'unmatched', label: 'No match in current demo menu subset', matches: [] };
}

export function scoreFor(c: DemandCluster, menu: MenuItem[]): DemandScore {
  const g = gapFor(c, menu);
  const V = Math.min(100, Math.round(c.interest / 1.2));
  const R = Math.min(100, c.count * 30);
  const stated = c.items
    .map((x) => Number(x.willingness))
    .filter((x) => Number.isFinite(x) && x >= 1 && x <= 5);
  const W = stated.length
    ? Math.round((stated.reduce((a, b) => a + b, 0) / stated.length) * 20)
    : 50;
  const G = g.status === 'served' ? 15 : g.status === 'price' ? 60 : 100;
  const F = 50;
  const D = Math.round(0.3 * V + 0.25 * R + 0.2 * W + 0.15 * G + 0.1 * F);
  return { V, R, W, G, F, D };
}

export function extractTags(s: Pick<DemandSubmission, 'food' | 'problem' | 'didInstead'>): string[] {
  const text = `${s.food || ''} ${s.problem || ''} ${s.didInstead || ''}`.toLowerCase();
  const t: string[] = [];
  if (/(paneer|dal|mutton|chicken|biryani|bowl|thali|momos|noodles)/.test(text)) t.push('specific dish');
  if (/(veg|vegetarian|vegan|jain|protein|healthy)/.test(text)) t.push('diet signal');
  if (/(budget|affordable|cheap|₹|\d{2,3})/.test(text)) t.push('budget signal');
  if (/(breakfast|lunch|afternoon|tea|snack|dinner|late|night)/.test(text)) t.push('time-of-day');
  if (/(hostel|academic|gate|library|class|college)/.test(text)) t.push('location signal');
  if (/(skip|couldn.t find|unavailable|too expensive|instead|elsewhere)/.test(text)) t.push('lost-demand signal');
  if (!t.length) t.push('general request');
  return t;
}

export function simulateMetrics(D: number, price: number, days: number, age: number): ExperimentMetrics {
  const total = 15 + Math.round(D * 0.9);
  const frac = Math.min(1, age / Math.max(1, days));
  return {
    orders: Math.round(total * frac),
    conversion: +(6 + D / 15).toFixed(1),
    repeat: age >= days ? +(8 + D / 12).toFixed(0) : null,
    rating: +(3.8 + Math.min(0.6, D / 100)).toFixed(1),
    contribution: +(price * 0.22).toFixed(1),
  };
}

export function countBy(submissions: DemandSubmission[], key: 'cuisine' | 'meal' | 'zone'): [string, number][] {
  const counts: Record<string, number> = {};
  for (const s of submissions) {
    const val = s[key];
    counts[val] = (counts[val] || 0) + 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}

export function bandBudgets(submissions: DemandSubmission[]): [string, number][] {
  return [
    ['Below ₹80', submissions.filter((c) => c.max <= 80).length],
    ['₹80–150', submissions.filter((c) => c.max > 80 && c.max <= 150).length],
    ['₹151–200', submissions.filter((c) => c.max > 150 && c.max <= 200).length],
    ['Above ₹200', submissions.filter((c) => c.max > 200).length],
  ];
}

export function matchCoverage(clusters: DemandCluster[], menu: MenuItem[]): number {
  if (!clusters.length) return 0;
  const matched = clusters.filter((c) => gapFor(c, menu).matches.length > 0).length;
  return Math.round((matched / clusters.length) * 100);
}

export function validateImportedDb(raw: unknown): LabDatabase {
  if (!raw || typeof raw !== 'object') {
    throw new Error('File must contain a JSON object.');
  }
  const d = raw as Partial<LabDatabase>;
  if (!Array.isArray(d.submissions) || !Array.isArray(d.menu) || !Array.isArray(d.experiments)) {
    throw new Error('Unrecognised file structure (expected submissions, menu, and experiments arrays).');
  }
  return {
    submissions: d.submissions,
    menu: d.menu,
    experiments: d.experiments,
    research: Array.isArray(d.research) ? d.research : [],
    userVotes: Array.isArray(d.userVotes) ? d.userVotes : [],
  };
}
