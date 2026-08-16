import { Fragment, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import HomePage from './components/pages/HomePage.jsx'
import BlogPage from './components/pages/blogs.jsx'
import ArticlePage from './components/pages/ArticlePage.jsx'
import InterviewPage from './components/pages/InterviewPage.jsx'
import InterviewSessionPage from './components/pages/InterviewSessionPage.jsx'

const AppWrapper = import.meta.env.DEV ? Fragment : StrictMode

createRoot(document.getElementById('root')).render(
  <AppWrapper>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/interview" element={<InterviewPage />} />
        <Route path="/interview/session/:id" element={<InterviewSessionPage />} />
        <Route path="/blog" element={<BlogPage />} />
        <Route path="/blog/:slug" element={<ArticlePage />} />
      </Routes>
    </BrowserRouter>
  </AppWrapper>,
)
