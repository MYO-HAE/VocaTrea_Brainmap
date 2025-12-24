/**
 * Logging Utility
 * 
 * Centralized logging system to replace console statements
 * Supports different log levels and optional Sentry integration
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogContext {
  [key: string]: any;
}

class Logger {
  private isDevelopment = process.env.NODE_ENV === 'development';
  private sentryEnabled = typeof window !== 'undefined' && (window as any).Sentry;

  private shouldLog(level: LogLevel): boolean {
    // In production, only log errors and warnings
    if (!this.isDevelopment) {
      return level === 'error' || level === 'warn';
    }
    // In development, log everything
    return true;
  }

  private log(level: LogLevel, message: string, context?: LogContext, error?: Error) {
    if (!this.shouldLog(level)) {
      return;
    }

    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] [${level.toUpperCase()}] ${message}`;

    // Log to console
    switch (level) {
      case 'debug':
        if (this.isDevelopment) {
          console.debug(logMessage, context || '');
        }
        break;
      case 'info':
        if (this.isDevelopment) {
          console.info(logMessage, context || '');
        }
        break;
      case 'warn':
        console.warn(logMessage, context || '');
        break;
      case 'error':
        console.error(logMessage, context || '', error || '');
        break;
    }

    // Send to Sentry for errors
    if (level === 'error' && this.sentryEnabled && error) {
      (window as any).Sentry.captureException(error, {
        contexts: {
          custom: context,
        },
        tags: {
          level,
        },
      });
    } else if (level === 'error' && this.sentryEnabled && !error) {
      // Capture error message even without Error object
      (window as any).Sentry.captureMessage(message, {
        level: 'error',
        contexts: {
          custom: context,
        },
      });
    }
  }

  debug(message: string, context?: LogContext) {
    this.log('debug', message, context);
  }

  info(message: string, context?: LogContext) {
    this.log('info', message, context);
  }

  warn(message: string, context?: LogContext) {
    this.log('warn', message, context);
  }

  error(message: string, error?: Error, context?: LogContext) {
    this.log('error', message, context, error);
  }
}

// Export singleton instance
export const logger = new Logger();

// Export for server-side use (Cloud Functions)
export function createServerLogger() {
  return {
    debug: (message: string, context?: LogContext) => {
      if (process.env.NODE_ENV === 'development') {
        console.debug(`[${new Date().toISOString()}] [DEBUG] ${message}`, context || '');
      }
    },
    info: (message: string, context?: LogContext) => {
      if (process.env.NODE_ENV === 'development') {
        console.info(`[${new Date().toISOString()}] [INFO] ${message}`, context || '');
      }
    },
    warn: (message: string, context?: LogContext) => {
      console.warn(`[${new Date().toISOString()}] [WARN] ${message}`, context || '');
    },
    error: (message: string, error?: Error, context?: LogContext) => {
      console.error(`[${new Date().toISOString()}] [ERROR] ${message}`, context || '', error || '');
    },
  };
}







