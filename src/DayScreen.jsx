import { useState } from 'react'
import AddItemSheet from './AddItemSheet.jsx'
import { dayKey, dayLabel, grams, kcal, longDate, shiftDay, sum } from './format.js'

const MEALS = ['Raňajky', 'Desiata', 'Obed', 'Olovrant', 'Večera', 'Pred spaním']

const GOALS = { kcal: 3000, protein: 150 }

export default function DayScreen({ store }) {
  const [day, setDay] = useState(() => dayKey(new Date()))
  const [adding, setAdding] = useState(null) // názov jedla, do ktorého pridávam
  const items = store.data.days[day] || []
  const total = sum(items)

  const remove = (item) => {
    if (window.confirm(`Zmazať „${item.name}“?`)) store.removeItem(day, item.id)
  }

  return (
    <>
      <div className="daynav">
        <button onClick={() => setDay(shiftDay(day, -1))} aria-label="Predchádzajúci deň">
          ‹
        </button>
        <button className="daylabel" onClick={() => setDay(dayKey(new Date()))}>
          <b>{dayLabel(day)}</b>
          <span>{longDate(day)}</span>
        </button>
        <button onClick={() => setDay(shiftDay(day, 1))} aria-label="Nasledujúci deň">
          ›
        </button>
      </div>

      <section className="card summary">
        <div>
          <span className="big">{kcal(total.kcal)}</span> / {kcal(GOALS.kcal)} kcal
        </div>
        <div>
          <span className="big">{grams(total.protein)}</span> / {GOALS.protein} g bielkovín
        </div>
      </section>

      {MEALS.map((m) => {
        const list = items.filter((i) => i.meal === m)
        const s = sum(list)
        return (
          <section className="card meal" key={m}>
            <div className="meal-head">
              <div>
                <h2>{m}</h2>
                {list.length > 0 && (
                  <span className="meal-sum">
                    {kcal(s.kcal)} kcal · {grams(s.protein)} g B
                  </span>
                )}
              </div>
              <button className="add" onClick={() => setAdding(m)}>
                + Pridať
              </button>
            </div>
            {list.length > 0 && (
              <ul className="items">
                {list.map((i) => (
                  <li key={i.id}>
                    <div className="item-text">
                      <span className="item-name">
                        {i.name}
                        {i.amount ? ` · ${grams(i.amount)} g` : ''}
                      </span>
                      <span className="item-macros">
                        B {grams(i.protein)} · S {grams(i.carbs)} · T {grams(i.fat)}
                      </span>
                    </div>
                    <span className="item-kcal">{kcal(i.kcal)}</span>
                    <button className="del" onClick={() => remove(i)} aria-label="Zmazať">
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}

      {adding && (
        <AddItemSheet
          meal={adding}
          onClose={() => setAdding(null)}
          onSave={(item) => {
            store.addItem(day, item)
            setAdding(null)
          }}
        />
      )}
    </>
  )
}
