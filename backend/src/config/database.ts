import mongoose from 'mongoose';

export async function connectDatabase(uri: string): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  // eslint-disable-next-line no-console
  console.log('[db] MongoDB conectado');
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
