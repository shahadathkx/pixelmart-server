import { Router } from 'express';
import { verifySeller, verifyToken } from '../../../middlewares/auth';
import { getSellerEarningsHandler, getSellerSales } from './controller';

const sellerSalesRouter = Router();

sellerSalesRouter.use(verifyToken, verifySeller);
sellerSalesRouter.get('/sales', getSellerSales);
sellerSalesRouter.get('/earnings', getSellerEarningsHandler);

export default sellerSalesRouter;
