import app from './app';

if (process.env.VERCEL === undefined) {
  const port = Number(process.env.PORT || 3000);
  app.listen(port, () => {
    console.log(`PixelMart API listening on port ${port}`);
  });
}
