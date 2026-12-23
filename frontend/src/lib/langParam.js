const STORAGE_KEY = 'vitrina.lang'

// Remember the active language so client-side navigation between the
// self-contained landing entry and the router app keeps the same choice.
export function rememberLang(lang) {
  try {
    localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    // storage unavailable: the choice lasts for this visit only
  }
}

// When the page was opened with ?lang=, keep that query parameter in sync with
// language switches so reloading (or sharing) the URL shows the chosen language.
export function syncLangParam(lang) {
  try {
    const url = new URL(window.location.href)
    if (!url.searchParams.has('lang')) return
    url.searchParams.set('lang', lang)
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
    window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }))
  } catch {
    // history/URL unavailable
  }
}
