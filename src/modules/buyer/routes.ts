import { Router } from 'express';
import buyerOrdersRouter from './orders/routes';

const buyerRouter = Router();

buyerRouter.use('/orders', buyerOrdersRouter);

export default buyerRouter;
