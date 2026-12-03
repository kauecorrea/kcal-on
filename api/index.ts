import type { Request, Response } from 'express';
import { createApp } from '../backend/dist/src/app.js';
import { connectDatabase } from '../backend/dist/src/config/database.js';
import { env } from '../backend/dist/src/config/env.js';

const app = createApp();

export default async function handler(req: Request, res: Response) {
  await connectDatabase(env.mongoUri);
  return app(req, res);
}
