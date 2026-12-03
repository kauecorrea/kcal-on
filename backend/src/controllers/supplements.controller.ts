import type { Request, Response } from 'express';
import type { AuthRequest } from '../middlewares/auth.js';
import { SupplementLog } from '../models/SupplementLog.js';
import { notFound } from '../utils/http.js';
import { supplementLogSchema } from '../validators/schemas.js';
import { resolveToday } from './schedule.controller.js';

export async function logSupplement(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const data = supplementLogSchema.parse(req.body);

  const log = await SupplementLog.create({
    userId,
    date: data.date,
    supplement: data.supplement,
    quantity: data.quantity,
    unit: data.unit ?? 'g',
    time: data.time ?? '',
    completed: data.completed,
    notes: data.notes ?? '',
  });
  res.status(201).json({ log });
}

export async function getDailySupplements(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const date = await resolveToday(req);
  const logs = await SupplementLog.find({ userId, date }).sort({ createdAt: 1 }).lean();
  res.json({ date, logs });
}

export async function getSupplementHistory(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const limit = Math.min(Number(req.query.limit ?? 60) || 60, 200);
  const logs = await SupplementLog.find({ userId }).sort({ date: -1, createdAt: -1 }).limit(limit).lean();
  res.json({ logs });
}

export async function deleteSupplementLog(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const result = await SupplementLog.deleteOne({ _id: req.params.id, userId });
  if (result.deletedCount === 0) throw notFound('Registro de suplemento');
  res.status(204).end();
}
