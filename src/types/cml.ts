export type RoleId = 'student' | 'restaurant' | 'swiggy' | 'admin';

export type CuisineType =
  | 'North Indian'
  | 'South Indian'
  | 'Chinese'
  | 'Italian'
  | 'Fast Food'
  | 'Street Food'
  | 'Desserts'
  | 'Other';

export type DietType =
  | 'No preference'
  | 'Vegetarian'
  | 'Vegan'
  | 'Non-vegetarian'
  | 'Eggetarian'
  | 'Jain';

export type MealType =
  | 'Breakfast'
  | 'Lunch'
  | 'Evening Snacks'
  | 'Dinner'
  | 'Late Night';

export type ZoneType =
  | 'Hostel Zone A'
  | 'Hostel Zone B'
  | 'Academic Block'
  | 'Main Gate'
  | 'Library Zone';

export type FulfilmentType = 'Delivery' | 'Takeaway' | 'Dine-out';

export type ResearchMethod =
  | 'Student interview'
  | 'Student survey'
  | 'Restaurant interview'
  | 'Campus observation'
  | 'Prototype feedback';

export interface DemandSubmission {
  id: string | number;
  cloudId?: string;
  food: string;
  cuisine: CuisineType;
  diet: DietType;
  min: number;
  max: number;
  meal: MealType;
  zone: ZoneType;
  time: string;
  fulfil: FulfilmentType;
  willingness?: number;
  problem: string;
  didInstead: string;
  votes: number;
  user: string;
  source: 'Synthetic seed' | 'Current session' | 'Cloud synced';
  created: string;
}

export interface MenuItem {
  id: number;
  restaurant: string;
  dish: string;
  cuisine: CuisineType;
  price: number;
  diet: DietType;
  meal: MealType;
  zone: ZoneType;
  available: boolean;
}

export interface ExperimentMetrics {
  orders: number;
  conversion: number | null;
  repeat?: number | null;
  rating: number;
  contribution?: number;
}

export interface MenuExperiment {
  id: string | number;
  cloudId?: string;
  name: string;
  restaurant: string;
  price: number;
  target: string;
  days: number;
  ageDays: number;
  status: 'running' | 'completed';
  simulated: boolean;
  metrics?: ExperimentMetrics;
  live?: ExperimentMetrics;
}

export interface ResearchRecord {
  id: string | number;
  cloudId?: string;
  method: ResearchMethod;
  sample: number;
  date: string;
  finding: string;
  limits: string;
}

export interface LabDatabase {
  submissions: DemandSubmission[];
  menu: MenuItem[];
  experiments: MenuExperiment[];
  research: ResearchRecord[];
  userVotes: string[];
}

export interface DemandCluster {
  key: string;
  food: string;
  meal: MealType;
  cuisine: CuisineType;
  diet: DietType;
  zone: ZoneType;
  min: number;
  max: number;
  time: string;
  count: number;
  items: DemandSubmission[];
  baseVotes: number;
  interest: number;
}

export interface GapAssessment {
  status: 'served' | 'price' | 'unmatched';
  label: string;
  matches: MenuItem[];
}

export interface DemandScore {
  V: number;
  R: number;
  W: number;
  G: number;
  F: number;
  D: number;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'neutral' | 'success' | 'error';
}

export interface DocumentAnalysisResult {
  summary: string;
  keyPoints: string[];
  extractedItems: { label: string; value: string }[];
  answer: string;
  limitations: string;
}
