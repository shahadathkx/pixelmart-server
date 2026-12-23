import { Router } from 'express';
import { verifyToken } from '../../../middlewares/auth';
import { getBuyerStatsHandler } from './controller';

const buyerStatsRouter = Router();

buyerStatsRouter.use(verifyToken);
buyerStatsRouter.get('/', getBuyerStatsHandler);

export default buyerStatsRouter;
