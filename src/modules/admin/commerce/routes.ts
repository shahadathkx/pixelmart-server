import { Router } from 'express';
import { getAdminOrders, getAdminPayments } from './controller';

const adminCommerceRouter = Router();

adminCommerceRouter.get('/orders', getAdminOrders);
adminCommerceRouter.get('/payments', getAdminPayments);

export default adminCommerceRouter;
