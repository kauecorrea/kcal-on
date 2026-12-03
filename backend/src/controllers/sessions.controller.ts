import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import type { AuthRequest } from '../middlewares/auth.js';
import { Exercise } from '../models/Exercise.js';
import { WorkoutPlan } from '../models/WorkoutPlan.js';
import { WorkoutSession } from '../models/WorkoutSession.js';
import { getLastPerformances } from '../services/performance.service.js';
import { isDateString } from '../utils/dates.js';
import { HttpError, notFound } from '../utils/http.js';
import { startSessionSchema, updateSessionSchema } from '../validators/schemas.js';

type SessionSet = { reps?: number | null; weight?: number | null; completed: boolean };

export function summarizeSets(exercises: Array<{ sets: SessionSet[]; completed?: boolean | null }>) {
  let completedSets = 0;
  let totalSets = 0;
  let volume = 0;
  let completedExercises = 0;
  for (const e of exercises) {
    if (e.completed) completedExercises += 1;
    for (const s of e.sets) {
      totalSets += 1;
      if (s.completed) {
        completedSets += 1;
        volume += (s.reps ?? 0) * (s.weight ?? 0);
      }
    }
  }
  return { completedSets, totalSets, volume: Math.round(volume), completedExercises };
}

export async function startSession(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const data = startSessionSchema.parse(req.body);

  const existing = await WorkoutSession.findOne({
    userId,
    workoutPlanId: data.workoutPlanId,
    date: data.date,
    status: 'in_progress',
  });
  if (existing) return res.json({ session: existing, resumed: true });

  const plan = await WorkoutPlan.findOne({ _id: data.workoutPlanId, userId });
  if (!plan) throw notFound('Treino');

  const last = await getLastPerformances(
    userId,
    plan.exercises.map((e) => e.exerciseId),
  );

  const exercises = [...plan.exercises]
    .sort((a, b) => a.order - b.order)
    .map((e) => {
      const previous = last[e.exerciseId.toString()]?.sets ?? [];
      return {
        exerciseId: e.exerciseId,
        name: e.name,
        order: e.order,
        targetSets: e.sets,
        repsMin: e.repsMin,
        repsMax: e.repsMax,
        restSeconds: e.restSeconds,
        completed: false,
        notes: '',
        // Pré-preenche a carga com a última utilizada (o usuário confirma/ajusta).
        sets: Array.from({ length: e.sets }, (_, i) => ({
          reps: null,
          weight: previous[i]?.weight ?? previous[previous.length - 1]?.weight ?? null,
          completed: false,
        })),
      };
    });

  const session = await WorkoutSession.create({
    userId,
    workoutPlanId: plan._id,
    workoutName: plan.name,
    date: data.date,
    status: 'in_progress',
    exercises,
    startedAt: new Date(),
  });
  return res.status(201).json({ session, resumed: false });
}

export async function listSessions(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const { from, to, status } = req.query;
  const limit = Math.min(Number(req.query.limit ?? 30) || 30, 100);
  const page = Math.max(Number(req.query.page ?? 1) || 1, 1);

  const filter: Record<string, unknown> = { userId };
  const dateFilter: Record<string, string> = {};
  if (isDateString(from)) dateFilter.$gte = from;
  if (isDateString(to)) dateFilter.$lte = to;
  if (Object.keys(dateFilter).length) filter.date = dateFilter;
  if (typeof status === 'string' && ['in_progress', 'completed', 'abandoned'].includes(status)) {
    filter.status = status;
  }

  const [items, total] = await Promise.all([
    WorkoutSession.find(filter)
      .sort({ date: -1, startedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    WorkoutSession.countDocuments(filter),
  ]);

  res.json({
    sessions: items.map((s) => ({
      _id: s._id,
      workoutPlanId: s.workoutPlanId,
      workoutName: s.workoutName,
      date: s.date,
      status: s.status,
      startedAt: s.startedAt,
      finishedAt: s.finishedAt,
      notes: s.notes,
      exerciseCount: s.exercises.length,
      ...summarizeSets(s.exercises),
    })),
    total,
    page,
    pages: Math.ceil(total / limit),
  });
}

export async function getActiveSession(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const session = await WorkoutSession.findOne({ userId, status: 'in_progress' })
    .sort({ startedAt: -1 })
    .lean();
  res.json({ session });
}

export async function getSession(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const session = await WorkoutSession.findOne({ _id: req.params.id, userId }).lean();
  if (!session) throw notFound('Sessão');
  const lastPerformance = await getLastPerformances(
    userId,
    session.exercises.map((e) => e.exerciseId),
    session._id,
  );
  res.json({ session: { ...session, ...summarizeSets(session.exercises) }, lastPerformance });
}

export async function updateSession(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const data = updateSessionSchema.parse(req.body);
  const session = await WorkoutSession.findOne({ _id: req.params.id, userId });
  if (!session) throw notFound('Sessão');

  if (data.exercises) {
    for (const input of data.exercises) {
      const target = session.exercises.find((e) => e.exerciseId.equals(input.exerciseId));
      if (!target) throw new HttpError(400, 'Exercício não pertence a esta sessão');
      target.completed = input.completed;
      target.notes = input.notes;
      target.set('sets', input.sets);
    }
  }
  if (data.notes !== undefined) session.notes = data.notes;
  if (data.date !== undefined) session.date = data.date;
  if (data.status && data.status !== session.status) {
    session.status = data.status;
    if (data.status === 'completed' || data.status === 'abandoned') {
      session.finishedAt = session.finishedAt ?? new Date();
    } else {
      session.finishedAt = null;
    }
  }
  await session.save();
  res.json({ session: { ...session.toObject(), ...summarizeSets(session.exercises) } });
}

export async function deleteSession(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const result = await WorkoutSession.deleteOne({ _id: req.params.id, userId });
  if (result.deletedCount === 0) throw notFound('Sessão');
  res.status(204).end();
}

export async function exerciseHistory(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const exerciseId = new Types.ObjectId(String(req.params.exerciseId));
  const exercise = await Exercise.findOne({ _id: exerciseId, userId }).lean();
  if (!exercise) throw notFound('Exercício');

  const limit = Math.min(Number(req.query.limit ?? 50) || 50, 200);
  const sessions = await WorkoutSession.find({
    userId,
    status: 'completed',
    'exercises.exerciseId': exerciseId,
  })
    .sort({ date: -1, finishedAt: -1 })
    .limit(limit)
    .lean();

  const entries = sessions
    .map((s) => {
      const e = s.exercises.find((x) => x.exerciseId.equals(exerciseId))!;
      const done = e.sets.filter((x) => x.completed);
      const topWeight = done.reduce((m, x) => Math.max(m, x.weight ?? 0), 0);
      // 1RM estimado (Epley) — apenas referência de tendência
      const est1rm = done.reduce((m, x) => {
        const w = x.weight ?? 0;
        const r = x.reps ?? 0;
        return w > 0 && r > 0 ? Math.max(m, w * (1 + r / 30)) : m;
      }, 0);
      return {
        sessionId: s._id,
        workoutName: s.workoutName,
        date: s.date,
        repsMin: e.repsMin,
        repsMax: e.repsMax,
        sets: e.sets,
        notes: e.notes,
        topWeight,
        estimated1RM: Math.round(est1rm * 10) / 10,
        volume: Math.round(done.reduce((v, x) => v + (x.reps ?? 0) * (x.weight ?? 0), 0)),
        hitTopOfRange:
          done.length >= e.targetSets && done.every((x) => (x.reps ?? 0) >= e.repsMax),
      };
    })
    .filter((e) => e.sets.some((s) => s.completed));

  res.json({ exercise, entries });
}
