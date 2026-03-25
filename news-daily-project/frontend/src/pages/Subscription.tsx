import React, { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../utils/auth'

interface Plan {
  id: string
  name: string
  description: string
  priceCny: number
  priceUsd: number
  interval: string
  features: string[]
  isActive: boolean
}

const Subscription: React.FC = () => {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const { user, token } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        setLoading(true)
        const response = await axios.get('/api/v1/subscriptions/plans')
        setPlans(response.data.plans)
        setError(null)
      } catch (err) {
        console.error('Error fetching plans:', err)
        setError('获取订阅计划失败，请稍后重试')
      } finally {
        setLoading(false)
      }
    }

    fetchPlans()
  }, [])

  const handleSubscribe = async (planId: string) => {
    if (!user || !token) {
      navigate('/login')
      return
    }

    try {
      setProcessing(true)
      const response = await axios.post('/api/v1/payments/create', {
        planId,
      }, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      // 处理支付
      const payment = response.data
      if (payment.method === 'wechat') {
        // 微信支付
        if (payment.qrCode) {
          // 显示二维码
          window.open(payment.qrCode, '_blank')
        }
      } else if (payment.method === 'alipay') {
        // 支付宝
        window.location.href = payment.payUrl
      } else if (payment.method === 'stripe') {
        // Stripe
        window.location.href = payment.checkoutUrl
      } else if (payment.method === 'paypal') {
        // PayPal
        window.location.href = payment.approveUrl
      }
    } catch (err) {
      console.error('Error creating payment:', err)
      setError('创建支付订单失败，请稍后重试')
    } finally {
      setProcessing(false)
    }
  }

  if (!user) {
    return (
      <div className="subscription-container">
        <div className="auth-required">
          <h2>请先登录</h2>
          <p>订阅服务需要先登录账号</p>
          <div className="auth-buttons">
            <Link to="/login" className="btn btn-primary">登录</Link>
            <Link to="/register" className="btn btn-secondary">注册</Link>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="subscription-container">
        <div className="loading">加载中...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="subscription-container">
        <div className="error">{error}</div>
      </div>
    )
  }

  return (
    <div className="subscription-container">
      <header className="subscription-header">
        <h1>选择订阅计划</h1>
        <p>解锁完整新闻内容，享受无广告阅读体验</p>
      </header>

      <div className="plans-grid">
        {plans.map((plan) => (
          <div 
            key={plan.id} 
            className={`plan-card ${selectedPlan === plan.id ? 'selected' : ''}`}
            onClick={() => setSelectedPlan(plan.id)}
          >
            <div className="plan-header">
              <h2>{plan.name}</h2>
              <div className="plan-price">
                <span className="price">¥{plan.priceCny}</span>
                <span className="interval">/{plan.interval === 'monthly' ? '月' : '年'}</span>
              </div>
            </div>
            
            <div className="plan-features">
              {plan.features.map((feature, index) => (
                <div key={index} className="feature-item">
                  <span className="feature-check">✓</span>
                  <span>{feature}</span>
                </div>
              ))}
            </div>
            
            <button 
              className="btn btn-primary subscribe-btn"
              onClick={(e) => {
                e.stopPropagation()
                handleSubscribe(plan.id)
              }}
              disabled={processing}
            >
              {processing ? '处理中...' : '立即订阅'}
            </button>
          </div>
        ))}
      </div>

      <div className="subscription-info">
        <h3>订阅说明</h3>
        <ul>
          <li>首次订阅享7天免费试用</li>
          <li>支持随时取消订阅</li>
          <li>取消后服务持续到当前周期结束</li>
          <li>支持多种支付方式</li>
        </ul>
      </div>
    </div>
  )
}

export default Subscription
