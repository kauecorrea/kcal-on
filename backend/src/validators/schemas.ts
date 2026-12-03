import { z } from 'zod';
import { Types } from 'mongoose';
import { isDateString } from '../utils/dates.js';

export const objectId = z
  .string()
  .refine((v) => Types.ObjectId.isValid(v), { message: 'ID inválido' });

export const dateString = z.string().refine(isDateString, { message: 'Data deve estar no formato YYYY-MM-DD' });

const optionalNumber = (min = 0, max = 10_000) => z.number().min(min).max(max).nullable().optional();

// ---------- Auth ----------
export const registerSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(120),
  password: z.string().min(8, 'A senha deve ter pelo menos 8 caracteres').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

// ---------- Perfil ----------
export const profileUpdateSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  timezone: z.string().max(60).optional(),
  programStartDate: dateString.nullable().optional(),
  profile: z
    .object({
      age: optionalNumber(1, 120),
      height: optionalNumber(50, 260),
      initialWeight: optionalNumber(20, 400),
      goal: z.string().max(60).optional(),
    })
    .optional(),
  dailyTargets: z
    .object({
      calories: z.number().min(0).max(10_000).optional(),
      protein: z.number().min(0).max(1_000).optional(),
      carbs: z.number().min(0).max(2_000).optional(),
      fat: z.number().min(0).max(1_000).optional(),
    })
    .optional(),
});

// ---------- Treinos (fichas) ----------
const planExerciseInput = z
  .object({
    exerciseId: objectId.optional(),
    name: z.string().trim().min(1).max(100),
    muscleGroups: z.array(z.string().max(30)).max(10).optional(),
    sets: z.number().int().min(1).max(20),
    repsMin: z.number().int().min(1).max(100),
    repsMax: z.number().int().min(1).max(100),
    restSeconds: z.number().int().min(0).max(1_800),
    restLabel: z.string().max(30).optional(),
  })
  .refine((e) => e.repsMax >= e.repsMin, { message: 'repsMax deve ser ≥ repsMin', path: ['repsMax'] });

export const workoutPlanSchema = z.object({
  name: z.string().trim().min(1).max(60),
  description: z.string().max(200).optional(),
  exercises: z.array(planExerciseInput).max(30),
});

// ---------- Sessões ----------
export const startSessionSchema = z.object({
  workoutPlanId: objectId,
  date: dateString,
});

const sessionSetInput = z.object({
  reps: z.number().int().min(0).max(200).nullable(),
  weight: z.number().min(0).max(1_000).nullable(),
  completed: z.boolean(),
});

const sessionExerciseInput = z.object({
  exerciseId: objectId,
  completed: z.boolean(),
  sets: z.array(sessionSetInput).max(20),
  notes: z.string().max(1_000).default(''),
});

export const updateSessionSchema = z.object({
  exercises: z.array(sessionExerciseInput).max(40).optional(),
  notes: z.string().max(2_000).optional(),
  status: z.enum(['in_progress', 'completed', 'abandoned']).optional(),
  date: dateString.optional(),
});

// ---------- Agenda ----------
export const scheduleSchema = z.object({
  days: z
    .array(
      z.object({
        weekday: z.number().int().min(0).max(6),
        type: z.enum(['workout', 'bjj', 'rest']),
        workoutPlanId: objectId.nullable().optional(),
        label: z.string().max(40).optional(),
      }),
    )
    .length(7)
    .refine((days) => new Set(days.map((d) => d.weekday)).size === 7, {
      message: 'Cada dia da semana deve aparecer exatamente uma vez',
    }),
});

export const activityLogSchema = z.object({
  date: dateString,
  type: z.enum(['workout', 'bjj', 'rest']),
  status: z.enum(['done', 'missed']),
  notes: z.string().max(500).optional(),
});

// ---------- Medidas ----------
export const measurementSchema = z.object({
  date: dateString,
  weight: optionalNumber(20, 400),
  waist: optionalNumber(20, 300),
  abdomen: optionalNumber(20, 300),
  arm: optionalNumber(10, 100),
  chest: optionalNumber(30, 250),
  leg: optionalNumber(20, 150),
  notes: z.string().max(1_000).optional(),
});

// ---------- Alimentação ----------
const foodItemInput = z.object({
  name: z.string().trim().min(1).max(100),
  quantity: z.number().min(0).max(10_000),
  unit: z.string().max(20).optional(),
  calories: z.number().min(0).max(10_000),
  protein: z.number().min(0).max(1_000),
  carbs: z.number().min(0).max(2_000),
  fat: z.number().min(0).max(1_000),
});

export const mealPlanUpdateSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  meals: z
    .array(
      z.object({
        _id: objectId.optional(),
        name: z.string().trim().min(1).max(80),
        time: z.string().trim().min(1).max(20),
        foods: z.array(foodItemInput).max(30),
      }),
    )
    .max(20)
    .optional(),
  substitutions: z
    .array(
      z.object({
        original: z.string().trim().min(1).max(120),
        replacement: z.string().trim().min(1).max(120),
        note: z.string().max(120).optional(),
      }),
    )
    .max(50)
    .optional(),
});

export const foodLogCreateSchema = z.object({
  date: dateString,
  plannedMealId: objectId.nullable().optional(),
  mealName: z.string().trim().min(1).max(80),
  time: z.string().max(20).optional(),
  isExtra: z.boolean().optional(),
  status: z.enum(['completed', 'partial', 'missed']).default('completed'),
  foods: z.array(foodItemInput).max(40),
  notes: z.string().max(500).optional(),
});

export const foodLogUpdateSchema = z.object({
  mealName: z.string().trim().min(1).max(80).optional(),
  time: z.string().max(20).optional(),
  status: z.enum(['completed', 'partial', 'missed']).optional(),
  foods: z.array(foodItemInput).max(40).optional(),
  notes: z.string().max(500).optional(),
});

// ---------- Suplementação ----------
export const supplementLogSchema = z.object({
  date: dateString,
  supplement: z.string().trim().min(1).max(80),
  quantity: z.number().min(0).max(1_000),
  unit: z.string().max(20).optional(),
  time: z.string().max(20).optional(),
  completed: z.boolean().default(true),
  notes: z.string().max(300).optional(),
});
