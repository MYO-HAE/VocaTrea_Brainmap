/**
 * Firebase Admin for Server-Side (API Routes)
 * 
 * Initialize Firebase Admin SDK for Next.js API routes
 */

import { initializeApp, getApps, cert, App } from 'firebase-admin/app';
import { getAuth, Auth } from 'firebase-admin/auth';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { createServerLogger } from '@/lib/utils/logger';

const logger = createServerLogger();

let adminApp: App | undefined;
let adminAuth: Auth | undefined;
let adminDb: Firestore | undefined;

// Initialize Firebase Admin (singleton pattern)
if (!getApps().length) {
  try {
    // Try to initialize with service account from environment
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      try {
        const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
        adminApp = initializeApp({
          credential: cert(serviceAccount),
        });
      } catch (parseError) {
        logger.error('Failed to parse FIREBASE_SERVICE_ACCOUNT JSON', parseError instanceof Error ? parseError : undefined);
        throw new Error('Invalid FIREBASE_SERVICE_ACCOUNT JSON format');
      }
    } else if (process.env.FIREBASE_PROJECT_ID) {
      // For emulator or default credentials (GCP)
      adminApp = initializeApp({
        projectId: process.env.FIREBASE_PROJECT_ID,
      });
    } else {
      // Fallback: try default initialization (works with GCP default credentials)
      adminApp = initializeApp();
    }

    adminAuth = getAuth(adminApp);
    adminDb = getFirestore(adminApp);
  } catch (error) {
    logger.error('Failed to initialize Firebase Admin', error instanceof Error ? error : undefined);
    // Will throw error when trying to use adminAuth or adminDb
  }
} else {
  adminApp = getApps()[0];
  adminAuth = getAuth(adminApp);
  adminDb = getFirestore(adminApp);
}

export { adminApp, adminAuth, adminDb };

// Helper function to ensure Firebase Admin is initialized
export function initializeAdminApp(): App {
  if (!adminApp) {
    throw new Error('Firebase Admin failed to initialize. Please check your environment variables and service account configuration.');
  }
  return adminApp;
}

// Helper function to get Cloud Functions URL
export function getCloudFunctionUrl(functionName: string): string {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID;
  const region = process.env.FIREBASE_FUNCTIONS_REGION || 'us-central1';
  const emulatorHost = process.env.FIREBASE_EMULATOR_HOST;
  
  if (emulatorHost) {
    // Development: use emulator
    return `http://${emulatorHost}/brainmap-vocab/${region}/${functionName}`;
  }
  
  // Production: use actual Cloud Functions URL
  return `https://${region}-${projectId}.cloudfunctions.net/${functionName}`;
}
