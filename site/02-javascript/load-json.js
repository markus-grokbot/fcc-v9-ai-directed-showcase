/** Load JSON through an injected fetch function. Throws an Error whose message is safe and clear to show on the page. */
export async function loadJson(fetchFn, url, what = 'the workshop data') {
  let response
  try { response = await fetchFn(url) } catch { throw new Error(`Could not load ${what}. Check your connection and reload the page.`) }
  if (!response.ok) throw new Error(`Could not load ${what}: the server answered ${response.status}. Reload the page to try again.`)
  try { return await response.json() } catch { throw new Error(`${what} loaded but could not be read. Reload the page to try again.`) }
}
