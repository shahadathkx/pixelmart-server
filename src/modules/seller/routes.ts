import { Router } from 'express';
import { verifySeller, verifyToken } from '../../middlewares/auth';
import { postUploadUrl } from './controller';
import sellerReviewsRouter from './reviews/routes';
import sellerProductsRouter from './products/routes';
import sellerStatsRouter from './stats/routes';

const sellerRouter = Router();

sellerRouter.post('/upload-url', verifyToken, verifySeller, postUploadUrl);
sellerRouter.use('/reviews', sellerReviewsRouter);
sellerRouter.use('/stats', sellerStatsRouter);
sellerRouter.use('/products', sellerProductsRouter);

export default sellerRouter;
