export const MAX_WIND_KPH = 15
export const MAX_RAIN_MM = 0
/** Load and validate a forecast from an injected fetch function. */
export async function loadForecast(fetchFn, url) {
  let response
  try { response = await fetchFn(url) } catch { throw new Error('Could not load forecast. Check your connection and reload the page.') }
  if (!response.ok) throw new Error(`Forecast request failed (${response.status}). Reload the page to try again.`)
  try { const data = await response.json(); if (!data || !Array.isArray(data.days)) throw new Error(); return data } catch { throw new Error('Forecast response was invalid JSON. Reload the page to try again.') }
}
/** Decide whether a day is calm and dry enough for outdoor gluing. */
export function outdoorDay(day) { return Number.isFinite(day.windKph) && Number.isFinite(day.rainMm) && day.windKph >= 0 && day.rainMm >= 0 && day.windKph <= MAX_WIND_KPH && day.rainMm <= MAX_RAIN_MM }
