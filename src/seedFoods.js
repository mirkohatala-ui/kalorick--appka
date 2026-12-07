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
  // Ingrediencie na rizoto
  f('Ryža arborio (surová)', '', 350, 7, 78, 0.6, 75, 'porcia'),
  f('Kurací vývar', '', 5, 0.6, 0.4, 0.2, 250, 'hrnček'),
  f('Kuracie prsia (surové)', '', 110, 23, 0, 1.5, 125, 'porcia'),
  f('Šampiňóny', '', 22, 3.1, 3.3, 0.3, 100, 'hrsť'),
  f('Cibuľa', '', 40, 1.1, 9.3, 0.1, 110, '1 kus'),
  f('Cesnak', '', 149, 6.4, 33, 0.5, 5, '1 strúčik'),
  f('Olivový olej', '', 884, 0, 0, 100, 13, 'polievková lyžica'),
  f('Parmezán', '', 392, 35.8, 3.2, 25.8, 20, 'porcia'),
  f('Hrášok mrazený', '', 77, 5.2, 13.6, 0.4, 100, 'porcia'),
]

// Recepty: ingrediencie odkazujú na potraviny podľa názvu (pri prvom spustení sa prepoja).
export const SEED_RECIPES = [
  {
    name: 'Rizoto s kuracím a hubami',
    portions: 4,
    ingredients: [
      ['Ryža arborio (surová)', 300],
      ['Kurací vývar', 900],
      ['Kuracie prsia (surové)', 500],
      ['Šampiňóny', 250],
      ['Cibuľa', 110],
      ['Cesnak', 10],
      ['Olivový olej', 26],
      ['Maslo', 40],
      ['Parmezán', 60],
      ['Hrášok mrazený', 100],
    ],
  },
  {
    name: 'Overnight oats',
    portions: 5,
    ingredients: [
      ['Ovsené vločky', 400],
      ['Mlieko polotučné 1,5 %', 1250],
      ['Tvaroh polotučný', 750],
      ['Banán', 600],
      ['Arašidové maslo', 100],
    ],
  },
  { name: 'Vajcia natvrdo', portions: 10, ingredients: [['Vajce natvrdo', 550]] },
]

// Šablóny: [typ, názov, množstvo] – typ 'f' = potravina v gramoch, 'r' = recept v porciách
export const SEED_TEMPLATES = [
  { name: 'Overnight oats', meal: 'Raňajky', items: [['r', 'Overnight oats', 1]] },
  {
    name: 'Vajcia, chlieb s maslom, jablko',
    meal: 'Desiata',
    items: [
      ['r', 'Vajcia natvrdo', 2],
      ['f', 'Chlieb', 80],
      ['f', 'Maslo', 10],
      ['f', 'Jablko', 180],
    ],
  },
  {
    name: 'Smoothie s kefírom',
    meal: 'Olovrant',
    items: [
      ['f', 'Kefír', 400],
      ['f', 'Banán', 120],
      ['f', 'Ovsené vločky', 30],
      ['f', 'Med', 20],
    ],
  },
  {
    name: 'Tvaroh s medom',
    meal: 'Pred spaním',
    items: [
      ['f', 'Tvaroh polotučný', 125],
      ['f', 'Med', 10],
    ],
  },
  { name: 'Pohár kefíru', meal: 'Pred spaním', items: [['f', 'Kefír', 250]] },
]
