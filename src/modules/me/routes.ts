import { Router } from 'express';
import { verifyToken } from '../../middlewares/auth';
import { getMe, patchMe } from './controller';

const meRouter = Router();

meRouter.use(verifyToken);
meRouter.get('/', getMe);
meRouter.patch('/', patchMe);

export default meRouter;
