// Open Food Facts: vyhľadávanie a načítanie produktu podľa čiarového kódu.
// Limity OFF: max ~10 vyhľadávaní a ~15 produktov za minútu, preto hľadáme až po stlačení tlačidla.

const FIELDS =
  'code,product_name,product_name_sk,product_name_cs,brands,quantity,serving_size,serving_quantity,nutriments'

function num(v) {
  const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : v
  return Number.isFinite(n) ? n : 0
}

// "450 g", "0,5 l", "500 ml", "1 kg" -> gramy (ml) ; inak null
function packageGrams(q) {
  const m = String(q || '')
    .toLowerCase()
    .replace(',', '.')
    .match(/^\s*([\d.]+)\s*(g|ml|kg|l)\b/)
  if (!m) return null
  const n = parseFloat(m[1])
  return m[2] === 'kg' || m[2] === 'l' ? n * 1000 : n
}

export function toFood(p) {
  if (!p) return null
  const n = p.nutriments || {}
  let kcal = num(n['energy-kcal_100g'])
  if (!kcal && n['energy_100g']) kcal = num(n['energy_100g']) / 4.184 // kJ -> kcal
  const name = p.product_name_sk || p.product_name_cs || p.product_name || ''
  if (!name) return null
  const brands = Array.isArray(p.brands) ? p.brands.join(', ') : p.brands || ''
  return {
    source: 'off',
    code: p.code || '',
    name: name.trim(),
    brand: brands.split(',')[0].trim(),
    quantity: p.quantity || '',
    servingG: num(p.serving_quantity) || null,
    packageG: packageGrams(p.quantity),
    per100: {
      kcal: Math.round(kcal),
      protein: num(n.proteins_100g),
      carbs: num(n.carbohydrates_100g),
      fat: num(n.fat_100g),
    },
    hasNutrition: kcal > 0,
  }
}

async function getJson(url, allow404 = false) {
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (allow404 && res.status === 404) return null
  if (res.status === 429) throw new Error('Príliš veľa hľadaní naraz, skús o minútu.')
  if (!res.ok) throw new Error(`Open Food Facts neodpovedá (${res.status}).`)
  return res.json()
}

export async function searchOff(query) {
  const q = encodeURIComponent(query.trim())
  let products
  try {
    // Novšie a rýchlejšie vyhľadávanie
    const data = await getJson(
      `https://search.openfoodfacts.org/search?q=${q}&langs=sk,cs,en&page_size=25&fields=${FIELDS}`,
    )
    products = data.hits || []
  } catch (e) {
    if (e.message.startsWith('Príliš')) throw e
    // Záloha: staršie vyhľadávanie
    const data = await getJson(
      `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${q}&search_simple=1&action=process&json=1&page_size=25&fields=${FIELDS}`,
    )
    products = data.products || []
  }
  return products.map(toFood).filter(Boolean)
}

export async function productByCode(code) {
  const data = await getJson(
    `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`,
    true,
  )
  if (!data || !data.product) return null
  return toFood({ code, ...data.product })
}
