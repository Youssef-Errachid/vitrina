import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'

const SEARCH_DELAY = 350

function parsePage(value) {
  const page = Number.parseInt(value ?? '0', 10)
  return Number.isFinite(page) && page >= 0 ? page : 0
}

// Shared URL state for every admin list: page, sort, direction, search and named filters.
// Search is debounced and every change resets the page to 0.
export function useAdminListState({ defaultSort, defaultDir = 'asc', filters = {} }) {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const page = parsePage(params.get('page'))
  const sort = params.get('sort') || defaultSort
  const rawDir = params.get('dir')
  const dir = rawDir === 'asc' || rawDir === 'desc' ? rawDir : defaultDir
  const filterValues = Object.fromEntries(
    Object.entries(filters).map(([key, fallback]) => [key, params.get(key) ?? fallback]),
  )
  const [search, setSearch] = useState(q)
  const [lastQ, setLastQ] = useState(q)

  // Keep the input in sync when q comes from outside (Telegram link, back button).
  if (q !== lastQ) {
    setLastQ(q)
    setSearch(q)
  }

  useEffect(() => {
    const trimmed = search.trim()
    if (trimmed === q) return undefined
    const timer = setTimeout(() => {
      setParams(
        (previous) => {
          const next = new URLSearchParams(previous)
          if (trimmed) next.set('q', trimmed)
          else next.delete('q')
          next.delete('page')
          return next
        },
        { replace: true },
      )
    }, SEARCH_DELAY)
    return () => clearTimeout(timer)
  }, [search, q, setParams])

  function update(mutator, options) {
    setParams((previous) => {
      const next = new URLSearchParams(previous)
      mutator(next)
      return next
    }, options)
  }

  function setPage(nextPage) {
    update((next) => {
      if (nextPage > 0) next.set('page', String(nextPage))
      else next.delete('page')
    })
  }

  function setSort(nextSort) {
    update((next) => {
      next.set('sort', nextSort)
      next.delete('page')
    })
  }

  function setDir(nextDir) {
    update((next) => {
      next.set('dir', nextDir)
      next.delete('page')
    })
  }

  function toggleDir() {
    setDir(dir === 'asc' ? 'desc' : 'asc')
  }

  function setFilter(key, value) {
    update((next) => {
      const fallback = filters[key] ?? ''
      if (value === '' || value === fallback) next.delete(key)
      else next.set(key, String(value))
      next.delete('page')
    })
  }

  return {
    q,
    search,
    setSearch,
    page,
    setPage,
    sort,
    setSort,
    dir,
    setDir,
    toggleDir,
    filters: filterValues,
    setFilter,
  }
}

// If deleting rows (or following an old URL) points past the last page, move to the last existing page.
export function useClampPage(query, page, setPage) {
  const data = query.data
  const placeholder = query.isPlaceholderData
  useEffect(() => {
    if (!data || placeholder) return
    const totalPages = data.totalPages ?? 0
    const lastPage = totalPages > 0 ? totalPages - 1 : 0
    if (page > lastPage) setPage(lastPage)
  }, [data, placeholder, page, setPage])
}
