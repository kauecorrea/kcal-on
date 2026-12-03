import { Schema, model, type InferSchemaType } from 'mongoose';

const loggedFoodSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, default: 'g' },
    calories: { type: Number, required: true, min: 0 },
    protein: { type: Number, required: true, min: 0 },
    carbs: { type: Number, required: true, min: 0 },
    fat: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const foodLogSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD no fuso local do usuário
    plannedMealId: { type: Schema.Types.ObjectId, default: null },
    mealName: { type: String, required: true, trim: true },
    time: { type: String, default: '' },
    isExtra: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['completed', 'partial', 'missed'],
      default: 'completed',
    },
    foods: { type: [loggedFoodSchema], default: [] },
    notes: { type: String, default: '' },
  },
  { timestamps: true },
);

foodLogSchema.index({ userId: 1, date: -1 });
foodLogSchema.index({ userId: 1, date: 1, plannedMealId: 1 });

export type FoodLogDoc = InferSchemaType<typeof foodLogSchema>;
export const FoodLog = model('FoodLog', foodLogSchema);
