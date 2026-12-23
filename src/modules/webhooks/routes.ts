import express, { Router } from 'express';
import { postStripeWebhook } from './controller';

const webhookRouter = Router();

webhookRouter.post('/stripe', express.raw({ type: 'application/json' }), postStripeWebhook);

export default webhookRouter;
