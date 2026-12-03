import 'dotenv/config';

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Variável de ambiente obrigatória ausente: ${name}`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 3333),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  get mongoUri() {
    return required('MONGODB_URI');
  },
  get jwtSecret() {
    return required('JWT_SECRET', process.env.NODE_ENV === 'production' ? undefined : 'dev-secret-change-me');
  },
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '30d',
  allowRegistration: (process.env.ALLOW_REGISTRATION ?? 'true').toLowerCase() === 'true',
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
};
