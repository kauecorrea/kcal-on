import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { env } from '../config/env.js';
import { HttpError } from '../utils/http.js';

export interface AuthRequest extends Request {
  userId: Types.ObjectId;
}

interface TokenPayload {
  sub: string;
}

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(new HttpError(401, 'Não autenticado'));
  }
  try {
    const payload = jwt.verify(header.slice(7), env.jwtSecret) as TokenPayload;
    if (!Types.ObjectId.isValid(payload.sub)) throw new Error('invalid sub');
    (req as AuthRequest).userId = new Types.ObjectId(payload.sub);
    return next();
  } catch {
    return next(new HttpError(401, 'Sessão expirada ou inválida'));
  }
}
