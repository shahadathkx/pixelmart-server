import { Router } from 'express';
import { verifyToken } from '../../middlewares/auth';
import { getProductDownload } from './controller';

const downloadsRouter = Router();

downloadsRouter.use(verifyToken);
downloadsRouter.get('/:orderId/:productId', getProductDownload);

export default downloadsRouter;
