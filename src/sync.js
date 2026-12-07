// Synchronizácia s databázou Supabase.
// Appka funguje aj bez internetu: zmeny sa uložia do fronty (outbox) a odošlú sa, keď je spojenie.
import { createClient } from '@supabase/supabase-js'

// Verejná adresa a verejný kľúč projektu (bezpečné mať v kóde, dáta chráni prihlásenie + RLS).
export const SUPABASE_URL = ''
export const SUPABASE_KEY = ''

export const supabase =
  SUPABASE_URL && SUPABASE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } })
    : null

const OUTBOX = 'kalorie.outbox'
const LAST_PULL = 'kalorie.lastPull'
export const DOC_KEYS = ['foods', 'recipes', 'templates', 'goals']

const ENTRY_COLS = ['id', 'meal', 'name', 'amount', 'kcal', 'protein', 'carbs', 'fat']

export function entryRow(day, item, deleted = false) {
  const row = { day, deleted, extra: {} }
  for (const [k, v] of Object.entries(item)) {
    if (ENTRY_COLS.includes(k)) row[k] = v
    else if (k !== 'day') row.extra[k] = v
  }
  row.amount = row.amount ?? null
  for (const k of ['kcal', 'protein', 'carbs', 'fat']) row[k] = Number(row[k]) || 0
  row.meal = row.meal || ''
  row.name = row.name || ''
  return row
}

function rowToItem(row) {
  const num = (v) => (v == null ? v : Number(v))
  return {
    ...(row.extra || {}),
    id: row.id,
    meal: row.meal,
    name: row.name,
    amount: num(row.amount),
    kcal: num(row.kcal),
    protein: num(row.protein),
    carbs: num(row.carbs),
    fat: num(row.fat),
  }
}

// --- fronta zmien ---
const opKey = (op) => `${op.t}:${op.t === 'entries' ? op.row.id : op.t === 'weights' ? op.row.day : op.row.key}`

export function readOutbox() {
  try {
    return JSON.parse(localStorage.getItem(OUTBOX)) || []
  } catch {
    return []
  }
}

export function enqueue(ops) {
  const map = new Map(readOutbox().map((o) => [opKey(o), o]))
  for (const o of ops) {
    map.delete(opKey(o)) // novšia zmena nahradí staršiu a ide na koniec
    map.set(opKey(o), o)
  }
  localStorage.setItem(OUTBOX, JSON.stringify([...map.values()]))
}

function dropFromOutbox(sent) {
  const sentJson = new Set(sent.map((o) => JSON.stringify(o)))
  localStorage.setItem(OUTBOX, JSON.stringify(readOutbox().filter((o) => !sentJson.has(JSON.stringify(o)))))
}

export function dropDocOps(keys) {
  localStorage.setItem(OUTBOX, JSON.stringify(readOutbox().filter((o) => !(o.t === 'docs' && keys.has(o.row.key)))))
}

export const getLastPull = () => localStorage.getItem(LAST_PULL)
export const resetSyncState = () => {
  localStorage.removeItem(LAST_PULL)
  localStorage.removeItem(OUTBOX)
}

// --- vzdialená strana (dá sa podvrhnúť v testoch cez window.__fakeRemote) ---
function remote() {
  if (typeof window !== 'undefined' && window.__fakeRemote) return window.__fakeRemote
  return {
    async push(table, rows) {
      const onConflict = table === 'entries' ? 'id' : table === 'weights' ? 'user_id,day' : 'user_id,key'
      const { error } = await supabase.from(table).upsert(rows, { onConflict })
      if (error) throw error
    },
    async pull(table, since) {
      let q = supabase.from(table).select('*').order('updated_at').limit(5000)
      if (since) q = q.gte('updated_at', since)
      const { data, error } = await q
      if (error) throw error
      return data
    },
  }
}

export async function flush() {
  const ops = readOutbox()
  if (!ops.length) return 0
  const r = remote()
  for (const t of ['docs', 'weights', 'entries']) {
    const rows = ops.filter((o) => o.t === t).map((o) => o.row)
    if (rows.length) await r.push(t, rows)
  }
  dropFromOutbox(ops)
  return ops.length
}

// Stiahne zmeny od posledného stiahnutia. Vráti { entries, weights, docs, maxTs }.
export async function pull() {
  const last = getLastPull()
  // malý presah dozadu, aby sme nič nepremeškali (spájanie je bezpečné opakovať)
  const since = last ? new Date(new Date(last).getTime() - 5000).toISOString() : null
  const r = remote()
  const [entries, weights, docs] = await Promise.all([
    r.pull('entries', since),
    r.pull('weights', since),
    r.pull('docs', since),
  ])
  let maxTs = last
  for (const row of [...entries, ...weights, ...docs]) if (!maxTs || row.updated_at > maxTs) maxTs = row.updated_at
  return { entries, weights, docs, maxTs }
}

export const setLastPull = (ts) => ts && localStorage.setItem(LAST_PULL, ts)

// Zapracuje stiahnuté riadky do lokálnych dát.
export function mergeRemote(data, { entries, weights, docs }) {
  const days = { ...data.days }
  const touched = new Set()
  for (const row of entries) {
    for (const d of Object.keys(days)) {
      if (days[d].some((i) => i.id === row.id)) {
        days[d] = days[d].filter((i) => i.id !== row.id)
        touched.add(d)
      }
    }
    if (!row.deleted) {
      days[row.day] = [...(days[row.day] || []), rowToItem(row)]
      touched.add(row.day)
    }
  }
  for (const d of touched) {
    days[d] = [...days[d]].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
    if (!days[d].length) delete days[d]
  }
  const w = { ...(data.weights || {}) }
  for (const row of weights) {
    if (row.deleted || row.kg == null) delete w[row.day]
    else w[row.day] = Number(row.kg)
  }
  const next = { ...data, days, weights: w }
  for (const row of docs) if (DOC_KEYS.includes(row.key)) next[row.key] = row.data
  return next
}

// Všetky lokálne dáta ako zmeny na odoslanie (prvé prihlásenie, obnova zo zálohy).
export function allOps(data, { docs = true } = {}) {
  const ops = []
  for (const [day, items] of Object.entries(data.days || {})) {
    for (const i of items) ops.push({ t: 'entries', row: entryRow(day, i) })
  }
  for (const [day, kg] of Object.entries(data.weights || {}))
    ops.push({ t: 'weights', row: { day, kg, deleted: false } })
  if (docs) for (const key of DOC_KEYS) if (data[key]) ops.push({ t: 'docs', row: { key, data: data[key] } })
  return ops
}
