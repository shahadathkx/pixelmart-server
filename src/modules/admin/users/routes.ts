import { Router } from 'express';
import {
  getUserById,
  getUsers,
  patchUserRole
} from './controller';

const adminUsersRouter = Router();

adminUsersRouter.get('/', getUsers);
adminUsersRouter.get('/:id', getUserById);
adminUsersRouter.patch('/:id/role', patchUserRole);

export default adminUsersRouter;
