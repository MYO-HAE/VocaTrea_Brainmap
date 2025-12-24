/**
 * Environment Variable Validation
 * 
 * Validates that all required environment variables are set at startup
 */

const requiredEnvVars = [
  'NEXT_PUBLIC_FIREBASE_API_KEY',
  'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
  'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
  'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET',
];

const optionalEnvVars = [
  'ANTHROPIC_API_KEY',
  'SENDGRID_API_KEY',
  'NEXT_PUBLIC_TOSS_CLIENT_KEY',
  'NEXT_PUBLIC_CHANNEL_TALK_PLUGIN_KEY',
  'NEXT_PUBLIC_SENTRY_DSN',
  'NEXT_PUBLIC_APP_URL',
  'FIREBASE_SERVICE_ACCOUNT',
  'ADMIN_EMAILS',
];

/**
 * Validate environment variables
 * Throws error if required variables are missing
 */
export function validateEnvVars(): void {
  if (typeof window !== 'undefined') {
    // Client-side: only validate public variables
    const missing: string[] = [];
    
    requiredEnvVars.forEach(varName => {
      if (!process.env[varName]) {
        missing.push(varName);
      }
    });

    if (missing.length > 0) {
      console.error('Missing required environment variables:', missing);
      // Don't throw in client - just log error
    }
  } else {
    // Server-side: validate all
    const missing: string[] = [];
    
    requiredEnvVars.forEach(varName => {
      if (!process.env[varName]) {
        missing.push(varName);
      }
    });

    if (missing.length > 0) {
      throw new Error(
        `Missing required environment variables: ${missing.join(', ')}\n` +
        'Please check your .env.local file.'
      );
    }

    // Warn about optional but recommended variables
    const missingOptional: string[] = [];
    optionalEnvVars.forEach(varName => {
      if (!process.env[varName]) {
        missingOptional.push(varName);
      }
    });

    if (missingOptional.length > 0) {
      console.warn('Missing optional environment variables (features may not work):', missingOptional);
    }
  }
}

// Run validation on import (server-side only)
if (typeof window === 'undefined') {
  try {
    validateEnvVars();
  } catch (error) {
    console.error('Environment validation failed:', error);
    // In production, you might want to throw here
    // For development, we'll just log the error
    if (process.env.NODE_ENV === 'production') {
      throw error;
    }
  }
}








