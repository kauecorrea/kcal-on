import { Router } from 'express';
import * as account from '../controllers/account.controller.js';
import * as auth from '../controllers/auth.controller.js';
import * as dashboard from '../controllers/dashboard.controller.js';
import * as meals from '../controllers/meals.controller.js';
import * as measurements from '../controllers/measurements.controller.js';
import * as progress from '../controllers/progress.controller.js';
import * as schedule from '../controllers/schedule.controller.js';
import * as sessions from '../controllers/sessions.controller.js';
import * as supplements from '../controllers/supplements.controller.js';
import * as workouts from '../controllers/workouts.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { asyncHandler as h } from '../utils/http.js';

export const router = Router();

router.get('/health', (_req, res) => res.json({ ok: true }));

// Autenticação
router.get('/auth/registration', h(auth.registrationStatus));
router.post('/auth/register', h(auth.register));
router.post('/auth/login', h(auth.login));

// A partir daqui, todas as rotas exigem autenticação
router.use(requireAuth);

router.get('/auth/me', h(auth.me));
router.get('/users/profile', h(auth.me));
router.put('/users/profile', h(auth.updateProfile));

// Treinos (fichas)
router.get('/workouts', h(workouts.listWorkouts));
router.post('/workouts', h(workouts.createWorkout));
router.get('/workouts/:id', h(workouts.getWorkout));
router.put('/workouts/:id', h(workouts.updateWorkout));
router.delete('/workouts/:id', h(workouts.deleteWorkout));

// Sessões de treino
router.post('/workout-sessions', h(sessions.startSession));
router.get('/workout-sessions', h(sessions.listSessions));
router.get('/workout-sessions/active', h(sessions.getActiveSession));
router.get('/workout-sessions/history/:exerciseId', h(sessions.exerciseHistory));
router.get('/workout-sessions/:id', h(sessions.getSession));
router.put('/workout-sessions/:id', h(sessions.updateSession));
router.delete('/workout-sessions/:id', h(sessions.deleteSession));

// Agenda / calendário
router.get('/schedule', h(schedule.getSchedule));
router.put('/schedule', h(schedule.updateSchedule));
router.get('/schedule/week', h(schedule.getWeek));
router.post('/activity-logs', h(schedule.upsertActivityLog));
router.delete('/activity-logs/:id', h(schedule.deleteActivityLog));

// Evolução física (registro de peso já disponível no MVP)
router.get('/measurements', h(measurements.listMeasurements));
router.post('/measurements', h(measurements.createMeasurement));
router.put('/measurements/:id', h(measurements.updateMeasurement));
router.delete('/measurements/:id', h(measurements.deleteMeasurement));

// Alimentação
router.get('/meals', h(meals.getMealPlan));
router.put('/meals', h(meals.updateMealPlan));
router.get('/food-logs/daily', h(meals.getDailyFoodLogs));
router.get('/food-logs/history', h(meals.getFoodHistory));
router.post('/food-logs', h(meals.upsertFoodLog));
router.put('/food-logs/:id', h(meals.updateFoodLog));
router.delete('/food-logs/:id', h(meals.deleteFoodLog));

// Suplementação
router.get('/supplements/daily', h(supplements.getDailySupplements));
router.post('/supplements/log', h(supplements.logSupplement));
router.get('/supplements/history', h(supplements.getSupplementHistory));
router.delete('/supplements/:id', h(supplements.deleteSupplementLog));

// Exportação, backup e exclusão de dados
router.get('/account/export', h(account.exportData));
router.post('/account/import', h(account.importData));
router.delete('/account', h(account.deleteAccount));

// Dashboard & Evolução
router.get('/dashboard/today', h(dashboard.today));
router.get('/dashboard/weekly', h(schedule.getWeek));
router.get('/progress/overview', h(progress.overview));
router.put('/progress/stages', h(progress.toggleStage));
