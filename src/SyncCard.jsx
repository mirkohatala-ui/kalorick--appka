import { useState } from 'react'

const time = (d) => new Intl.DateTimeFormat('sk-SK', { hour: '2-digit', minute: '2-digit' }).format(d)

export default function SyncCard({ sync }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  if (!sync.enabled) {
    return (
      <section className="card">
        <h3 className="list-title">Databáza</h3>
        <p className="muted small">Databáza ešte nie je pripojená. Dáta sú zatiaľ len v tomto telefóne.</p>
      </section>
    )
  }

  const submit = async (create) => {
    setBusy(true)
    setMsg('')
    try {
      const r = await sync.signIn(email.trim(), password, create)
      if (r === 'confirm') setMsg('Poslal som ti e-mail. Potvrď adresu a potom sa tu prihlás.')
    } catch (e) {
      setMsg(
        /invalid login/i.test(e.message)
          ? 'Nesprávny e-mail alebo heslo.'
          : /already registered/i.test(e.message)
            ? 'Účet už existuje, prihlás sa.'
            : e.message,
      )
    } finally {
      setBusy(false)
    }
  }

  if (!sync.session) {
    return (
      <section className="card">
        <h3 className="list-title">Databáza – prihlásenie</h3>
        <p className="muted small">
          Po prihlásení sa dáta ukladajú aj do databázy, takže sa nestratia a uvidíš ich aj na iPade či notebooku.
        </p>
        <label className="field">
          <span>E-mail</span>
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span>Heslo (aspoň 8 znakov)</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button className="primary" disabled={busy || !email || password.length < 8} onClick={() => submit(false)}>
          Prihlásiť sa
        </button>
        <button
          className="secondary top-gap"
          disabled={busy || !email || password.length < 8}
          onClick={() => submit(true)}
        >
          Vytvoriť účet (iba prvýkrát)
        </button>
        {msg && <p className="info">{msg}</p>}
      </section>
    )
  }

  const status = {
    syncing: 'Synchronizujem…',
    ok: sync.lastSync ? `Synchronizované o ${time(sync.lastSync)} ✓` : 'Synchronizované ✓',
    offline: 'Bez internetu – zmeny sa odošlú neskôr.',
    error: `Chyba synchronizácie: ${sync.error}`,
    idle: 'Pripravené',
  }[sync.status]

  return (
    <section className="card">
      <h3 className="list-title">Databáza</h3>
      <p className="small">
        Prihlásený ako <b>{sync.session.user?.email}</b>
      </p>
      <p className={`small ${sync.status === 'error' ? 'error' : 'muted'}`}>{status}</p>
      {sync.pending > 0 && <p className="muted small">Čaká na odoslanie: {sync.pending}</p>}
      <button className="secondary" onClick={sync.syncNow} disabled={sync.status === 'syncing'}>
        Synchronizovať teraz
      </button>
      <button className="link" onClick={() => window.confirm('Odhlásiť sa? Dáta ostanú v telefóne.') && sync.signOut()}>
        Odhlásiť sa
      </button>
    </section>
  )
}
