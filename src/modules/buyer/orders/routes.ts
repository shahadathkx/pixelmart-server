import { Router } from 'express';
import { verifyToken } from '../../../middlewares/auth';
import { getBuyerOrderById, getBuyerOrders } from './controller';

const buyerOrdersRouter = Router();

buyerOrdersRouter.use(verifyToken);
buyerOrdersRouter.get('/', getBuyerOrders);
buyerOrdersRouter.get('/:id', getBuyerOrderById);

export default buyerOrdersRouter;
