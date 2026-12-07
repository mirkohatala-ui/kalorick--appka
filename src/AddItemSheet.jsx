import { useState } from 'react'
import AmountForm from './AmountForm.jsx'
import FoodSearch from './FoodSearch.jsx'
import ManualForm from './ManualForm.jsx'
import PortionForm from './PortionForm.jsx'
import { templateEntries } from './recipes.js'

export default function AddItemSheet({ meal, store, onSave, onSaveMany, onClose }) {
  const [stage, setStage] = useState('search') // search | amount | recipe | manual
  const [selected, setSelected] = useState(null)
  const [manual, setManual] = useState({ code: '', name: '', message: '' })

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
          <FoodSearch
            store={store}
            meal={meal}
            onPick={(f) => {
              setSelected(f)
              setStage('amount')
            }}
            onPickRecipe={(r) => {
              setSelected(r)
              setStage('recipe')
            }}
            onPickTemplate={(t) => onSaveMany(templateEntries(t, store.data).map((e) => ({ ...e, meal })))}
            onManual={(m) => {
              setManual(m)
              setStage('manual')
            }}
          />
        )}

        {stage === 'amount' && selected && (
          <AmountForm meal={meal} food={selected} onSave={saveFromFood} onBack={() => setStage('search')} />
        )}

        {stage === 'recipe' && selected && (
          <PortionForm
            meal={meal}
            recipe={selected}
            foods={store.data.foods}
            onSave={onSave}
            onBack={() => setStage('search')}
          />
        )}

        {stage === 'manual' && (
          <>
            {manual.message && <p className="info">{manual.message}</p>}
            <ManualForm
              meal={meal}
              initialName={manual.name}
              code={manual.code}
              onSave={onSave}
              onSaveFood={store.saveFood}
            />
          </>
        )}
      </div>
    </div>
  )
}
