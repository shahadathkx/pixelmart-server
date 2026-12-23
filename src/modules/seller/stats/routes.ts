import { Router } from 'express';
import { verifySeller, verifyToken } from '../../../middlewares/auth';
import { getSellerStatsHandler } from './controller';

const sellerStatsRouter = Router();

sellerStatsRouter.use(verifyToken, verifySeller);
sellerStatsRouter.get('/', getSellerStatsHandler);

export default sellerStatsRouter;
