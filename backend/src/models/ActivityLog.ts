import { Schema, model, type InferSchemaType } from 'mongoose';

/**
 * Registro manual de atividades no calendário (jiu-jitsu realizado,
 * atividade não realizada, descanso etc.). Treinos de musculação concluídos
 * são derivados das sessões de treino.
 */
const activityLogSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    type: { type: String, enum: ['workout', 'bjj', 'rest'], required: true },
    status: { type: String, enum: ['done', 'missed'], required: true },
    notes: { type: String, default: '' },
  },
  { timestamps: true },
);

activityLogSchema.index({ userId: 1, date: 1, type: 1 }, { unique: true });

export type ActivityLogDoc = InferSchemaType<typeof activityLogSchema>;
export const ActivityLog = model('ActivityLog', activityLogSchema);
