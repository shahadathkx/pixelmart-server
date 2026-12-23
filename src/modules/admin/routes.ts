import { Router } from 'express';
import { verifyAdmin, verifyToken } from '../../middlewares/auth';
import adminCategoriesRouter from './categories/routes';
import adminProductsRouter from './products/routes';
import adminUsersRouter from './users/routes';

const adminRouter = Router();

adminRouter.use(verifyToken, verifyAdmin);
adminRouter.use('/categories', adminCategoriesRouter);
adminRouter.use('/products', adminProductsRouter);
adminRouter.use('/users', adminUsersRouter);

export default adminRouter;
