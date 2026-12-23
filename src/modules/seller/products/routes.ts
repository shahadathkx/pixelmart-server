import { Router } from 'express';
import { verifySeller, verifyToken } from '../../../middlewares/auth';
import {
  deleteSellerProduct,
  getSellerProductById,
  getSellerProducts,
  patchSellerProduct,
  postSellerProduct
} from './controller';

const sellerProductsRouter = Router();

sellerProductsRouter.use(verifyToken, verifySeller);
sellerProductsRouter.post('/', postSellerProduct);
sellerProductsRouter.get('/', getSellerProducts);
sellerProductsRouter.get('/:id', getSellerProductById);
sellerProductsRouter.patch('/:id', patchSellerProduct);
sellerProductsRouter.delete('/:id', deleteSellerProduct);

export default sellerProductsRouter;
