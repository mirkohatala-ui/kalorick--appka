import { useState } from 'react'
import { RecipeEditor, TemplateEditor } from './Editors.jsx'
import FoodsScreen from './FoodsScreen.jsx'
import { Row } from './FoodSearch.jsx'
import { kcal } from './format.js'
import { recipeTotals, templateTotals } from './recipes.js'

const SECTIONS = [
  { id: 'sablony', label: 'Šablóny' },
  { id: 'recepty', label: 'Recepty' },
  { id: 'potraviny', label: 'Potraviny' },
]

export default function MyScreen({ store }) {
  const [section, setSection] = useState('sablony')
  const [editing, setEditing] = useState(null) // null | {} | záznam
  const { recipes = [], templates = [], foods } = store.data

  return (
    <>
      <div className="toggle">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            className={section === s.id ? 'on' : ''}
            onClick={() => {
              setSection(s.id)
              setEditing(null)
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      {section === 'potraviny' && <FoodsScreen store={store} />}

      {section === 'sablony' && (
        <>
          <button className="primary" onClick={() => setEditing({})}>
            + Nová šablóna
          </button>
          <p className="muted small">
            Šablóna pridá viac položiek naraz. Na karte Deň ju nájdeš ako ⚡ tlačidlo pri jedle.
          </p>
          <ul className="food-list">
            {templates.map((t) => (
              <Row
                key={t.id}
                title={`⚡ ${t.name}`}
                sub={t.meal}
                right={`${kcal(templateTotals(t, store.data).kcal)} kcal`}
                onClick={() => setEditing(t)}
              />
            ))}
          </ul>
          {editing && (
            <TemplateEditor template={editing.id ? editing : null} store={store} onClose={() => setEditing(null)} />
          )}
        </>
      )}

      {section === 'recepty' && (
        <>
          <button className="primary" onClick={() => setEditing({})}>
            + Nový recept
          </button>
          <p className="muted small">
            Zadaj ingrediencie za celý hrniec a počet porcií, appka vypočíta hodnoty na porciu.
          </p>
          <ul className="food-list">
            {recipes.map((r) => (
              <Row
                key={r.id}
                title={r.name}
                sub={`${r.portions} porcií`}
                right={`${kcal(recipeTotals(r, foods).perPortion.kcal)} kcal/porcia`}
                onClick={() => setEditing(r)}
              />
            ))}
          </ul>
          {editing && (
            <RecipeEditor recipe={editing.id ? editing : null} store={store} onClose={() => setEditing(null)} />
          )}
        </>
      )}
    </>
  )
}
