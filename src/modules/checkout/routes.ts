import { Router } from 'express';
import { verifyToken } from '../../middlewares/auth';
import { postCheckout } from './controller';

const checkoutRouter = Router();

checkoutRouter.use(verifyToken);
checkoutRouter.post('/', postCheckout);

export default checkoutRouter;
