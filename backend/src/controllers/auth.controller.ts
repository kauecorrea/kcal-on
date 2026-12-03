import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { env } from '../config/env.js';
import { signToken, type AuthRequest } from '../middlewares/auth.js';
import { User } from '../models/User.js';
import { provisionDefaultProgram } from '../services/provisioning.service.js';
import { HttpError, notFound } from '../utils/http.js';
import { loginSchema, profileUpdateSchema, registerSchema } from '../validators/schemas.js';

function serializeUser(user: InstanceType<typeof User>) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    timezone: user.timezone,
    profile: user.profile,
    dailyTargets: user.dailyTargets,
    programStartDate: user.programStartDate,
    completedProgramStages: user.completedProgramStages ?? [],
    createdAt: user.get('createdAt') as Date,
  };
}

export async function register(req: Request, res: Response) {
  if (!env.allowRegistration) {
    throw new HttpError(403, 'O cadastro de novas contas está desativado');
  }
  const data = registerSchema.parse(req.body);
  const exists = await User.exists({ email: data.email.toLowerCase() });
  if (exists) throw new HttpError(409, 'Já existe uma conta com este e-mail');

  const passwordHash = await bcrypt.hash(data.password, 12);
  const user = await User.create({
    name: data.name,
    email: data.email,
    passwordHash,
    profile: { age: 21, height: 178, initialWeight: 68, goal: 'hypertrophy' },
  });
  await provisionDefaultProgram(user._id);

  res.status(201).json({ token: signToken(user._id.toString()), user: serializeUser(user) });
}

export async function login(req: Request, res: Response) {
  const data = loginSchema.parse(req.body);
  const user = await User.findOne({ email: data.email.toLowerCase() }).select('+passwordHash');
  const ok = user && (await bcrypt.compare(data.password, user.passwordHash));
  if (!user || !ok) throw new HttpError(401, 'E-mail ou senha incorretos');

  res.json({ token: signToken(user._id.toString()), user: serializeUser(user) });
}

export async function me(req: Request, res: Response) {
  const user = await User.findById((req as AuthRequest).userId);
  if (!user) throw notFound('Usuário');
  res.json({ user: serializeUser(user), registrationOpen: env.allowRegistration });
}

export async function updateProfile(req: Request, res: Response) {
  const data = profileUpdateSchema.parse(req.body);
  const user = await User.findById((req as AuthRequest).userId);
  if (!user) throw notFound('Usuário');

  if (data.name !== undefined) user.name = data.name;
  if (data.timezone !== undefined) user.timezone = data.timezone;
  if (data.programStartDate !== undefined) user.programStartDate = data.programStartDate;
  if (data.profile) {
    for (const [k, v] of Object.entries(data.profile)) {
      if (v !== undefined) user.set(`profile.${k}`, v);
    }
  }
  if (data.dailyTargets) {
    for (const [k, v] of Object.entries(data.dailyTargets)) {
      if (v !== undefined) user.set(`dailyTargets.${k}`, v);
    }
  }
  await user.save();
  res.json({ user: serializeUser(user) });
}

export async function registrationStatus(_req: Request, res: Response) {
  res.json({ registrationOpen: env.allowRegistration });
}
