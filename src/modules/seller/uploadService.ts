import { randomUUID } from 'node:crypto';
import { env } from '../../config/env';
import { getSupabaseClient } from '../../config/supabase';
import { ApiError } from '../../utils/ApiError';
import {
  getAllowedExtension,
  getSellerStoragePrefix,
  MAX_UPLOAD_SIZE_BYTES
} from './uploadPolicy';
import type { UploadUrlRequest } from './uploadValidation';

export async function createSellerUploadUrl(
  sellerId: string,
  input: UploadUrlRequest
): Promise<{ path: string; fileKey: string; signedUrl: string; token: string }> {
  if (input.fileSize > MAX_UPLOAD_SIZE_BYTES) {
    throw new ApiError(413, 'File exceeds the 10 MB upload limit', 'FILE_TOO_LARGE');
  }

  const extension = getAllowedExtension(input.fileName);
  const client = getSupabaseClient();
  const { data: bucket, error: bucketError } = await client.storage.getBucket(env.SUPABASE_BUCKET);
  if (bucketError) {
    console.error('Could not verify the Supabase upload bucket', bucketError);
    throw new ApiError(502, 'Storage bucket could not be verified', 'STORAGE_BUCKET_ERROR');
  }
  if (bucket.public) {
    throw new ApiError(500, 'Seller uploads require a private storage bucket', 'STORAGE_BUCKET_NOT_PRIVATE');
  }
  if (
    typeof bucket.file_size_limit !== 'number' ||
    bucket.file_size_limit > MAX_UPLOAD_SIZE_BYTES
  ) {
    throw new ApiError(
      503,
      'Supabase bucket must enforce a maximum file size of 10 MB',
      'STORAGE_BUCKET_LIMIT_REQUIRED'
    );
  }
  if (input.fileSize > bucket.file_size_limit) {
    throw new ApiError(413, 'File exceeds the Supabase bucket upload limit', 'FILE_TOO_LARGE');
  }

  const path = `${getSellerStoragePrefix(sellerId)}products/${randomUUID()}.${extension}`;
  const { data, error } = await client.storage
    .from(env.SUPABASE_BUCKET)
    .createSignedUploadUrl(path, { upsert: false });

  if (error) {
    console.error('Could not create a Supabase signed upload URL', error);
    throw new ApiError(502, 'Upload URL could not be created', 'UPLOAD_URL_ERROR');
  }

  return { path: data.path, fileKey: data.path, signedUrl: data.signedUrl, token: data.token };
}
