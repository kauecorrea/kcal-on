import { Schema, model, type InferSchemaType } from 'mongoose';

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    timezone: { type: String, default: 'America/Sao_Paulo' },
    profile: {
      age: { type: Number, default: null },
      height: { type: Number, default: null },
      initialWeight: { type: Number, default: null },
      goal: { type: String, default: 'hypertrophy' },
    },
    dailyTargets: {
      calories: { type: Number, default: 2400 },
      protein: { type: Number, default: 139 },
      carbs: { type: Number, default: 302 },
      fat: { type: Number, default: 68 },
    },
    programStartDate: { type: String, default: null }, // YYYY-MM-DD (início das 12 semanas)
    completedProgramStages: { type: [Number], default: [] }, // 1, 2, 3
  },
  { timestamps: true },
);

export type UserDoc = InferSchemaType<typeof userSchema>;
export const User = model('User', userSchema);
