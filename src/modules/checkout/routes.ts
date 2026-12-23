import { Router } from 'express';
import { verifyToken } from '../../middlewares/auth';
import { getCheckoutVerification, postCheckout } from './controller';

const checkoutRouter = Router();

checkoutRouter.use(verifyToken);
checkoutRouter.post('/', postCheckout);
checkoutRouter.get('/verify', getCheckoutVerification);

export default checkoutRouter;
