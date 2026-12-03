import type { Request, Response } from 'express';
import type { AuthRequest } from '../middlewares/auth.js';
import { FoodLog } from '../models/FoodLog.js';
import { User } from '../models/User.js';
import { ensureMealPlan } from '../services/provisioning.service.js';
import { addDays, isDateString } from '../utils/dates.js';
import { notFound } from '../utils/http.js';
import { foodLogCreateSchema, foodLogUpdateSchema, mealPlanUpdateSchema } from '../validators/schemas.js';
import { resolveToday } from './schedule.controller.js';

type MacroItem = { calories: number; protein: number; carbs: number; fat: number };

export function sumMacros(items: MacroItem[]) {
  const totals = { calories: 0, protein: 0, carbs: 0, fat: 0 };
  for (const item of items) {
    totals.calories += item.calories;
    totals.protein += item.protein;
    totals.carbs += item.carbs;
    totals.fat += item.fat;
  }
  return {
    calories: Math.round(totals.calories),
    protein: Math.round(totals.protein * 10) / 10,
    carbs: Math.round(totals.carbs * 10) / 10,
    fat: Math.round(totals.fat * 10) / 10,
  };
}

/** Calcula o consumo diário a partir dos registros (não contabiliza refeições "missed"). */
export function computeDailyTotals(logs: Array<{ status: string; foods: MacroItem[] }>) {
  const activeFoods = logs.filter((l) => l.status !== 'missed').flatMap((l) => l.foods);
  return sumMacros(activeFoods);
}

export async function getMealPlan(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const mealPlan = await ensureMealPlan(userId);
  res.json({ mealPlan });
}

export async function updateMealPlan(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const data = mealPlanUpdateSchema.parse(req.body);
  const plan = await ensureMealPlan(userId);

  if (data.name !== undefined) plan.name = data.name;
  if (data.meals !== undefined) {
    plan.set(
      'meals',
      data.meals.map((m, i) => ({
        ...(m._id ? { _id: m._id } : {}),
        name: m.name,
        time: m.time,
        order: i + 1,
        foods: m.foods.map((f) => ({ ...f, unit: f.unit ?? 'g' })),
      })),
    );
  }
  if (data.substitutions !== undefined) {
    plan.set(
      'substitutions',
      data.substitutions.map((s) => ({ ...s, note: s.note ?? 'Aproximação nutricional' })),
    );
  }

  await plan.save();
  res.json({ mealPlan: plan });
}

export async function getDailyFoodLogs(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const date = await resolveToday(req);
  const [user, mealPlan, logs] = await Promise.all([
    User.findById(userId).lean(),
    ensureMealPlan(userId),
    FoodLog.find({ userId, date }).sort({ time: 1, createdAt: 1 }).lean(),
  ]);
  if (!user) throw notFound('Usuário');

  const consumed = computeDailyTotals(logs);
  const targets = user.dailyTargets ?? { calories: 2400, protein: 139, carbs: 302, fat: 68 };
  const remaining = {
    calories: Math.round(targets.calories - consumed.calories),
    protein: Math.round((targets.protein - consumed.protein) * 10) / 10,
    carbs: Math.round((targets.carbs - consumed.carbs) * 10) / 10,
    fat: Math.round((targets.fat - consumed.fat) * 10) / 10,
  };

  res.json({
    date,
    targets,
    consumed,
    remaining,
    mealPlan,
    logs: logs.map((l) => ({ ...l, totals: l.status === 'missed' ? sumMacros([]) : sumMacros(l.foods) })),
  });
}

export async function upsertFoodLog(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const data = foodLogCreateSchema.parse(req.body);
  const foods = data.status === 'missed' ? [] : data.foods.map((f) => ({ ...f, unit: f.unit ?? 'g' }));

  let log;
  if (data.plannedMealId && !data.isExtra) {
    log = await FoodLog.findOneAndUpdate(
      { userId, date: data.date, plannedMealId: data.plannedMealId, isExtra: false },
      {
        $set: {
          mealName: data.mealName,
          time: data.time ?? '',
          status: data.status,
          foods,
          notes: data.notes ?? '',
        },
      },
      { upsert: true, new: true },
    );
  } else {
    log = await FoodLog.create({
      userId,
      date: data.date,
      plannedMealId: null,
      mealName: data.mealName,
      time: data.time ?? '',
      isExtra: data.isExtra ?? true,
      status: data.status,
      foods,
      notes: data.notes ?? '',
    });
  }

  res.status(201).json({ log });
}

export async function updateFoodLog(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const data = foodLogUpdateSchema.parse(req.body);
  const log = await FoodLog.findOne({ _id: req.params.id, userId });
  if (!log) throw notFound('Registro alimentar');

  if (data.mealName !== undefined) log.mealName = data.mealName;
  if (data.time !== undefined) log.time = data.time;
  if (data.status !== undefined) log.status = data.status;
  if (data.notes !== undefined) log.notes = data.notes;
  if (data.foods !== undefined) {
    log.set(
      'foods',
      data.foods.map((f) => ({ ...f, unit: f.unit ?? 'g' })),
    );
  }

  await log.save();
  res.json({ log });
}

export async function deleteFoodLog(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const result = await FoodLog.deleteOne({ _id: req.params.id, userId });
  if (result.deletedCount === 0) throw notFound('Registro alimentar');
  res.status(204).end();
}

export async function getFoodHistory(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const today = await resolveToday(req);
  const days = Math.min(Math.max(Number(req.query.days ?? 14) || 14, 1), 90);
  const from = isDateString(req.query.from) ? req.query.from : addDays(today, -(days - 1));
  const to = isDateString(req.query.to) ? req.query.to : today;

  const logs = await FoodLog.find({ userId, date: { $gte: from, $lte: to } }).lean();
  const byDate = new Map<string, typeof logs>();
  for (const l of logs) {
    byDate.set(l.date, [...(byDate.get(l.date) ?? []), l]);
  }

  const entries = [...byDate.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, dayLogs]) => ({
      date,
      ...computeDailyTotals(dayLogs),
      mealsCompleted: dayLogs.filter((l) => l.status === 'completed' || l.status === 'partial').length,
      logsCount: dayLogs.length,
    }));

  res.json({ from, to, entries });
}
