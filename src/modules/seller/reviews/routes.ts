import { Router } from 'express';
import { verifySeller, verifyToken } from '../../../middlewares/auth';
import { getSellerReviews } from './controller';

const sellerReviewsRouter = Router();

sellerReviewsRouter.use(verifyToken, verifySeller);
sellerReviewsRouter.get('/', getSellerReviews);

export default sellerReviewsRouter;
