import { dayKey, shiftDay } from './format.js'

// Priemer hmotnosti za 7 dní končiacich dňom `end` (vrátane). Potrebuje aspoň `min` zápisov.
export function weekAvg(weights, end, min = 3) {
  const vals = []
  for (let i = 0; i < 7; i++) {
    const v = weights[shiftDay(end, -i)]
    if (v) vals.push(v)
  }
  return vals.length >= min ? { avg: vals.reduce((a, b) => a + b, 0) / vals.length, count: vals.length } : null
}

// Prehľad a návrh podľa pravidiel:
//  - priemer 2 týždne stojí -> pridať ~200 kcal
//  - rast viac ako 0,5 kg za týždeň -> ubrať
export function weightStats(weights, today = dayKey(new Date())) {
  const now = weekAvg(weights, today)
  const prev = weekAvg(weights, shiftDay(today, -7))
  const prev2 = weekAvg(weights, shiftDay(today, -14))
  const weekly = now && prev ? now.avg - prev.avg : null
  const twoWeeks = now && prev2 ? now.avg - prev2.avg : null

  let advice = null
  if (weekly != null && weekly > 0.5) {
    advice = {
      kind: 'down',
      text: `Za posledný týždeň +${fmt(weekly)} kg, to je viac ako 0,5 kg. Uber ~150–200 kcal denne, najmä zo sacharidov mimo tréningu.`,
    }
  } else if (twoWeeks != null && twoWeeks < 0.2) {
    advice = {
      kind: 'up',
      text: `Priemer za 2 týždne sa takmer nepohol (${sign(twoWeeks)} kg). Pridaj ~200 kcal denne.`,
    }
  } else if (weekly != null) {
    advice = {
      kind: 'ok',
      text:
        weekly >= 0.25
          ? 'Prírastok je v cieli (0,25–0,5 kg za týždeň). Nič nemeň.'
          : 'Prírastok je zatiaľ pomalý, sleduj ďalší týždeň.',
    }
  } else {
    advice = {
      kind: 'wait',
      text: 'Na návrh treba aspoň 2 týždne ranných zápisov (ideálne každý deň, aspoň 3 za týždeň).',
    }
  }
  return { now, prev, weekly, twoWeeks, advice }
}

const nf = new Intl.NumberFormat('sk-SK', { minimumFractionDigits: 1, maximumFractionDigits: 2 })
export const fmt = (n) => nf.format(n)
export const sign = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n))
