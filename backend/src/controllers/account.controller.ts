import type { Request, Response } from 'express';
import { z } from 'zod';
import type { AuthRequest } from '../middlewares/auth.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { BodyMeasurement } from '../models/BodyMeasurement.js';
import { Exercise } from '../models/Exercise.js';
import { FoodLog } from '../models/FoodLog.js';
import { MealPlan } from '../models/MealPlan.js';
import { SupplementLog } from '../models/SupplementLog.js';
import { User } from '../models/User.js';
import { WeeklySchedule } from '../models/WeeklySchedule.js';
import { WorkoutPlan } from '../models/WorkoutPlan.js';
import { WorkoutSession } from '../models/WorkoutSession.js';
import { notFound } from '../utils/http.js';

export async function exportData(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const [
    user,
    exercises,
    workoutPlans,
    workoutSessions,
    weeklySchedule,
    activityLogs,
    mealPlan,
    foodLogs,
    measurements,
    supplementLogs,
  ] = await Promise.all([
    User.findById(userId).lean(),
    Exercise.find({ userId }).lean(),
    WorkoutPlan.find({ userId }).lean(),
    WorkoutSession.find({ userId }).lean(),
    WeeklySchedule.findOne({ userId }).lean(),
    ActivityLog.find({ userId }).lean(),
    MealPlan.findOne({ userId }).lean(),
    FoodLog.find({ userId }).lean(),
    BodyMeasurement.find({ userId }).lean(),
    SupplementLog.find({ userId }).lean(),
  ]);
  if (!user) throw notFound('Usuário');

  res.json({
    version: 1,
    exportedAt: new Date().toISOString(),
    user: {
      name: user.name,
      timezone: user.timezone,
      profile: user.profile,
      dailyTargets: user.dailyTargets,
      programStartDate: user.programStartDate,
      completedProgramStages: user.completedProgramStages ?? [],
    },
    exercises,
    workoutPlans,
    workoutSessions,
    weeklySchedule,
    activityLogs,
    mealPlan,
    foodLogs,
    measurements,
    supplementLogs,
  });
}

const backupSchema = z.object({
  version: z.number().int().optional(),
  user: z
    .object({
      name: z.string().optional(),
      timezone: z.string().optional(),
      profile: z.record(z.unknown()).optional(),
      dailyTargets: z.record(z.unknown()).optional(),
      programStartDate: z.string().nullable().optional(),
      completedProgramStages: z.array(z.number()).optional(),
    })
    .optional(),
  measurements: z.array(z.record(z.unknown())).optional(),
  supplementLogs: z.array(z.record(z.unknown())).optional(),
  foodLogs: z.array(z.record(z.unknown())).optional(),
});

/**
 * Restaura registros históricos (medidas, alimentação e suplementação) e
 * configurações de perfil a partir de um backup exportado.
 */
export async function importData(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const data = backupSchema.parse(req.body);
  const user = await User.findById(userId);
  if (!user) throw notFound('Usuário');

  if (data.user) {
    if (data.user.name) user.name = data.user.name;
    if (data.user.timezone) user.timezone = data.user.timezone;
    if (data.user.programStartDate !== undefined) user.programStartDate = data.user.programStartDate;
    if (data.user.completedProgramStages) user.completedProgramStages = data.user.completedProgramStages;
    if (data.user.dailyTargets) user.set('dailyTargets', data.user.dailyTargets);
    if (data.user.profile) user.set('profile', data.user.profile);
    await user.save();
  }

  let restored = 0;
  if (data.measurements?.length) {
    for (const m of data.measurements) {
      if (typeof m.date !== 'string') continue;
      await BodyMeasurement.findOneAndUpdate(
        { userId, date: m.date },
        {
          $setOnInsert: {
            userId,
            date: m.date,
            weight: (m.weight as number | null) ?? null,
            waist: (m.waist as number | null) ?? null,
            abdomen: (m.abdomen as number | null) ?? null,
            arm: (m.arm as number | null) ?? null,
            chest: (m.chest as number | null) ?? null,
            leg: (m.leg as number | null) ?? null,
            notes: typeof m.notes === 'string' ? m.notes : '',
          },
        },
        { upsert: true },
      );
      restored += 1;
    }
  }

  if (data.supplementLogs?.length) {
    for (const s of data.supplementLogs) {
      if (typeof s.date !== 'string' || typeof s.supplement !== 'string') continue;
      await SupplementLog.create({
        userId,
        date: s.date,
        supplement: s.supplement,
        quantity: Number(s.quantity) || 0,
        unit: typeof s.unit === 'string' ? s.unit : 'g',
        time: typeof s.time === 'string' ? s.time : '',
        completed: s.completed !== false,
        notes: typeof s.notes === 'string' ? s.notes : '',
      });
      restored += 1;
    }
  }

  if (data.foodLogs?.length) {
    for (const f of data.foodLogs) {
      if (typeof f.date !== 'string' || typeof f.mealName !== 'string') continue;
      await FoodLog.create({
        userId,
        date: f.date,
        mealName: f.mealName,
        time: typeof f.time === 'string' ? f.time : '',
        isExtra: Boolean(f.isExtra),
        status: (['completed', 'partial', 'missed'].includes(String(f.status)) ? f.status : 'completed') as
          | 'completed'
          | 'partial'
          | 'missed',
        foods: Array.isArray(f.foods) ? f.foods : [],
        notes: typeof f.notes === 'string' ? f.notes : '',
      });
      restored += 1;
    }
  }

  res.json({ ok: true, restored });
}

export async function deleteAccount(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  await Promise.all([
    Exercise.deleteMany({ userId }),
    WorkoutPlan.deleteMany({ userId }),
    WorkoutSession.deleteMany({ userId }),
    WeeklySchedule.deleteOne({ userId }),
    ActivityLog.deleteMany({ userId }),
    MealPlan.deleteOne({ userId }),
    FoodLog.deleteMany({ userId }),
    BodyMeasurement.deleteMany({ userId }),
    SupplementLog.deleteMany({ userId }),
    User.deleteOne({ _id: userId }),
  ]);
  res.status(204).end();
}
