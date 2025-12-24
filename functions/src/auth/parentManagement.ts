/**
 * Parent Account Management
 * 
 * Functions for creating parent accounts
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { Timestamp } from 'firebase-admin/firestore';
import * as bcrypt from 'bcrypt';
import { db, auth } from '../config/firebase';

interface CreateParentRequest {
  email: string;
  password: string;
  displayName: string;
  phoneNumber?: string;
}

/**
 * Create a new parent account
 * Creates Firebase Auth user and Firestore parent document
 */
export const createParentAccount = onCall(async (request): Promise<{ parentId: string; email: string }> => {
  const { email, password, displayName, phoneNumber } = request.data as CreateParentRequest;

  // Validate input
  if (!email || !password || !displayName) {
    throw new HttpsError('invalid-argument', 'Missing required fields: email, password, displayName');
  }

  if (password.length < 8) {
    throw new HttpsError('invalid-argument', 'Password must be at least 8 characters');
  }

  // Check if email already exists
  try {
    await auth.getUserByEmail(email);
    throw new HttpsError('already-exists', 'Email already registered');
  } catch (error: any) {
    if (error.code === 'auth/user-not-found') {
      // Good, email is available
    } else if (error.code === 'auth/email-already-exists' || error.code === 'already-exists') {
      throw new HttpsError('already-exists', 'Email already registered');
    } else {
      throw error;
    }
  }

  // Create Firebase Auth user
  let userRecord;
  try {
    userRecord = await auth.createUser({
      email,
      password,
      displayName,
      emailVerified: false,
    });
  } catch (error: any) {
    if (error.code === 'auth/email-already-exists') {
      throw new HttpsError('already-exists', 'Email already registered');
    }
    throw new HttpsError('internal', `Failed to create user: ${error.message}`);
  }

  const parentId = userRecord.uid;
  const now = Timestamp.now();

  // Hash password for Firestore (backup, though Firebase Auth handles auth)
  const passwordHash = await bcrypt.hash(password, 12);

  // Create parent document in Firestore
  const parentData = {
    schemaVersion: 2,
    email,
    passwordHash, // Stored for backup/recovery, but Firebase Auth is primary
    displayName,
    phoneNumber: phoneNumber || null,
    subscriptionStatus: 'trial' as const,
    trialStartedAt: null, // Will be set when first child is created
    trialEndsAt: null,
    accountCreatedAt: now,
    maxChildren: 5,
    currentChildCount: 0,
    language: 'ko',
    childrenSummary: [],
    emailStatus: 'active' as const,
    notificationPreferences: {
      lowEngagement: true,
      testResults: true,
      weeklyReport: true,
    },
    createdAt: now,
    updatedAt: now,
  };

  await db.collection('parents').doc(parentId).set(parentData);

  return {
    parentId,
    email,
  };
});








