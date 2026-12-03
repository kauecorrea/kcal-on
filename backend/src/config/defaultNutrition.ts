/**
 * Plano alimentar e substituições iniciais, conforme o handoff técnico (seções 6.1 e 6.3).
 * Valores nutricionais são estimativas editáveis.
 */
export interface DefaultFood {
  name: string;
  quantity: number;
  unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface DefaultMeal {
  name: string;
  time: string;
  order: number;
  foods: DefaultFood[];
}

const f = (
  name: string,
  quantity: number,
  calories: number,
  protein: number,
  carbs: number,
  fat: number,
  unit = 'g',
): DefaultFood => ({ name, quantity, unit, calories, protein, carbs, fat });

export const DEFAULT_MEALS: DefaultMeal[] = [
  {
    name: 'Café da manhã',
    time: '10:30',
    order: 1,
    foods: [
      f('Ovos (aprox. 2 un.)', 100, 143, 13, 1, 10),
      f('Pão francês', 60, 180, 5, 35, 2),
      f('Muçarela', 15, 48, 3.5, 0.5, 3.5),
      f('Maçã', 130, 77, 0.5, 18.5, 0),
    ],
  },
  {
    name: 'Almoço',
    time: '12:30',
    order: 2,
    foods: [
      f('Arroz cozido', 200, 256, 5, 56, 0.5),
      f('Feijão cozido', 100, 76, 5, 14, 0.5),
      f('Frango grelhado', 100, 159, 32, 0, 3),
      f('Salada e legumes', 100, 21, 1, 4, 0),
      f('Azeite', 15, 132, 0, 0, 15),
    ],
  },
  {
    name: 'Lanche',
    time: '16:30',
    order: 3,
    foods: [
      f('Iogurte natural', 170, 88, 6, 8, 3.5),
      f('Uvas', 100, 67, 0.5, 17, 0),
      f('Pão francês', 50, 150, 4.5, 26, 1.5),
    ],
  },
  {
    name: 'Pré-treino',
    time: '18:15',
    order: 4,
    foods: [
      f('Goma de tapioca hidratada', 50, 115, 0, 29, 0),
      f('Frango desfiado cozido', 50, 80, 16, 0, 1),
    ],
  },
  {
    name: 'Jantar',
    time: '20:30',
    order: 5,
    foods: [
      f('Arroz cozido', 180, 230, 4.5, 50.5, 0.5),
      f('Feijão cozido', 100, 76, 5, 14, 0.5),
      f('Tilápia grelhada', 100, 128, 26, 0, 2.5),
      f('Legumes', 100, 36, 1.5, 6.5, 0.5),
      f('Azeite', 15, 132, 0, 0, 15),
    ],
  },
  {
    name: 'Ceia',
    time: '23:00',
    order: 6,
    foods: [
      f('Iogurte natural', 170, 88, 6, 8, 3.5),
      f('Abacaxi', 100, 50, 0.5, 13, 0),
      f('Castanhas', 10, 72, 2.5, 2, 5.5),
    ],
  },
];

export const DEFAULT_SUBSTITUTIONS = [
  { original: '200 g de arroz cozido', replacement: '300 g de batata cozida', note: 'Aproximação nutricional' },
  { original: '200 g de arroz cozido', replacement: '165 g de macarrão cozido', note: 'Aproximação nutricional' },
  { original: '180 g de arroz cozido', replacement: '270 g de batata cozida', note: 'Aproximação nutricional' },
  { original: '180 g de arroz cozido', replacement: '150 g de macarrão cozido', note: 'Aproximação nutricional' },
  { original: '50 g de goma hidratada', replacement: '50 g de pão francês', note: 'Aproximação nutricional' },
  { original: '100 g de frango cozido', replacement: '120–130 g de tilápia', note: 'Aproximação nutricional' },
  { original: '100 g de frango cozido', replacement: '110–120 g de carne magra', note: 'Aproximação nutricional' },
  { original: '2 ovos', replacement: '1 ovo + 3 claras', note: 'Aproximação nutricional' },
];
