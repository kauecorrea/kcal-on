import type { Request, Response } from 'express';
import type { AuthRequest } from '../middlewares/auth.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { User } from '../models/User.js';
import { WeeklySchedule } from '../models/WeeklySchedule.js';
import { WorkoutPlan } from '../models/WorkoutPlan.js';
import { buildWeek } from '../services/week.service.js';
import { isDateString, todayIn } from '../utils/dates.js';
import { HttpError, notFound } from '../utils/http.js';
import { activityLogSchema, scheduleSchema } from '../validators/schemas.js';

export async function resolveToday(req: Request): Promise<string> {
  const q = req.query.today ?? req.query.date;
  if (isDateString(q)) return q;
  const user = await User.findById((req as AuthRequest).userId).lean();
  return todayIn(user?.timezone ?? 'America/Sao_Paulo');
}

export async function getSchedule(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const schedule = await WeeklySchedule.findOne({ userId }).lean();
  if (!schedule) throw notFound('Agenda');
  res.json({ schedule: { days: [...schedule.days].sort((a, b) => a.weekday - b.weekday) } });
}

export async function updateSchedule(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const data = scheduleSchema.parse(req.body);

  const planIds = data.days.filter((d) => d.type === 'workout').map((d) => d.workoutPlanId);
  if (planIds.some((id) => !id)) {
    throw new HttpError(400, 'Selecione o treino para cada dia de musculação');
  }
  const plans = await WorkoutPlan.find({ userId, _id: { $in: planIds }, archived: false }).lean();
  const planById = new Map(plans.map((p) => [p._id.toString(), p]));
  if (new Set(planIds).size > 0 && [...new Set(planIds)].some((id) => !planById.has(id!))) {
    throw new HttpError(400, 'Treino inválido na agenda');
  }

  const days = data.days.map((d) => ({
    weekday: d.weekday,
    type: d.type,
    workoutPlanId: d.type === 'workout' ? d.workoutPlanId : null,
    label:
      d.type === 'workout'
        ? planById.get(d.workoutPlanId!)!.name
        : d.type === 'bjj'
          ? 'Jiu-jitsu'
          : 'Descanso',
  }));

  const schedule = await WeeklySchedule.findOneAndUpdate(
    { userId },
    { $set: { days } },
    { upsert: true, new: true },
  ).lean();
  res.json({ schedule: { days: [...schedule!.days].sort((a, b) => a.weekday - b.weekday) } });
}

export async function getWeek(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const today = await resolveToday(req);
  const ref = isDateString(req.query.week) ? req.query.week : today;
  res.json(await buildWeek(userId, ref, today));
}

export async function upsertActivityLog(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const data = activityLogSchema.parse(req.body);
  const log = await ActivityLog.findOneAndUpdate(
    { userId, date: data.date, type: data.type },
    { $set: { status: data.status, notes: data.notes ?? '' } },
    { upsert: true, new: true },
  );
  res.json({ log });
}

export async function deleteActivityLog(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const result = await ActivityLog.deleteOne({ _id: req.params.id, userId });
  if (result.deletedCount === 0) throw notFound('Registro');
  res.status(204).end();
}
