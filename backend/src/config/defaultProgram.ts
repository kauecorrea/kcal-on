/**
 * Programa inicial do KFit, conforme o handoff técnico (seções 4.2 e 5).
 */
export interface DefaultExercise {
  name: string;
  muscleGroups: string[];
  sets: number;
  repsMin: number;
  repsMax: number;
  restSeconds: number;
  restLabel: string;
}

export interface DefaultWorkout {
  code: string;
  name: string;
  description: string;
  exercises: DefaultExercise[];
}

const ex = (
  name: string,
  muscleGroups: string[],
  sets: number,
  repsMin: number,
  repsMax: number,
  restSeconds: number,
  restLabel: string,
): DefaultExercise => ({ name, muscleGroups, sets, repsMin, repsMax, restSeconds, restLabel });

export const DEFAULT_WORKOUTS: DefaultWorkout[] = [
  {
    code: 'upper-a',
    name: 'Upper A',
    description: 'Superiores — ênfase em empurrar e puxar horizontal',
    exercises: [
      ex('Supino reto barra', ['chest', 'triceps', 'shoulders'], 3, 6, 10, 180, '2–3 min'),
      ex('Supino inclinado halteres', ['chest', 'shoulders'], 2, 8, 12, 120, '2 min'),
      ex('Remada baixa', ['back', 'biceps'], 3, 8, 12, 120, '2 min'),
      ex('Puxada alta frontal', ['back', 'biceps'], 2, 8, 12, 120, '2 min'),
      ex('Elevação lateral', ['shoulders'], 3, 12, 20, 90, '60–90 s'),
      ex('Rosca direta', ['biceps'], 2, 8, 12, 90, '90 s'),
      ex('Tríceps polia', ['triceps'], 2, 10, 15, 90, '90 s'),
    ],
  },
  {
    code: 'lower-a',
    name: 'Lower A',
    description: 'Inferiores — ênfase em quadríceps',
    exercises: [
      ex('Agachamento livre/guiado', ['quads', 'glutes'], 3, 6, 10, 180, '2–3 min'),
      ex('Leg press 45°', ['quads', 'glutes'], 2, 10, 12, 120, '2 min'),
      ex('Mesa flexora', ['hamstrings'], 3, 10, 15, 90, '90 s'),
      ex('Stiff halteres', ['hamstrings', 'glutes'], 2, 8, 12, 120, '2 min'),
      ex('Panturrilha em pé', ['calves'], 3, 12, 20, 90, '60–90 s'),
      ex('Abdominal polia', ['abs'], 2, 10, 15, 60, '60 s'),
    ],
  },
  {
    code: 'upper-b',
    name: 'Upper B',
    description: 'Superiores — máquinas, ombros e braços',
    exercises: [
      ex('Supino máquina', ['chest', 'triceps'], 2, 8, 12, 120, '2 min'),
      ex('Crucifixo polia', ['chest'], 2, 12, 15, 90, '90 s'),
      ex('Remada articulada', ['back', 'biceps'], 2, 8, 12, 120, '2 min'),
      ex('Puxada alta neutra', ['back', 'biceps'], 2, 10, 12, 120, '2 min'),
      ex('Desenvolvimento halteres', ['shoulders', 'triceps'], 2, 8, 12, 120, '2 min'),
      ex('Elevação lateral', ['shoulders'], 2, 12, 20, 90, '60–90 s'),
      ex('Crucifixo inverso', ['shoulders', 'back'], 2, 12, 15, 90, '60–90 s'),
      ex('Rosca Scott', ['biceps'], 2, 10, 12, 90, '90 s'),
      ex('Tríceps francês polia', ['triceps'], 2, 10, 15, 90, '90 s'),
    ],
  },
  {
    code: 'lower-b',
    name: 'Lower B',
    description: 'Inferiores — ênfase em posteriores e glúteos',
    exercises: [
      ex('Agachamento hack', ['quads', 'glutes'], 2, 8, 12, 180, '2–3 min'),
      ex('Cadeira extensora', ['quads'], 2, 12, 15, 90, '90 s'),
      ex('Cadeira flexora', ['hamstrings'], 2, 10, 15, 90, '90 s'),
      ex('Terra romeno', ['hamstrings', 'glutes', 'back'], 2, 8, 12, 120, '2 min'),
      ex('Elevação pélvica', ['glutes'], 2, 8, 12, 120, '2 min'),
      ex('Panturrilha sentada', ['calves'], 3, 12, 20, 90, '60–90 s'),
      ex('Abdominal infra', ['abs'], 2, 10, 15, 60, '60 s'),
    ],
  },
];

/** weekday: 0 = domingo ... 6 = sábado */
export const DEFAULT_SCHEDULE: Array<{
  weekday: number;
  type: 'workout' | 'bjj' | 'rest';
  workoutCode?: string;
  label: string;
}> = [
  { weekday: 1, type: 'workout', workoutCode: 'upper-a', label: 'Upper A' },
  { weekday: 2, type: 'workout', workoutCode: 'lower-a', label: 'Lower A' },
  { weekday: 3, type: 'bjj', label: 'Jiu-jitsu' },
  { weekday: 4, type: 'workout', workoutCode: 'upper-b', label: 'Upper B' },
  { weekday: 5, type: 'bjj', label: 'Jiu-jitsu' },
  { weekday: 6, type: 'workout', workoutCode: 'lower-b', label: 'Lower B' },
  { weekday: 0, type: 'rest', label: 'Descanso' },
];
