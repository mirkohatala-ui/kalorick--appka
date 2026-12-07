import { grams, kcal } from './format.js'

const whole = (n) => kcal(Math.round(n))

function Bar({ value, goal, min, max }) {
  const pct = Math.min(100, (value / goal) * 100)
  const over = max ? value > max : value > goal * 1.05
  const ok = min ? value >= min && value <= max : value >= goal * 0.95 && !over
  return (
    <div className="bar">
      <div className={`fill ${over ? 'over' : ok ? 'ok' : ''}`} style={{ width: `${pct}%` }} />
    </div>
  )
}

function remainingText(value, goal, unit, fmt, min, max) {
  if (min != null) {
    if (value < min) return `Chýba ${fmt(min - value)}–${fmt(max - value)} ${unit}`
    if (value > max) return `Nad cieľom o ${fmt(value - max)} ${unit}`
    return 'V cieli ✓'
  }
  const diff = goal - value
  if (Math.abs(diff) <= goal * 0.05) return 'V cieli ✓'
  return diff > 0 ? `Chýba ${fmt(diff)} ${unit}` : `Nad cieľom o ${fmt(-diff)} ${unit}`
}

export default function DaySummary({ total, goals }) {
  return (
    <section className="card overview">
      <div className="main-metric">
        <div className="metric-line">
          <span>
            <span className="big">{kcal(total.kcal)}</span> / {kcal(goals.kcal)} kcal
          </span>
          <span className="remain">{remainingText(total.kcal, goals.kcal, 'kcal', kcal)}</span>
        </div>
        <Bar value={total.kcal} goal={goals.kcal} />
      </div>

      <div className="main-metric">
        <div className="metric-line">
          <span>
            <span className="big">{grams(total.protein)}</span> / {goals.proteinMin}–{goals.proteinMax} g bielkovín
          </span>
          <span className="remain">
            {remainingText(total.protein, goals.protein, 'g', whole, goals.proteinMin, goals.proteinMax)}
          </span>
        </div>
        <Bar value={total.protein} goal={goals.protein} min={goals.proteinMin} max={goals.proteinMax} />
      </div>

      <div className="minor">
        {[
          ['Sacharidy', total.carbs, goals.carbs],
          ['Tuky', total.fat, goals.fat],
        ].map(([label, v, g]) => (
          <div key={label}>
            <div className="metric-line small">
              <span>{label}</span>
              <span>
                <b>{grams(v)}</b> / {g} g
              </span>
            </div>
            <Bar value={v} goal={g} />
          </div>
        ))}
      </div>
    </section>
  )
}
