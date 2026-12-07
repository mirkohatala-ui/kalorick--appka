import { useState } from 'react'
import { dayKey, dayLabel, kcal, longDate, parseNum } from './format.js'
import { DEFAULT_GOALS } from './goals.js'
import { fmt, sign, weightStats } from './weight.js'

export default function WeightScreen({ store }) {
  const weights = store.data.weights || {}
  const [day, setDay] = useState(() => dayKey(new Date()))
  const [value, setValue] = useState(() => (weights[day] ? fmt(weights[day]) : ''))
  const [saved, setSaved] = useState(false)
  const stats = weightStats(weights)
  const goals = { ...DEFAULT_GOALS, ...store.data.goals }
  const delta = stats.advice.kind === 'up' ? 200 : stats.advice.kind === 'down' ? -150 : 0
  const kg = parseNum(value)
  const valid = kg >= 30 && kg <= 250

  const changeDay = (d) => {
    setDay(d)
    setValue(weights[d] ? fmt(weights[d]) : '')
    setSaved(false)
  }

  const save = (e) => {
    e.preventDefault()
    if (!valid) return
    store.setWeight(day, Math.round(kg * 100) / 100)
    setSaved(true)
    document.activeElement?.blur()
  }

  const history = Object.entries(weights)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 21)

  return (
    <>
      <form className="card" onSubmit={save}>
        <label className="field">
          <span>Ranná hmotnosť (kg)</span>
          <input
            className="weight-input"
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
              setSaved(false)
            }}
            inputMode="decimal"
            placeholder="napr. 73,4"
          />
        </label>
        <label className="field">
          <span>Deň</span>
          <input
            type="date"
            value={day}
            max={dayKey(new Date())}
            onChange={(e) => e.target.value && changeDay(e.target.value)}
          />
        </label>
        <button className="primary" disabled={!valid}>
          {saved ? 'Uložené ✓' : weights[day] ? 'Prepísať' : 'Uložiť'}
        </button>
      </form>

      <section className="card">
        <div className="stats">
          <div>
            <span className="label">Priemer 7 dní</span>
            <span className="big">{stats.now ? fmt(stats.now.avg) : '–'}</span>
            <span className="muted small">{stats.now ? `${stats.now.count} zápisov` : 'málo zápisov'}</span>
          </div>
          <div>
            <span className="label">Zmena za týždeň</span>
            <span className="big">{stats.weekly != null ? sign(stats.weekly) : '–'}</span>
            <span className="muted small">cieľ +0,25 až +0,5</span>
          </div>
        </div>
        <p className={`advice ${stats.advice.kind}`}>{stats.advice.text}</p>
        {delta !== 0 && (
          <button
            className="secondary apply"
            onClick={() => {
              if (window.confirm(`Zmeniť denný cieľ z ${kcal(goals.kcal)} na ${kcal(goals.kcal + delta)} kcal?`)) {
                store.setGoals({ ...goals, kcal: goals.kcal + delta, carbs: Math.round(goals.carbs + delta / 4) })
              }
            }}
          >
            Upraviť cieľ na {kcal(goals.kcal + delta)} kcal
          </button>
        )}
      </section>

      {history.length > 0 && (
        <section className="card">
          <h3 className="list-title">Posledné zápisy</h3>
          <ul className="items">
            {history.map(([d, w]) => (
              <li key={d}>
                <button className="item-text plain" onClick={() => changeDay(d)}>
                  <span className="item-name">{dayLabel(d)}</span>
                  <span className="item-macros">{longDate(d)}</span>
                </button>
                <span className="item-kcal">{fmt(w)} kg</span>
                <button
                  className="del"
                  aria-label="Zmazať"
                  onClick={() => window.confirm(`Zmazať zápis ${fmt(w)} kg?`) && store.setWeight(d, null)}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
