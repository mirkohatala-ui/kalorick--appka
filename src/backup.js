// Záloha a export dát.
import { dayKey } from './format.js'

async function deliver(filename, text, type) {
  const file = new File([text], filename, { type })
  // Na iPhone sa otvorí ponuka Zdieľať (Uložiť do Súborov, poslať e-mailom…).
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename })
      return
    } catch (e) {
      if (e.name === 'AbortError') return
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

export function exportJson(data) {
  const payload = { app: 'kaloricka-appka', exportedAt: new Date().toISOString(), data }
  return deliver(`kalorie-zaloha-${dayKey(new Date())}.json`, JSON.stringify(payload, null, 1), 'application/json')
}

const cell = (v) => {
  if (v == null) return ''
  if (typeof v === 'number') return String(Math.round(v * 10) / 10).replace('.', ',')
  const s = String(v)
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

// CSV pre Excel/Numbers so slovenským nastavením (bodkočiarka, desatinná čiarka).
export function exportCsv(data) {
  const rows = [['Dátum', 'Jedlo', 'Položka', 'Množstvo g', 'kcal', 'Bielkoviny g', 'Sacharidy g', 'Tuky g']]
  for (const day of Object.keys(data.days).sort()) {
    for (const i of data.days[day]) rows.push([day, i.meal, i.name, i.amount, i.kcal, i.protein, i.carbs, i.fat])
  }
  rows.push([], ['Dátum', 'Hmotnosť kg'])
  for (const [d, w] of Object.entries(data.weights || {}).sort()) rows.push([d, w])
  const text = '﻿' + rows.map((r) => r.map(cell).join(';')).join('\n')
  return deliver(`kalorie-${dayKey(new Date())}.csv`, text, 'text/csv')
}

export async function readBackup(file) {
  const json = JSON.parse(await file.text())
  const data = json.app === 'kaloricka-appka' ? json.data : json
  if (!data || typeof data.days !== 'object') throw new Error('Toto nie je záloha z kalorickej appky.')
  return data
}
