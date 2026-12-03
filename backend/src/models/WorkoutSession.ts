import { Schema, model, type InferSchemaType } from 'mongoose';

/**
 * Sessões armazenam um "snapshot" do plano no momento em que foram iniciadas.
 * Alterações futuras na ficha NÃO modificam o histórico (regra de negócio 3).
 */
const setSchema = new Schema(
  {
    reps: { type: Number, default: null },
    weight: { type: Number, default: null },
    completed: { type: Boolean, default: false },
  },
  { _id: false },
);

const sessionExerciseSchema = new Schema(
  {
    exerciseId: { type: Schema.Types.ObjectId, ref: 'Exercise', required: true },
    name: { type: String, required: true },
    order: { type: Number, required: true },
    targetSets: { type: Number, required: true },
    repsMin: { type: Number, required: true },
    repsMax: { type: Number, required: true },
    restSeconds: { type: Number, required: true },
    completed: { type: Boolean, default: false },
    sets: { type: [setSchema], default: [] },
    notes: { type: String, default: '' },
  },
  { _id: false },
);

const workoutSessionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    workoutPlanId: { type: Schema.Types.ObjectId, ref: 'WorkoutPlan', required: true },
    workoutName: { type: String, required: true },
    date: { type: String, required: true }, // YYYY-MM-DD no fuso local do usuário
    status: {
      type: String,
      enum: ['in_progress', 'completed', 'abandoned'],
      default: 'in_progress',
    },
    exercises: { type: [sessionExerciseSchema], default: [] },
    notes: { type: String, default: '' },
    startedAt: { type: Date, default: () => new Date() },
    finishedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

workoutSessionSchema.index({ userId: 1, date: -1 });
workoutSessionSchema.index({ userId: 1, 'exercises.exerciseId': 1, date: -1 });

export type WorkoutSessionDoc = InferSchemaType<typeof workoutSessionSchema>;
export const WorkoutSession = model('WorkoutSession', workoutSessionSchema);
