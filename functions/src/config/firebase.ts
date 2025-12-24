/**
 * Firebase Admin Initialization
 * 
 * Initialize Firebase Admin SDK for Cloud Functions
 */

import * as admin from 'firebase-admin';

// Initialize Firebase Admin (singleton pattern)
if (!admin.apps.length) {
  admin.initializeApp();
}

export const db = admin.firestore();
export const auth = admin.auth();
export { admin };









