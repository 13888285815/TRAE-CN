---
name: news-daily
description: 每日热点新闻自动发布与订阅服务，支持9.9元订阅，集成国际支付和微信支付、支付宝、银联。Invoke when user needs news aggregation, subscription management, or payment integration for content delivery.
metadata:
  {
    "openclaw":
      {
        "emoji": "📰",
        "requires": { "env": ["NEWS_API_KEY", "PAYMENT_GATEWAY_KEY"] },
        "primaryEnv": "NEWS_API_KEY",
      },
  }
---

# 每日热点新闻订阅服务 (News Daily)

自动聚合全球热点新闻，支持多渠道发布和付费订阅管理。

## 核心功能

- **新闻聚合**: 自动抓取多源热点新闻
- **智能摘要**: AI生成新闻摘要和要点
- **自动发布**: 支持邮件、微信、Webhook等多渠道
- **订阅管理**: 用户订阅、续费、退订管理
- **支付集成**: 支持国际支付(Stripe/PayPal)和国内支付(微信/支付宝/银联)

## 环境变量配置

```bash
# 新闻API配置
export NEWS_API_KEY="your_newsapi_key"
export NEWS_DATA_API_KEY="your_newsdata_key"

# 支付网关配置
# Stripe (国际支付)
export STRIPE_SECRET_KEY="sk_live_xxx"
export STRIPE_WEBHOOK_SECRET="whsec_xxx"

# 微信支付
export WECHAT_MCH_ID="your_merchant_id"
export WECHAT_API_KEY="your_api_key"
export WECHAT_APP_ID="your_app_id"

# 支付宝
export ALIPAY_APP_ID="your_app_id"
export ALIPAY_PRIVATE_KEY="your_private_key"
export ALIPAY_PUBLIC_KEY="alipay_public_key"

# 银联
export UNIONPAY_MER_ID="your_merchant_id"
export UNIONPAY_SIGN_CERT="path/to/sign_cert"
export UNIONPAY_ENCRYPT_CERT="path/to/encrypt_cert"

# 数据库
export DATABASE_URL="postgresql://user:pass@localhost/newsdb"

# 邮件服务
export SMTP_HOST="smtp.example.com"
export SMTP_USER="news@example.com"
export SMTP_PASS="your_password"
```

## 快速开始

### 1. 初始化服务

```bash
# 创建数据库表
news-daily init-db

# 启动服务
news-daily serve --port 8080
```

### 2. 配置新闻源

```bash
# 添加新闻源
news-daily sources add --name "TechCrunch" --url "https://techcrunch.com/feed" --category tech
news-daily sources add --name "BBC News" --url "https://feeds.bbci.co.uk/news/rss.xml" --category world
news-daily sources add --name "Reuters" --api "newsapi" --category business

# 列出所有源
news-daily sources list

# 测试抓取
news-daily sources test --id <source_id>
```

### 3. 配置发布渠道

```bash
# 邮件渠道
news-daily channels add-email \
  --name "Daily Newsletter" \
  --template "daily_digest" \
  --from "news@example.com" \
  --subject "今日热点 - {{date}}"

# Webhook渠道
news-daily channels add-webhook \
  --name "WeChat Bot" \
  --url "https://qyapi.weixin.qq.com/cgi-bin/webhook/send" \
  --headers '{"Content-Type": "application/json"}'

# RSS输出
news-daily channels add-rss \
  --name "Public RSS" \
  --path "/rss/daily.xml" \
  --max-items 50
```

## 订阅管理

### 创建订阅计划

```bash
# 月付计划 (9.9元)
news-daily plans create \
  --name "月度订阅" \
  --price-cny 9.9 \
  --price-usd 1.99 \
  --interval monthly \
  --features "每日热点新闻,邮件推送,AI摘要,无广告"

# 年付计划 (99元)
news-daily plans create \
  --name "年度订阅" \
  --price-cny 99 \
  --price-usd 19.99 \
  --interval yearly \
  --features "每日热点新闻,邮件推送,AI摘要,无广告,优先客服" \
  --discount "17%优惠"
```

### 用户订阅流程

```bash
# 生成订阅链接
news-daily subscribe --plan monthly --user user@example.com

# 返回支付链接
# 国内用户: https://pay.example.com/wechat?order=xxx
# 国际用户: https://pay.example.com/stripe?order=xxx
```

### 支付集成代码示例

#### 微信支付

```typescript
// src/payment/wechat.ts
import { WechatPay } from 'wechat-pay-v3';

export class WechatPayment {
  private client: WechatPay;

  constructor() {
    this.client = new WechatPay({
      appid: process.env.WECHAT_APP_ID!,
      mchid: process.env.WECHAT_MCH_ID!,
      privateKey: process.env.WECHAT_PRIVATE_KEY!,
      certs: {
        [process.env.WECHAT_MCH_ID!]: process.env.WECHAT_PUBLIC_CERT!,
      },
    });
  }

  async createOrder(params: {
    description: string;
    amount: number;
    outTradeNo: string;
    notifyUrl: string;
  }) {
    return this.client.transactions_native({
      description: params.description,
      out_trade_no: params.outTradeNo,
      notify_url: params.notifyUrl,
      amount: {
        total: Math.round(params.amount * 100), // 转换为分
      },
    });
  }

  async verifyNotify(body: string, signature: string) {
    return this.client.verifySignature(body, signature);
  }
}
```

#### 支付宝

```typescript
// src/payment/alipay.ts
import AlipaySdk from 'alipay-sdk';

export class AlipayPayment {
  private sdk: AlipaySdk;

  constructor() {
    this.sdk = new AlipaySdk({
      appId: process.env.ALIPAY_APP_ID!,
      privateKey: process.env.ALIPAY_PRIVATE_KEY!,
      alipayPublicKey: process.env.ALIPAY_PUBLIC_KEY!,
    });
  }

  async createPagePay(params: {
    subject: string;
    totalAmount: number;
    outTradeNo: string;
    returnUrl: string;
    notifyUrl: string;
  }) {
    return this.sdk.pageExecute('alipay.trade.page.pay', 'GET', {
      bizContent: {
        subject: params.subject,
        out_trade_no: params.outTradeNo,
        total_amount: params.totalAmount,
        product_code: 'FAST_INSTANT_TRADE_PAY',
      },
      returnUrl: params.returnUrl,
      notifyUrl: params.notifyUrl,
    });
  }

  async verifyNotify(params: Record<string, string>) {
    return this.sdk.checkNotifySign(params);
  }
}
```

#### Stripe (国际支付)

```typescript
// src/payment/stripe.ts
import Stripe from 'stripe';

export class StripePayment {
  private stripe: Stripe;

  constructor() {
    this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: '2024-06-20',
    });
  }

  async createCheckoutSession(params: {
    priceId: string;
    customerEmail: string;
    successUrl: string;
    cancelUrl: string;
  }) {
    return this.stripe.checkout.sessions.create({
      customer_email: params.customerEmail,
      line_items: [
        {
          price: params.priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: params.successUrl,
      cancel_url: params.cancelUrl,
      subscription_data: {
        trial_period_days: 7, // 7天免费试用
      },
    });
  }

  async createCustomerPortal(customerId: string, returnUrl: string) {
    return this.stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });
  }

  async handleWebhook(payload: string, signature: string) {
    return this.stripe.webhooks.constructEvent(
      payload,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  }
}
```

#### 银联支付

```typescript
// src/payment/unionpay.ts
import { UnionPay } from 'unionpay-sdk';

export class UnionPayPayment {
  private client: UnionPay;

  constructor() {
    this.client = new UnionPay({
      merId: process.env.UNIONPAY_MER_ID!,
      signCert: process.env.UNIONPAY_SIGN_CERT!,
      signCertPwd: process.env.UNIONPAY_SIGN_CERT_PWD!,
      encryptCert: process.env.UNIONPAY_ENCRYPT_CERT!,
      middleCert: process.env.UNIONPAY_MIDDLE_CERT!,
      rootCert: process.env.UNIONPAY_ROOT_CERT!,
      environment: 'production', // 或 'sandbox'
    });
  }

  async createOrder(params: {
    orderId: string;
    txnAmt: number;
    orderDesc: string;
    frontUrl: string;
    backUrl: string;
  }) {
    return this.client.frontTransReq({
      txnType: '01', // 消费
      txnSubType: '01',
      bizType: '000201',
      channelType: '07', // PC
      orderId: params.orderId,
      txnAmt: Math.round(params.txnAmt * 100).toString(), // 转换为分
      orderDesc: params.orderDesc,
      frontUrl: params.frontUrl,
      backUrl: params.backUrl,
    });
  }
}
```

## 新闻聚合模块

### 新闻抓取服务

```typescript
// src/news/aggregator.ts
import Parser from 'rss-parser';
import { NewsApiClient } from 'newsapi';

interface NewsSource {
  id: string;
  name: string;
  type: 'rss' | 'api';
  url?: string;
  apiKey?: string;
  category: string;
  language: string;
}

interface NewsItem {
  id: string;
  title: string;
  summary: string;
  content: string;
  url: string;
  imageUrl?: string;
  publishedAt: Date;
  source: string;
  category: string;
  language: string;
}

export class NewsAggregator {
  private rssParser = new Parser();
  private newsApi = new NewsApiClient(process.env.NEWS_API_KEY!);

  async fetchFromRSS(source: NewsSource): Promise<NewsItem[]> {
    const feed = await this.rssParser.parseURL(source.url!);
    return feed.items.map(item => ({
      id: this.generateId(item.link!),
      title: item.title!,
      summary: item.contentSnippet?.substring(0, 200) || '',
      content: item['content:encoded'] || item.content || '',
      url: item.link!,
      imageUrl: this.extractImage(item),
      publishedAt: new Date(item.pubDate!),
      source: source.name,
      category: source.category,
      language: source.language,
    }));
  }

  async fetchFromAPI(source: NewsSource): Promise<NewsItem[]> {
    const response = await this.newsApi.getEverything({
      sources: source.id,
      language: source.language,
      pageSize: 50,
    });

    return response.articles.map(article => ({
      id: this.generateId(article.url),
      title: article.title,
      summary: article.description || '',
      content: article.content || '',
      url: article.url,
      imageUrl: article.urlToImage || undefined,
      publishedAt: new Date(article.publishedAt),
      source: source.name,
      category: source.category,
      language: source.language,
    }));
  }

  private generateId(url: string): string {
    return Buffer.from(url).toString('base64url').substring(0, 16);
  }

  private extractImage(item: any): string | undefined {
    // 从content中提取图片
    const match = item['content:encoded']?.match(/<img[^>]+src="([^"]+)"/);
    return match?.[1];
  }
}
```

### AI摘要生成

```typescript
// src/news/summarizer.ts
import { OpenAI } from 'openai';

export class NewsSummarizer {
  private openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  async summarize(articles: NewsItem[]): Promise<string> {
    const content = articles
      .map(a => `标题: ${a.title}\n内容: ${a.content?.substring(0, 1000)}`)
      .join('\n\n---\n\n');

    const response = await this.openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        {
          role: 'system',
          content: `你是一个专业的新闻编辑。请将以下新闻整理成一份简洁的日报，包含：
1. 今日热点概览（3-5句话）
2. 重点新闻要点（每条新闻2-3个要点）
3. 分类标签

使用Markdown格式，语言简洁专业。`,
        },
        {
          role: 'user',
          content,
        },
      ],
      temperature: 0.7,
      max_tokens: 2000,
    });

    return response.choices[0].message.content || '';
  }

  async generateTitle(articles: NewsItem[]): Promise<string> {
    const topics = articles.map(a => a.title).join('; ');
    
    const response = await this.openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: '为今日新闻生成一个吸引人的标题（20字以内）',
        },
        {
          role: 'user',
          content: topics,
        },
      ],
      temperature: 0.8,
      max_tokens: 50,
    });

    return response.choices[0].message.content?.replace(/["「」]/g, '') || '今日热点新闻';
  }
}
```

## 发布调度

### Cron任务配置

```typescript
// src/scheduler/cron.ts
import { CronJob } from 'cron';

export class NewsScheduler {
  private jobs: Map<string, CronJob> = new Map();

  start() {
    // 每日早8点抓取新闻
    this.addJob('fetch-news', '0 8 * * *', async () => {
      await this.fetchAndProcessNews();
    });

    // 每日早9点发布日报
    this.addJob('publish-digest', '0 9 * * *', async () => {
      await this.publishDailyDigest();
    });

    // 每小时检查订阅到期
    this.addJob('check-subscriptions', '0 * * * *', async () => {
      await this.checkExpiringSubscriptions();
    });
  }

  private addJob(name: string, cronTime: string, onTick: () => Promise<void>) {
    const job = new CronJob(cronTime, async () => {
      try {
        console.log(`[${new Date().toISOString()}] Job ${name} started`);
        await onTick();
        console.log(`[${new Date().toISOString()}] Job ${name} completed`);
      } catch (error) {
        console.error(`[${new Date().toISOString()}] Job ${name} failed:`, error);
      }
    });

    job.start();
    this.jobs.set(name, job);
  }

  private async fetchAndProcessNews() {
    // 实现新闻抓取逻辑
  }

  private async publishDailyDigest() {
    // 实现日报发布逻辑
  }

  private async checkExpiringSubscriptions() {
    // 实现订阅到期检查
  }

  stop() {
    this.jobs.forEach(job => job.stop());
    this.jobs.clear();
  }
}
```

## 邮件模板

### 日报邮件模板

```html
<!-- templates/daily-digest.html -->
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{{title}}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #f5f5f5; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .header .date { opacity: 0.9; margin-top: 10px; }
    .content { padding: 30px; }
    .overview { background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 30px; }
    .overview h2 { margin-top: 0; color: #333; font-size: 18px; }
    .news-item { border-bottom: 1px solid #eee; padding: 20px 0; }
    .news-item:last-child { border-bottom: none; }
    .news-item h3 { margin: 0 0 10px 0; font-size: 16px; color: #333; }
    .news-item h3 a { color: #667eea; text-decoration: none; }
    .news-item h3 a:hover { text-decoration: underline; }
    .news-item .source { color: #999; font-size: 12px; margin-bottom: 10px; }
    .news-item .summary { color: #666; line-height: 1.6; }
    .news-item .tags { margin-top: 10px; }
    .news-item .tag { display: inline-block; background: #e3f2fd; color: #1976d2; padding: 4px 12px; border-radius: 12px; font-size: 12px; margin-right: 8px; }
    .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #999; font-size: 12px; }
    .footer a { color: #667eea; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📰 每日热点</h1>
      <div class="date">{{date}}</div>
    </div>
    
    <div class="content">
      <div class="overview">
        <h2>今日概览</h2>
        <p>{{overview}}</p>
      </div>
      
      {{#each articles}}
      <div class="news-item">
        <h3><a href="{{url}}">{{title}}</a></h3>
        <div class="source">{{source}} · {{publishedAt}}</div>
        <div class="summary">{{summary}}</div>
        <div class="tags">
          {{#each tags}}
          <span class="tag">{{this}}</span>
          {{/each}}
        </div>
      </div>
      {{/each}}
    </div>
    
    <div class="footer">
      <p>您收到此邮件是因为订阅了每日热点新闻服务</p>
      <p><a href="{{unsubscribeUrl}}">取消订阅</a> · <a href="{{manageUrl}}">管理订阅</a></p>
    </div>
  </div>
</body>
</html>
```

## API端点

### REST API

```typescript
// src/api/routes.ts
import { Router } from 'express';

const router = Router();

// 订阅管理
router.post('/subscriptions', createSubscription);
router.get('/subscriptions/:id', getSubscription);
router.patch('/subscriptions/:id', updateSubscription);
router.delete('/subscriptions/:id', cancelSubscription);

// 支付
router.post('/payments/wechat', createWechatOrder);
router.post('/payments/alipay', createAlipayOrder);
router.post('/payments/stripe', createStripeSession);
router.post('/payments/unionpay', createUnionPayOrder);

// 支付回调
router.post('/webhooks/wechat', handleWechatNotify);
router.post('/webhooks/alipay', handleAlipayNotify);
router.post('/webhooks/stripe', handleStripeWebhook);
router.post('/webhooks/unionpay', handleUnionPayNotify);

// 新闻
router.get('/news/daily', getDailyNews);
router.get('/news/categories', getCategories);
router.get('/news/search', searchNews);

// 用户
router.post('/users/register', registerUser);
router.post('/users/login', loginUser);
router.get('/users/profile', getProfile);
router.patch('/users/preferences', updatePreferences);
```

## 数据库模型

```sql
-- 订阅计划表
CREATE TABLE subscription_plans (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  price_cny DECIMAL(10,2),
  price_usd DECIMAL(10,2),
  interval VARCHAR(20) NOT NULL, -- monthly, yearly
  features JSONB,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 用户表
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(100),
  phone VARCHAR(20),
  country VARCHAR(2),
  preferred_payment VARCHAR(20),
  created_at TIMESTAMP DEFAULT NOW()
);

-- 订阅表
CREATE TABLE subscriptions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  plan_id INTEGER REFERENCES subscription_plans(id),
  status VARCHAR(20) NOT NULL, -- active, cancelled, expired
  current_period_start TIMESTAMP,
  current_period_end TIMESTAMP,
  cancel_at_period_end BOOLEAN DEFAULT false,
  payment_provider VARCHAR(20), -- wechat, alipay, stripe, unionpay
  payment_subscription_id VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW()
);

-- 支付记录表
CREATE TABLE payments (
  id SERIAL PRIMARY KEY,
  subscription_id INTEGER REFERENCES subscriptions(id),
  user_id INTEGER REFERENCES users(id),
  amount DECIMAL(10,2),
  currency VARCHAR(3),
  provider VARCHAR(20),
  provider_order_id VARCHAR(255),
  status VARCHAR(20), -- pending, success, failed, refunded
  paid_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 新闻表
CREATE TABLE news_items (
  id VARCHAR(32) PRIMARY KEY,
  title VARCHAR(500) NOT NULL,
  summary TEXT,
  content TEXT,
  url VARCHAR(1000) NOT NULL,
  image_url VARCHAR(1000),
  source VARCHAR(100),
  category VARCHAR(50),
  language VARCHAR(10),
  published_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 发布记录表
CREATE TABLE deliveries (
  id SERIAL PRIMARY KEY,
  subscription_id INTEGER REFERENCES subscriptions(id),
  channel VARCHAR(50) NOT NULL, -- email, webhook, rss
  status VARCHAR(20) NOT NULL,
  sent_at TIMESTAMP,
  opened_at TIMESTAMP,
  error_message TEXT
);
```

## CLI命令参考

```bash
# 服务管理
news-daily serve                    # 启动服务
news-daily serve --port 8080       # 指定端口
news-daily init-db                  # 初始化数据库

# 新闻源管理
news-daily sources list             # 列出所有源
news-daily sources add              # 添加新闻源
news-daily sources remove <id>      # 删除新闻源
news-daily sources test <id>        # 测试抓取

# 发布渠道管理
news-daily channels list            # 列出渠道
news-daily channels add-email       # 添加邮件渠道
news-daily channels add-webhook     # 添加Webhook
news-daily channels test <id>       # 测试渠道

# 订阅管理
news-daily plans list               # 列出订阅计划
news-daily plans create             # 创建计划
news-daily subscriptions list       # 列出订阅
news-daily subscriptions stats      # 订阅统计

# 手动操作
news-daily fetch                    # 手动抓取新闻
news-daily publish                  # 手动发布日报
news-daily send-test <email>        # 发送测试邮件

# 系统
news-daily logs                     # 查看日志
news-daily backup                   # 备份数据
news-daily restore <file>           # 恢复数据
```

## 部署建议

### Docker部署

```dockerfile
# Dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 8080

CMD ["node", "dist/index.js"]
```

```yaml
# docker-compose.yml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "8080:8080"
    environment:
      - DATABASE_URL=postgresql://postgres:password@db:5432/newsdb
      - NEWS_API_KEY=${NEWS_API_KEY}
      - STRIPE_SECRET_KEY=${STRIPE_SECRET_KEY}
      - WECHAT_MCH_ID=${WECHAT_MCH_ID}
      - WECHAT_API_KEY=${WECHAT_API_KEY}
      - ALIPAY_APP_ID=${ALIPAY_APP_ID}
    depends_on:
      - db
      - redis

  db:
    image: postgres:16-alpine
    volumes:
      - postgres_data:/var/lib/postgresql/data
    environment:
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=password
      - POSTGRES_DB=newsdb

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data

volumes:
  postgres_data:
  redis_data:
```

## 安全注意事项

1. **API密钥管理**: 使用环境变量或密钥管理服务，不要硬编码
2. **支付安全**: 所有支付回调必须验证签名
3. **HTTPS**: 生产环境强制使用HTTPS
4. **数据加密**: 敏感数据(如支付信息)加密存储
5. **Rate Limiting**: API端点实施限流
6. **CORS**: 正确配置跨域策略
