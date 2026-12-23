import { Router } from 'express';
import { verifySeller, verifyToken } from '../../middlewares/auth';
import { postUploadUrl } from './controller';
import sellerProductsRouter from './products/routes';

const sellerRouter = Router();

sellerRouter.post('/upload-url', verifyToken, verifySeller, postUploadUrl);
sellerRouter.use('/products', sellerProductsRouter);

export default sellerRouter;
