import { Types } from 'mongoose';
import { DEFAULT_MEALS, DEFAULT_SUBSTITUTIONS } from '../config/defaultNutrition.js';
import { DEFAULT_SCHEDULE, DEFAULT_WORKOUTS } from '../config/defaultProgram.js';
import { Exercise } from '../models/Exercise.js';
import { MealPlan } from '../models/MealPlan.js';
import { WeeklySchedule } from '../models/WeeklySchedule.js';
import { WorkoutPlan } from '../models/WorkoutPlan.js';

/**
 * Garante que o usuário possua um plano alimentar padrão (idempotente).
 * Também atende contas criadas antes da Fase 2.
 */
export async function ensureMealPlan(userId: Types.ObjectId) {
  return MealPlan.findOneAndUpdate(
    { userId },
    {
      $setOnInsert: {
        userId,
        name: 'Plano alimentar',
        meals: DEFAULT_MEALS,
        substitutions: DEFAULT_SUBSTITUTIONS,
      },
    },
    { upsert: true, new: true },
  );
}

/**
 * Cria (de forma idempotente) os exercícios, os quatro treinos e a agenda
 * semanal padrão para um usuário.
 */
export async function provisionDefaultProgram(userId: Types.ObjectId): Promise<void> {
  const planIdsByCode = new Map<string, Types.ObjectId>();

  for (const workout of DEFAULT_WORKOUTS) {
    const exercises = [];
    for (const [index, e] of workout.exercises.entries()) {
      const exercise = await Exercise.findOneAndUpdate(
        { userId, name: e.name },
        { $setOnInsert: { userId, name: e.name, muscleGroups: e.muscleGroups } },
        { upsert: true, new: true },
      );
      exercises.push({
        exerciseId: exercise._id,
        name: e.name,
        sets: e.sets,
        repsMin: e.repsMin,
        repsMax: e.repsMax,
        restSeconds: e.restSeconds,
        restLabel: e.restLabel,
        order: index + 1,
      });
    }

    const plan = await WorkoutPlan.findOneAndUpdate(
      { userId, code: workout.code },
      {
        $setOnInsert: {
          userId,
          code: workout.code,
          name: workout.name,
          description: workout.description,
          exercises,
        },
      },
      { upsert: true, new: true },
    );
    planIdsByCode.set(workout.code, plan._id);
  }

  const existing = await WeeklySchedule.findOne({ userId });
  if (!existing) {
    await WeeklySchedule.create({
      userId,
      days: DEFAULT_SCHEDULE.map((d) => ({
        weekday: d.weekday,
        type: d.type,
        label: d.label,
        workoutPlanId: d.workoutCode ? planIdsByCode.get(d.workoutCode) ?? null : null,
      })),
    });
  }

  await ensureMealPlan(userId);
}
