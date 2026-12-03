import type { Request, Response } from 'express';
import type { AuthRequest } from '../middlewares/auth.js';
import { BodyMeasurement } from '../models/BodyMeasurement.js';
import { notFound } from '../utils/http.js';
import { measurementSchema } from '../validators/schemas.js';

export async function listMeasurements(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const limit = Math.min(Number(req.query.limit ?? 60) || 60, 365);
  const items = await BodyMeasurement.find({ userId }).sort({ date: -1, createdAt: -1 }).limit(limit).lean();
  res.json({ measurements: items });
}

export async function createMeasurement(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const data = measurementSchema.parse(req.body);
  const item = await BodyMeasurement.create({ userId, ...data });
  res.status(201).json({ measurement: item });
}

export async function updateMeasurement(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const data = measurementSchema.parse(req.body);
  const item = await BodyMeasurement.findOneAndUpdate({ _id: req.params.id, userId }, { $set: data }, { new: true });
  if (!item) throw notFound('Medida');
  res.json({ measurement: item });
}

export async function deleteMeasurement(req: Request, res: Response) {
  const { userId } = req as AuthRequest;
  const result = await BodyMeasurement.deleteOne({ _id: req.params.id, userId });
  if (result.deletedCount === 0) throw notFound('Medida');
  res.status(204).end();
}
