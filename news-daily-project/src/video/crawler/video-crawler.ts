import axios from 'axios';
import { TOP_VIDEO_SOURCES } from './sources';
import { PrismaClient } from '@prisma/client';
import { createLogger } from '../../utils/logger';

const logger = createLogger('video-crawler');

interface VideoData {
  title: string;
  description: string;
  url: string;
  videoUrl: string;
  thumbnailUrl: string;
  duration: number;
  viewCount: number;
  publishedAt: Date;
  source: string;
  category: string;
  language: string;
  rank: number;
  externalId: string;
}

export class VideoCrawler {
  private prisma: PrismaClient;
  private requestQueue: Map<string, number[]> = new Map();

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async crawlTopVideos() {
    logger.info('开始抓取全球Top 10网站的Top 1视频');

    for (const source of TOP_VIDEO_SOURCES) {
      if (!source.isActive) {
        logger.info(`跳过未激活的源: ${source.name}`);
        continue;
      }

      try {
        logger.info(`开始抓取 ${source.name} 的Top 10视频`);
        
        // 检查速率限制
        await this.checkRateLimit(source.id);

        // 抓取视频数据
        const videos = await this.crawlSource(source);
        
        // 保存视频数据
        await this.saveVideos(source, videos);
        
        logger.info(`成功抓取 ${source.name} 的 ${videos.length} 个视频`);

        // 随机延迟，避免被封禁
        await this.randomDelay(2000, 5000);
      } catch (error) {
        logger.error(`抓取 ${source.name} 失败:`, error);
        
        // 记录错误次数
        await this.prisma.videoSource.update({
          where: { id: source.id },
          data: { errorCount: { increment: 1 } },
        });
      }
    }

    logger.info('视频抓取完成');
  }

  private async crawlSource(source: any): Promise<VideoData[]> {
    switch (source.id) {
      case 'youtube':
        return this.crawlYouTube(source);
      case 'tiktok':
        return this.crawlTikTok(source);
      case 'instagram':
        return this.crawlInstagram(source);
      case 'facebook':
        return this.crawlFacebook(source);
      case 'twitter':
        return this.crawlTwitter(source);
      case 'twitch':
        return this.crawlTwitch(source);
      case 'vimeo':
        return this.crawlVimeo(source);
      case 'dailymotion':
        return this.crawlDailymotion(source);
      case 'netflix':
        return this.crawlNetflix(source);
      case 'youku':
        return this.crawlYouku(source);
      default:
        return [];
    }
  }

  private async crawlYouTube(source: any): Promise<VideoData[]> {
    const apiKey = process.env[source.apiKeyEnv];
    if (!apiKey) {
      throw new Error(`缺少 ${source.apiKeyEnv} 环境变量`);
    }

    const response = await axios.get(`${source.apiEndpoint}/videos`, {
      params: {
        part: 'snippet,contentDetails,statistics',
        chart: 'mostPopular',
        maxResults: 10,
        key: apiKey,
      },
    });

    return response.data.items.map((item: any) => ({
      title: item.snippet.title,
      description: item.snippet.description,
      url: `https://www.youtube.com/watch?v=${item.id}`,
      videoUrl: `https://www.youtube.com/embed/${item.id}`,
      thumbnailUrl: item.snippet.thumbnails.high.url,
      duration: this.parseDuration(item.contentDetails.duration),
      viewCount: parseInt(item.statistics.viewCount) || 0,
      publishedAt: new Date(item.snippet.publishedAt),
      source: source.name,
      category: 'video',
      language: item.snippet.defaultLanguage || 'en',
      rank: 1, // YouTube API返回已排序
      externalId: item.id,
    }));
  }

  private async crawlTikTok(source: any): Promise<VideoData[]> {
    // 使用TikTok API或web scraping
    // 这里使用模拟数据，实际实现需要API密钥
    return [
      {
        title: 'TikTok热门视频',
        description: 'TikTok平台热门视频',
        url: 'https://www.tiktok.com/@user/video/123456789',
        videoUrl: 'https://www.tiktok.com/embed/123456789',
        thumbnailUrl: 'https://example.com/thumbnail.jpg',
        duration: 60,
        viewCount: 1000000,
        publishedAt: new Date(),
        source: source.name,
        category: 'video',
        language: 'en',
        rank: 1,
        externalId: '123456789',
      },
    ];
  }

  private async crawlInstagram(source: any): Promise<VideoData[]> {
    // Instagram API实现
    return [];
  }

  private async crawlFacebook(source: any): Promise<VideoData[]> {
    // Facebook API实现
    return [];
  }

  private async crawlTwitter(source: any): Promise<VideoData[]> {
    // Twitter API实现
    return [];
  }

  private async crawlTwitch(source: any): Promise<VideoData[]> {
    const clientId = process.env[source.apiKeyEnv];
    const clientSecret = process.env.TWITCH_CLIENT_SECRET;
    
    if (!clientId || !clientSecret) {
      throw new Error('缺少Twitch API凭证');
    }

    // 获取access token
    const tokenResponse = await axios.post('https://id.twitch.tv/oauth2/token', {
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'client_credentials',
    });

    const accessToken = tokenResponse.data.access_token;

    const response = await axios.get(`${source.apiEndpoint}/streams`, {
      params: {
        first: 10,
      },
      headers: {
        'Client-ID': clientId,
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    return response.data.data.map((stream: any, index: number) => ({
      title: stream.title,
      description: stream.title,
      url: `https://www.twitch.tv/${stream.user_name}`,
      videoUrl: `https://player.twitch.tv/?channel=${stream.user_name}&parent=localhost`,
      thumbnailUrl: stream.thumbnail_url.replace('{width}', '1280').replace('{height}', '720'),
      duration: 3600, // 直播时长，实际应计算
      viewCount: stream.viewer_count,
      publishedAt: new Date(),
      source: source.name,
      category: stream.game_name || 'gaming',
      language: stream.language,
      rank: index + 1,
      externalId: stream.id,
    }));
  }

  private async crawlVimeo(source: any): Promise<VideoData[]> {
    const accessToken = process.env[source.apiKeyEnv];
    if (!accessToken) {
      throw new Error(`缺少 ${source.apiKeyEnv} 环境变量`);
    }

    const response = await axios.get(`${source.apiEndpoint}/channels/1/videos`, {
      params: {
        per_page: 10,
        sort: 'popularity',
      },
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    return response.data.data.map((video: any, index: number) => ({
      title: video.name,
      description: video.description,
      url: video.link,
      videoUrl: `https://player.vimeo.com/video/${video.uri.split('/').pop()}`,
      thumbnailUrl: video.pictures.sizes[video.pictures.sizes.length - 1].link,
      duration: video.duration,
      viewCount: video.stats.plays || 0,
      publishedAt: new Date(video.created_time),
      source: source.name,
      category: 'video',
      language: 'en',
      rank: index + 1,
      externalId: video.uri.split('/').pop(),
    }));
  }

  private async crawlDailymotion(source: any): Promise<VideoData[]> {
    const response = await axios.get(`${source.apiEndpoint}/videos`, {
      params: {
        limit: 10,
        sort: 'relevance',
        fields: 'id,title,description,url,duration,views_total,created_time,thumbnail_url',
      },
    });

    return response.data.list.map((video: any, index: number) => ({
      title: video.title,
      description: video.description,
      url: video.url,
      videoUrl: `https://www.dailymotion.com/embed/video/${video.id}`,
      thumbnailUrl: video.thumbnail_url,
      duration: video.duration,
      viewCount: video.views_total || 0,
      publishedAt: new Date(video.created_time * 1000),
      source: source.name,
      category: 'video',
      language: 'en',
      rank: index + 1,
      externalId: video.id,
    }));
  }

  private async crawlNetflix(source: any): Promise<VideoData[]> {
    // 使用RapidAPI的UNOGS API
    const apiKey = process.env[source.apiKeyEnv];
    if (!apiKey) {
      throw new Error(`缺少 ${source.apiKeyEnv} 环境变量`);
    }

    const response = await axios.get(`${source.apiEndpoint}/search`, {
      params: {
        type: 'movie',
        limit: 10,
      },
      headers: {
        'X-RapidAPI-Key': apiKey,
        'X-RapidAPI-Host': 'unogsng.p.rapidapi.com',
      },
    });

    return response.data.results.slice(0, 10).map((item: any, index: number) => ({
      title: item.title,
      description: item.synopsis,
      url: `https://www.netflix.com/title/${item.netflix_id}`,
      videoUrl: `https://www.netflix.com/embed/${item.netflix_id}`,
      thumbnailUrl: `https://netflixroulette.net/api/posters/${item.netflix_id}.jpg`,
      duration: item.runtime || 60,
      viewCount: 0, // Netflix不提供观看次数
      publishedAt: new Date(item.year + '-01-01'),
      source: source.name,
      category: 'movie',
      language: 'en',
      rank: index + 1,
      externalId: item.netflix_id,
    }));
  }

  private async crawlYouku(source: any): Promise<VideoData[]> {
    // 优酷API实现
    return [];
  }

  private async saveVideos(source: any, videos: VideoData[]) {
    // 确保视频源存在
    const videoSource = await this.prisma.videoSource.upsert({
      where: { id: source.id },
      update: {
        lastFetched: new Date(),
        fetchCount: { increment: 1 },
      },
      create: {
        id: source.id,
        name: source.name,
        url: source.url,
        rank: source.rank,
        category: source.category,
        language: source.language,
        isActive: source.isActive,
        rateLimit: source.rateLimit,
        lastFetched: new Date(),
        fetchCount: 1,
      },
    });

    // 保存视频
    for (const video of videos) {
      await this.prisma.videoItem.upsert({
        where: {
          externalId_sourceId: {
            externalId: video.externalId,
            sourceId: source.id,
          },
        },
        update: {
          title: video.title,
          description: video.description,
          url: video.url,
          videoUrl: video.videoUrl,
          thumbnailUrl: video.thumbnailUrl,
          duration: video.duration,
          viewCount: video.viewCount,
          publishedAt: video.publishedAt,
          category: video.category,
          language: video.language,
          rank: video.rank,
          version: { increment: 1 },
        },
        create: {
          sourceId: source.id,
          externalId: video.externalId,
          title: video.title,
          description: video.description,
          url: video.url,
          videoUrl: video.videoUrl,
          thumbnailUrl: video.thumbnailUrl,
          duration: video.duration,
          viewCount: video.viewCount,
          publishedAt: video.publishedAt,
          source: video.source,
          category: video.category,
          language: video.language,
          rank: video.rank,
        },
      });
    }
  }

  private async checkRateLimit(sourceId: string): Promise<void> {
    const now = Date.now();
    const windowMs = 60000; // 1分钟窗口
    const maxRequests = 10; // 每分钟最多10请求

    if (!this.requestQueue.has(sourceId)) {
      this.requestQueue.set(sourceId, []);
    }

    const timestamps = this.requestQueue.get(sourceId)!.filter(
      t => now - t < windowMs
    );

    if (timestamps.length >= maxRequests) {
      const oldestTimestamp = timestamps[0];
      const waitTime = windowMs - (now - oldestTimestamp);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }

    timestamps.push(now);
    this.requestQueue.set(sourceId, timestamps);
  }

  private async randomDelay(min: number, max: number): Promise<void> {
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    return new Promise(resolve => setTimeout(resolve, delay));
  }

  private parseDuration(duration: string): number {
    // 解析ISO 8601持续时间格式
    const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);
    if (!match) return 0;

    const hours = match[1] ? parseInt(match[1]) : 0;
    const minutes = match[2] ? parseInt(match[2]) : 0;
    const seconds = match[3] ? parseInt(match[3]) : 0;

    return hours * 3600 + minutes * 60 + seconds;
  }
}
