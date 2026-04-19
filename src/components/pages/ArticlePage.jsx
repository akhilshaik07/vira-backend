import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Calendar, Clock, ArrowLeft } from 'lucide-react'
import NavBar from '../NavBar'
import { getArticleBySlug, resolvePillar } from '../../services/blogService'

export default function ArticlePage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [article, setArticle] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => { window.scrollTo(0, 0) }, [])

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    ;(async () => {
      const data = await getArticleBySlug(slug)
      if (!cancelled) { setArticle(data); setIsLoading(false) }
    })()
    return () => { cancelled = true }
  }, [slug])

  /* ── Loading ── */
  if (isLoading) {
    return (
      <div className="blog-page">
        <NavBar />
        <section className="blog-section" style={{ paddingTop: 160 }}>
          <div className="blog-section-inner article-detail">
            <p className="blog-empty">Loading article...</p>
          </div>
        </section>
      </div>
    )
  }

  /* ── Not found ── */
  if (!article) {
    return (
      <div className="blog-page">
        <NavBar />
        <section className="blog-section" style={{ paddingTop: 160 }}>
          <div className="blog-section-inner article-detail" style={{ textAlign: 'center' }}>
            <p className="blog-empty" style={{ fontSize: '1.2rem', marginBottom: 24 }}>
              Article not found.
            </p>
            <button className="blog-read-btn" onClick={() => navigate('/blog')}>
              <ArrowLeft size={16} /> Back to Blog
            </button>
          </div>
        </section>
      </div>
    )
  }

  /* ── Derived data ── */
  const pillar = resolvePillar(article.category)
  const paragraphs = (article.content || '').split('\n\n').filter(Boolean)
  const formattedDate = new Date(article.publishedAt).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric',
  })

  return (
    <div className="blog-page">
      <NavBar />

      {/* ── Hero banner ── */}
      <section className="article-hero-section">
        {article.coverImage && (
          <div className="article-hero-bg" style={{ backgroundImage: `url(${article.coverImage})` }} />
        )}
        <div className="article-hero-overlay" />
        <div className="article-hero-inner">
          <Link to="/blog" className="article-back">
            <ArrowLeft size={16} /> Back to Blog
          </Link>
          <span className="blog-category-pill" style={{ '--pill-color': pillar.color }}>
            {pillar.icon} {pillar.name}
          </span>
          <h1 className="article-title">{article.title}</h1>
          <div className="article-meta-row">
            <span><Calendar size={14} /> {formattedDate}</span>
            <span><Clock size={14} /> {article.readTime} min read</span>
          </div>
        </div>
      </section>

      {/* ── Body ── */}
      <section className="blog-section">
        <div className="blog-section-inner article-detail">
          <div className="article-body">
            {paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          {/* ── Bottom nav ── */}
          <div className="article-bottom-nav">
            <Link to="/blog" className="blog-read-btn">
              <ArrowLeft size={16} /> Browse More Articles
            </Link>
          </div>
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
