import { Types } from 'mongoose';
import { ActivityLog } from '../models/ActivityLog.js';
import { WeeklySchedule } from '../models/WeeklySchedule.js';
import { WorkoutSession } from '../models/WorkoutSession.js';
import { addDays, diffInDays, startOfWeek, weekdayOf } from '../utils/dates.js';

export type DayStatus = 'done' | 'missed' | 'in_progress' | 'pending' | 'unlogged' | 'rest';

export interface PlannedActivity {
  type: 'workout' | 'bjj' | 'rest';
  label: string;
  workoutPlanId: string | null;
}

export interface WeekDay {
  date: string;
  weekday: number;
  isToday: boolean;
  planned: PlannedActivity;
  status: DayStatus;
  sessions: Array<{ _id: string; workoutName: string; status: string; workoutPlanId: string }>;
  logs: Array<{ _id: string; type: string; status: string; notes: string }>;
}

const REST: PlannedActivity = { type: 'rest', label: 'Descanso', workoutPlanId: null };

export async function getScheduleMap(userId: Types.ObjectId): Promise<Map<number, PlannedActivity>> {
  const schedule = await WeeklySchedule.findOne({ userId }).lean();
  const map = new Map<number, PlannedActivity>();
  for (const d of schedule?.days ?? []) {
    map.set(d.weekday, {
      type: d.type,
      label: d.label || (d.type === 'bjj' ? 'Jiu-jitsu' : d.type === 'rest' ? 'Descanso' : 'Treino'),
      workoutPlanId: d.workoutPlanId ? d.workoutPlanId.toString() : null,
    });
  }
  return map;
}

async function loadRange(userId: Types.ObjectId, from: string, to: string) {
  const [sessions, logs] = await Promise.all([
    WorkoutSession.find(
      { userId, date: { $gte: from, $lte: to }, status: { $in: ['completed', 'in_progress'] } },
      { workoutName: 1, status: 1, date: 1, workoutPlanId: 1 },
    ).lean(),
    ActivityLog.find({ userId, date: { $gte: from, $lte: to } }).lean(),
  ]);
  return { sessions, logs };
}

function computeStatus(
  date: string,
  today: string,
  planned: PlannedActivity,
  sessions: Array<{ status: string }>,
  logs: Array<{ type: string; status: string }>,
): DayStatus {
  const hasCompletedSession = sessions.some((s) => s.status === 'completed');
  const relevantLogs = logs.filter((l) => l.type === planned.type);
  if (planned.type === 'rest') {
    const didSomething = hasCompletedSession || logs.some((l) => l.status === 'done');
    return didSomething ? 'done' : 'rest';
  }
  if (planned.type === 'workout' && hasCompletedSession) return 'done';
  if (relevantLogs.some((l) => l.status === 'done')) return 'done';
  if (relevantLogs.some((l) => l.status === 'missed')) return 'missed';
  if (planned.type === 'workout' && sessions.some((s) => s.status === 'in_progress')) return 'in_progress';
  // Ausência de registro não significa "não realizado" (regra 7)
  return date < today ? 'unlogged' : 'pending';
}

export async function buildWeek(userId: Types.ObjectId, anyDateInWeek: string, today: string) {
  const start = startOfWeek(anyDateInWeek);
  const end = addDays(start, 6);
  const scheduleMap = await getScheduleMap(userId);
  const { sessions, logs } = await loadRange(userId, start, end);

  const days: WeekDay[] = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(start, i);
    const weekday = weekdayOf(date);
    const planned = scheduleMap.get(weekday) ?? REST;
    const daySessions = sessions.filter((s) => s.date === date);
    const dayLogs = logs.filter((l) => l.date === date);
    days.push({
      date,
      weekday,
      isToday: date === today,
      planned,
      status: computeStatus(date, today, planned, daySessions, dayLogs),
      sessions: daySessions.map((s) => ({
        _id: s._id.toString(),
        workoutName: s.workoutName,
        status: s.status,
        workoutPlanId: s.workoutPlanId.toString(),
      })),
      logs: dayLogs.map((l) => ({
        _id: l._id.toString(),
        type: l.type,
        status: l.status,
        notes: l.notes,
      })),
    });
  }

  const plannedWorkouts = days.filter((d) => d.planned.type === 'workout').length;
  const plannedBjj = days.filter((d) => d.planned.type === 'bjj').length;
  const completedWorkoutSessions = sessions.filter((s) => s.status === 'completed').length;
  const loggedWorkoutDone = logs.filter(
    (l) => l.type === 'workout' && l.status === 'done' && !sessions.some((s) => s.date === l.date && s.status === 'completed'),
  ).length;
  const bjjDone = logs.filter((l) => l.type === 'bjj' && l.status === 'done').length;

  return {
    weekStart: start,
    weekEnd: end,
    days,
    summary: {
      workouts: { done: completedWorkoutSessions + loggedWorkoutDone, planned: plannedWorkouts },
      bjj: { done: bjjDone, planned: plannedBjj },
    },
  };
}

/**
 * Sequência de dias com atividades concluídas. Dias de descanso planejado não
 * quebram a sequência; o dia de hoje ainda não concluído também não.
 */
export async function computeStreak(userId: Types.ObjectId, today: string): Promise<number> {
  const from = addDays(today, -365);
  const scheduleMap = await getScheduleMap(userId);
  const { sessions, logs } = await loadRange(userId, from, today);

  const doneDates = new Set<string>();
  for (const s of sessions) if (s.status === 'completed') doneDates.add(s.date);
  for (const l of logs) if (l.status === 'done') doneDates.add(l.date);

  let streak = 0;
  for (let i = 0; i <= 365; i++) {
    const date = addDays(today, -i);
    if (doneDates.has(date)) {
      streak += 1;
      continue;
    }
    const planned = scheduleMap.get(weekdayOf(date)) ?? REST;
    if (planned.type === 'rest' || date === today) continue;
    break;
  }
  return streak;
}

export async function findNextActivity(
  userId: Types.ObjectId,
  today: string,
  type: 'bjj' | 'workout',
): Promise<{ date: string; daysAway: number; label: string } | null> {
  const scheduleMap = await getScheduleMap(userId);
  const todayLogs = await ActivityLog.find({ userId, date: today, type, status: 'done' }).lean();
  for (let i = 0; i <= 7; i++) {
    const date = addDays(today, i);
    const planned = scheduleMap.get(weekdayOf(date));
    if (planned?.type !== type) continue;
    if (i === 0 && todayLogs.length > 0) continue;
    return { date, daysAway: diffInDays(date, today), label: planned.label };
  }
  return null;
}
