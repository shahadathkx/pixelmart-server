import { Router } from 'express';
import buyerOrdersRouter from './orders/routes';
import buyerStatsRouter from './stats/routes';

const buyerRouter = Router();

buyerRouter.use('/orders', buyerOrdersRouter);
buyerRouter.use('/stats', buyerStatsRouter);

export default buyerRouter;
