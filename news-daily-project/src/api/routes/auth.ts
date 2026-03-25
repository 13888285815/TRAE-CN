import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import Redis from 'ioredis';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { AppError } from '../../middleware/error-handler';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(2),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export function authRouter(prisma: PrismaClient, redis: Redis) {
  const router = Router();

  // 注册
  router.post('/register', async (req, res, next) => {
    try {
      const { email, password, name } = registerSchema.parse(req.body);

      // 检查用户是否已存在
      const existingUser = await prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        throw new AppError(409, 'Email already registered', 'EMAIL_EXISTS');
      }

      // 加密密码
      const hashedPassword = await bcrypt.hash(password, 10);

      // 创建用户
      const user = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          name,
          preferences: {
            create: {},
          },
        },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
        },
      });

      // 生成JWT
      const token = jwt.sign({ userId: user.id }, JWT_SECRET, {
        expiresIn: JWT_EXPIRES_IN,
      });

      res.status(201).json({
        user,
        token,
      });
    } catch (error) {
      next(error);
    }
  });

  // 登录
  router.post('/login', async (req, res, next) => {
    try {
      const { email, password } = loginSchema.parse(req.body);

      // 查找用户
      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user || !user.isActive) {
        throw new AppError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
      }

      // 验证密码
      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        throw new AppError(401, 'Invalid credentials', 'INVALID_CREDENTIALS');
      }

      // 生成JWT
      const token = jwt.sign({ userId: user.id }, JWT_SECRET, {
        expiresIn: JWT_EXPIRES_IN,
      });

      // 保存会话
      await prisma.userSession.create({
        data: {
          userId: user.id,
          token,
          deviceInfo: req.device || {},
          ipAddress: req.ip,
          userAgent: req.headers['user-agent'],
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });

      res.json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          avatar: user.avatar,
        },
        token,
      });
    } catch (error) {
      next(error);
    }
  });

  // 登出
  router.post('/logout', async (req, res, next) => {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (token) {
        await prisma.userSession.deleteMany({
          where: { token },
        });
      }

      res.json({ message: 'Logged out successfully' });
    } catch (error) {
      next(error);
    }
  });

  // 刷新Token
  router.post('/refresh', async (req, res, next) => {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) {
        throw new AppError(401, 'No token provided', 'NO_TOKEN');
      }

      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
      
      const newToken = jwt.sign({ userId: decoded.userId }, JWT_SECRET, {
        expiresIn: JWT_EXPIRES_IN,
      });

      res.json({ token: newToken });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
