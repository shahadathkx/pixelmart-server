import { Router } from 'express';
import { deleteAdminReview, getAdminReviews } from './controller';

const adminReviewsRouter = Router();

adminReviewsRouter.get('/', getAdminReviews);
adminReviewsRouter.delete('/:id', deleteAdminReview);

export default adminReviewsRouter;
