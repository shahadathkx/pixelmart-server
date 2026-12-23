import { Router } from 'express';
import { getAdminStatsHandler } from './controller';

const adminStatsRouter = Router();

adminStatsRouter.get('/', getAdminStatsHandler);

export default adminStatsRouter;
