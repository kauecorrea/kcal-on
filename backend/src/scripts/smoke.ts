/**
 * Smoke test end-to-end da API usando um MongoDB em memória.
 *   npm run smoke
 */
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.JWT_SECRET = 'smoke-secret';
process.env.ALLOW_REGISTRATION = 'true';

const mongo = await MongoMemoryServer.create();
process.env.MONGODB_URI = mongo.getUri('kfit-smoke');

const { connectDatabase, disconnectDatabase } = await import('../config/database.js');
const { createApp } = await import('../app.js');

await connectDatabase(process.env.MONGODB_URI);
const server = createApp().listen(0);
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;

let token = '';
async function api<T = any>(method: string, path: string, body?: unknown, expected = 200): Promise<T> {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  assert.equal(res.status, expected, `${method} ${path} -> ${res.status} ${text}`);
  return data as T;
}

const step = (msg: string) => console.log(`✔ ${msg}`);

try {
  await api('GET', '/workouts', undefined, 401);
  step('rotas privadas protegidas');

  const reg = await api('POST', '/auth/register', { name: 'Kaue', email: 'k@test.com', password: 'senha12345' }, 201);
  token = reg.token;
  step('cadastro + token');

  await api('POST', '/auth/login', { email: 'k@test.com', password: 'errada123' }, 401);
  const login = await api('POST', '/auth/login', { email: 'k@test.com', password: 'senha12345' });
  token = login.token;
  step('login');

  const { workouts } = await api('GET', '/workouts');
  assert.equal(workouts.length, 4);
  const totals = Object.fromEntries(workouts.map((w: any) => [w.name, w.totalSets]));
  assert.deepEqual(totals, { 'Upper A': 17, 'Lower A': 15, 'Upper B': 18, 'Lower B': 15 });
  step('4 treinos provisionados com o volume correto (17/15/18/15)');

  // 2026-12-07 é uma segunda-feira -> Upper A
  const monday = '2026-12-07';
  const dash = await api('GET', `/dashboard/today?today=${monday}`);
  assert.equal(dash.planned.label, 'Upper A');
  assert.equal(dash.week.summary.workouts.planned, 4);
  assert.equal(dash.week.summary.bjj.planned, 2);
  assert.equal(dash.nextBjj.date, '2026-12-09');
  step('dashboard: treino do dia, metas semanais e próximo jiu-jitsu');

  const upperA = workouts.find((w: any) => w.code === 'upper-a');
  const started = await api('POST', '/workout-sessions', { workoutPlanId: upperA._id, date: monday }, 201);
  const session = started.session;
  assert.equal(session.exercises.length, 7);
  const again = await api('POST', '/workout-sessions', { workoutPlanId: upperA._id, date: monday });
  assert.equal(again.resumed, true);
  step('sessão iniciada (e retomada sem duplicar)');

  const exercises = session.exercises.map((e: any) => ({
    exerciseId: e.exerciseId,
    completed: true,
    notes: '',
    sets: e.sets.map(() => ({ reps: e.repsMax, weight: 40, completed: true })),
  }));
  const finished = await api('PUT', `/workout-sessions/${session._id}`, { exercises, status: 'completed' });
  assert.equal(finished.session.status, 'completed');
  assert.ok(finished.session.finishedAt);
  assert.equal(finished.session.completedSets, 17);
  step('séries registradas e sessão finalizada');

  // Alterar a ficha não altera o histórico
  const detail = await api('GET', `/workouts/${upperA._id}`);
  const edited = detail.workout.exercises.map((e: any) => ({ ...e, sets: 5 }));
  await api('PUT', `/workouts/${upperA._id}`, { name: 'Upper A', exercises: edited });
  const old = await api('GET', `/workout-sessions/${session._id}`);
  assert.equal(old.session.exercises[0].targetSets, 3);
  step('editar a ficha preserva o histórico');

  const benchId = session.exercises[0].exerciseId;
  const hist = await api('GET', `/workout-sessions/history/${benchId}`);
  assert.equal(hist.entries.length, 1);
  assert.equal(hist.entries[0].hitTopOfRange, true);
  step('histórico de cargas por exercício (+ sinal de progressão dupla)');

  const next = await api('POST', '/workout-sessions', { workoutPlanId: upperA._id, date: '2026-12-14' }, 201);
  assert.equal(next.session.exercises[0].sets[0].weight, 40);
  assert.equal(next.session.exercises[0].sets.length, 5);
  step('nova sessão pré-preenche a última carga');
  await api('DELETE', `/workout-sessions/${next.session._id}`, undefined, 204);

  await api('POST', '/activity-logs', { date: '2026-12-09', type: 'bjj', status: 'done' });
  const week = await api('GET', `/schedule/week?today=2026-12-09`);
  assert.equal(week.summary.workouts.done, 1);
  assert.equal(week.summary.bjj.done, 1);
  assert.equal(week.days[0].status, 'done');
  assert.equal(week.days[1].status, 'unlogged');
  step('calendário semanal com status');

  const dash2 = await api('GET', `/dashboard/today?today=2026-12-09`);
  assert.equal(dash2.streak, 1); // terça sem registro quebra a sequência antes de segunda
  step(`sequência calculada (${dash2.streak})`);

  const sched = await api('GET', '/schedule');
  const days = sched.schedule.days.map((d: any) => ({ ...d }));
  // Jiu-jitsu passa para segunda e quarta
  const mon = days.find((d: any) => d.weekday === 1);
  const fri = days.find((d: any) => d.weekday === 5);
  fri.type = 'workout';
  fri.workoutPlanId = mon.workoutPlanId;
  mon.type = 'bjj';
  mon.workoutPlanId = null;
  const updated = await api('PUT', '/schedule', { days });
  assert.equal(updated.schedule.days.find((d: any) => d.weekday === 1).label, 'Jiu-jitsu');
  assert.equal(updated.schedule.days.find((d: any) => d.weekday === 5).label, 'Upper A');
  step('agenda editável');

  await api('POST', '/measurements', { date: '2026-12-09', weight: 68.4 }, 201);
  const dash3 = await api('GET', `/dashboard/today?today=2026-12-09`);
  assert.equal(dash3.weight.value, 68.4);
  step('registro de peso refletido no dashboard');

  await api('PUT', '/users/profile', { programStartDate: '2026-12-07' });
  const dash4 = await api('GET', `/dashboard/today?today=2026-12-20`);
  assert.equal(dash4.program.week, 2);
  step('acompanhamento de 12 semanas');

  // Fase 2 — Alimentação
  const { mealPlan } = await api('GET', '/meals');
  assert.equal(mealPlan.meals.length, 6);
  assert.equal(mealPlan.substitutions.length, 8);
  await api('PUT', '/meals', { meals: mealPlan.meals });
  step('plano alimentar provisionado (6 refeições + 8 substituições) e editável');

  const breakfast = mealPlan.meals[0];
  await api(
    'POST',
    '/food-logs',
    {
      date: '2026-12-09',
      plannedMealId: breakfast._id,
      mealName: breakfast.name,
      time: breakfast.time,
      isExtra: false,
      status: 'completed',
      foods: breakfast.foods,
    },
    201,
  );
  const daily = await api('GET', '/food-logs/daily?date=2026-12-09');
  assert.equal(daily.consumed.calories, 448);
  assert.equal(daily.consumed.protein, 22);
  assert.equal(daily.remaining.calories, 2400 - 448);
  step('registro de refeição e cálculo de macros');

  const extra = await api(
    'POST',
    '/food-logs',
    {
      date: '2026-12-09',
      mealName: 'Whey pós-treino',
      time: '21:30',
      isExtra: true,
      status: 'completed',
      foods: [{ name: 'Whey protein', quantity: 30, unit: 'g', calories: 120, protein: 24, carbs: 3, fat: 1.5 }],
    },
    201,
  );
  const daily2 = await api('GET', '/food-logs/daily?date=2026-12-09');
  assert.equal(daily2.consumed.protein, 46);
  await api('DELETE', `/food-logs/${extra.log._id}`, undefined, 204);

  const histFood = await api('GET', '/food-logs/history?today=2026-12-09');
  assert.equal(histFood.entries.length, 1);
  const dash5 = await api('GET', '/dashboard/today?today=2026-12-09');
  assert.equal(dash5.nutrition.consumed.calories, 448);
  assert.equal(dash5.nutrition.mealsCompleted, 1);
  assert.equal(dash5.nutrition.weekDaysLogged, 1);
  step('refeição extra, histórico alimentar e dashboard nutricional');

  // Fase 3 — Evolução
  await api(
    'POST',
    '/measurements',
    { date: '2026-12-16', weight: 68.9, waist: 79.5, abdomen: 82, arm: 35, chest: 98, leg: 56 },
    201,
  );
  const stageRes = await api('PUT', '/progress/stages', { stage: 1, completed: true });
  assert.deepEqual(stageRes.completedStages, [1]);

  const ov = await api(
    'GET',
    '/progress/overview?today=2026-12-16&fromA=2026-12-10&toA=2026-12-16&fromB=2026-12-03&toB=2026-12-09',
  );
  assert.equal(ov.measurements.length, 2);
  assert.equal(ov.consistency.length, 8);
  assert.equal(ov.comparison.current.avgWeight, 68.9);
  assert.equal(ov.comparison.previous.avgWeight, 68.4);
  assert.equal(ov.comparison.previous.avgCalories, 448);
  assert.deepEqual(ov.program.completedStages, [1]);
  step('evolução física: medidas, comparação de períodos e etapas de 12 semanas');

  // Fase 4 — Suplementação & Backup
  const sup = await api(
    'POST',
    '/supplements/log',
    { date: '2026-12-16', supplement: 'Creatina', quantity: 5, unit: 'g', time: '12:45', completed: true },
    201,
  );
  const supDaily = await api('GET', '/supplements/daily?date=2026-12-16');
  assert.equal(supDaily.logs.length, 1);
  const supHist = await api('GET', '/supplements/history');
  assert.equal(supHist.logs.length, 1);
  await api('DELETE', `/supplements/${sup.log._id}`, undefined, 204);

  const exported = await api('GET', '/account/export');
  assert.equal(exported.version, 1);
  assert.equal(exported.workoutPlans.length, 4);
  assert.equal(exported.measurements.length, 2);
  const imported = await api('POST', '/account/import', {
    supplementLogs: [{ date: '2026-12-16', supplement: 'Whey protein', quantity: 30, unit: 'g' }],
  });
  assert.equal(imported.restored, 1);
  step('suplementação e exportação/importação de backup');

  console.log('\nSmoke test OK ✅');
} finally {
  server.close();
  await disconnectDatabase();
  await mongo.stop();
}
