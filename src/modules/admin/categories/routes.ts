import { Router } from 'express';
import {
  deleteAdminCategory,
  getAdminCategories,
  getAdminCategoryById,
  patchCategory,
  patchCategoryToggle,
  postCategory
} from '../../categories/controller';

const adminCategoriesRouter = Router();

adminCategoriesRouter.get('/', getAdminCategories);
adminCategoriesRouter.get('/:id', getAdminCategoryById);
adminCategoriesRouter.post('/', postCategory);
adminCategoriesRouter.patch('/:id/toggle', patchCategoryToggle);
adminCategoriesRouter.patch('/:id', patchCategory);
adminCategoriesRouter.delete('/:id', deleteAdminCategory);

export default adminCategoriesRouter;
