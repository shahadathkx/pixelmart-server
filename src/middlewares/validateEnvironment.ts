import type { RequestHandler } from 'express';
import { EnvironmentValidationError, getEnv } from '../config/env';

export const validateEnvironment: RequestHandler = (_req, res, next) => {
  try {
    getEnv();
    next();
  } catch (error) {
    if (!(error instanceof EnvironmentValidationError)) {
      next(error);
      return;
    }

    console.error(
      `Environment ${error.kind} variables: ${error.variables.join(', ')}`
    );
    res.status(500).json({
      success: false,
      code: error.kind === 'missing' ? 'ENV_MISSING' : 'ENV_INVALID',
      [error.kind]: error.variables
    });
  }
};
