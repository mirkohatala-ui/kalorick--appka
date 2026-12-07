import { useState } from 'react'
import FoodSearch from './FoodSearch.jsx'
import { grams, kcal, parseNum } from './format.js'
import { recipeTotals, resolveFood, templateTotals } from './recipes.js'

const MEALS = ['Raňajky', 'Desiata', 'Obed', 'Olovrant', 'Večera', 'Pred spaním']
const str = (n) => (n || n === 0 ? String(n).replace('.', ',') : '')

function Sheet({ title, onClose, children }) {
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="link" onClick={onClose}>
            Zrušiť
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function Macros({ m, label }) {
  return (
    <p className="calc">
      {label}: <b>{kcal(m.kcal)} kcal</b> · B {grams(m.protein)} g · S {grams(m.carbs)} g · T {grams(m.fat)} g
    </p>
  )
}

// Riadok s množstvom (gramy alebo porcie), ktoré sa dá priamo prepísať.
function QtyRow({ name, value, unit, onChange, onRemove }) {
  return (
    <li className="qty-row">
      <span className="qty-name">{name}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} inputMode="decimal" />
      <span className="qty-unit">{unit}</span>
      <button type="button" className="del" onClick={onRemove} aria-label="Odstrániť">
        ✕
      </button>
    </li>
  )
}

export function RecipeEditor({ recipe, store, onClose }) {
  const [name, setName] = useState(recipe?.name || '')
  const [portions, setPortions] = useState(str(recipe?.portions || 1))
  const [ings, setIngs] = useState(() => (recipe?.ingredients || []).map((i) => ({ ...i, qty: str(i.grams) })))
  const [picking, setPicking] = useState(false)
  const foods = store.data.foods

  const current = {
    portions: parseNum(portions) || 1,
    ingredients: ings.map((i) => ({ ...i, grams: parseNum(i.qty) })),
  }
  const { total, perPortion, portionWeight } = recipeTotals(current, foods)

  const save = () => {
    store.saveRecipe({
      ...recipe,
      name: name.trim(),
      portions: current.portions,
      ingredients: current.ingredients.map(({ qty: _q, ...i }) => ({ ...i, ...resolveFood(foods, i) })),
    })
    onClose()
  }

  if (picking)
    return (
      <Sheet title="Pridať ingredienciu" onClose={() => setPicking(false)}>
        <FoodSearch
          store={store}
          onPick={(f) => {
            if (!f.id) store.saveFood(f) // produkt z Open Food Facts si uložíme
            setIngs([
              ...ings,
              { foodId: f.id, code: f.code, name: f.name, per100: f.per100, qty: str(f.servingG || 100) },
            ])
            setPicking(false)
          }}
        />
      </Sheet>
    )

  return (
    <Sheet title={recipe?.id ? 'Upraviť recept' : 'Nový recept'} onClose={onClose}>
      <label className="field">
        <span>Názov receptu</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="napr. Kuracia polievka" />
      </label>
      <label className="field">
        <span>Počet porcií</span>
        <input value={portions} onChange={(e) => setPortions(e.target.value)} inputMode="decimal" />
      </label>
      <h3 className="list-title">Ingrediencie (gramy / ml za celý hrniec)</h3>
      {ings.length > 0 && (
        <ul className="food-list">
          {ings.map((i, idx) => (
            <QtyRow
              key={idx}
              name={resolveFood(foods, i).name}
              value={i.qty}
              unit="g"
              onChange={(v) => setIngs(ings.map((x, j) => (j === idx ? { ...x, qty: v } : x)))}
              onRemove={() => setIngs(ings.filter((_, j) => j !== idx))}
            />
          ))}
        </ul>
      )}
      <button type="button" className="secondary" onClick={() => setPicking(true)}>
        + Pridať ingredienciu
      </button>
      <Macros m={total} label="Celý recept" />
      <Macros m={perPortion} label={`1 porcia (~${grams(portionWeight)} g)`} />
      <button className="primary" disabled={!name.trim() || !ings.length} onClick={save}>
        Uložiť recept
      </button>
      {recipe?.id && (
        <button
          type="button"
          className="danger"
          onClick={() => {
            if (window.confirm(`Zmazať recept „${recipe.name}“?`)) {
              store.removeRecipe(recipe.id)
              onClose()
            }
          }}
        >
          Zmazať recept
        </button>
      )}
    </Sheet>
  )
}

export function TemplateEditor({ template, store, onClose }) {
  const [name, setName] = useState(template?.name || '')
  const [meal, setMeal] = useState(template?.meal || 'Raňajky')
  const [items, setItems] = useState(() =>
    (template?.items || []).map((i) => ({ ...i, qty: str(i.type === 'recipe' ? i.portions : i.grams) })),
  )
  const [picking, setPicking] = useState(false)
  const { foods, recipes } = store.data

  const current = {
    items: items.map(({ qty, ...i }) =>
      i.type === 'recipe' ? { ...i, portions: parseNum(qty) } : { ...i, grams: parseNum(qty) },
    ),
  }
  const total = templateTotals(current, store.data)

  const label = (i) =>
    i.type === 'recipe' ? recipes.find((r) => r.id === i.recipeId)?.name || i.name : resolveFood(foods, i).name

  const save = () => {
    store.saveTemplate({ ...template, name: name.trim(), meal, items: current.items })
    onClose()
  }

  if (picking)
    return (
      <Sheet title="Pridať do šablóny" onClose={() => setPicking(false)}>
        <FoodSearch
          store={store}
          onPick={(f) => {
            if (!f.id) store.saveFood(f)
            setItems([
              ...items,
              { type: 'food', foodId: f.id, code: f.code, name: f.name, per100: f.per100, qty: str(f.servingG || 100) },
            ])
            setPicking(false)
          }}
          onPickRecipe={(r) => {
            setItems([...items, { type: 'recipe', recipeId: r.id, name: r.name, qty: '1' }])
            setPicking(false)
          }}
        />
      </Sheet>
    )

  return (
    <Sheet title={template?.id ? 'Upraviť šablónu' : 'Nová šablóna'} onClose={onClose}>
      <label className="field">
        <span>Názov šablóny</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="napr. Overnight oats" />
      </label>
      <label className="field">
        <span>Ponúkať pri jedle</span>
        <select value={meal} onChange={(e) => setMeal(e.target.value)}>
          {MEALS.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </label>
      <h3 className="list-title">Obsah</h3>
      {items.length > 0 && (
        <ul className="food-list">
          {items.map((i, idx) => (
            <QtyRow
              key={idx}
              name={label(i)}
              value={i.qty}
              unit={i.type === 'recipe' ? 'porc.' : 'g'}
              onChange={(v) => setItems(items.map((x, j) => (j === idx ? { ...x, qty: v } : x)))}
              onRemove={() => setItems(items.filter((_, j) => j !== idx))}
            />
          ))}
        </ul>
      )}
      <button type="button" className="secondary" onClick={() => setPicking(true)}>
        + Pridať potravinu alebo recept
      </button>
      <Macros m={total} label="Spolu" />
      <button className="primary" disabled={!name.trim() || !items.length} onClick={save}>
        Uložiť šablónu
      </button>
      {template?.id && (
        <button
          type="button"
          className="danger"
          onClick={() => {
            if (window.confirm(`Zmazať šablónu „${template.name}“?`)) {
              store.removeTemplate(template.id)
              onClose()
            }
          }}
        >
          Zmazať šablónu
        </button>
      )}
    </Sheet>
  )
}
