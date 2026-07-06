import { Logger } from './logger.js';

export const ErrorHandler = {
  handle: (error, contextMessage = 'An unexpected error occurred') => {
    const message = error instanceof Error ? error.message : String(error);
    const stack = error instanceof Error ? error.stack : '';

    Logger.error(`${contextMessage}: ${message}`, { stack, error });

    return {
      success: false,
      message: `${contextMessage}. Please try again.`,
      originalError: error,
    };
  },
};
