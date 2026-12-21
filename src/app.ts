import express from 'express';
import { corsMiddleware } from './config/cors';
import { getDb } from './config/database';

const app = express();

app.use(corsMiddleware);
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    res.json({
      success: true,
      data: { status: 'ok', database: 'connected' },
      message: 'API and database are healthy'
    });
  } catch (error) {
    console.error('Database health check failed', error);
    res.status(503).json({
      success: false,
      message: 'Database connectivity check failed',
      code: 'DATABASE_UNAVAILABLE'
    });
  }
});

export default app;
