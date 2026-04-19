import { useState, useEffect, useCallback, useRef } from 'react'
import { getArticles, getPillars, getFeaturedArticle, searchArticles } from '../services/blogService'

/**
 * Custom hook – single source of truth for all blog data,
 * search/filter state, and pagination.
 *
 * When the data service is swapped for a real CMS API,
 * everything continues to work — only blogService changes.
 */
export default function useBlogData() {
  /* ── data state ── */
  const [articles, setArticles] = useState([])
  const [pillars, setPillars] = useState([])
  const [featured, setFeatured] = useState(null)

  /* ── async state ── */
  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)

  /* ── UI-driven filters ── */
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('all')
  const [visibleCount, setVisibleCount] = useState(6)

  /* ── live search suggestions ── */
  const [suggestions, setSuggestions] = useState([])
  const [isSuggestionsLoading, setIsSuggestionsLoading] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const debounceRef = useRef(null)

  /* ── fetch pillars + featured once ── */
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [p, f] = await Promise.all([getPillars(), getFeaturedArticle()])
        if (!cancelled) {
          setPillars(p)
          setFeatured(f)
        }
      } catch {
        if (!cancelled) setIsError(true)
      }
    })()
    return () => { cancelled = true }
  }, [])

  /* ── fetch articles whenever filters change ── */
  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    ;(async () => {
      try {
        const data = await getArticles({
          category: activeCategory,
          search: searchQuery,
        })
        if (!cancelled) {
          setArticles(data)
          setIsError(false)
        }
      } catch {
        if (!cancelled) setIsError(true)
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [activeCategory, searchQuery])

  /* ── debounced live search suggestions ── */
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)

    if (!searchQuery || searchQuery.trim().length < 2) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }

    setIsSuggestionsLoading(true)
    setShowSuggestions(true)

    debounceRef.current = setTimeout(async () => {
      try {
        const results = await searchArticles(searchQuery)
        setSuggestions(results)
      } catch {
        setSuggestions([])
      } finally {
        setIsSuggestionsLoading(false)
      }
    }, 200) // 200ms debounce

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [searchQuery])

  /* ── derived ── */
  const visibleArticles = articles.slice(0, visibleCount)
  const hasMore = visibleCount < articles.length
  const totalCount = articles.length

  /* ── actions ── */
  const loadMore = useCallback(() => setVisibleCount((c) => c + 6), [])

  const changeCategory = useCallback((cat) => {
    setActiveCategory((prev) => (prev === cat ? 'all' : cat))
    setVisibleCount(6)
  }, [])

  const changeSearch = useCallback((query) => {
    setSearchQuery(query)
    setVisibleCount(6)
  }, [])

  const dismissSuggestions = useCallback(() => {
    setShowSuggestions(false)
  }, [])

  return {
    /* data */
    articles: visibleArticles,
    pillars,
    featured,
    /* state */
    isLoading,
    isError,
    totalCount,
    hasMore,
    /* filters */
    searchQuery,
    activeCategory,
    /* live search */
    suggestions,
    isSuggestionsLoading,
    showSuggestions,
    dismissSuggestions,
    /* actions */
    setSearchQuery: changeSearch,
    setActiveCategory: changeCategory,
    loadMore,
  }
}
