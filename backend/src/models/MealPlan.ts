import { Schema, model, type InferSchemaType } from 'mongoose';

const foodItemSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0 }, // gramas (ou unidade equivalente)
    unit: { type: String, default: 'g' },
    calories: { type: Number, required: true, min: 0 },
    protein: { type: Number, required: true, min: 0 },
    carbs: { type: Number, required: true, min: 0 },
    fat: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const plannedMealSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    time: { type: String, required: true, trim: true }, // ex.: "10:30"
    order: { type: Number, required: true },
    foods: { type: [foodItemSchema], default: [] },
  },
  { _id: true },
);

const substitutionSchema = new Schema(
  {
    original: { type: String, required: true, trim: true },
    replacement: { type: String, required: true, trim: true },
    note: { type: String, default: 'Aproximação nutricional' },
  },
  { _id: false },
);

const mealPlanSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    name: { type: String, default: 'Plano alimentar' },
    meals: { type: [plannedMealSchema], default: [] },
    substitutions: { type: [substitutionSchema], default: [] },
  },
  { timestamps: true },
);

export type MealPlanDoc = InferSchemaType<typeof mealPlanSchema>;
export const MealPlan = model('MealPlan', mealPlanSchema);
