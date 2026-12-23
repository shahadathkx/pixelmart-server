import { Router } from 'express';
import {
  getFeaturedProducts,
  getProductById,
  getProducts,
  getRecentProducts,
  getTrendingProducts
} from './controller';

const productsRouter = Router();

productsRouter.get('/', getProducts);
productsRouter.get('/featured', getFeaturedProducts);
productsRouter.get('/trending', getTrendingProducts);
productsRouter.get('/recent', getRecentProducts);
productsRouter.get('/:id', getProductById);

export default productsRouter;
