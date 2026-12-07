import { useMemo, useState } from 'react'
import AmountForm from './AmountForm.jsx'
import { kcal } from './format.js'
import ManualForm from './ManualForm.jsx'
import { productByCode, searchOff } from './off.js'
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

export default function AddItemSheet({ meal, store, onSave, onClose }) {
  const [stage, setStage] = useState('search') // search | amount | manual
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [offResults, setOffResults] = useState(null)
  const [offState, setOffState] = useState({ loading: false, error: '' })
  const [scanning, setScanning] = useState(false)
  const [scan, setScan] = useState({ code: '', loading: false, message: '', name: '' })

  const myFoods = useMemo(() => {
    const q = norm(query.trim())
    const list = store.data.foods.filter((f) => !q || norm(`${f.name} ${f.brand}`).includes(q))
    return list.sort((a, b) => (b.lastUsed || 0) - (a.lastUsed || 0) || a.name.localeCompare(b.name, 'sk'))
  }, [store.data.foods, query])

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
    if (food.hasNutrition === false) return
    setSelected(food)
    setStage('amount')
  }

  const onScanned = async (code) => {
    setScanning(false)
    const mine = store.data.foods.find((f) => f.code === code)
    if (mine) return pick(mine)
    setScan({ code, loading: true, message: '', name: '' })
    try {
      const food = await productByCode(code)
      if (food && food.hasNutrition) {
        setScan({ code: '', loading: false, message: '', name: '' })
        return pick(food)
      }
      setScan({
        code,
        loading: false,
        name: food?.name || '',
        message: food
          ? `„${food.name}“ je v Open Food Facts bez nutričných hodnôt. Opíš ich z obalu (na 100 g), appka si ich pri tomto kóde zapamätá.`
          : `Kód ${code} sa v Open Food Facts nenašiel. Opíš hodnoty z obalu (na 100 g), appka si ich pri tomto kóde zapamätá.`,
      })
      setStage('manual')
    } catch (err) {
      setScan({ code: '', loading: false, message: '', name: '' })
      setOffState({ loading: false, error: err.message || 'Načítanie produktu zlyhalo.' })
    }
  }

  const saveFromFood = (item) => {
    // Potravinu si zapamätáme (OFF produkty sa tak pridajú medzi moje) a označíme ako naposledy použitú.
    store.saveFood({ ...selected, lastUsed: Date.now() })
    onSave(item)
  }

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>Pridať do: {meal}</h2>
          <button type="button" className="link" onClick={onClose}>
            Zrušiť
          </button>
        </div>

        {stage === 'search' && (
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
            {scan.loading && <p className="info">Hľadám kód {scan.code}…</p>}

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

            <button className="secondary" onClick={() => setStage('manual')}>
              Zadať ručne
            </button>
          </>
        )}

        {stage === 'amount' && selected && (
          <AmountForm meal={meal} food={selected} onSave={saveFromFood} onBack={() => setStage('search')} />
        )}

        {stage === 'manual' && (
          <>
            {scan.message && <p className="info">{scan.message}</p>}
            <ManualForm
              meal={meal}
              initialName={scan.name || query.trim()}
              code={scan.code}
              onSave={onSave}
              onSaveFood={store.saveFood}
            />
          </>
        )}
        {scanning && <Scanner onDetected={onScanned} onClose={() => setScanning(false)} />}
      </div>
    </div>
  )
}
