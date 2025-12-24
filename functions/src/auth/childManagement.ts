/**
 * Child Account Management
 * 
 * Functions for creating child accounts and managing PINs
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { Timestamp } from 'firebase-admin/firestore';
import * as bcrypt from 'bcrypt';
import { db } from '../config/firebase';
const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000; // 1,209,600,000

interface CreateChildRequest {
  username: string;
  displayName: string;
  gradeLevel: number;
  birthDate: string; // YYYY-MM-DD
  pin: string; // 4-digit PIN
}

interface ResetPINRequest {
  childId: string;
  newPin: string;
}

/**
 * Create a new child account
 * Also handles trial start logic (trial starts when first child is created)
 */
export const createChild = onCall(async (request): Promise<{ childId: string; trialStarted: boolean }> => {
  const auth = request.auth;
  if (!auth) {
    throw new HttpsError('unauthenticated', 'User must be authenticated');
  }

  const parentId = auth.uid;
  const { username, displayName, gradeLevel, birthDate, pin } = request.data as CreateChildRequest;

  // Validate input
  if (!username || !displayName || !gradeLevel || !birthDate || !pin) {
    throw new HttpsError('invalid-argument', 'Missing required fields');
  }

  if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
    throw new HttpsError('invalid-argument', 'PIN must be 4 digits');
  }

  if (gradeLevel < 1 || gradeLevel > 6) {
    throw new HttpsError('invalid-argument', 'Grade level must be 1-6');
  }

  // Check if username already exists
  const existingChild = await db.collection('children')
    .where('username', '==', username)
    .limit(1)
    .get();

  if (!existingChild.empty) {
    throw new HttpsError('already-exists', 'Username already taken');
  }

  // Hash PIN (8 rounds for children)
  const pinHash = await bcrypt.hash(pin, 8);

  // Get parent document to check trial status
  const parentDoc = await db.collection('parents').doc(parentId).get();
  if (!parentDoc.exists) {
    throw new HttpsError('not-found', 'Parent not found');
  }

  const parentData = parentDoc.data()!;
  let trialStarted = false;

  // Start trial if this is the first child
  if (!parentData.trialStartedAt) {
    const now = Timestamp.now();
    const trialEndsAt = Timestamp.fromMillis(now.toMillis() + FOURTEEN_DAYS_MS);

    await parentDoc.ref.update({
      trialStartedAt: now,
      trialEndsAt: trialEndsAt,
      subscriptionStatus: 'trial',
      updatedAt: now,
    });

    trialStarted = true;
  }

  // Create child document
  const now = Timestamp.now();
  const todayKST = new Date().toLocaleDateString('en-CA', { 
    timeZone: 'Asia/Seoul' 
  }); // YYYY-MM-DD format

  const childData = {
    schemaVersion: 2,
    parentId,
    username,
    displayName,
    gradeLevel,
    birthDate,
    authMethod: 'pin' as const,
    pinHash,
    pinAttempts: 0,
    pinLockedUntil: null,
    lastFailedAttempt: null,
    currentLevel: 2, // Default to Level 2 (most common)
    totalWordsLearned: 0,
    masteredWords: 0,
    currentStreak: 0,
    longestStreak: 0,
    accountStatus: parentData.subscriptionStatus === 'premium' ? 'premium' : 'trial',
    diagnosticTestCompleted: false,
    skippedDiagnostic: false,
    dailyAIEvaluations: {
      count: 0,
      date: todayKST,
    },
    createdAt: now,
    updatedAt: now,
  };

  const childRef = await db.collection('children').add(childData);
  const childId = childRef.id;

  // Update parent's children summary cache
  const childrenSummary = parentData.childrenSummary || [];
  childrenSummary.push({
    childId,
    name: displayName,
    weeklyWords: 0,
    currentStreak: 0,
    big3ReadinessScore: 0,
    totalWordsLearned: 0,
    lastUpdated: now,
  });

  await parentDoc.ref.update({
    childrenSummary,
    updatedAt: now,
  });

  return { childId, trialStarted };
});

/**
 * Reset child PIN (parent only)
 */
export const resetChildPIN = onCall(async (request): Promise<{ success: boolean }> => {
  const auth = request.auth;
  if (!auth) {
    throw new HttpsError('unauthenticated', 'User must be authenticated');
  }

  const parentId = auth.uid;
  const { childId, newPin } = request.data as ResetPINRequest;

  if (!childId || !newPin || newPin.length !== 4 || !/^\d{4}$/.test(newPin)) {
    throw new HttpsError('invalid-argument', 'Invalid childId or PIN format');
  }

  // Get child document
  const childDoc = await db.collection('children').doc(childId).get();
  
  if (!childDoc.exists) {
    throw new HttpsError('not-found', 'Child not found');
  }

  const childData = childDoc.data()!;

  // Verify parent owns this child
  if (childData.parentId !== parentId) {
    throw new HttpsError('permission-denied', 'Not authorized to reset this PIN');
  }

  // Hash new PIN
  const pinHash = await bcrypt.hash(newPin, 8);

  // Update child document
  await childDoc.ref.update({
    pinHash,
    pinAttempts: 0,
    pinLockedUntil: null,
    lastFailedAttempt: null,
    updatedAt: Timestamp.now(),
  });

  return { success: true };
});

