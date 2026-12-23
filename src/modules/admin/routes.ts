import { Router } from 'express';
import { verifyAdmin, verifyToken } from '../../middlewares/auth';
import adminUsersRouter from './users/routes';

const adminRouter = Router();

adminRouter.use(verifyToken, verifyAdmin);
adminRouter.use('/users', adminUsersRouter);

export default adminRouter;
