import { Router } from 'express';
import { verifyAdmin, verifyBuyer, verifyToken } from '../../middlewares/auth';
import {
  getApplications,
  getMyApplications,
  postApplication
} from './controller';

const sellerApplicationsRouter = Router();

sellerApplicationsRouter.post('/', verifyToken, verifyBuyer, postApplication);
sellerApplicationsRouter.get('/mine', verifyToken, getMyApplications);
sellerApplicationsRouter.get('/', verifyToken, verifyAdmin, getApplications);

export default sellerApplicationsRouter;
