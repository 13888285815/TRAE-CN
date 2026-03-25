import React, { useState, useEffect, useRef } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { format } from 'date-fns'
import { useAuth } from '../utils/auth'

interface VideoDetail {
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
  isSubscribed: boolean
  message?: string
  subscribeUrl?: string
}

const VideoDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const [video, setVideo] = useState<VideoDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [playbackMode, setPlaybackMode] = useState<'normal' | 'fullscreen' | 'pip' | 'landscape' | 'portrait'>('normal')
  const { user, token, isLoading: authLoading } = useAuth()
  const navigate = useNavigate()
  const videoRef = useRef<HTMLVideoElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!id) return

    const fetchVideoDetail = async () => {
      try {
        setLoading(true)
        const config = token ? {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        } : {}

        const response = await axios.get(`/api/v1/videos/${id}`, config)
        setVideo(response.data.video)
        setError(null)
      } catch (err) {
        console.error('Error fetching video detail:', err)
        setError('获取视频详情失败，请稍后重试')
      } finally {
        setLoading(false)
      }
    }

    fetchVideoDetail()
  }, [id, token])

  useEffect(() => {
    const handleResize = () => {
      if (videoRef.current && containerRef.current) {
        const containerWidth = containerRef.current.clientWidth
        const containerHeight = containerRef.current.clientHeight
        
        if (videoRef.current) {
          videoRef.current.style.width = `${containerWidth}px`
          videoRef.current.style.height = `${containerHeight}px`
        }
      }
    }

    window.addEventListener('resize', handleResize)
    handleResize()

    return () => {
      window.removeEventListener('resize', handleResize)
    }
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

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause()
      } else {
        videoRef.current.play()
      }
      setIsPlaying(!isPlaying)
    }
  }

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen()
      setIsFullscreen(true)
      setPlaybackMode('fullscreen')
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen()
        setIsFullscreen(false)
        setPlaybackMode('normal')
      }
    }
  }

  const togglePictureInPicture = async () => {
    if (videoRef.current) {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture()
        setPlaybackMode('normal')
      } else {
        try {
          await videoRef.current.requestPictureInPicture()
          setPlaybackMode('pip')
        } catch (error) {
          console.error('Error entering picture-in-picture:', error)
        }
      }
    }
  }

  const setLandscapeMode = () => {
    if (videoRef.current) {
      containerRef.current?.style.aspectRatio = '16/9'
      setPlaybackMode('landscape')
    }
  }

  const setPortraitMode = () => {
    if (videoRef.current) {
      containerRef.current?.style.aspectRatio = '9/16'
      setPlaybackMode('portrait')
    }
  }

  if (loading || authLoading) {
    return (
      <div className="video-detail-container">
        <div className="loading">加载中...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="video-detail-container">
        <div className="error">{error}</div>
        <Link to="/videos" className="back-link">返回视频列表</Link>
      </div>
    )
  }

  if (!video) {
    return (
      <div className="video-detail-container">
        <div className="error">视频不存在</div>
        <Link to="/videos" className="back-link">返回视频列表</Link>
      </div>
    )
  }

  return (
    <div className="video-detail-container">
      <Link to="/videos" className="back-link">← 返回视频列表</Link>

      <div className="video-article">
        <h1 className="video-title">{video.title}</h1>
        
        <div className="video-meta">
          <span className="video-source">{video.source} #{video.sourceRank}</span>
          <span className="video-category">{video.category}</span>
          <span className="video-language">{video.language}</span>
          <span className="video-date">
            {format(new Date(video.publishedAt), 'yyyy-MM-dd')}
          </span>
          <span className="video-views">👁 {formatViews(video.viewCount)}</span>
        </div>

        {video.videoUrl ? (
          <div className="video-player-container" ref={containerRef}>
            <video
              ref={videoRef}
              src={video.videoUrl}
              className="video-player"
              controls
              onClick={togglePlay}
            />
            <div className="video-controls-overlay">
              <button className="control-btn" onClick={togglePlay}>
                {isPlaying ? '⏸' : '▶'}
              </button>
              <button className="control-btn" onClick={toggleFullscreen}>
                {isFullscreen ? '⛶' : '⛶'}
              </button>
              <button className="control-btn" onClick={togglePictureInPicture}>
                📺
              </button>
              <button className="control-btn" onClick={setLandscapeMode}>
                🌄
              </button>
              <button className="control-btn" onClick={setPortraitMode}>
                🌅
              </button>
            </div>
          </div>
        ) : (
          <div className="subscription-wall">
            <div className="wall-content">
              <h2>🔒 需订阅后查看</h2>
              <p>{video.message || '订阅后即可查看完整视频'}</p>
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

        <div className="video-description">
          <h3>视频描述</h3>
          <p>{video.description}</p>
        </div>

        <div className="video-actions">
          <a 
            href={video.url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="btn btn-outline"
          >
            查看原文
          </a>
          {video.isSubscribed && (
            <button className="btn btn-outline">
              分享视频
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default VideoDetail