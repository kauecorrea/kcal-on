export type ActivityType = 'workout' | 'bjj' | 'rest';
export type DayStatus = 'done' | 'missed' | 'in_progress' | 'pending' | 'unlogged' | 'rest';
export type SessionStatus = 'in_progress' | 'completed' | 'abandoned';

export interface DailyTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  timezone: string;
  profile: {
    age: number | null;
    height: number | null;
    initialWeight: number | null;
    goal: string;
  };
  dailyTargets: DailyTargets;
  programStartDate: string | null;
  completedProgramStages?: number[];
  createdAt: string;
}

export interface PlanExercise {
  _id?: string;
  exerciseId: string;
  name: string;
  sets: number;
  repsMin: number;
  repsMax: number;
  restSeconds: number;
  restLabel: string;
  order: number;
}

export interface WorkoutPlan {
  _id: string;
  name: string;
  code: string;
  description: string;
  exercises: PlanExercise[];
  totalSets: number;
  weekdays?: number[];
}

export interface SessionSet {
  reps: number | null;
  weight: number | null;
  completed: boolean;
}

export interface SessionExercise {
  exerciseId: string;
  name: string;
  order: number;
  targetSets: number;
  repsMin: number;
  repsMax: number;
  restSeconds: number;
  completed: boolean;
  sets: SessionSet[];
  notes: string;
}

export interface SetSummary {
  completedSets: number;
  totalSets: number;
  volume: number;
  completedExercises: number;
}

export interface WorkoutSession extends Partial<SetSummary> {
  _id: string;
  workoutPlanId: string;
  workoutName: string;
  date: string;
  status: SessionStatus;
  exercises: SessionExercise[];
  notes: string;
  startedAt: string;
  finishedAt: string | null;
}

export interface SessionListItem extends SetSummary {
  _id: string;
  workoutPlanId: string;
  workoutName: string;
  date: string;
  status: SessionStatus;
  startedAt: string;
  finishedAt: string | null;
  notes: string;
  exerciseCount: number;
}

export interface LastPerformance {
  exerciseId: string;
  date: string;
  sessionId: string;
  sets: SessionSet[];
}

export interface PlannedActivity {
  type: ActivityType;
  label: string;
  workoutPlanId: string | null;
}

export interface WeekDay {
  date: string;
  weekday: number;
  isToday: boolean;
  planned: PlannedActivity;
  status: DayStatus;
  sessions: Array<{ _id: string; workoutName: string; status: SessionStatus; workoutPlanId: string }>;
  logs: Array<{ _id: string; type: ActivityType; status: 'done' | 'missed'; notes: string }>;
}

export interface WeekSummary {
  workouts: { done: number; planned: number };
  bjj: { done: number; planned: number };
}

export interface WeekResponse {
  weekStart: string;
  weekEnd: string;
  days: WeekDay[];
  summary: WeekSummary;
}

export interface ScheduleDay {
  weekday: number;
  type: ActivityType;
  workoutPlanId: string | null;
  label: string;
}

export interface DashboardToday {
  date: string;
  user: { name: string };
  weight: { value: number; date: string | null; source: 'measurement' | 'profile' } | null;
  dailyTargets: DailyTargets;
  planned: PlannedActivity;
  plannedWorkout: {
    _id: string;
    name: string;
    description: string;
    exerciseCount: number;
    totalSets: number;
  } | null;
  todayStatus: DayStatus;
  todaySessions: Array<SetSummary & { _id: string; workoutName: string; status: SessionStatus }>;
  activeSession: (SetSummary & { _id: string; workoutName: string; date: string }) | null;
  week: { weekStart: string; summary: WeekSummary; days: WeekDay[] };
  streak: number;
  nextBjj: { date: string; daysAway: number; label: string } | null;
  program: {
    week: number;
    totalWeeks: number;
    phase: string;
    startDate: string;
    finished?: boolean;
  } | null;
  nutrition?: {
    consumed: DailyTargets;
    mealsCompleted: number;
    mealsPlanned: number;
    weekDaysLogged: number;
  };
}

export interface FoodItem {
  name: string;
  quantity: number;
  unit?: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface PlannedMeal {
  _id: string;
  name: string;
  time: string;
  order: number;
  foods: FoodItem[];
}

export interface Substitution {
  original: string;
  replacement: string;
  note?: string;
}

export interface MealPlan {
  _id: string;
  name: string;
  meals: PlannedMeal[];
  substitutions: Substitution[];
}

export type FoodLogStatus = 'completed' | 'partial' | 'missed';

export interface FoodLog {
  _id: string;
  date: string;
  plannedMealId: string | null;
  mealName: string;
  time: string;
  isExtra: boolean;
  status: FoodLogStatus;
  foods: FoodItem[];
  notes: string;
  totals: DailyTargets;
}

export interface DailyFoodResponse {
  date: string;
  targets: DailyTargets;
  consumed: DailyTargets;
  remaining: DailyTargets;
  mealPlan: MealPlan;
  logs: FoodLog[];
}

export interface FoodHistoryEntry extends DailyTargets {
  date: string;
  mealsCompleted: number;
  logsCount: number;
}

export interface PeriodSummary {
  from: string;
  to: string;
  avgWeight: number | null;
  avgWaist: number | null;
  avgCalories: number | null;
  avgProtein: number | null;
  nutritionDays: number;
  workoutsCompleted: number;
  bjjCompleted: number;
}

export interface ProgressOverview {
  today: string;
  measurements: BodyMeasurement[];
  nutritionSeries: Array<DailyTargets & { date: string }>;
  consistency: Array<{ weekStart: string; workouts: number; bjj: number; total: number }>;
  comparison: { current: PeriodSummary; previous: PeriodSummary };
  program: {
    startDate: string | null;
    currentWeek: number | null;
    totalWeeks: number;
    completedStages: number[];
  };
}

export interface SupplementLog {
  _id: string;
  date: string;
  supplement: string;
  quantity: number;
  unit: string;
  time: string;
  completed: boolean;
  notes: string;
}

export interface ExerciseHistoryEntry {
  sessionId: string;
  workoutName: string;
  date: string;
  repsMin: number;
  repsMax: number;
  sets: SessionSet[];
  notes: string;
  topWeight: number;
  estimated1RM: number;
  volume: number;
  hitTopOfRange: boolean;
}

export interface BodyMeasurement {
  _id: string;
  date: string;
  weight: number | null;
  waist: number | null;
  abdomen: number | null;
  arm: number | null;
  chest: number | null;
  leg: number | null;
  notes: string;
}
