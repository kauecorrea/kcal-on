import { Schema, model, type InferSchemaType } from 'mongoose';

const supplementLogSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    supplement: { type: String, required: true, trim: true }, // ex.: "Creatina", "Whey protein"
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, default: 'g' },
    time: { type: String, default: '' },
    completed: { type: Boolean, default: true },
    notes: { type: String, default: '' },
  },
  { timestamps: true },
);

supplementLogSchema.index({ userId: 1, date: -1 });

export type SupplementLogDoc = InferSchemaType<typeof supplementLogSchema>;
export const SupplementLog = model('SupplementLog', supplementLogSchema);
