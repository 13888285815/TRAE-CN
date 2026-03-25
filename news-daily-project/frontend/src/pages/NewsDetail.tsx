import React, { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { format } from 'date-fns'
import { useAuth } from '../utils/auth'

interface NewsDetail {
  id: string
  title: string
  summary: string
  content: string | null
  url: string
  imageUrl?: string
  publishedAt: string
  source: string
  category: string
  viewCount: number
  isSubscribed: boolean
  message?: string
  subscribeUrl?: string
}

const NewsDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const [news, setNews] = useState<NewsDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { user, token, isLoading: authLoading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!id) return

    const fetchNewsDetail = async () => {
      try {
        setLoading(true)
        const config = token ? {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        } : {}

        const response = await axios.get(`/api/v1/news/${id}`, config)
        setNews(response.data.news)
        setError(null)
      } catch (err) {
        console.error('Error fetching news detail:', err)
        setError('获取新闻详情失败，请稍后重试')
      } finally {
        setLoading(false)
      }
    }

    fetchNewsDetail()
  }, [id, token])

  if (loading || authLoading) {
    return (
      <div className="news-detail-container">
        <div className="loading">加载中...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="news-detail-container">
        <div className="error">{error}</div>
        <Link to="/" className="back-link">返回列表</Link>
      </div>
    )
  }

  if (!news) {
    return (
      <div className="news-detail-container">
        <div className="error">新闻不存在</div>
        <Link to="/" className="back-link">返回列表</Link>
      </div>
    )
  }

  return (
    <div className="news-detail-container">
      <Link to="/" className="back-link">← 返回新闻列表</Link>

      <article className="news-article">
        <h1 className="news-title">{news.title}</h1>
        
        <div className="news-meta">
          <span className="news-source">{news.source}</span>
          <span className="news-category">{news.category}</span>
          <span className="news-time">
            {format(new Date(news.publishedAt), 'yyyy-MM-dd HH:mm')}
          </span>
          <span className="news-views">👁 {news.viewCount}</span>
        </div>

        {news.imageUrl && (
          <div className="news-image">
            <img src={news.imageUrl} alt={news.title} />
          </div>
        )}

        <div className="news-summary">
          <p>{news.summary}</p>
        </div>

        {news.content ? (
          <div className="news-content">
            <div dangerouslySetInnerHTML={{ __html: news.content }} />
          </div>
        ) : (
          <div className="subscription-wall">
            <div className="wall-content">
              <h2>🔒 需订阅后查看</h2>
              <p>{news.message || '订阅后即可查看完整内容'}</p>
              {!user ? (
                <div className="auth-buttons">
                  <button 
                    className="btn btn-primary"
                    onClick={() => navigate('/login')}
                  >
                    登录
                  </button>
                  <button 
                    className="btn btn-secondary"
                    onClick={() => navigate('/register')}
                  >
                    注册
                  </button>
                </div>
              ) : (
                <button 
                  className="btn btn-primary"
                  onClick={() => navigate('/subscription')}
                >
                  立即订阅
                </button>
              )}
              <div className="subscription-info">
                <p>🎉 首次订阅享7天免费试用</p>
                <p>💰 月度订阅仅需 ¥9.9</p>
              </div>
            </div>
          </div>
        )}

        <div className="news-actions">
          <a 
            href={news.url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="btn btn-outline"
          >
            查看原文
          </a>
          {news.isSubscribed && (
            <button className="btn btn-outline">
              分享新闻
            </button>
          )}
        </div>
      </article>
    </div>
  )
}

export default NewsDetail
