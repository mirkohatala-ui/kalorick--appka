import { useState } from 'react'
import { grams, kcal, parseNum } from './format.js'

const FIELDS = [
  { id: 'kcal', label: 'kcal' },
  { id: 'protein', label: 'Bielkoviny g' },
  { id: 'carbs', label: 'Sacharidy g' },
  { id: 'fat', label: 'Tuky g' },
]

export default function AddItemSheet({ meal, onSave, onClose }) {
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [mode, setMode] = useState('total') // 'total' = hodnoty spolu, 'per100' = na 100 g
  const [vals, setVals] = useState({ kcal: '', protein: '', carbs: '', fat: '' })

  const g = parseNum(amount)
  const factor = mode === 'per100' ? g / 100 : 1
  const result = Object.fromEntries(FIELDS.map((f) => [f.id, parseNum(vals[f.id]) * factor]))
  const canSave = name.trim() && (mode === 'total' || g > 0)

  const save = (e) => {
    e.preventDefault()
    if (!canSave) return
    onSave({
      meal,
      name: name.trim(),
      amount: g || null,
      ...result,
      per100: mode === 'per100' ? Object.fromEntries(FIELDS.map((f) => [f.id, parseNum(vals[f.id])])) : null,
    })
  }

  return (
    <div className="backdrop" onClick={onClose}>
      <form className="sheet" onClick={(e) => e.stopPropagation()} onSubmit={save}>
        <div className="sheet-head">
          <h2>Pridať do: {meal}</h2>
          <button type="button" className="link" onClick={onClose}>
            Zrušiť
          </button>
        </div>

        <label className="field">
          <span>Čo si jedol</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="napr. Banán" autoFocus />
        </label>

        <label className="field">
          <span>Množstvo (g alebo ml){mode === 'total' ? ' – nepovinné' : ''}</span>
          <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="napr. 120" />
        </label>

        <div className="toggle">
          <button type="button" className={mode === 'total' ? 'on' : ''} onClick={() => setMode('total')}>
            Hodnoty spolu
          </button>
          <button type="button" className={mode === 'per100' ? 'on' : ''} onClick={() => setMode('per100')}>
            Na 100 g
          </button>
        </div>

        <div className="grid">
          {FIELDS.map((f) => (
            <label className="field" key={f.id}>
              <span>{f.label}</span>
              <input
                value={vals[f.id]}
                onChange={(e) => setVals({ ...vals, [f.id]: e.target.value })}
                inputMode="decimal"
                placeholder="0"
              />
            </label>
          ))}
        </div>

        {mode === 'per100' && g > 0 && (
          <p className="calc">
            Za {grams(g)} g: {kcal(result.kcal)} kcal · B {grams(result.protein)} g · S {grams(result.carbs)} g · T{' '}
            {grams(result.fat)} g
          </p>
        )}

        <button className="primary" disabled={!canSave}>
          Uložiť
        </button>
      </form>
    </div>
  )
}
