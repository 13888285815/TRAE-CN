import { Express } from 'express';
import { PrismaClient } from '@prisma/client';
import Redis from 'ioredis';
import { authRouter } from './routes/auth';
import { userRouter } from './routes/user';
import { subscriptionRouter } from './routes/subscription';
import { paymentRouter } from './routes/payment';
import { newsRouter } from './routes/news';
import { videoRouter } from './routes/video';
import { webhookRouter } from './routes/webhook';
import { adminRouter } from './routes/admin';

export function setupRoutes(app: Express, prisma: PrismaClient, redis: Redis) {
  // API版本前缀
  const apiPrefix = '/api/v1';

  // 认证路由
  app.use(`${apiPrefix}/auth`, authRouter(prisma, redis));

  // 用户路由
  app.use(`${apiPrefix}/users`, userRouter(prisma));

  // 订阅路由
  app.use(`${apiPrefix}/subscriptions`, subscriptionRouter(prisma));

  // 支付路由
  app.use(`${apiPrefix}/payments`, paymentRouter(prisma));

  // 新闻路由
  app.use(`${apiPrefix}/news`, newsRouter(prisma));

  // 视频路由
  app.use(`${apiPrefix}/videos`, videoRouter(prisma));

  // Webhook路由 (无需API前缀)
  app.use('/webhooks', webhookRouter(prisma));

  // 管理后台路由
  app.use(`${apiPrefix}/admin`, adminRouter(prisma));

  // 404处理
  app.use((req, res) => {
    res.status(404).json({
      error: {
        message: 'Route not found',
        code: 'NOT_FOUND',
      },
    });
  });
}
