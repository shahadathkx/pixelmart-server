import { Router } from 'express';
import {
  deleteAdminProduct,
  getAdminProductById,
  getAdminProducts,
  patchApproveProduct,
  patchArchiveProduct,
  patchRejectProduct
} from './controller';

const adminProductsRouter = Router();

adminProductsRouter.get('/', getAdminProducts);
adminProductsRouter.get('/:id', getAdminProductById);
adminProductsRouter.patch('/:id/approve', patchApproveProduct);
adminProductsRouter.patch('/:id/reject', patchRejectProduct);
adminProductsRouter.patch('/:id/archive', patchArchiveProduct);
adminProductsRouter.delete('/:id', deleteAdminProduct);

export default adminProductsRouter;
