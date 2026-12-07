import { useRef, useState } from 'react'
import { exportCsv, exportJson, readBackup } from './backup.js'
import { parseNum } from './format.js'
import { DEFAULT_GOALS } from './goals.js'

const FIELDS = [
  { id: 'kcal', label: 'Energia (kcal)' },
  { id: 'proteinMin', label: 'Bielkoviny od (g)' },
  { id: 'proteinMax', label: 'Bielkoviny do (g)' },
  { id: 'carbs', label: 'Sacharidy (g)' },
  { id: 'fat', label: 'Tuky (g)' },
]

export default function SettingsScreen({ store, sync }) {
  const goals = { ...DEFAULT_GOALS, ...store.data.goals }
  const [vals, setVals] = useState(() => Object.fromEntries(FIELDS.map((f) => [f.id, String(goals[f.id])])))
  const [msg, setMsg] = useState('')
  const fileRef = useRef(null)

  const saveGoals = (e) => {
    e.preventDefault()
    const g = Object.fromEntries(FIELDS.map((f) => [f.id, parseNum(vals[f.id])]))
    if (!g.kcal || g.proteinMax < g.proteinMin) return setMsg('Skontroluj hodnoty.')
    store.setGoals({ ...g, protein: (g.proteinMin + g.proteinMax) / 2 })
    setMsg('Ciele uložené ✓')
    document.activeElement?.blur()
  }

  const onImport = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const data = await readBackup(file)
      const days = Object.keys(data.days).length
      if (window.confirm(`Nahradiť všetky dáta zálohou (${days} dní)? Súčasné dáta sa prepíšu.`)) {
        store.replaceAll(data)
        setMsg('Záloha obnovená ✓')
      }
    } catch (err) {
      setMsg(err.message || 'Zálohu sa nepodarilo načítať.')
    }
  }

  return (
    <>
      <form className="card" onSubmit={saveGoals}>
        <h3 className="list-title">Denné ciele</h3>
        <div className="grid">
          {FIELDS.map((f) => (
            <label className="field" key={f.id}>
              <span>{f.label}</span>
              <input
                value={vals[f.id]}
                onChange={(e) => setVals({ ...vals, [f.id]: e.target.value })}
                inputMode="decimal"
              />
            </label>
          ))}
        </div>
        <button className="primary">Uložiť ciele</button>
        {msg && <p className="info settings-msg">{msg}</p>}
      </form>

      {sync}

      <section className="card">
        <h3 className="list-title">Záloha</h3>
        <p className="muted small">
          Záloha je súbor so všetkými dátami. Na iPhone ho ulož do Súborov alebo si ho pošli e-mailom.
        </p>
        <button className="secondary" onClick={() => exportJson(store.data)}>
          Stiahnuť zálohu (JSON)
        </button>
        <button className="secondary" onClick={() => exportCsv(store.data)}>
          Export pre Excel (CSV)
        </button>
        <button className="secondary" onClick={() => fileRef.current?.click()}>
          Obnoviť zo zálohy…
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImport} />
      </section>
    </>
  )
}
