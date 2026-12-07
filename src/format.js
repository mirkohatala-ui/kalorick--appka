const nf0 = new Intl.NumberFormat('sk-SK', { maximumFractionDigits: 0 })
const nf1 = new Intl.NumberFormat('sk-SK', { maximumFractionDigits: 1 })

export const kcal = (n) => nf0.format(n || 0)
export const grams = (n) => nf1.format(n || 0)

// "12,5" aj "12.5" -> 12.5 ; prázdne -> 0
export function parseNum(s) {
  const n = parseFloat(
    String(s ?? '')
      .replace(/\s/g, '')
      .replace(',', '.'),
  )
  return Number.isFinite(n) ? n : 0
}

export function dayKey(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function shiftDay(key, delta) {
  const d = fromKey(key)
  d.setDate(d.getDate() + delta)
  return dayKey(d)
}

export function dayLabel(key) {
  const today = dayKey(new Date())
  if (key === today) return 'Dnes'
  if (key === shiftDay(today, -1)) return 'Včera'
  if (key === shiftDay(today, 1)) return 'Zajtra'
  return new Intl.DateTimeFormat('sk-SK', { weekday: 'short', day: 'numeric', month: 'numeric' }).format(fromKey(key))
}

export function longDate(key) {
  return new Intl.DateTimeFormat('sk-SK', { weekday: 'long', day: 'numeric', month: 'long' }).format(fromKey(key))
}

export function sum(items) {
  return items.reduce(
    (a, i) => ({ kcal: a.kcal + i.kcal, protein: a.protein + i.protein, carbs: a.carbs + i.carbs, fat: a.fat + i.fat }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  )
}

export function macrosFor(food, g) {
  const k = g / 100
  return {
    kcal: food.per100.kcal * k,
    protein: food.per100.protein * k,
    carbs: food.per100.carbs * k,
    fat: food.per100.fat * k,
  }
}
