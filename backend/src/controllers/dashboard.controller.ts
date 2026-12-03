import type { Request, Response } from 'express';
import type { AuthRequest } from '../middlewares/auth.js';
import { BodyMeasurement } from '../models/BodyMeasurement.js';
import { FoodLog } from '../models/FoodLog.js';
import { User } from '../models/User.js';
import { WorkoutPlan } from '../models/WorkoutPlan.js';
import { WorkoutSession } from '../models/WorkoutSession.js';
import { ensureMealPlan } from '../services/provisioning.service.js';
import { buildWeek, computeStreak, findNextActivity, getScheduleMap } from '../services/week.service.js';
import { addDays, diffInDays, weekdayOf } from '../utils/dates.js';
import { notFound } from '../utils/http.js';
import { computeDailyTotals } from './meals.controller.js';
import { resolveToday } from './schedule.controller.js';
import { summarizeSets } from './sessions.controller.js';

function programProgress(startDate: string | null | undefined, today: string) {
  if (!startDate) return null;
  const days = diffInDays(today, startDate);
  if (days < 0) return { week: 0, totalWeeks: 12, phase: 'Ainda não iniciado', startDate };
  const week = Math.min(Math.floor(days / 7) + 1, 12);
  const phase =
    week <= 4 ? 'Adaptação e consistência' : week <= 8 ? 'Progressão' : 'Avaliação';
  return { week, totalWeeks: 12, phase, startDate, finished: days >= 84 };
}

export async function today(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const user = await User.findById(userId).lean();
  if (!user) throw notFound('Usuário');
  const date = await resolveToday(req);

  const scheduleMap = await getScheduleMap(userId);
  const planned = scheduleMap.get(weekdayOf(date)) ?? {
    type: 'rest' as const,
    label: 'Descanso',
    workoutPlanId: null,
  };

  const [plan, todaySessions, activeSession, latestWeight, week, streak, nextBjj, mealPlan, todayFoodLogs, weekFoodDates] =
    await Promise.all([
      planned.workoutPlanId
        ? WorkoutPlan.findOne({ _id: planned.workoutPlanId, userId }, { name: 1, description: 1, exercises: 1 }).lean()
        : null,
      WorkoutSession.find({ userId, date }).sort({ startedAt: -1 }).lean(),
      WorkoutSession.findOne({ userId, status: 'in_progress' }).sort({ startedAt: -1 }).lean(),
      BodyMeasurement.findOne({ userId, weight: { $ne: null } }).sort({ date: -1, createdAt: -1 }).lean(),
      buildWeek(userId, date, date),
      computeStreak(userId, date),
      findNextActivity(userId, date, 'bjj'),
      ensureMealPlan(userId),
      FoodLog.find({ userId, date }).lean(),
      FoodLog.distinct('date', {
        userId,
        status: { $in: ['completed', 'partial'] },
        date: { $gte: addDays(date, -6), $lte: date },
      }),
    ]);

  const consumed = computeDailyTotals(todayFoodLogs);
  const mealsCompleted = todayFoodLogs.filter(
    (l) => !l.isExtra && (l.status === 'completed' || l.status === 'partial'),
  ).length;

  res.json({
    date,
    user: { name: user.name },
    weight: latestWeight
      ? { value: latestWeight.weight, date: latestWeight.date, source: 'measurement' }
      : user.profile?.initialWeight
        ? { value: user.profile.initialWeight, date: null, source: 'profile' }
        : null,
    dailyTargets: user.dailyTargets,
    planned,
    plannedWorkout: plan
      ? {
          _id: plan._id,
          name: plan.name,
          description: plan.description,
          exerciseCount: plan.exercises.length,
          totalSets: plan.exercises.reduce((s, e) => s + e.sets, 0),
        }
      : null,
    todayStatus: week.days.find((d) => d.date === date)?.status ?? 'pending',
    todaySessions: todaySessions.map((s) => ({
      _id: s._id,
      workoutName: s.workoutName,
      status: s.status,
      ...summarizeSets(s.exercises),
    })),
    activeSession: activeSession
      ? {
          _id: activeSession._id,
          workoutName: activeSession.workoutName,
          date: activeSession.date,
          ...summarizeSets(activeSession.exercises),
        }
      : null,
    week: { weekStart: week.weekStart, summary: week.summary, days: week.days },
    streak,
    nextBjj,
    program: programProgress(user.programStartDate, date),
    nutrition: {
      consumed,
      mealsCompleted,
      mealsPlanned: mealPlan.meals.length,
      weekDaysLogged: weekFoodDates.length,
    },
  });
}
