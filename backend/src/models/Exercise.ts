import { Schema, model, type InferSchemaType } from 'mongoose';

const exerciseSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    muscleGroups: { type: [String], default: [] },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true },
);

exerciseSchema.index({ userId: 1, name: 1 }, { unique: true });

export type ExerciseDoc = InferSchemaType<typeof exerciseSchema>;
export const Exercise = model('Exercise', exerciseSchema);
