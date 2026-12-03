/**
 * Uso:
 *   npm run seed -- --email voce@exemplo.com --password "senhaForte123" --name "Seu Nome"
 *
 * - Cria o usuário (se não existir) e provisiona os 4 treinos e a agenda padrão.
 * - Se o usuário já existir, apenas garante que o programa padrão esteja criado
 *   (operação idempotente — não sobrescreve fichas já editadas).
 */
import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { provisionDefaultProgram } from '../services/provisioning.service.js';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const email = arg('email') ?? process.env.SEED_EMAIL;
  const password = arg('password') ?? process.env.SEED_PASSWORD;
  const name = arg('name') ?? process.env.SEED_NAME ?? 'Atleta';

  if (!email) {
    console.error('Informe --email (e --password para criar um novo usuário).');
    process.exit(1);
  }

  await connectDatabase(env.mongoUri);
  let user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    if (!password || password.length < 8) {
      console.error('Usuário não existe. Informe --password com pelo menos 8 caracteres.');
      process.exit(1);
    }
    user = await User.create({
      name,
      email,
      passwordHash: await bcrypt.hash(password, 12),
      profile: { age: 21, height: 178, initialWeight: 68, goal: 'hypertrophy' },
    });
    console.log(`Usuário criado: ${user.email}`);
  } else {
    console.log(`Usuário existente: ${user.email}`);
  }

  await provisionDefaultProgram(user._id);
  console.log('Programa padrão (Upper A, Lower A, Upper B, Lower B + agenda) provisionado.');
  await disconnectDatabase();
}

main().catch(async (err) => {
  console.error(err);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
