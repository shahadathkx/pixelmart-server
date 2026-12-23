import { Router } from 'express';
import {
  getUserById,
  getUsers,
  patchBlockUser,
  patchUnblockUser,
  patchUserRole
} from './controller';

const adminUsersRouter = Router();

adminUsersRouter.get('/', getUsers);
adminUsersRouter.get('/:id', getUserById);
adminUsersRouter.patch('/:id/role', patchUserRole);
adminUsersRouter.patch('/:id/block', patchBlockUser);
adminUsersRouter.patch('/:id/unblock', patchUnblockUser);

export default adminUsersRouter;
