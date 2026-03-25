import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { PaymentService } from '../../payment/payment-service';
import { authenticate } from '../../middleware/auth';
import { AppError } from '../../middleware/error-handler';

export function paymentRouter(prisma: PrismaClient) {
  const router = Router();
  const paymentService = new PaymentService(prisma);

  // 创建支付订单
  router.post('/create', authenticate, async (req, res, next) => {
    try {
      const { planId } = req.body;
      const userId = req.user!.id;

      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        throw new AppError(404, 'User not found', 'USER_NOT_FOUND');
      }

      const plan = await prisma.subscriptionPlan.findUnique({
        where: { id: planId, isActive: true },
      });

      if (!plan) {
        throw new AppError(404, 'Plan not found', 'PLAN_NOT_FOUND');
      }

      // 确定货币
      const country = req.device?.platform === 'ios' || req.device?.platform === 'android' 
        ? 'CN' 
        : (user.country || 'US');
      const currency = country === 'CN' ? 'CNY' : 'USD';
      const amount = country === 'CN' ? plan.priceCny : plan.priceUsd;

      const paymentContext = {
        userId: user.id,
        email: user.email,
        ip: req.ip || '127.0.0.1',
        userAgent: req.headers['user-agent'] || '',
        amount: Number(amount),
        currency,
        planId: plan.id,
      };

      const paymentResult = await paymentService.createPayment(paymentContext);

      // 创建支付记录
      await prisma.payment.create({
        data: {
          userId: user.id,
          amount: paymentContext.amount,
          currency: paymentContext.currency,
          provider: paymentResult.method,
          providerOrderId: paymentResult.orderId,
          status: 'pending',
        },
      });

      res.json(paymentResult);
    } catch (error) {
      next(error);
    }
  });

  // 获取支付方式
  router.get('/methods', authenticate, async (req, res, next) => {
    try {
      const country = req.device?.platform === 'ios' || req.device?.platform === 'android'
        ? 'CN'
        : 'US';

      const methods = country === 'CN'
        ? [
            { id: 'wechat', name: '微信支付', icon: '/icons/wechat-pay.svg' },
            { id: 'alipay', name: '支付宝', icon: '/icons/alipay.svg' },
            { id: 'unionpay', name: '银联支付', icon: '/icons/unionpay.svg' },
          ]
        : [
            { id: 'stripe', name: 'Credit Card', icon: '/icons/credit-card.svg' },
            { id: 'paypal', name: 'PayPal', icon: '/icons/paypal.svg' },
          ];

      res.json({ methods });
    } catch (error) {
      next(error);
    }
  });

  // 查询支付状态
  router.get('/status/:orderId', authenticate, async (req, res, next) => {
    try {
      const { orderId } = req.params;

      const payment = await prisma.payment.findFirst({
        where: {
          providerOrderId: orderId,
          userId: req.user!.id,
        },
      });

      if (!payment) {
        throw new AppError(404, 'Payment not found', 'PAYMENT_NOT_FOUND');
      }

      res.json({
        orderId: payment.providerOrderId,
        status: payment.status,
        amount: payment.amount,
        currency: payment.currency,
        paidAt: payment.paidAt,
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
