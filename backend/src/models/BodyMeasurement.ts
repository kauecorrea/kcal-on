import { Schema, model, type InferSchemaType } from 'mongoose';

const bodyMeasurementSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    weight: { type: Number, default: null },
    waist: { type: Number, default: null },
    abdomen: { type: Number, default: null },
    arm: { type: Number, default: null },
    chest: { type: Number, default: null },
    leg: { type: Number, default: null },
    notes: { type: String, default: '' },
  },
  { timestamps: true },
);

bodyMeasurementSchema.index({ userId: 1, date: -1 });

export type BodyMeasurementDoc = InferSchemaType<typeof bodyMeasurementSchema>;
export const BodyMeasurement = model('BodyMeasurement', bodyMeasurementSchema);
