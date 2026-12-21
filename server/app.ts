import express from 'express';
import userRoutes from './routes/user.ts';
import streamRoutes from './routes/stream.ts';
import commentRoutes from './routes/comments.ts';
import paymentRoutes from './routes/payment.ts';
import socialRoutes from './routes/social.ts';
import telegramRoutes from './routes/telegram.ts';
import coinsRoutes from './routes/coins.ts';
import featuresRoutes from './routes/features.ts';
import transcribeRoutes from './routes/transcribe.ts';
import dokuRoutes from './routes/doku.ts';
import storeRoutes from './routes/store.ts';
import stickersRoutes from './routes/stickers.ts';
import { connectDB } from './db.ts';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');

  app.use(
    express.json({
      limit: '12mb',
      verify: (req, _res, buf) => {
        const url = String((req as express.Request).originalUrl || req.url || '');
        if (url.includes('/webhook')) {
          (req as express.Request & { rawBody?: string }).rawBody = buf.toString('utf8');
        }
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '12mb' }));

  // Baseline security headers (keep iframe compatibility) & CORS
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Secret, X-Pakasir-Signature, X-Webhook-Secret, X-Api-Key, Client-Id, Signature, Request-Id, Request-Timestamp'
    );
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    return next();
  });

  // Ensure DB connects lazily on database-backed API routes (keeps /api/stream & /api/health instant)
  const ensureDb = async (_req: express.Request, _res: express.Response, next: express.NextFunction) => {
    await connectDB();
    next();
  };

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'ZoneStream API' });
  });

  app.use('/api/user', ensureDb, userRoutes);
  app.use('/api/stream', streamRoutes);
  app.use('/api/comments', ensureDb, commentRoutes);
  app.use('/api/payment', ensureDb, paymentRoutes);
  app.use('/api/social', ensureDb, socialRoutes);
  app.use('/api/telegram', ensureDb, telegramRoutes);
  app.use('/api/coins', ensureDb, coinsRoutes);
  app.use('/api/features', ensureDb, featuresRoutes);
  app.use('/api/transcribe', transcribeRoutes);
  app.use('/api/doku', ensureDb, dokuRoutes);
  app.use('/api/store', ensureDb, storeRoutes);
  app.use('/api/stickers', stickersRoutes);

  app.use('/api', (req, res) => {
    res.status(404).json({
      ok: false,
      error: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan di server.`,
    });
  });

  return app;
}
