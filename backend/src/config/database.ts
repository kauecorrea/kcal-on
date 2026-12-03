import mongoose from 'mongoose';

let connecting: Promise<typeof mongoose> | null = null;

export async function connectDatabase(uri: string): Promise<void> {
  if (mongoose.connection.readyState === 1) return;
  if (!connecting) {
    mongoose.set('strictQuery', true);
    connecting = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 10_000 })
      .then((m) => {
        // eslint-disable-next-line no-console
        console.log('[db] MongoDB conectado');
        return m;
      })
      .catch((err) => {
        connecting = null;
        throw err;
      });
  }
  await connecting;
}

export async function disconnectDatabase(): Promise<void> {
  connecting = null;
  await mongoose.disconnect();
}
