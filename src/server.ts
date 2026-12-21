import app from './app';
import { env } from './config/env';

if (process.env.VERCEL === undefined) {
  app.listen(env.PORT, () => {
    console.log(`PixelMart API listening on port ${env.PORT}`);
  });
}
