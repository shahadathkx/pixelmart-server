import { Router } from 'express';
import { getFeaturedSellers, getSellerProfile } from './controller';

const sellersRouter = Router();

sellersRouter.get('/featured', getFeaturedSellers);
sellersRouter.get('/:id', getSellerProfile);

export default sellersRouter;
