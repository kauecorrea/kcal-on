import { Schema, model, type InferSchemaType } from 'mongoose';

export const ACTIVITY_TYPES = ['workout', 'bjj', 'rest'] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

const scheduleDaySchema = new Schema(
  {
    weekday: { type: Number, required: true, min: 0, max: 6 }, // 0 = domingo
    type: { type: String, enum: ACTIVITY_TYPES, required: true },
    workoutPlanId: { type: Schema.Types.ObjectId, ref: 'WorkoutPlan', default: null },
    label: { type: String, default: '' },
  },
  { _id: false },
);

const weeklyScheduleSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    days: { type: [scheduleDaySchema], default: [] },
  },
  { timestamps: true },
);

export type WeeklyScheduleDoc = InferSchemaType<typeof weeklyScheduleSchema>;
export const WeeklySchedule = model('WeeklySchedule', weeklyScheduleSchema);
