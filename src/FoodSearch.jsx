import { useMemo, useState } from 'react'
import { kcal } from './format.js'
import { productByCode, searchOff } from './off.js'
import { recipeTotals, templateTotals } from './recipes.js'
import Scanner from './Scanner.jsx'

const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export function FoodRow({ food, onClick }) {
  return (
    <li>
      <button className="food-row" onClick={onClick}>
        <span className="food-text">
          <span className="food-name">{food.name}</span>
          <span className="food-sub">
            {[food.brand, food.quantity].filter(Boolean).join(' · ')}
            {food.verify && <span className="badge">over</span>}
          </span>
        </span>
        <span className="food-kcal">
          {food.hasNutrition === false ? 'bez hodnôt' : `${kcal(food.per100.kcal)} kcal/100 g`}
        </span>
      </button>
    </li>
  )
}

export function Row({ title, sub, right, onClick }) {
  return (
    <li>
      <button className="food-row" onClick={onClick}>
        <span className="food-text">
          <span className="food-name">{title}</span>
          {sub && <span className="food-sub">{sub}</span>}
        </span>
        {right && <span className="food-kcal">{right}</span>}
      </button>
    </li>
  )
}

// Vyhľadávanie: šablóny, recepty, moje potraviny, skener a Open Food Facts.
// onPick(food) pre potravinu, onPickRecipe(recipe), onPickTemplate(template), onManual({code, name, message}).
export default function FoodSearch({ store, onPick, onPickRecipe, onPickTemplate, onManual, meal }) {
  const [query, setQuery] = useState('')
  const [offResults, setOffResults] = useState(null)
  const [offState, setOffState] = useState({ loading: false, error: '' })
  const [scanning, setScanning] = useState(false)
  const [scanLoading, setScanLoading] = useState('')
  const q = norm(query.trim())
  const { foods, recipes = [], templates = [] } = store.data

  const myFoods = useMemo(() => {
    const list = foods.filter((f) => !q || norm(`${f.name} ${f.brand}`).includes(q))
    return list.sort((a, b) => (b.lastUsed || 0) - (a.lastUsed || 0) || a.name.localeCompare(b.name, 'sk'))
  }, [foods, q])
  const myRecipes = onPickRecipe ? recipes.filter((r) => !q || norm(r.name).includes(q)) : []
  const myTemplates = onPickTemplate
    ? templates
        .filter((t) => (q ? norm(`${t.name} ${t.meal}`).includes(q) : true))
        .sort((a, b) => (b.meal === meal) - (a.meal === meal))
    : []

  const searchOnline = async (e) => {
    e?.preventDefault()
    if (query.trim().length < 2) return
    setOffState({ loading: true, error: '' })
    setOffResults(null)
    try {
      setOffResults(await searchOff(query))
      setOffState({ loading: false, error: '' })
    } catch (err) {
      setOffState({ loading: false, error: err.message || 'Vyhľadávanie zlyhalo.' })
    }
  }

  const pick = (food) => {
    if (food.hasNutrition !== false) onPick(food)
  }

  const onScanned = async (code) => {
    setScanning(false)
    const mine = foods.find((f) => f.code === code)
    if (mine) return pick(mine)
    setScanLoading(code)
    try {
      const food = await productByCode(code)
      setScanLoading('')
      if (food && food.hasNutrition) return pick(food)
      const message = food
        ? `„${food.name}“ je v Open Food Facts bez nutričných hodnôt. Opíš ich z obalu (na 100 g), appka si ich pri tomto kóde zapamätá.`
        : `Kód ${code} sa v Open Food Facts nenašiel. Opíš hodnoty z obalu (na 100 g), appka si ich pri tomto kóde zapamätá.`
      onManual?.({ code, name: food?.name || '', message })
    } catch (err) {
      setScanLoading('')
      setOffState({ loading: false, error: err.message || 'Načítanie produktu zlyhalo.' })
    }
  }

  return (
    <>
      <div className="scan-btn">
        <form className="searchbar" onSubmit={searchOnline}>
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setOffResults(null)
            }}
            placeholder="Hľadať potravinu…"
            enterKeyHint="search"
          />
        </form>
        <button onClick={() => setScanning(true)} aria-label="Skenovať čiarový kód">
          ▦
        </button>
      </div>
      {scanLoading && <p className="info">Hľadám kód {scanLoading}…</p>}

      {myTemplates.length > 0 && (
        <>
          <h3 className="list-title">Šablóny – pridajú všetko naraz</h3>
          <ul className="food-list">
            {myTemplates.map((t) => (
              <Row
                key={t.id}
                title={`⚡ ${t.name}`}
                sub={t.meal}
                right={`${kcal(templateTotals(t, store.data).kcal)} kcal`}
                onClick={() => onPickTemplate(t)}
              />
            ))}
          </ul>
        </>
      )}

      {myRecipes.length > 0 && (
        <>
          <h3 className="list-title">Moje recepty</h3>
          <ul className="food-list">
            {myRecipes.map((r) => (
              <Row
                key={r.id}
                title={r.name}
                sub={`${r.portions} porcií`}
                right={`${kcal(recipeTotals(r, foods).perPortion.kcal)} kcal/porcia`}
                onClick={() => onPickRecipe(r)}
              />
            ))}
          </ul>
        </>
      )}

      <h3 className="list-title">Moje potraviny</h3>
      {myFoods.length > 0 ? (
        <ul className="food-list">
          {myFoods.slice(0, 30).map((f) => (
            <FoodRow key={f.id} food={f} onClick={() => pick(f)} />
          ))}
        </ul>
      ) : (
        <p className="muted small">Medzi tvojimi potravinami nič.</p>
      )}

      <button className="secondary" onClick={searchOnline} disabled={query.trim().length < 2 || offState.loading}>
        {offState.loading ? 'Hľadám…' : `Hľadať „${query.trim() || '…'}“ v Open Food Facts`}
      </button>
      {offState.error && <p className="error">{offState.error}</p>}
      {offResults && (
        <>
          <h3 className="list-title">Open Food Facts ({offResults.length})</h3>
          {offResults.length ? (
            <ul className="food-list">
              {offResults.map((f, i) => (
                <FoodRow key={f.code || i} food={f} onClick={() => pick(f)} />
              ))}
            </ul>
          ) : (
            <p className="muted small">Nič sa nenašlo. Skús iný názov alebo zadaj ručne.</p>
          )}
        </>
      )}

      {onManual && (
        <button className="secondary" onClick={() => onManual({ code: '', name: query.trim(), message: '' })}>
          Zadať ručne
        </button>
      )}
      {scanning && <Scanner onDetected={onScanned} onClose={() => setScanning(false)} />}
    </>
  )
}
