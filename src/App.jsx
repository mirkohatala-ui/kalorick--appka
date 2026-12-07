import { useState } from 'react'
import DayScreen from './DayScreen.jsx'
import MyScreen from './MyScreen.jsx'
import SettingsScreen from './SettingsScreen.jsx'
import SyncCard from './SyncCard.jsx'
import WeightScreen from './WeightScreen.jsx'
import { useStore } from './storage.js'

const TABS = [
  { id: 'den', label: 'Deň', icon: '🍽️' },
  { id: 'vaha', label: 'Hmotnosť', icon: '⚖️' },
  { id: 'jedla', label: 'Moje jedlá', icon: '📖' },
  { id: 'nastavenia', label: 'Nastavenia', icon: '⚙️' },
]

function isStandalone() {
  return window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches
}

export default function App() {
  const [tab, setTab] = useState('den')
  const store = useStore()
  const current = TABS.find((t) => t.id === tab)

  return (
    <div className="app">
      <header className="top">
        <h1>{current.label}</h1>
      </header>
      <main className="content">
        {!isStandalone() && (
          <div className="card hint">
            Tip: v Safari ťukni na <b>Zdieľať</b> → <b>Pridať na plochu</b> a appka sa bude správať ako normálna
            aplikácia.
          </div>
        )}
        {tab === 'den' && <DayScreen store={store} />}
        {tab === 'vaha' && <WeightScreen store={store} />}
        {tab === 'jedla' && <MyScreen store={store} />}
        {tab === 'nastavenia' && <SettingsScreen store={store} sync={<SyncCard sync={store.sync} />} />}
      </main>
      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={t.id === tab ? 'active' : ''} onClick={() => setTab(t.id)}>
            <span className="icon">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
