import { Router } from 'express';
import { getProducts } from './controller';

const productsRouter = Router();

productsRouter.get('/', getProducts);

export default productsRouter;
