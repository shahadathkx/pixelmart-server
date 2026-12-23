import { Router } from 'express';
import { verifySeller, verifyToken } from '../../middlewares/auth';
import { postUploadUrl } from './controller';

const sellerRouter = Router();

sellerRouter.post('/upload-url', verifyToken, verifySeller, postUploadUrl);

export default sellerRouter;
