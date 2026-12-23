import { Router } from 'express';
import { verifyAdmin, verifyBuyer, verifyToken } from '../../middlewares/auth';
import {
  getApplications,
  getMyApplications,
  patchApproveApplication,
  patchRejectApplication,
  postApplication
} from './controller';

const sellerApplicationsRouter = Router();

sellerApplicationsRouter.post('/', verifyToken, verifyBuyer, postApplication);
sellerApplicationsRouter.get('/mine', verifyToken, getMyApplications);
sellerApplicationsRouter.get('/', verifyToken, verifyAdmin, getApplications);
sellerApplicationsRouter.patch('/:id/approve', verifyToken, verifyAdmin, patchApproveApplication);
sellerApplicationsRouter.patch('/:id/reject', verifyToken, verifyAdmin, patchRejectApplication);

export default sellerApplicationsRouter;
