import { useState } from 'react'

const TABS = [
  { id: 'den', label: 'Deň', icon: '🍽️' },
  { id: 'vaha', label: 'Hmotnosť', icon: '⚖️' },
  { id: 'jedla', label: 'Moje jedlá', icon: '📖' },
  { id: 'nastavenia', label: 'Nastavenia', icon: '⚙️' },
]

const MEALS = ['Raňajky', 'Desiata', 'Obed', 'Olovrant', 'Večera', 'Pred spaním']

function formatDate(d) {
  return new Intl.DateTimeFormat('sk-SK', { weekday: 'long', day: 'numeric', month: 'long' }).format(d)
}

function isStandalone() {
  return window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches
}

function DayScreen() {
  return (
    <>
      <p className="date">{formatDate(new Date())}</p>
      <section className="card summary">
        <div>
          <span className="big">0</span> / 3 000 kcal
        </div>
        <div>
          <span className="big">0</span> / 150 g bielkovín
        </div>
      </section>
      {MEALS.map((m) => (
        <section className="card meal" key={m}>
          <h2>{m}</h2>
          <button className="add" disabled>
            + Pridať
          </button>
        </section>
      ))}
      <p className="note">Zapisovanie pribudne v ďalšom kroku.</p>
    </>
  )
}

function Placeholder({ text }) {
  return <p className="note">{text}</p>
}

export default function App() {
  const [tab, setTab] = useState('den')
  const current = TABS.find((t) => t.id === tab)

  return (
    <div className="app">
      <header className="top">
        <h1>{current.label}</h1>
      </header>
      <main className="content">
        {!isStandalone() && (
          <div className="card hint">
            Tip: v Safari ťukni na <b>Zdieľať</b> → <b>Pridať na plochu</b> a appka sa bude správať ako normálna aplikácia.
          </div>
        )}
        {tab === 'den' && <DayScreen />}
        {tab === 'vaha' && <Placeholder text="Tu bude ranný zápis hmotnosti a týždenný priemer." />}
        {tab === 'jedla' && <Placeholder text="Tu budú tvoje potraviny, recepty z meal prepu a šablóny jedál." />}
        {tab === 'nastavenia' && <Placeholder text="Tu budú denné ciele, záloha a export dát." />}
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
