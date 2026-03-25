import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { format } from 'date-fns'
import { useAuth } from '../utils/auth'

interface NewsItem {
  id: string
  title: string
  summary: string
  url: string
  imageUrl?: string
  publishedAt: string
  source: string
  category: string
  viewCount: number
}

const NewsList: React.FC = () => {
  const [news, setNews] = useState<NewsItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { user, isLoading: authLoading } = useAuth()

  useEffect(() => {
    const fetchNews = async () => {
      try {
        setLoading(true)
        const response = await axios.get('/api/v1/news/daily')
        setNews(response.data.news)
        setError(null)
      } catch (err) {
        console.error('Error fetching news:', err)
        setError('获取新闻失败，请稍后重试')
      } finally {
        setLoading(false)
      }
    }

    fetchNews()
  }, [])

  if (loading || authLoading) {
    return (
      <div className="news-list-container">
        <div className="loading">加载中...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="news-list-container">
        <div className="error">{error}</div>
      </div>
    )
  }

  return (
    <div className="news-list-container">
      <header className="news-header">
        <h1>每日热点新闻</h1>
        <div className="user-info">
          {user ? (
            <span>欢迎，{user.name || user.email}</span>
          ) : (
            <div className="auth-links">
              <Link to="/login">登录</Link>
              <Link to="/register">注册</Link>
            </div>
          )}
        </div>
      </header>

      <div className="news-list">
        {news.map((item) => (
          <div key={item.id} className="news-item">
            <Link to={`/news/${item.id}`} className="news-link">
              {item.imageUrl && (
                <div className="news-image">
                  <img src={item.imageUrl} alt={item.title} />
                </div>
              )}
              <div className="news-content">
                <h2 className="news-title">{item.title}</h2>
                <p className="news-summary">{item.summary}</p>
                <div className="news-meta">
                  <span className="news-source">{item.source}</span>
                  <span className="news-category">{item.category}</span>
                  <span className="news-time">
                    {format(new Date(item.publishedAt), 'yyyy-MM-dd HH:mm')}
                  </span>
                  <span className="news-views">👁 {item.viewCount}</span>
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>

      {news.length === 0 && (
        <div className="empty-state">
          <p>暂无新闻</p>
        </div>
      )}
    </div>
  )
}

export default NewsList
