import { useState } from 'react'
import { grams, kcal, parseNum } from './format.js'

const FIELDS = [
  { id: 'kcal', label: 'kcal' },
  { id: 'protein', label: 'Bielkoviny g' },
  { id: 'carbs', label: 'Sacharidy g' },
  { id: 'fat', label: 'Tuky g' },
]

// Ručné zadanie položky. Pri režime „na 100 g“ sa dá potravina uložiť medzi moje.
export default function ManualForm({ meal, initialName = '', code = '', onSave, onSaveFood }) {
  const [name, setName] = useState(initialName)
  const [amount, setAmount] = useState('')
  const [mode, setMode] = useState(code ? 'per100' : 'total')
  const [vals, setVals] = useState({ kcal: '', protein: '', carbs: '', fat: '' })
  const [remember, setRemember] = useState(true)

  const g = parseNum(amount)
  const factor = mode === 'per100' ? g / 100 : 1
  const per100 = Object.fromEntries(FIELDS.map((f) => [f.id, parseNum(vals[f.id])]))
  const result = Object.fromEntries(FIELDS.map((f) => [f.id, per100[f.id] * factor]))
  const canSave = name.trim() && (mode === 'total' || g > 0)

  const save = (e) => {
    e.preventDefault()
    if (!canSave) return
    if (mode === 'per100' && remember)
      onSaveFood({
        name: name.trim(),
        brand: '',
        code: code || undefined,
        per100,
        servingG: g,
        servingName: 'porcia',
        lastUsed: Date.now(),
      })
    onSave({ meal, name: name.trim(), amount: g || null, ...result })
  }

  return (
    <form onSubmit={save}>
      <label className="field">
        <span>Čo si jedol</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="napr. Banán" />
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

      {mode === 'per100' && (
        <>
          {g > 0 && (
            <p className="calc">
              Za {grams(g)} g: {kcal(result.kcal)} kcal · B {grams(result.protein)} g · S {grams(result.carbs)} g · T{' '}
              {grams(result.fat)} g
            </p>
          )}
          <label className="check">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            Uložiť medzi moje potraviny
          </label>
        </>
      )}

      <button className="primary" disabled={!canSave}>
        Uložiť
      </button>
    </form>
  )
}
