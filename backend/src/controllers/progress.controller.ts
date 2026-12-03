import type { Request, Response } from 'express';
import type { Types } from 'mongoose';
import { z } from 'zod';
import type { AuthRequest } from '../middlewares/auth.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { BodyMeasurement } from '../models/BodyMeasurement.js';
import { FoodLog } from '../models/FoodLog.js';
import { User } from '../models/User.js';
import { WorkoutSession } from '../models/WorkoutSession.js';
import { addDays, diffInDays, isDateString, startOfWeek } from '../utils/dates.js';
import { notFound } from '../utils/http.js';
import { computeDailyTotals } from './meals.controller.js';
import { resolveToday } from './schedule.controller.js';

const toggleStageSchema = z.object({
  stage: z.number().int().min(1).max(3),
  completed: z.boolean(),
});

function avg(nums: Array<number | null | undefined>): number | null {
  const valid = nums.filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
  if (valid.length === 0) return null;
  return Math.round((valid.reduce((s, n) => s + n, 0) / valid.length) * 10) / 10;
}

async function summarizePeriod(userId: Types.ObjectId, from: string, to: string) {
  const [measurements, foodLogs, sessions, bjjLogs] = await Promise.all([
    BodyMeasurement.find({ userId, date: { $gte: from, $lte: to } }).lean(),
    FoodLog.find({ userId, date: { $gte: from, $lte: to } }).lean(),
    WorkoutSession.countDocuments({ userId, status: 'completed', date: { $gte: from, $lte: to } }),
    ActivityLog.countDocuments({ userId, type: 'bjj', status: 'done', date: { $gte: from, $lte: to } }),
  ]);

  const byDate = new Map<string, typeof foodLogs>();
  for (const l of foodLogs) {
    if (l.status === 'missed') continue;
    byDate.set(l.date, [...(byDate.get(l.date) ?? []), l]);
  }
  const dailyTotals = [...byDate.values()].map((logs) => computeDailyTotals(logs));

  return {
    from,
    to,
    avgWeight: avg(measurements.map((m) => m.weight)),
    avgWaist: avg(measurements.map((m) => m.waist)),
    avgCalories: avg(dailyTotals.map((d) => d.calories)),
    avgProtein: avg(dailyTotals.map((d) => d.protein)),
    nutritionDays: dailyTotals.length,
    workoutsCompleted: sessions,
    bjjCompleted: bjjLogs,
  };
}

export async function overview(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const today = await resolveToday(req);
  const user = await User.findById(userId).lean();
  if (!user) throw notFound('Usuário');

  const fromA = isDateString(req.query.fromA) ? req.query.fromA : addDays(today, -13);
  const toA = isDateString(req.query.toA) ? req.query.toA : today;
  const fromB = isDateString(req.query.fromB) ? req.query.fromB : addDays(today, -27);
  const toB = isDateString(req.query.toB) ? req.query.toB : addDays(today, -14);

  const currentWeekStart = startOfWeek(today);
  const eightWeeksAgo = addDays(currentWeekStart, -7 * 7);
  const thirtyDaysAgo = addDays(today, -29);

  const [measurements, recentFoodLogs, recentSessions, recentBjjLogs, periodA, periodB] = await Promise.all([
    BodyMeasurement.find({ userId }).sort({ date: 1, createdAt: 1 }).limit(180).lean(),
    FoodLog.find({ userId, date: { $gte: thirtyDaysAgo, $lte: today } }).lean(),
    WorkoutSession.find(
      { userId, status: 'completed', date: { $gte: eightWeeksAgo, $lte: today } },
      { date: 1 },
    ).lean(),
    ActivityLog.find({ userId, type: 'bjj', status: 'done', date: { $gte: eightWeeksAgo, $lte: today } }).lean(),
    summarizePeriod(userId, fromA, toA),
    summarizePeriod(userId, fromB, toB),
  ]);

  // Série diária de nutrição (últimos 30 dias com registro)
  const foodByDate = new Map<string, typeof recentFoodLogs>();
  for (const l of recentFoodLogs) {
    foodByDate.set(l.date, [...(foodByDate.get(l.date) ?? []), l]);
  }
  const nutritionSeries = [...foodByDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, logs]) => ({ date, ...computeDailyTotals(logs) }));

  // Consistência semanal (últimas 8 semanas)
  const consistency = [];
  for (let w = 0; w < 8; w++) {
    const ws = addDays(eightWeeksAgo, w * 7);
    const we = addDays(ws, 6);
    const workouts = recentSessions.filter((s) => s.date >= ws && s.date <= we).length;
    const bjj = recentBjjLogs.filter((l) => l.date >= ws && l.date <= we).length;
    consistency.push({ weekStart: ws, workouts, bjj, total: workouts + bjj });
  }

  // Programa de 12 semanas
  const startDate = user.programStartDate ?? null;
  const elapsedDays = startDate ? diffInDays(today, startDate) : null;
  const currentWeek =
    elapsedDays === null ? null : elapsedDays < 0 ? 0 : Math.min(Math.floor(elapsedDays / 7) + 1, 12);

  res.json({
    today,
    measurements,
    nutritionSeries,
    consistency,
    comparison: { current: periodA, previous: periodB },
    program: {
      startDate,
      currentWeek,
      totalWeeks: 12,
      completedStages: user.completedProgramStages ?? [],
    },
  });
}

export async function toggleStage(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const { stage, completed } = toggleStageSchema.parse(req.body);
  const user = await User.findById(userId);
  if (!user) throw notFound('Usuário');

  const current = new Set<number>(user.completedProgramStages ?? []);
  if (completed) current.add(stage);
  else current.delete(stage);

  user.completedProgramStages = [...current].sort((a, b) => a - b);
  await user.save();
  res.json({ completedStages: user.completedProgramStages });
}
