// Výpočty pre recepty a šablóny.
const ZERO = { kcal: 0, protein: 0, carbs: 0, fat: 0 }

// Ingrediencia odkazuje na potravinu (foodId). Ak bola potravina zmazaná, použije sa uložená kópia.
export function resolveFood(foods, ing) {
  const f = foods.find((x) => x.id === ing.foodId)
  return f ? { name: f.name, per100: f.per100 } : { name: ing.name, per100: ing.per100 || ZERO }
}

export function macrosOf(per100, g) {
  const k = (g || 0) / 100
  return { kcal: per100.kcal * k, protein: per100.protein * k, carbs: per100.carbs * k, fat: per100.fat * k }
}

function add(a, b) {
  return { kcal: a.kcal + b.kcal, protein: a.protein + b.protein, carbs: a.carbs + b.carbs, fat: a.fat + b.fat }
}

export function scale(m, k) {
  return { kcal: m.kcal * k, protein: m.protein * k, carbs: m.carbs * k, fat: m.fat * k }
}

export function recipeTotals(recipe, foods) {
  let total = { ...ZERO }
  let weight = 0
  for (const ing of recipe.ingredients || []) {
    total = add(total, macrosOf(resolveFood(foods, ing).per100, ing.grams))
    weight += ing.grams || 0
  }
  const portions = recipe.portions || 1
  return { total, weight, perPortion: scale(total, 1 / portions), portionWeight: weight / portions }
}

export const portionsLabel = (n) => {
  const s = String(Math.round(n * 100) / 100).replace('.', ',')
  if (n === 1) return '1 porcia'
  if (n > 1 && n < 5 && Number.isInteger(n)) return `${s} porcie`
  return `${s} porcií`
}

// Z jednej položky šablóny spraví záznam do denníka.
export function templateItemToEntry(it, data) {
  if (it.type === 'recipe') {
    const r = data.recipes.find((x) => x.id === it.recipeId)
    if (!r) return null
    const { perPortion, portionWeight } = recipeTotals(r, data.foods)
    return {
      name: `${r.name} (${portionsLabel(it.portions)})`,
      amount: Math.round(portionWeight * it.portions) || null,
      ...scale(perPortion, it.portions),
      recipeId: r.id,
      portions: it.portions,
    }
  }
  const f = resolveFood(data.foods, it)
  return { name: f.name, amount: it.grams, ...macrosOf(f.per100, it.grams), foodId: it.foodId }
}

export function templateEntries(template, data) {
  return template.items.map((it) => templateItemToEntry(it, data)).filter(Boolean)
}

export function templateTotals(template, data) {
  return templateEntries(template, data).reduce((a, e) => add(a, e), { ...ZERO })
}
