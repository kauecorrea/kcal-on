import { Schema, model, type InferSchemaType } from 'mongoose';

const planExerciseSchema = new Schema(
  {
    exerciseId: { type: Schema.Types.ObjectId, ref: 'Exercise', required: true },
    name: { type: String, required: true },
    sets: { type: Number, required: true, min: 1 },
    repsMin: { type: Number, required: true, min: 1 },
    repsMax: { type: Number, required: true, min: 1 },
    restSeconds: { type: Number, required: true, min: 0 },
    restLabel: { type: String, default: '' },
    order: { type: Number, required: true },
  },
  { _id: true },
);

const workoutPlanSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true }, // ex.: upper-a
    description: { type: String, default: '' },
    exercises: { type: [planExerciseSchema], default: [] },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true },
);

workoutPlanSchema.index({ userId: 1, code: 1 }, { unique: true });

export type WorkoutPlanDoc = InferSchemaType<typeof workoutPlanSchema>;
export const WorkoutPlan = model('WorkoutPlan', workoutPlanSchema);
