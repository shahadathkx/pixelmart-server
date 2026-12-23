import { Router } from 'express';
import { verifyAdmin, verifyToken } from '../../middlewares/auth';
import adminCategoriesRouter from './categories/routes';
import adminCommerceRouter from './commerce/routes';
import adminProductsRouter from './products/routes';
import adminReviewsRouter from './reviews/routes';
import adminStatsRouter from './stats/routes';
import adminUsersRouter from './users/routes';

const adminRouter = Router();

adminRouter.use(verifyToken, verifyAdmin);
adminRouter.use('/categories', adminCategoriesRouter);
adminRouter.use(adminCommerceRouter);
adminRouter.use('/products', adminProductsRouter);
adminRouter.use('/reviews', adminReviewsRouter);
adminRouter.use('/stats', adminStatsRouter);
adminRouter.use('/users', adminUsersRouter);

export default adminRouter;
