import { Router } from 'express';
import { verifyAdmin, verifyToken } from '../../middlewares/auth';
import {
  getCategories,
  patchCategory,
  patchCategoryToggle,
  postCategory
} from './controller';

const categoriesRouter = Router();

categoriesRouter.get('/', getCategories);
categoriesRouter.post('/', verifyToken, verifyAdmin, postCategory);
categoriesRouter.patch('/:id/toggle', verifyToken, verifyAdmin, patchCategoryToggle);
categoriesRouter.patch('/:id', verifyToken, verifyAdmin, patchCategory);

export default categoriesRouter;
