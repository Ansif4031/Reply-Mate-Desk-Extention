const LOG_LEVELS = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
};

const CURRENT_LEVEL = process.env.NODE_ENV === 'production' ? LOG_LEVELS.INFO : LOG_LEVELS.DEBUG;

const formatMessage = (level, message) => {
  const timestamp = new Date().toISOString();
  return `[${timestamp}] [${level}]: ${message}`;
};

export const Logger = {
  debug: (message, ...args) => {
    if (CURRENT_LEVEL <= LOG_LEVELS.DEBUG) {
      console.log(formatMessage('DEBUG', message), ...args);
    }
  },
  info: (message, ...args) => {
    if (CURRENT_LEVEL <= LOG_LEVELS.INFO) {
      console.info(formatMessage('INFO', message), ...args);
    }
  },
  warn: (message, ...args) => {
    if (CURRENT_LEVEL <= LOG_LEVELS.WARN) {
      console.warn(formatMessage('WARN', message), ...args);
    }
  },
  error: (message, ...args) => {
    if (CURRENT_LEVEL <= LOG_LEVELS.ERROR) {
      console.error(formatMessage('ERROR', message), ...args);
    }
  },
};
