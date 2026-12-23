import { Router } from 'express';
import { aiRecommendationRateLimit } from './rateLimit';
import { postRecommendations } from './controller';

const aiRouter = Router();

aiRouter.post('/recommend', aiRecommendationRateLimit, postRecommendations);

export default aiRouter;
