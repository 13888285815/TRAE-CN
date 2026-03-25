import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../../middleware/auth';
import { AppError } from '../../middleware/error-handler';

export function newsRouter(prisma: PrismaClient) {
  const router = Router();

  // 获取每日新闻（公开）
  router.get('/daily', async (req, res, next) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = (page - 1) * limit;

      const news = await prisma.newsItem.findMany({
        where: {
          status: 'published',
          publishedAt: {
            gte: new Date(new Date().setDate(new Date().getDate() - 2)),
          },
        },
        orderBy: {
          publishedAt: 'desc',
        },
        select: {
          id: true,
          title: true,
          summary: true,
          url: true,
          imageUrl: true,
          publishedAt: true,
          source: true,
          category: true,
          viewCount: true,
        },
        skip: offset,
        take: limit,
      });

      const total = await prisma.newsItem.count({
        where: {
          status: 'published',
          publishedAt: {
            gte: new Date(new Date().setDate(new Date().getDate() - 2)),
          },
        },
      });

      res.json({
        news,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      next(error);
    }
  });

  // 获取新闻详情（需要验证订阅状态）
  router.get('/:id', async (req, res, next) => {
    try {
      const { id } = req.params;
      const token = req.headers.authorization?.replace('Bearer ', '');

      const news = await prisma.newsItem.findUnique({
        where: { id, status: 'published' },
        select: {
          id: true,
          title: true,
          summary: true,
          content: true,
          url: true,
          imageUrl: true,
          publishedAt: true,
          source: true,
          category: true,
          viewCount: true,
        },
      });

      if (!news) {
        throw new AppError(404, 'News not found', 'NEWS_NOT_FOUND');
      }

      // 增加浏览量
      await prisma.newsItem.update({
        where: { id },
        data: { viewCount: { increment: 1 } },
      });

      // 检查用户是否登录
      if (!token) {
        return res.json({
          news: {
            ...news,
            content: null, // 非登录用户不返回内容
            isSubscribed: false,
            message: '请登录后查看完整内容',
          },
        });
      }

      // 验证用户订阅状态
      try {
        const decoded = require('jsonwebtoken').verify(token, process.env.JWT_SECRET || 'your-secret-key') as { userId: string };

        const user = await prisma.user.findUnique({
          where: { id: decoded.userId },
          include: {
            subscriptions: {
              where: {
                status: 'active',
                currentPeriodEnd: {
                  gte: new Date(),
                },
              },
            },
          },
        });

        const isSubscribed = user?.subscriptions.length > 0;

        if (!isSubscribed) {
          return res.json({
            news: {
              ...news,
              content: null, // 非订阅用户不返回内容
              isSubscribed: false,
              message: '订阅后即可查看完整内容',
              subscribeUrl: `/api/v1/subscriptions/plans`,
            },
          });
        }

        res.json({
          news: {
            ...news,
            isSubscribed: true,
          },
        });
      } catch (error) {
        // Token无效，返回非订阅状态
        res.json({
          news: {
            ...news,
            content: null,
            isSubscribed: false,
            message: '请登录后查看完整内容',
          },
        });
      }
    } catch (error) {
      next(error);
    }
  });

  // 搜索新闻（公开）
  router.get('/search', async (req, res, next) => {
    try {
      const query = req.query.q as string;
      const category = req.query.category as string;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = (page - 1) * limit;

      const where: any = {
        status: 'published',
      };

      if (query) {
        where.OR = [
          { title: { contains: query, mode: 'insensitive' } },
          { summary: { contains: query, mode: 'insensitive' } },
        ];
      }

      if (category) {
        where.category = category;
      }

      const news = await prisma.newsItem.findMany({
        where,
        orderBy: {
          publishedAt: 'desc',
        },
        select: {
          id: true,
          title: true,
          summary: true,
          url: true,
          imageUrl: true,
          publishedAt: true,
          source: true,
          category: true,
        },
        skip: offset,
        take: limit,
      });

      const total = await prisma.newsItem.count({ where });

      res.json({
        news,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      next(error);
    }
  });

  // 获取分类列表
  router.get('/categories', async (req, res, next) => {
    try {
      const categories = await prisma.newsItem.findMany({
        select: { category: true },
        distinct: ['category'],
        where: { status: 'published' },
      });

      res.json({
        categories: categories.map(c => c.category),
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
