// Ukladanie dát v telefóne (localStorage). Neskôr (krok 8) presun do Supabase.
import { useEffect, useState } from 'react'
import { SEED_FOODS } from './seedFoods.js'

const KEY = 'kalorie.v1'

const newId = () => crypto.randomUUID()

function load() {
  let data = { version: 1, days: {} }
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) data = JSON.parse(raw)
  } catch {
    // poškodené dáta – začneme od nuly
  }
  if (!data.foods) data.foods = SEED_FOODS.map((f) => ({ ...f, id: newId(), createdAt: Date.now() }))
  return data
}

export function useStore() {
  const [data, setData] = useState(load)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(data))
  }, [data])

  useEffect(() => {
    // Požiadať prehliadač, aby dáta nemazal pri nedostatku miesta.
    navigator.storage?.persist?.()
  }, [])

  const addItem = (day, item) =>
    setData((d) => ({
      ...d,
      days: { ...d.days, [day]: [...(d.days[day] || []), { ...item, id: newId(), createdAt: Date.now() }] },
    }))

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
        return { ...d, foods: d.foods.map((f) => (f.id === existing.id ? { ...existing, ...food, id: existing.id } : f)) }
      }
      return { ...d, foods: [...d.foods, { ...food, id: newId(), createdAt: Date.now() }] }
    })

  const removeFood = (id) => setData((d) => ({ ...d, foods: d.foods.filter((f) => f.id !== id) }))

  return { data, addItem, removeItem, saveFood, removeFood }
}
