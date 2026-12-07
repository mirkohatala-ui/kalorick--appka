import { useMemo, useState } from 'react'
import { FoodRow } from './FoodSearch.jsx'
import { parseNum } from './format.js'

const NUM_FIELDS = [
  { id: 'kcal', label: 'kcal' },
  { id: 'protein', label: 'Bielkoviny g' },
  { id: 'carbs', label: 'Sacharidy g' },
  { id: 'fat', label: 'Tuky g' },
]

const str = (n) => (n || n === 0 ? String(n).replace('.', ',') : '')

function FoodEditor({ food, onSave, onDelete, onClose }) {
  const [name, setName] = useState(food?.name || '')
  const [brand, setBrand] = useState(food?.brand || '')
  const [vals, setVals] = useState(() => Object.fromEntries(NUM_FIELDS.map((f) => [f.id, str(food?.per100?.[f.id])])))
  const [servingG, setServingG] = useState(str(food?.servingG))
  const [servingName, setServingName] = useState(food?.servingName || '')

  const save = (e) => {
    e.preventDefault()
    if (!name.trim()) return
    onSave({
      ...food,
      name: name.trim(),
      brand: brand.trim(),
      per100: Object.fromEntries(NUM_FIELDS.map((f) => [f.id, parseNum(vals[f.id])])),
      servingG: parseNum(servingG) || null,
      servingName: servingName.trim(),
      verify: false,
      hasNutrition: true,
    })
  }

  return (
    <div className="backdrop" onClick={onClose}>
      <form className="sheet" onClick={(e) => e.stopPropagation()} onSubmit={save}>
        <div className="sheet-head">
          <h2>{food?.id ? 'Upraviť potravinu' : 'Nová potravina'}</h2>
          <button type="button" className="link" onClick={onClose}>
            Zrušiť
          </button>
        </div>
        {food?.verify && <p className="hint-box">Hodnoty sú približné. Over ich podľa obalu a ulož.</p>}
        <label className="field">
          <span>Názov</span>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span>Značka – nepovinné</span>
          <input value={brand} onChange={(e) => setBrand(e.target.value)} />
        </label>
        <h3 className="list-title">Na 100 g (ml)</h3>
        <div className="grid">
          {NUM_FIELDS.map((f) => (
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
        <h3 className="list-title">Bežná porcia – nepovinné</h3>
        <div className="grid">
          <label className="field">
            <span>Gramy</span>
            <input
              value={servingG}
              onChange={(e) => setServingG(e.target.value)}
              inputMode="decimal"
              placeholder="napr. 75"
            />
          </label>
          <label className="field">
            <span>Názov porcie</span>
            <input value={servingName} onChange={(e) => setServingName(e.target.value)} placeholder="napr. 1 kus" />
          </label>
        </div>
        <button className="primary" disabled={!name.trim()}>
          Uložiť
        </button>
        {food?.id && (
          <button
            type="button"
            className="danger"
            onClick={() => window.confirm(`Zmazať „${food.name}“ z mojich potravín?`) && onDelete(food.id)}
          >
            Zmazať potravinu
          </button>
        )}
      </form>
    </div>
  )
}

export default function FoodsScreen({ store }) {
  const [editing, setEditing] = useState(null) // null | {} (nová) | potravina
  const [query, setQuery] = useState('')
  const foods = useMemo(() => {
    const q = query.trim().toLowerCase()
    return store.data.foods
      .filter((f) => !q || `${f.name} ${f.brand}`.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name, 'sk'))
  }, [store.data.foods, query])
  const toVerify = store.data.foods.filter((f) => f.verify).length

  return (
    <>
      <div className="searchbar">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Hľadať v mojich potravinách…"
        />
      </div>
      <button className="primary" onClick={() => setEditing({})}>
        + Nová potravina
      </button>
      {toVerify > 0 && (
        <p className="hint-box">
          {toVerify} potravín má približné hodnoty (značka „over“). Ťukni na ne a skontroluj podľa obalu.
        </p>
      )}
      <section className="card">
        <h3 className="list-title">Potraviny ({foods.length})</h3>
        <ul className="food-list">
          {foods.map((f) => (
            <FoodRow key={f.id} food={f} onClick={() => setEditing(f)} />
          ))}
        </ul>
      </section>
      {editing && (
        <FoodEditor
          food={editing.id ? editing : null}
          onClose={() => setEditing(null)}
          onSave={(f) => {
            store.saveFood(f)
            setEditing(null)
          }}
          onDelete={(id) => {
            store.removeFood(id)
            setEditing(null)
          }}
        />
      )}
    </>
  )
}
