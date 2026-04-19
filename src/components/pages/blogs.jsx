import { useEffect, useRef, useState, useCallback } from 'react'
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion'
import { Search, Clock, Calendar, ArrowRight, Mail, Lock, ChevronDown, X } from 'lucide-react'
import NavBar from '../NavBar'
import AntigravityCanvas from '../AntigravityCanvas'
import useBlogData from '../../hooks/useBlogData'
import { resolvePillar } from '../../services/blogService'

/* ── helpers ── */
const formatDate = (iso) => {
  const d = new Date(iso)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/** Highlight matching portions of text */
const HighlightText = ({ text, query }) => {
  if (!query || query.trim().length < 2) return <>{text}</>
  const words = query.trim().split(/\s+/).filter(Boolean)
  const pattern = words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  const regex = new RegExp(`(${pattern})`, 'gi')
  const parts = text.split(regex)
  return (
    <>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <mark key={i} className="blog-search-highlight">{part}</mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  )
}

/* ────────────────────────────────────────────── */
/* Blog Page — pure presentation component        */
/* ────────────────────────────────────────────── */
export default function BlogPage() {
  const {
    articles,
    pillars,
    featured,
    isLoading,
    isError,
    hasMore,
    searchQuery,
    activeCategory,
    setSearchQuery,
    setActiveCategory,
    loadMore,
    suggestions,
    isSuggestionsLoading,
    showSuggestions,
    dismissSuggestions,
  } = useBlogData()

  /* ── mouse-follower spotlight ── */
  const [isMouseActive, setIsMouseActive] = useState(false)
  const [searchFocused, setSearchFocused] = useState(false)
  const spotlightRef = useRef(null)
  const searchWrapRef = useRef(null)
  const articlesRef = useRef(null)

  /* close dropdown on outside click */
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        dismissSuggestions()
        setSearchFocused(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [dismissSuggestions])

  const handleSuggestionClick = useCallback((slug) => {
    dismissSuggestions()
    setSearchFocused(false)
    // scroll to the articles section
    setTimeout(() => {
      articlesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 100)
  }, [dismissSuggestions])

  const clearSearch = useCallback(() => {
    setSearchQuery('')
    dismissSuggestions()
  }, [setSearchQuery, dismissSuggestions])

  useEffect(() => { window.scrollTo(0, 0) }, [])

  useEffect(() => {
    let rafId
    let targetX = 0, targetY = 0, currentX = 0, currentY = 0

    const handleMouseMove = (e) => {
      targetX = e.clientX; targetY = e.clientY
      if (!isMouseActive) setIsMouseActive(true)
    }
    const handleMouseLeave = () => setIsMouseActive(false)

    const animate = () => {
      currentX += (targetX - currentX) * 0.1
      currentY += (targetY - currentY) * 0.1
      if (spotlightRef.current) {
        spotlightRef.current.style.left = `${currentX}px`
        spotlightRef.current.style.top = `${currentY}px`
      }
      rafId = requestAnimationFrame(animate)
    }

    window.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseleave', handleMouseLeave)
    rafId = requestAnimationFrame(animate)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseleave', handleMouseLeave)
      cancelAnimationFrame(rafId)
    }
  }, [isMouseActive])

  /* ── render ── */
  return (
    <div className="blog-page">
      {/* Mouse-Follower Spotlight */}
      <div className={`blog-spotlight ${isMouseActive ? 'active' : ''}`}>
        <div className="blog-spotlight-inner" ref={spotlightRef} />
      </div>

      <NavBar />

      {/* ── Hero ── */}
      <section className="blog-hero">
        <AntigravityCanvas />
        <div className="blog-hero-bg" aria-hidden>
          <div className="blog-hero-grid" />
        </div>

        <motion.div
          className="blog-hero-content"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <span className="blog-hero-badge">{'\u2726'} VIRA KNOWLEDGE HUB {'\u2726'}</span>
          <h1 className="blog-hero-title">THE VIRA HUB</h1>
          <p className="blog-hero-sub">Your ultimate resource for interview success</p>
          <p className="blog-hero-tags">
            Learn from AI &nbsp;{'\u2022'}&nbsp; Master soft skills &nbsp;{'\u2022'}&nbsp; Land your dream job
          </p>

          <div className="blog-search-wrap" ref={searchWrapRef}>
            <Search size={18} className="blog-search-icon" />
            <input
              type="text"
              className="blog-search-input"
              placeholder="Search articles, guides, tips..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
            />
            {searchQuery && (
              <button className="blog-search-clear" onClick={clearSearch} aria-label="Clear search">
                <X size={16} />
              </button>
            )}

            {/* ── Live Search Dropdown ── */}
            <AnimatePresence>
              {showSuggestions && searchFocused && (
                <motion.div
                  className="blog-search-dropdown"
                  initial={{ opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  transition={{ duration: 0.2 }}
                >
                  {isSuggestionsLoading && (
                    <div className="blog-search-loading">
                      <div className="blog-search-loading-dots">
                        <span /><span /><span />
                      </div>
                      <span>Searching...</span>
                    </div>
                  )}

                  {!isSuggestionsLoading && suggestions.length > 0 && (
                    <>
                      <div className="blog-search-dropdown-header">
                        <span>{suggestions.length} result{suggestions.length !== 1 ? 's' : ''} found</span>
                      </div>
                      <ul className="blog-search-results">
                        {suggestions.map((item) => {
                          const pillar = resolvePillar(item.category)
                          return (
                            <li key={item.slug}>
                              <a
                                href={`/blog/${item.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="blog-search-result-item"
                                onClick={() => handleSuggestionClick(item.slug)}
                              >
                                <img
                                  src={item.coverImage}
                                  alt=""
                                  className="blog-search-result-img"
                                  loading="lazy"
                                />
                                <div className="blog-search-result-body">
                                  <span className="blog-search-result-title">
                                    <HighlightText text={item.title} query={searchQuery} />
                                  </span>
                                  <div className="blog-search-result-meta">
                                    <span
                                      className="blog-search-result-pill"
                                      style={{ '--pill-color': pillar.color }}
                                    >
                                      {pillar.icon} {pillar.name.split(' ')[0]}
                                    </span>
                                    <span className="blog-search-result-read">
                                      <Clock size={11} /> {item.readTime} min
                                    </span>
                                  </div>
                                </div>
                                <ArrowRight size={14} className="blog-search-result-arrow" />
                              </a>
                            </li>
                          )
                        })}
                      </ul>
                    </>
                  )}

                  {!isSuggestionsLoading && suggestions.length === 0 && searchQuery.trim().length >= 2 && (
                    <div className="blog-search-no-results">
                      <span className="blog-search-no-results-icon">{'\u{1F50D}'}</span>
                      <span>No articles match &ldquo;{searchQuery}&rdquo;</span>
                      <span className="blog-search-no-results-hint">
                        Try different keywords or check spelling
                      </span>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </section>

      {/* ── Divider ── */}
      <div className="blog-hero-divider" />

      {/* ── Featured ── */}
      {featured && (
        <section className="blog-section">
          <div className="blog-section-inner">
            <p className="blog-section-label">FEATURED</p>
            <motion.div
              className="blog-featured"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              viewport={{ once: true, amount: 0.2 }}
            >
              <div className="blog-featured-img-wrap">
                <img src={featured.coverImage} alt="" className="blog-featured-img" />
                <div className="blog-featured-img-overlay" />
              </div>
              <div className="blog-featured-body">
                <span
                  className="blog-category-pill"
                  style={{ '--pill-color': resolvePillar(featured.category).color }}
                >
                  {resolvePillar(featured.category).icon} {resolvePillar(featured.category).name}
                </span>
                <h2 className="blog-featured-title">{featured.title}</h2>
                <p className="blog-featured-desc">{featured.excerpt}</p>
                <div className="blog-meta">
                  <span><Calendar size={14} /> {formatDate(featured.publishedAt)}</span>
                  <span><Clock size={14} /> {featured.readTime} min read</span>
                </div>
                <a
                  href={`/blog/${featured.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="blog-read-btn"
                >
                  Read Article <ArrowRight size={16} />
                </a>
              </div>
            </motion.div>
          </div>
        </section>
      )}

      {/* ── Articles Grid ── */}
      <section className="blog-section" ref={articlesRef}>
        <div className="blog-section-inner">
          <p className="blog-section-label">LATEST ARTICLES</p>

          {/* Filter tabs */}
          <div className="blog-filter-tabs">
            <button
              className={`blog-filter-tab ${activeCategory === 'all' ? 'active' : ''}`}
              onClick={() => setActiveCategory('all')}
            >
              All
            </button>
            {pillars.map((p) => (
              <button
                key={p.id}
                className={`blog-filter-tab ${activeCategory === p.id ? 'active' : ''}`}
                style={{ '--tab-color': p.color }}
                onClick={() => setActiveCategory(p.id)}
              >
                {p.icon} {p.name.split(' ')[0]}
              </button>
            ))}
          </div>

          {/* Loading state */}
          {isLoading && (
            <p className="blog-empty">Loading articles...</p>
          )}

          {/* Error state */}
          {isError && (
            <p className="blog-empty">Something went wrong. Please try again later.</p>
          )}

          {/* Grid */}
          {!isLoading && !isError && (
            <LayoutGroup>
              <div className="blog-articles-grid">
                <AnimatePresence mode="popLayout">
                  {articles.map((article, idx) => {
                    const pillar = resolvePillar(article.category)
                    return (
                      <motion.article
                        key={article.slug}
                        className="blog-article-card"
                        layout
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{
                          layout: { type: 'spring', stiffness: 350, damping: 25 },
                          opacity: { duration: 0.4 },
                          default: { delay: idx * 0.06, duration: 0.4 },
                        }}
                      >
                        <a
                          href={`/blog/${article.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="blog-article-link"
                        >
                          <div className="blog-article-img-wrap">
                            <img src={article.coverImage} alt="" className="blog-article-img" loading="lazy" />
                            <div className="blog-article-img-overlay" />
                          </div>
                          <div className="blog-article-body">
                            <span
                              className="blog-category-pill small"
                              style={{ '--pill-color': pillar.color }}
                            >
                              {pillar.icon} {pillar.name.split(' ')[0]}
                            </span>
                            <h3 className="blog-article-title">{article.title}</h3>
                            <p className="blog-article-excerpt">{article.excerpt}</p>
                            <div className="blog-meta small">
                              <span><Calendar size={12} /> {formatDate(article.publishedAt)}</span>
                              <span><Clock size={12} /> {article.readTime} min</span>
                            </div>
                          </div>
                        </a>
                      </motion.article>
                    )
                  })}
                </AnimatePresence>
              </div>
            </LayoutGroup>
          )}

          {hasMore && (
            <div className="blog-load-more-wrap">
              <button className="blog-load-more" onClick={loadMore}>
                <ChevronDown size={18} />
                Load More Articles
              </button>
            </div>
          )}

          {!isLoading && !isError && articles.length === 0 && (
            <p className="blog-empty">No articles found. Try a different search or filter.</p>
          )}
        </div>
      </section>

      {/* ── Newsletter CTA ── */}
      <section className="blog-section">
        <div className="blog-section-inner">
          <motion.div
            className="blog-newsletter"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true, amount: 0.3 }}
          >
            <div className="blog-newsletter-icon-wrap">
              <Mail size={28} />
            </div>
            <h3 className="blog-newsletter-heading">Get Interview Tips in Your Inbox</h3>
            <p className="blog-newsletter-sub">
              Weekly tips, success stories, and career advice. No spam. Unsubscribe anytime.
            </p>
            <form className="blog-newsletter-form" onSubmit={(e) => e.preventDefault()}>
              <input type="email" placeholder="Enter your email..." className="blog-newsletter-input" />
              <button type="submit" className="blog-newsletter-btn">Subscribe</button>
            </form>
            <p className="blog-newsletter-privacy">
              <Lock size={12} /> We respect your privacy
            </p>
          </motion.div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="blog-footer">
        <div className="blog-footer-inner">
          <p>&copy; 2026 VIRA. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
