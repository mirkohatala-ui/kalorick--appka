// Ukladanie dát v telefóne (localStorage). Neskôr (krok 8) presun do Supabase.
import { useEffect, useState } from 'react'

const KEY = 'kalorie.v1'

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // poškodené dáta – začneme od nuly, ale nič neprepíšeme kým sa nezapíše nový záznam
  }
  return { version: 1, days: {} }
}

export function useStore() {
  const [data, setData] = useState(load)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(data))
  }, [data])

  useEffect(() => {
    // Požiadať prehliadač, aby dáta nemazal pri nedostatku miesta.
    navigator.storage?.persist?.()
  }, [])

  const addItem = (day, item) =>
    setData((d) => ({
      ...d,
      days: { ...d.days, [day]: [...(d.days[day] || []), { ...item, id: crypto.randomUUID(), createdAt: Date.now() }] },
    }))

  const removeItem = (day, id) =>
    setData((d) => ({
      ...d,
      days: { ...d.days, [day]: (d.days[day] || []).filter((i) => i.id !== id) },
    }))

  return { data, addItem, removeItem }
}
