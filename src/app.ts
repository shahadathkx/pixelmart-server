import express from 'express';
import helmet from 'helmet';
import { corsMiddleware } from './config/cors';
import { databaseConnection, getDb } from './config/database';
import buyerRouter from './modules/buyer/routes';
import checkoutRouter from './modules/checkout/routes';
import downloadsRouter from './modules/downloads/routes';
import { errorHandler } from './middlewares/errorHandler';
import { apiRateLimit } from './middlewares/apiRateLimit';
import { notFound } from './middlewares/notFound';
import { requestLogger } from './middlewares/requestLogger';
import { validateEnvironment } from './middlewares/validateEnvironment';
import { requireBearerToken } from './middlewares/auth/verifyToken';
import aiRouter from './modules/ai/routes';
import adminRouter from './modules/admin/routes';
import categoriesRouter from './modules/categories/routes';
import meRouter from './modules/me/routes';
import productsRouter from './modules/products/routes';
import reviewsRouter from './modules/reviews/routes';
import sellerApplicationsRouter from './modules/sellerApplications/routes';
import sellerRouter from './modules/seller/routes';
import sellersRouter from './modules/sellers/routes';
import { createShoppingListRouter } from './modules/shoppingLists/routes';
import webhookRouter from './modules/webhooks/routes';
import { asyncHandler } from './utils/asyncHandler';
import { homePage } from './views/homePage';

const app = express();

app.use(corsMiddleware);
app.set('trust proxy', 1);
app.use(helmet());
app.use(requestLogger);

app.get('/', (_req, res) => {
  res.type('html').send(homePage);
});

app.use([
  '/api/cart',
  '/api/wishlist',
  '/api/checkout',
  '/api/me',
  '/api/buyer',
  '/api/seller',
  '/api/admin',
  '/api/downloads',
  '/api/seller-applications'
], requireBearerToken);
app.post('/api/categories', requireBearerToken);
app.patch('/api/categories/:id', requireBearerToken);
app.patch('/api/categories/:id/toggle', requireBearerToken);
app.post('/api/reviews', requireBearerToken);
app.patch('/api/reviews/:id', requireBearerToken);
app.delete('/api/reviews/:id', requireBearerToken);

app.use(validateEnvironment);

app.get('/api/health', asyncHandler(async (_req, res) => {
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    res.json({ success: true, db: 'connected' });
  } catch (error) {
    console.error(
      'Database health check failed',
      error instanceof Error ? error.name : 'UnknownError'
    );
    res.status(503).json({ success: false, code: 'DB_UNAVAILABLE' });
  }
}));

app.use('/api/webhooks', webhookRouter);
app.use('/api', apiRateLimit);
app.use(express.json());
app.use('/api/ai', aiRouter);
app.use('/api/admin', adminRouter);
app.use('/api/buyer', buyerRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/products', productsRouter);
app.use('/api/reviews', reviewsRouter);
app.use('/api/seller-applications', sellerApplicationsRouter);
app.use('/api/seller', sellerRouter);
app.use('/api/sellers', sellersRouter);
app.use('/api/cart', createShoppingListRouter('cart'));
app.use('/api/wishlist', createShoppingListRouter('wishlist'));
app.use('/api/checkout', checkoutRouter);
app.use('/api/downloads', downloadsRouter);
app.use('/api/me', meRouter);

app.use(notFound);
app.use(databaseConnection);
app.use(errorHandler);

export default app;
