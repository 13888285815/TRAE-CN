import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { format } from 'date-fns'
import { useAuth } from '../utils/auth'

interface VideoItem {
  id: string
  title: string
  description: string
  url: string
  videoUrl: string
  thumbnailUrl: string
  duration: number
  viewCount: number
  publishedAt: string
  source: string
  sourceRank: number
  category: string
  language: string
  rank: number
}

const VideoList: React.FC = () => {
  const [videos, setVideos] = useState<VideoItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { user } = useAuth()

  useEffect(() => {
    const fetchVideos = async () => {
      try {
        setLoading(true)
        const response = await axios.get('/api/v1/videos/top')
        setVideos(response.data.videos)
        setError(null)
      } catch (err) {
        console.error('Error fetching videos:', err)
        setError('获取视频失败，请稍后重试')
      } finally {
        setLoading(false)
      }
    }

    fetchVideos()
  }, [])

  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`
  }

  const formatViews = (count: number): string => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`
    } else if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`
    }
    return count.toString()
  }

  if (loading) {
    return (
      <div className="video-list-container">
        <div className="loading">加载中...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="video-list-container">
        <div className="error">{error}</div>
      </div>
    )
  }

  return (
    <div className="video-list-container">
      <header className="video-header">
        <h1>全球Top 10网站Top 1视频</h1>
        <p>精选来自全球最热门视频网站的顶级视频</p>
      </header>

      <div className="video-grid">
        {videos.map((video) => (
          <div key={video.id} className="video-card">
            <Link to={`/videos/${video.id}`} className="video-link">
              <div className="video-thumbnail">
                <img src={video.thumbnailUrl} alt={video.title} />
                <div className="video-duration">{formatDuration(video.duration)}</div>
                <div className="video-rank">#{video.sourceRank}</div>
              </div>
              <div className="video-info">
                <h2 className="video-title">{video.title}</h2>
                <p className="video-description">{video.description?.substring(0, 100)}...</p>
                <div className="video-meta">
                  <span className="video-source">{video.source}</span>
                  <span className="video-views">👁 {formatViews(video.viewCount)}</span>
                  <span className="video-date">
                    {format(new Date(video.publishedAt), 'yyyy-MM-dd')}
                  </span>
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>

      {videos.length === 0 && (
        <div className="empty-state">
          <p>暂无视频</p>
        </div>
      )}
    </div>
  )
}

export default VideoList
