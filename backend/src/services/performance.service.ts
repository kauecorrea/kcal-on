import { Types } from 'mongoose';
import { WorkoutSession } from '../models/WorkoutSession.js';

export interface LastPerformance {
  exerciseId: string;
  date: string;
  sessionId: string;
  sets: Array<{ reps: number | null; weight: number | null; completed: boolean }>;
}

/**
 * Retorna o último desempenho registrado (sessão concluída) de cada exercício.
 * Considera qualquer treino, pois um exercício pode aparecer em fichas diferentes.
 */
export async function getLastPerformances(
  userId: Types.ObjectId,
  exerciseIds: Types.ObjectId[],
  excludeSessionId?: Types.ObjectId,
): Promise<Record<string, LastPerformance>> {
  if (exerciseIds.length === 0) return {};
  const match: Record<string, unknown> = {
    userId,
    status: 'completed',
    'exercises.exerciseId': { $in: exerciseIds },
  };
  if (excludeSessionId) match._id = { $ne: excludeSessionId };

  const rows = await WorkoutSession.aggregate<{
    _id: Types.ObjectId;
    date: string;
    sessionId: Types.ObjectId;
    sets: LastPerformance['sets'];
  }>([
    { $match: match },
    { $unwind: '$exercises' },
    { $match: { 'exercises.exerciseId': { $in: exerciseIds } } },
    // Ignora exercícios sem nenhuma série registrada
    { $match: { 'exercises.sets': { $elemMatch: { completed: true } } } },
    { $sort: { date: -1, finishedAt: -1 } },
    {
      $group: {
        _id: '$exercises.exerciseId',
        date: { $first: '$date' },
        sessionId: { $first: '$_id' },
        sets: { $first: '$exercises.sets' },
      },
    },
  ]);

  const result: Record<string, LastPerformance> = {};
  for (const r of rows) {
    result[r._id.toString()] = {
      exerciseId: r._id.toString(),
      date: r.date,
      sessionId: r.sessionId.toString(),
      sets: r.sets,
    };
  }
  return result;
}
