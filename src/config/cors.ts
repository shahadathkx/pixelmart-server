import 'dotenv/config';
import cors from 'cors';

const normalizeOrigin = (origin: string) =>
  origin.trim().replace(/\/+$/, '').toLowerCase();

const clientOrigins = (process.env.CLIENT_URL ?? '')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

const allowedOrigins = new Set([
  ...clientOrigins,
  'http://localhost:3000',
  'https://pixelmart-client-ten.vercel.app'
]);

export const corsMiddleware = cors({
  origin: (origin, callback) => {
    callback(null, !origin || allowedOrigins.has(normalizeOrigin(origin)));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  maxAge: 86400,
  optionsSuccessStatus: 204
});
