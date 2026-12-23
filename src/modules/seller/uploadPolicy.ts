import { createHash } from 'node:crypto';
import { ApiError } from '../../utils/ApiError';

export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_UPLOAD_EXTENSIONS = [
  'zip',
  'pdf',
  'psd',
  'ai',
  'fig',
  'sketch',
  'xd',
  'svg',
  'png',
  'jpg',
  'jpeg',
  'mp4',
  'mp3',
  'docx',
  'xlsx'
] as const;

const allowedExtensions = new Set<string>(ALLOWED_UPLOAD_EXTENSIONS);

export function getAllowedExtension(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  const extension = dot > 0 ? fileName.slice(dot + 1).toLowerCase() : '';
  if (!extension || !allowedExtensions.has(extension)) {
    throw new ApiError(400, 'File extension is not allowed', 'FILE_TYPE_NOT_ALLOWED');
  }
  return extension;
}

export function getSellerStoragePrefix(sellerId: string): string {
  const sellerKey = createHash('sha256').update(sellerId).digest('hex');
  return `sellers/${sellerKey}/`;
}
