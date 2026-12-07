// Ukladanie dát v telefóne (localStorage). Neskôr (krok 8) presun do Supabase.
import { useCallback, useEffect, useRef, useState } from 'react'
import { SEED_FOODS, SEED_RECIPES, SEED_TEMPLATES } from './seedFoods.js'
import {
  DOC_KEYS,
  allOps,
  dropDocOps,
  enqueue,
  entryRow,
  flush,
  getLastPull,
  mergeRemote,
  pull,
  readOutbox,
  setLastPull,
  supabase,
} from './sync.js'

const KEY = 'kalorie.v1'
const SEED_VERSION = 2

const newId = () => crypto.randomUUID()

// Doplní úvodné potraviny, recepty a šablóny (len raz, nič existujúce neprepíše).
function migrate(data) {
  const v = data.seedVersion || (data.foods ? 1 : 0)
  if (v >= SEED_VERSION) return data
  const foods = [...(data.foods || [])]
  for (const sf of SEED_FOODS) {
    if (!foods.some((f) => f.name === sf.name)) foods.push({ ...sf, id: newId(), createdAt: Date.now() })
  }
  const byName = (n) => foods.find((f) => f.name === n)
  const ing = (name, grams) => {
    const f = byName(name)
    return { foodId: f?.id, name, per100: f?.per100, grams }
  }
  const recipes = [...(data.recipes || [])]
  if (!data.recipes) {
    for (const r of SEED_RECIPES) {
      recipes.push({
        id: newId(),
        name: r.name,
        portions: r.portions,
        ingredients: r.ingredients.map(([n, g]) => ing(n, g)),
      })
    }
  }
  const templates = [...(data.templates || [])]
  if (!data.templates) {
    for (const t of SEED_TEMPLATES) {
      templates.push({
        id: newId(),
        name: t.name,
        meal: t.meal,
        items: t.items.map(([type, name, q]) =>
          type === 'r'
            ? { type: 'recipe', recipeId: recipes.find((r) => r.name === name)?.id, name, portions: q }
            : { type: 'food', ...ing(name, q) },
        ),
      })
    }
  }
  return { ...data, foods, recipes, templates, seedVersion: SEED_VERSION }
}

function load() {
  let data = { version: 1, days: {} }
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) data = JSON.parse(raw)
  } catch {
    // poškodené dáta – začneme od nuly
  }
  return migrate(data)
}

const upsert = (list, item) =>
  item.id && list.some((x) => x.id === item.id)
    ? list.map((x) => (x.id === item.id ? { ...x, ...item } : x))
    : [...list, { ...item, id: item.id || newId(), createdAt: Date.now() }]

export function useStore() {
  const [data, setData] = useState(load)
  const dataRef = useRef(data)
  const dirtyDocs = useRef(new Set())
  const [session, setSession] = useState(null)
  const [sync, setSync] = useState({ status: 'idle', lastSync: null, error: '', pending: readOutbox().length })
  const busy = useRef(false)
  const flushTimer = useRef(null)
  const syncEnabled = !!(supabase || (typeof window !== 'undefined' && window.__fakeRemote))

  useEffect(() => {
    dataRef.current = data
    localStorage.setItem(KEY, JSON.stringify(data))
    // Zmenené zoznamy (potraviny, recepty, šablóny, ciele) pridáme do fronty na odoslanie.
    if (dirtyDocs.current.size) {
      enqueue([...dirtyDocs.current].map((key) => ({ t: 'docs', row: { key, data: data[key] } })))
      dirtyDocs.current.clear()
      scheduleFlush()
    }
  })

  useEffect(() => {
    // Požiadať prehliadač, aby dáta nemazal pri nedostatku miesta.
    navigator.storage?.persist?.()
  }, [])

  // --- synchronizácia ---
  const syncNow = useCallback(async () => {
    if (!syncEnabled || busy.current) return
    if (!window.__fakeRemote && !(await supabase.auth.getSession()).data.session) return
    if (!navigator.onLine) return setSync((s) => ({ ...s, status: 'offline', pending: readOutbox().length }))
    busy.current = true
    setSync((s) => ({ ...s, status: 'syncing', error: '' }))
    try {
      const first = !getLastPull()
      if (first) {
        // Prvé prihlásenie na tomto zariadení: najprv stiahnuť, čo je v databáze,
        // potom poslať miestne záznamy. Zoznamy (potraviny…) z databázy majú prednosť.
        const rows = await pull()
        const remoteDocs = new Set(rows.docs.map((r) => r.key))
        const local = dataRef.current
        dropDocOps(remoteDocs)
        enqueue([
          ...allOps(local, { docs: false }),
          ...DOC_KEYS.filter((k) => !remoteDocs.has(k) && local[k]).map((key) => ({
            t: 'docs',
            row: { key, data: local[key] },
          })),
        ])
        setData((d) => mergeRemote(d, rows))
        await flush()
        setLastPull(rows.maxTs || new Date(0).toISOString())
      }
      await flush()
      const rows = await pull()
      setData((d) => mergeRemote(d, rows))
      setLastPull(rows.maxTs)
      setSync({ status: 'ok', lastSync: new Date(), error: '', pending: readOutbox().length })
    } catch (e) {
      setSync((s) => ({ ...s, status: 'error', error: e.message || String(e), pending: readOutbox().length }))
    } finally {
      busy.current = false
    }
  }, [syncEnabled])

  const scheduleFlush = () => {
    setSync((s) => ({ ...s, pending: readOutbox().length }))
    clearTimeout(flushTimer.current)
    flushTimer.current = setTimeout(() => syncNow(), 1500)
  }

  useEffect(() => {
    if (!syncEnabled) return
    if (window.__fakeRemote) {
      setSession({ user: { email: 'test@example.com' } })
      return
    }
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [syncEnabled])

  useEffect(() => {
    if (!session) return
    syncNow()
    const onVisible = () => document.visibilityState === 'visible' && syncNow()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onVisible)
    const timer = setInterval(() => document.visibilityState === 'visible' && syncNow(), 60000)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onVisible)
      clearInterval(timer)
    }
  }, [session, syncNow])

  const signIn = async (email, password, create) => {
    const fn = create ? supabase.auth.signUp : supabase.auth.signInWithPassword
    const { data: res, error } = await fn.call(supabase.auth, { email, password })
    if (error) throw error
    if (create && !res.session) return 'confirm'
    return 'ok'
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    setSession(null)
  }

  // --- zmeny dát ---
  const touchDoc = (key) => dirtyDocs.current.add(key)

  const addItems = (day, items) => {
    const withIds = items.map((i) => ({ ...i, id: newId(), createdAt: Date.now() }))
    enqueue(withIds.map((i) => ({ t: 'entries', row: entryRow(day, i) })))
    scheduleFlush()
    setData((d) => ({ ...d, days: { ...d.days, [day]: [...(d.days[day] || []), ...withIds] } }))
  }

  const addItem = (day, item) => addItems(day, [item])

  const removeItem = (day, id) => {
    const item = (dataRef.current.days[day] || []).find((i) => i.id === id)
    if (item) {
      enqueue([{ t: 'entries', row: entryRow(day, item, true) }])
      scheduleFlush()
    }
    setData((d) => ({ ...d, days: { ...d.days, [day]: (d.days[day] || []).filter((i) => i.id !== id) } }))
  }

  // Uloží novú potravinu alebo prepíše existujúcu (podľa id, pri OFF podľa čiarového kódu).
  const saveFood = (food) => {
    touchDoc('foods')
    setData((d) => {
      const existing = d.foods.find((f) => (food.id && f.id === food.id) || (food.code && f.code === food.code))
      if (existing) {
        return {
          ...d,
          foods: d.foods.map((f) => (f.id === existing.id ? { ...existing, ...food, id: existing.id } : f)),
        }
      }
      return { ...d, foods: [...d.foods, { ...food, id: newId(), createdAt: Date.now() }] }
    })
  }

  const removeFood = (id) => {
    touchDoc('foods')
    setData((d) => ({ ...d, foods: d.foods.filter((f) => f.id !== id) }))
  }

  // Hmotnosť: jeden údaj na deň; null zmaže.
  const setWeight = (day, kg) => {
    enqueue([{ t: 'weights', row: { day, kg, deleted: kg == null } }])
    scheduleFlush()
    setData((d) => {
      const weights = { ...(d.weights || {}) }
      if (kg == null) delete weights[day]
      else weights[day] = kg
      return { ...d, weights }
    })
  }

  const setGoals = (goals) => {
    touchDoc('goals')
    setData((d) => ({ ...d, goals }))
  }

  const replaceAll = (next) => {
    const data2 = migrate(next)
    enqueue(allOps(data2))
    scheduleFlush()
    setData(data2)
  }

  const saveRecipe = (r) => {
    touchDoc('recipes')
    setData((d) => ({ ...d, recipes: upsert(d.recipes, r) }))
  }
  const removeRecipe = (id) => {
    touchDoc('recipes')
    setData((d) => ({ ...d, recipes: d.recipes.filter((r) => r.id !== id) }))
  }
  const saveTemplate = (t) => {
    touchDoc('templates')
    setData((d) => ({ ...d, templates: upsert(d.templates, t) }))
  }
  const removeTemplate = (id) => {
    touchDoc('templates')
    setData((d) => ({ ...d, templates: d.templates.filter((t) => t.id !== id) }))
  }

  return {
    data,
    addItem,
    addItems,
    removeItem,
    saveFood,
    removeFood,
    saveRecipe,
    removeRecipe,
    saveTemplate,
    removeTemplate,
    setWeight,
    setGoals,
    replaceAll,
    sync: { ...sync, enabled: syncEnabled, session, syncNow, signIn, signOut },
  }
}
