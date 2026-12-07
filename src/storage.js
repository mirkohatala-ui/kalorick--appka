// Ukladanie dát v telefóne (localStorage). Neskôr (krok 8) presun do Supabase.
import { useEffect, useState } from 'react'
import { SEED_FOODS, SEED_RECIPES, SEED_TEMPLATES } from './seedFoods.js'

const KEY = 'kalorie.v1'
const SEED_VERSION = 2

const newId = () => crypto.randomUUID()

// Doplní úvodné potraviny, recepty a šablóny (len raz, nič existujúce neprepíše).
function migrate(data) {
  const v = data.seedVersion || (data.foods ? 1 : 0)
  if (v >= SEED_VERSION) return data
  const foods = [...(data.foods || [])]
  for (const sf of SEED_FOODS) {
    if (!foods.some((f) => f.name === sf.name)) foods.push({ ...sf, id: newId(), createdAt: Date.now() })
  }
  const byName = (n) => foods.find((f) => f.name === n)
  const ing = (name, grams) => {
    const f = byName(name)
    return { foodId: f?.id, name, per100: f?.per100, grams }
  }
  const recipes = [...(data.recipes || [])]
  if (!data.recipes) {
    for (const r of SEED_RECIPES) {
      recipes.push({
        id: newId(),
        name: r.name,
        portions: r.portions,
        ingredients: r.ingredients.map(([n, g]) => ing(n, g)),
      })
    }
  }
  const templates = [...(data.templates || [])]
  if (!data.templates) {
    for (const t of SEED_TEMPLATES) {
      templates.push({
        id: newId(),
        name: t.name,
        meal: t.meal,
        items: t.items.map(([type, name, q]) =>
          type === 'r'
            ? { type: 'recipe', recipeId: recipes.find((r) => r.name === name)?.id, name, portions: q }
            : { type: 'food', ...ing(name, q) },
        ),
      })
    }
  }
  return { ...data, foods, recipes, templates, seedVersion: SEED_VERSION }
}

function load() {
  let data = { version: 1, days: {} }
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) data = JSON.parse(raw)
  } catch {
    // poškodené dáta – začneme od nuly
  }
  return migrate(data)
}

const upsert = (list, item) =>
  item.id && list.some((x) => x.id === item.id)
    ? list.map((x) => (x.id === item.id ? { ...x, ...item } : x))
    : [...list, { ...item, id: item.id || newId(), createdAt: Date.now() }]

export function useStore() {
  const [data, setData] = useState(load)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(data))
  }, [data])

  useEffect(() => {
    // Požiadať prehliadač, aby dáta nemazal pri nedostatku miesta.
    navigator.storage?.persist?.()
  }, [])

  const addItems = (day, items) =>
    setData((d) => ({
      ...d,
      days: {
        ...d.days,
        [day]: [...(d.days[day] || []), ...items.map((i) => ({ ...i, id: newId(), createdAt: Date.now() }))],
      },
    }))

  const addItem = (day, item) => addItems(day, [item])

  const removeItem = (day, id) =>
    setData((d) => ({
      ...d,
      days: { ...d.days, [day]: (d.days[day] || []).filter((i) => i.id !== id) },
    }))

  // Uloží novú potravinu alebo prepíše existujúcu (podľa id, pri OFF podľa čiarového kódu).
  const saveFood = (food) =>
    setData((d) => {
      const existing = d.foods.find((f) => (food.id && f.id === food.id) || (food.code && f.code === food.code))
      if (existing) {
        return {
          ...d,
          foods: d.foods.map((f) => (f.id === existing.id ? { ...existing, ...food, id: existing.id } : f)),
        }
      }
      return { ...d, foods: [...d.foods, { ...food, id: newId(), createdAt: Date.now() }] }
    })

  const removeFood = (id) => setData((d) => ({ ...d, foods: d.foods.filter((f) => f.id !== id) }))

  // Hmotnosť: jeden údaj na deň; null zmaže.
  const setWeight = (day, kg) =>
    setData((d) => {
      const weights = { ...(d.weights || {}) }
      if (kg == null) delete weights[day]
      else weights[day] = kg
      return { ...d, weights }
    })

  const setGoals = (goals) => setData((d) => ({ ...d, goals }))
  const replaceAll = (next) => setData(migrate(next))

  const saveRecipe = (r) => setData((d) => ({ ...d, recipes: upsert(d.recipes, r) }))
  const removeRecipe = (id) => setData((d) => ({ ...d, recipes: d.recipes.filter((r) => r.id !== id) }))
  const saveTemplate = (t) => setData((d) => ({ ...d, templates: upsert(d.templates, t) }))
  const removeTemplate = (id) => setData((d) => ({ ...d, templates: d.templates.filter((t) => t.id !== id) }))

  return {
    data,
    addItem,
    addItems,
    removeItem,
    saveFood,
    removeFood,
    saveRecipe,
    removeRecipe,
    saveTemplate,
    removeTemplate,
    setWeight,
    setGoals,
    replaceAll,
  }
}
