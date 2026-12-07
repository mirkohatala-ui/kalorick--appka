import { useState } from 'react'
import { grams, kcal, parseNum } from './format.js'
import { portionsLabel, recipeTotals, scale } from './recipes.js'

// Recept -> zadám počet porcií -> appka prepočíta.
export default function PortionForm({ meal, recipe, foods, onSave, onBack }) {
  const [amount, setAmount] = useState('1')
  const n = parseNum(amount)
  const { perPortion, portionWeight } = recipeTotals(recipe, foods)
  const m = scale(perPortion, n)

  const save = (e) => {
    e.preventDefault()
    if (n <= 0) return
    onSave({
      meal,
      name: `${recipe.name} (${portionsLabel(n)})`,
      amount: Math.round(portionWeight * n) || null,
      ...m,
      recipeId: recipe.id,
      portions: n,
    })
  }

  return (
    <form onSubmit={save}>
      <button type="button" className="link back" onClick={onBack}>
        ‹ Späť na hľadanie
      </button>
      <div className="food-title">
        <b>{recipe.name}</b>
      </div>
      <p className="muted small">
        1 porcia (~{grams(portionWeight)} g): {kcal(perPortion.kcal)} kcal · B {grams(perPortion.protein)} · S{' '}
        {grams(perPortion.carbs)} · T {grams(perPortion.fat)}
      </p>
      <div className="chips">
        {[0.5, 1, 1.5, 2].map((p) => (
          <button
            type="button"
            key={p}
            className={n === p ? 'on' : ''}
            onClick={() => setAmount(String(p).replace('.', ','))}
          >
            {portionsLabel(p)}
          </button>
        ))}
      </div>
      <label className="field">
        <span>Počet porcií</span>
        <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" />
      </label>
      <div className="result">
        <span className="big">{kcal(m.kcal)}</span> kcal
        <span className="muted">
          {' '}
          · B {grams(m.protein)} g · S {grams(m.carbs)} g · T {grams(m.fat)} g
        </span>
      </div>
      <button className="primary" disabled={n <= 0}>
        Pridať do: {meal}
      </button>
    </form>
  )
}
