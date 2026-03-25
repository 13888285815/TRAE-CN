# News Daily - 每日热点新闻订阅服务

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-blue.svg)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5.0+-2D3748.svg)](https://www.prisma.io/)

News Daily 是一个功能完善的每日热点新闻自动发布与订阅服务，支持全球支付和多端访问。

## ✨ 核心特性

### 📰 新闻聚合
- **权威数据源**: 集成 Reuters、BBC、AP、NPR 等权威新闻源
- **智能摘要**: 使用 OpenAI GPT 自动生成新闻摘要
- **多语言支持**: 支持中文、英文等多语言新闻
- **防封策略**: 智能请求频率控制，避免被封禁

### 💳 全球支付
- **国内支付**: 微信支付、支付宝、银联
- **国际支付**: Stripe、PayPal
- **智能路由**: 根据用户地理位置和设备自动选择最佳支付方式
- **订阅管理**: 支持月付/年付、自动续费、退款

### 📱 多端适配
- **设备识别**: 自动识别桌面、平板、手机、TV等设备
- **平台优化**: 针对 iOS、Android、Windows、macOS 优化
- **响应式布局**: 完美适配各种屏幕尺寸
- **PWA支持**: 支持离线访问和添加到主屏幕

### 🛡️ 新闻管理
- **撤回功能**: 支持撤回已发布的新闻
- **下架功能**: 从展示渠道移除新闻
- **溯源召回**: 按条件批量召回已发送新闻
- **版本控制**: 完整的新闻修改历史记录

## 🚀 快速开始

### 环境要求
- Node.js >= 18.0.0
- PostgreSQL >= 14
- Redis >= 6

### 安装

```bash
# 克隆项目
git clone https://github.com/13888285815/TRAE-CN.git
cd TRAE-CN/news-daily-project

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填写必要的配置

# 数据库迁移
npx prisma migrate dev
npx prisma generate

# 启动开发服务器
npm run dev
```

### 生产部署

```bash
# 构建
npm run build

# 启动生产服务器
npm start
```

## 📁 项目结构

```
news-daily-project/
├── src/
│   ├── api/              # API路由
│   │   └── routes/       # 路由定义
│   ├── middleware/       # Express中间件
│   ├── news/            # 新闻模块
│   │   ├── aggregator.ts    # 新闻抓取
│   │   ├── summarizer.ts    # AI摘要
│   │   └── recall-manager.ts # 撤回管理
│   ├── payment/         # 支付模块
│   │   ├── wechat.ts        # 微信支付
│   │   ├── alipay.ts        # 支付宝
│   │   ├── stripe.ts        # Stripe
│   │   ├── paypal.ts        # PayPal
│   │   ├── unionpay.ts      # 银联
│   │   ├── payment-router.ts # 支付路由
│   │   └── payment-service.ts # 支付服务
│   ├── web/             # Web适配
│   │   ├── responsive-adapter.ts  # 响应式适配
│   │   ├── platform-optimizer.ts  # 平台优化
│   │   └── smart-router.ts        # 智能路由
│   ├── scheduler/       # 定时任务
│   ├── utils/           # 工具函数
│   └── index.ts         # 入口文件
├── prisma/
│   └── schema.prisma    # 数据库模型
├── templates/           # 邮件模板
├── scripts/             # 脚本文件
├── tests/               # 测试文件
├── docs/                # 文档
├── package.json
├── tsconfig.json
└── README.md
```

## 🔧 配置说明

### 环境变量

| 变量名 | 说明 | 必填 |
|--------|------|------|
| `DATABASE_URL` | PostgreSQL连接字符串 | ✅ |
| `REDIS_URL` | Redis连接字符串 | ✅ |
| `JWT_SECRET` | JWT签名密钥 | ✅ |
| `NEWS_API_KEY` | NewsAPI密钥 | ❌ |
| `OPENAI_API_KEY` | OpenAI API密钥 | ❌ |
| `STRIPE_SECRET_KEY` | Stripe密钥 | ❌ |
| `WECHAT_MCH_ID` | 微信商户号 | ❌ |
| `ALIPAY_APP_ID` | 支付宝应用ID | ❌ |

### 支付配置

#### 微信支付
1. 申请微信商户号
2. 配置API密钥和证书
3. 设置回调URL

#### 支付宝
1. 创建支付宝应用
2. 配置公钥和私钥
3. 设置回调URL

#### Stripe
1. 创建Stripe账户
2. 获取API密钥
3. 配置Webhook

## 📡 API文档

### 认证

```http
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/logout
```

### 订阅

```http
GET  /api/v1/subscriptions/plans      # 获取订阅计划
POST /api/v1/subscriptions            # 创建订阅
GET  /api/v1/subscriptions/:id        # 获取订阅详情
PATCH /api/v1/subscriptions/:id       # 更新订阅
DELETE /api/v1/subscriptions/:id      # 取消订阅
```

### 支付

```http
POST /api/v1/payments/create          # 创建支付订单
GET  /api/v1/payments/methods         # 获取支付方式
GET  /api/v1/payments/status/:orderId # 查询支付状态
```

### 新闻

```http
GET /api/v1/news/daily                # 获取每日新闻
GET /api/v1/news/categories           # 获取分类列表
GET /api/v1/news/search               # 搜索新闻
```

### 管理后台

```http
POST /api/v1/admin/news/:id/withdraw  # 撤回新闻
POST /api/v1/admin/news/:id/delist    # 下架新闻
POST /api/v1/admin/recalls/batch      # 批量召回
GET  /api/v1/admin/news/:id/history   # 新闻历史
```

## 🐳 Docker部署

```bash
# 构建镜像
docker build -t news-daily .

# 运行容器
docker run -d \
  -p 8080:8080 \
  -e DATABASE_URL=postgresql://... \
  -e REDIS_URL=redis://... \
  --name news-daily \
  news-daily
```

### Docker Compose

```bash
docker-compose up -d
```

## 🧪 测试

```bash
# 运行单元测试
npm test

# 运行测试并生成覆盖率报告
npm run test:coverage
```

## 📈 监控

- **日志**: Winston 日志记录
- **性能**: 内置性能监控中间件
- **健康检查**: `/health` 端点

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

## 📞 联系

- 项目主页: https://github.com/13888285815/TRAE-CN
- 问题反馈: https://github.com/13888285815/TRAE-CN/issues

---

Made with ❤️ by News Daily Team
