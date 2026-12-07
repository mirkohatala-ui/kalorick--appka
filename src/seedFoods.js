// Úvodné potraviny. Hodnoty sú na 100 g (ml), približné – treba overiť podľa obalu.
const f = (name, brand, kcal, protein, carbs, fat, servingG, servingName) => ({
  name,
  brand,
  per100: { kcal, protein, carbs, fat },
  servingG,
  servingName,
  verify: true,
})

export const SEED_FOODS = [
  // Moje produkty zo zadania
  f('Protein Cookie citrón a biela čokoláda', 'GymBeam MoiMüv', 400, 24, 44, 15, 75, '1 kus'),
  f('ASAP Raw Bar jahoda', 'GymBeam', 398, 6.5, 72, 7.1, 45, '1 tyčinka'),
  f('Protein Wafer jahoda', 'GymBeam MoiMüv', 470, 30, 38, 22, 40, '1 kus'),
  f('Acidko vanilka', 'Rajo', 85, 3, 13, 2, 450, '1 balenie'),
  f('Morčacia šunka', '', 105, 19, 1, 2.5, 70, 'porcia'),
  f('Maurten Gel 100', 'Maurten', 250, 0, 62.5, 0, 40, '1 gél'),
  f('Maurten Gel 100 CAF 100', 'Maurten', 250, 0, 62.5, 0, 40, '1 gél'),
  // Základné potraviny z mojich jedál
  f('Ovsené vločky', '', 372, 13.5, 58.7, 7, 80, 'porcia'),
  f('Mlieko polotučné 1,5 %', '', 47, 3.4, 4.8, 1.5, 250, 'pohár'),
  f('Tvaroh polotučný', '', 110, 13, 4, 4.5, 125, 'polovica balenia'),
  f('Banán', '', 89, 1.1, 22.8, 0.3, 120, '1 kus'),
  f('Arašidové maslo', '', 600, 25, 14, 50, 20, 'lyžica'),
  f('Vajce natvrdo', '', 143, 12.6, 0.7, 9.5, 55, '1 kus'),
  f('Chlieb', '', 250, 8.5, 49, 1.5, 40, '1 krajec'),
  f('Maslo', '', 740, 0.7, 0.6, 82, 10, 'na krajec'),
  f('Jablko', '', 52, 0.3, 14, 0.2, 180, '1 kus'),
  f('Kefír', '', 50, 3.3, 4.5, 2, 400, 'veľký pohár'),
  f('Med', '', 304, 0.3, 82, 0, 20, 'lyžica'),
]
