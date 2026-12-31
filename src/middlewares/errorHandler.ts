import type { ErrorRequestHandler } from 'express';
import { ApiError } from '../utils/ApiError';

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ApiError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      code: error.code
    });
    return;
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    error.type === 'entity.parse.failed'
  ) {
    res.status(400).json({
      success: false,
      message: 'Request body contains invalid JSON',
      code: 'INVALID_JSON'
    });
    return;
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    error.type === 'entity.too.large'
  ) {
    res.status(413).json({
      success: false,
      message: 'Request body is too large',
      code: 'PAYLOAD_TOO_LARGE'
    });
    return;
  }

  const status =
    typeof error === 'object' && error !== null && 'statusCode' in error
      ? error.statusCode
      : typeof error === 'object' && error !== null && 'status' in error
        ? error.status
        : undefined;
  const statusCode =
    typeof status === 'number' && Number.isInteger(status) && status >= 400 && status <= 599
      ? status
      : 500;
  const name = error instanceof Error ? error.name : 'UnknownError';
  console.error('Unhandled API request error', name);
  res.status(statusCode).json({
    success: false,
    message: statusCode < 500 ? 'Request could not be processed' : 'Internal server error',
    code: statusCode < 500 ? 'REQUEST_ERROR' : 'INTERNAL_SERVER_ERROR'
  });
};
