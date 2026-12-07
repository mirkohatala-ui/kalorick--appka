import { useState } from 'react'
import AddItemSheet from './AddItemSheet.jsx'
import DaySummary from './DaySummary.jsx'
import { DEFAULT_GOALS } from './goals.js'
import { templateEntries } from './recipes.js'
import { dayKey, dayLabel, grams, kcal, longDate, shiftDay, sum } from './format.js'

const MEALS = ['Raňajky', 'Desiata', 'Obed', 'Olovrant', 'Večera', 'Pred spaním']

export default function DayScreen({ store }) {
  const [day, setDay] = useState(() => dayKey(new Date()))
  const [adding, setAdding] = useState(null) // názov jedla, do ktorého pridávam
  const items = store.data.days[day] || []
  const total = sum(items)

  const quick = (meal) => (store.data.templates || []).filter((t) => t.meal === meal)
  const addTemplate = (t, meal) =>
    store.addItems(
      day,
      templateEntries(t, store.data).map((e) => ({ ...e, meal })),
    )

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

      <DaySummary total={total} goals={{ ...DEFAULT_GOALS, ...store.data.goals }} />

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
            {list.length === 0 && quick(m).length > 0 && (
              <div className="chips quick">
                {quick(m).map((t) => (
                  <button key={t.id} onClick={() => addTemplate(t, m)}>
                    ⚡ {t.name}
                  </button>
                ))}
              </div>
            )}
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
          store={store}
          onClose={() => setAdding(null)}
          onSave={(item) => {
            store.addItem(day, item)
            setAdding(null)
          }}
          onSaveMany={(list) => {
            store.addItems(day, list)
            setAdding(null)
          }}
        />
      )}
    </>
  )
}
