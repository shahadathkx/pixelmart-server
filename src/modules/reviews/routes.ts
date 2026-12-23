import { Router } from 'express';
import { verifyToken } from '../../middlewares/auth';
import { deleteOwnReview, patchReview, postReview } from './controller';

const reviewsRouter = Router();

reviewsRouter.post('/', verifyToken, postReview);
reviewsRouter.patch('/:id', verifyToken, patchReview);
reviewsRouter.delete('/:id', verifyToken, deleteOwnReview);

export default reviewsRouter;
