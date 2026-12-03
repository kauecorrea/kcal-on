import type { Request, Response } from 'express';
import type { AuthRequest } from '../middlewares/auth.js';
import { Exercise } from '../models/Exercise.js';
import { WeeklySchedule } from '../models/WeeklySchedule.js';
import { WorkoutPlan } from '../models/WorkoutPlan.js';
import { getLastPerformances } from '../services/performance.service.js';
import { HttpError, notFound } from '../utils/http.js';
import { workoutPlanSchema } from '../validators/schemas.js';
import type { z } from 'zod';
import type { Types } from 'mongoose';

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function resolveExercises(
  userId: Types.ObjectId,
  input: z.infer<typeof workoutPlanSchema>['exercises'],
) {
  const resolved = [];
  for (const [index, e] of input.entries()) {
    let exercise = e.exerciseId ? await Exercise.findOne({ _id: e.exerciseId, userId }) : null;
    // Se o nome mudou, procura/cria um exercício com o novo nome para não
    // misturar históricos de exercícios diferentes.
    if (!exercise || exercise.name !== e.name) {
      exercise = await Exercise.findOneAndUpdate(
        { userId, name: e.name },
        { $setOnInsert: { userId, name: e.name, muscleGroups: e.muscleGroups ?? [] } },
        { upsert: true, new: true },
      );
    }
    if (!exercise) throw new HttpError(500, 'Falha ao resolver exercício');
    resolved.push({
      exerciseId: exercise._id,
      name: exercise.name,
      sets: e.sets,
      repsMin: e.repsMin,
      repsMax: e.repsMax,
      restSeconds: e.restSeconds,
      restLabel: e.restLabel ?? '',
      order: index + 1,
    });
  }
  return resolved;
}

export async function listWorkouts(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const plans = await WorkoutPlan.find({ userId, archived: false }).sort({ createdAt: 1 }).lean();
  const schedule = await WeeklySchedule.findOne({ userId }).lean();
  const weekdaysByPlan = new Map<string, number[]>();
  for (const d of schedule?.days ?? []) {
    if (d.workoutPlanId) {
      const key = d.workoutPlanId.toString();
      weekdaysByPlan.set(key, [...(weekdaysByPlan.get(key) ?? []), d.weekday]);
    }
  }
  res.json({
    workouts: plans.map((p) => ({
      ...p,
      weekdays: weekdaysByPlan.get(p._id.toString()) ?? [],
      totalSets: p.exercises.reduce((sum, e) => sum + e.sets, 0),
    })),
  });
}

export async function getWorkout(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const plan = await WorkoutPlan.findOne({ _id: req.params.id, userId }).lean();
  if (!plan) throw notFound('Treino');
  const lastPerformance = await getLastPerformances(
    userId,
    plan.exercises.map((e) => e.exerciseId),
  );
  res.json({
    workout: { ...plan, totalSets: plan.exercises.reduce((s, e) => s + e.sets, 0) },
    lastPerformance,
  });
}

export async function createWorkout(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const data = workoutPlanSchema.parse(req.body);
  let code = slugify(data.name) || 'treino';
  if (await WorkoutPlan.exists({ userId, code })) code = `${code}-${Date.now().toString(36)}`;
  const plan = await WorkoutPlan.create({
    userId,
    name: data.name,
    code,
    description: data.description ?? '',
    exercises: await resolveExercises(userId, data.exercises),
  });
  res.status(201).json({ workout: plan });
}

export async function updateWorkout(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const data = workoutPlanSchema.parse(req.body);
  const plan = await WorkoutPlan.findOne({ _id: req.params.id, userId });
  if (!plan) throw notFound('Treino');
  plan.name = data.name;
  plan.description = data.description ?? plan.description;
  plan.set('exercises', await resolveExercises(userId, data.exercises));
  await plan.save();
  res.json({ workout: plan });
}

export async function deleteWorkout(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const plan = await WorkoutPlan.findOne({ _id: req.params.id, userId });
  if (!plan) throw notFound('Treino');
  const schedule = await WeeklySchedule.findOne({ userId });
  if (schedule?.days.some((d) => d.workoutPlanId?.equals(plan._id))) {
    throw new HttpError(409, 'Remova este treino da agenda semanal antes de excluí-lo');
  }
  // Arquiva em vez de apagar: as sessões antigas continuam referenciando o plano.
  plan.archived = true;
  await plan.save();
  res.status(204).end();
}
