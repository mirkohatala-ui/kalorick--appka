import { useState } from 'react'
import { grams, kcal, macrosFor, parseNum } from './format.js'

// Vybraná potravina -> zadám gramy -> appka prepočíta.
export default function AmountForm({ meal, food, onSave, onBack }) {
  const [amount, setAmount] = useState(food.servingG ? String(food.servingG).replace('.', ',') : '100')
  const g = parseNum(amount)
  const m = macrosFor(food, g)

  const quick = [
    food.servingG && { label: `${food.servingName || 'porcia'} (${grams(food.servingG)} g)`, g: food.servingG },
    food.servingG && { label: `2× (${grams(food.servingG * 2)} g)`, g: food.servingG * 2 },
    food.packageG &&
      food.packageG !== food.servingG && { label: `celé balenie (${grams(food.packageG)} g)`, g: food.packageG },
    { label: '100 g', g: 100 },
  ].filter(Boolean)

  const save = (e) => {
    e.preventDefault()
    if (g <= 0) return
    onSave({ meal, name: food.name, amount: g, ...m, foodId: food.id || null, code: food.code || null })
  }

  return (
    <form onSubmit={save}>
      <button type="button" className="link back" onClick={onBack}>
        ‹ Späť na hľadanie
      </button>
      <div className="food-title">
        <b>{food.name}</b>
        {food.brand && <span> · {food.brand}</span>}
        {food.verify && <span className="badge">over hodnoty</span>}
      </div>
      <p className="muted small">
        Na 100 g: {kcal(food.per100.kcal)} kcal · B {grams(food.per100.protein)} · S {grams(food.per100.carbs)} · T{' '}
        {grams(food.per100.fat)}
      </p>

      <div className="chips">
        {quick.map((q) => (
          <button
            type="button"
            key={q.label}
            className={g === q.g ? 'on' : ''}
            onClick={() => setAmount(String(q.g).replace('.', ','))}
          >
            {q.label}
          </button>
        ))}
      </div>

      <label className="field">
        <span>Množstvo (g alebo ml)</span>
        <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" />
      </label>

      <div className="result">
        <span className="big">{kcal(m.kcal)}</span> kcal
        <span className="muted">
          {' '}
          · B {grams(m.protein)} g · S {grams(m.carbs)} g · T {grams(m.fat)} g
        </span>
      </div>

      <button className="primary" disabled={g <= 0}>
        Pridať do: {meal}
      </button>
    </form>
  )
}
