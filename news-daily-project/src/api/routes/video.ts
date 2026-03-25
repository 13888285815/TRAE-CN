import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../../middleware/auth';
import { AppError } from '../../middleware/error-handler';
import { VideoCrawler } from '../../video/crawler/video-crawler';

export function videoRouter(prisma: PrismaClient) {
  const router = Router();
  const crawler = new VideoCrawler(prisma);

  // 获取全球Top 10网站的Top 1视频
  router.get('/top', async (req, res, next) => {
    try {
      const videos = await prisma.videoItem.findMany({
        where: {
          status: 'published',
          rank: 1, // 只获取每个网站的Top 1视频
        },
        include: {
          sourceRef: true,
        },
        orderBy: {
          sourceRef: {
            rank: 'asc', // 按网站全球排名排序
          },
        },
      });

      res.json({
        videos: videos.map(video => ({
          id: video.id,
          title: video.title,
          description: video.description,
          url: video.url,
          videoUrl: video.videoUrl,
          thumbnailUrl: video.thumbnailUrl,
          duration: video.duration,
          viewCount: video.viewCount,
          publishedAt: video.publishedAt,
          source: video.source,
          sourceRank: video.sourceRef.rank,
          category: video.category,
          language: video.language,
          rank: video.rank,
        })),
      });
    } catch (error) {
      next(error);
    }
  });

  // 获取特定网站的Top 10视频
  router.get('/source/:sourceId/top', async (req, res, next) => {
    try {
      const { sourceId } = req.params;

      const videos = await prisma.videoItem.findMany({
        where: {
          sourceId,
          status: 'published',
        },
        orderBy: {
          rank: 'asc', // 按网站内排名排序
        },
        take: 10,
      });

      res.json({
        videos,
      });
    } catch (error) {
      next(error);
    }
  });

  // 获取视频详情（需要验证订阅状态）
  router.get('/:id', async (req, res, next) => {
    try {
      const { id } = req.params;
      const token = req.headers.authorization?.replace('Bearer ', '');

      const video = await prisma.videoItem.findUnique({
        where: { id, status: 'published' },
        include: {
          sourceRef: true,
        },
      });

      if (!video) {
        throw new AppError(404, 'Video not found', 'VIDEO_NOT_FOUND');
      }

      // 增加浏览量
      await prisma.videoItem.update({
        where: { id },
        data: { viewCount: { increment: 1 } },
      });

      // 检查用户是否登录
      if (!token) {
        return res.json({
          video: {
            ...video,
            videoUrl: null, // 非登录用户不返回视频URL
            isSubscribed: false,
            message: '请登录后查看完整视频',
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
            video: {
              ...video,
              videoUrl: null, // 非订阅用户不返回视频URL
              isSubscribed: false,
              message: '订阅后即可查看完整视频',
              subscribeUrl: `/api/v1/subscriptions/plans`,
            },
          });
        }

        res.json({
          video: {
            ...video,
            sourceRank: video.sourceRef.rank,
            isSubscribed: true,
          },
        });
      } catch (error) {
        // Token无效，返回非订阅状态
        res.json({
          video: {
            ...video,
            videoUrl: null,
            isSubscribed: false,
            message: '请登录后查看完整视频',
          },
        });
      }
    } catch (error) {
      next(error);
    }
  });

  // 开始视频播放（记录播放日志）
  router.post('/:id/play', authenticate, async (req, res, next) => {
    try {
      const { id } = req.params;
      const userId = req.user!.id;

      // 验证视频存在
      const video = await prisma.videoItem.findUnique({
        where: { id, status: 'published' },
      });

      if (!video) {
        throw new AppError(404, 'Video not found', 'VIDEO_NOT_FOUND');
      }

      // 创建播放记录
      const playLog = await prisma.videoPlayLog.create({
        data: {
          userId,
          videoId: id,
          startTime: new Date(),
          deviceInfo: req.device,
          browserInfo: {
            userAgent: req.headers['user-agent'],
            ip: req.ip,
          },
        },
      });

      res.json({
        playLogId: playLog.id,
        message: 'Play started',
      });
    } catch (error) {
      next(error);
    }
  });

  // 结束视频播放（更新播放时长）
  router.patch('/:id/play/:playLogId', authenticate, async (req, res, next) => {
    try {
      const { id, playLogId } = req.params;
      const { watchDuration, playbackMode } = req.body;

      await prisma.videoPlayLog.update({
        where: { id: playLogId, userId: req.user!.id },
        data: {
          endTime: new Date(),
          watchDuration,
          playbackMode,
        },
      });

      res.json({
        message: 'Play ended',
      });
    } catch (error) {
      next(error);
    }
  });

  // 管理员：手动抓取视频
  router.post('/crawl', authenticate, async (req, res, next) => {
    try {
      await crawler.crawlTopVideos();
      res.json({
        message: 'Crawling started',
      });
    } catch (error) {
      next(error);
    }
  });

  // 获取视频源列表
  router.get('/sources', async (req, res, next) => {
    try {
      const sources = await prisma.videoSource.findMany({
        orderBy: {
          rank: 'asc',
        },
      });

      res.json({
        sources: sources.map(source => ({
          id: source.id,
          name: source.name,
          url: source.url,
          rank: source.rank,
          category: source.category,
          language: source.language,
          isActive: source.isActive,
          lastFetched: source.lastFetched,
          fetchCount: source.fetchCount,
          errorCount: source.errorCount,
        })),
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
