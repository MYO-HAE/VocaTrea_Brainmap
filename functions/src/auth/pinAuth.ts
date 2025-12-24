/**
 * Child PIN Authentication
 * 
 * Handles PIN verification with lockout logic and audit logging
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { Timestamp } from 'firebase-admin/firestore';
import * as bcrypt from 'bcrypt';
import { db } from '../config/firebase';
import { sendPINWarningEmail } from '../notifications/email';

interface PINAttemptRequest {
  childId: string;
  pin: string;
}

interface PINAttemptResponse {
  success: boolean;
  attemptsRemaining?: number;
  lockedUntil?: Timestamp;
  message?: string;
}

/**
 * Verify child PIN with lockout logic
 */
export const handlePINAttempt = onCall(async (request): Promise<PINAttemptResponse> => {
  const { childId, pin } = request.data as PINAttemptRequest;

  if (!childId || !pin || pin.length !== 4 || !/^\d{4}$/.test(pin)) {
    throw new HttpsError('invalid-argument', 'Invalid childId or PIN format');
  }

  // Get child document
  const childDoc = await db.collection('children').doc(childId).get();
  
  if (!childDoc.exists) {
    throw new HttpsError('not-found', 'Child not found');
  }

  const childData = childDoc.data()!;
  const now = Timestamp.now();

  // Check if currently locked out
  if (childData.pinLockedUntil) {
    const lockedUntil = childData.pinLockedUntil as Timestamp;
    if (now.toMillis() < lockedUntil.toMillis()) {
      const remainingMs = lockedUntil.toMillis() - now.toMillis();
      const remainingMinutes = Math.ceil(remainingMs / (60 * 1000));
      throw new HttpsError(
        'resource-exhausted',
        `Account locked. Try again in ${remainingMinutes} minutes.`
      );
    }

    // Auto-reset if lockout expired
    await childDoc.ref.update({
      pinAttempts: 0,
      pinLockedUntil: null,
      lastFailedAttempt: null,
    });
    childData.pinAttempts = 0;
  }

  // Verify PIN
  const pinHash = childData.pinHash;
  if (!pinHash) {
    throw new HttpsError('failed-precondition', 'PIN not set for this child');
  }

  const valid = await bcrypt.compare(pin, pinHash);

  if (valid) {
    // Success: Reset counter and update last login
    await childDoc.ref.update({
      pinAttempts: 0,
      lastFailedAttempt: null,
      lastLogin: now,
      updatedAt: now,
    });

    return { success: true };
  }

  // Failed attempt
  const newAttempts = (childData.pinAttempts || 0) + 1;

  // Log to audit subcollection
  const attemptData = {
    timestamp: now,
    success: false,
    ipAddress: request.rawRequest.ip || 'unknown',
    userAgent: request.rawRequest.headers['user-agent'] || 'unknown',
    attemptNumber: newAttempts,
    triggeredWarning: newAttempts === 3,
    triggeredLockout: newAttempts === 5 || newAttempts === 8 || newAttempts === 10,
  };

  await db.collection('children').doc(childId)
    .collection('pinAttempts').add(attemptData);

  // Update main document with escalating lockouts
  const updateData: any = {
    pinAttempts: newAttempts,
    lastFailedAttempt: now,
    updatedAt: now,
  };

  if (newAttempts === 3) {
    // Warning email to parent
    await sendPINWarningEmail(childData.parentId, childData.displayName, 3, 'warning').catch(err => {
      console.error('Failed to send PIN warning email:', err);
    });
  } else if (newAttempts === 5) {
    // 15-minute lockout
    updateData.pinLockedUntil = Timestamp.fromMillis(Date.now() + 15 * 60 * 1000);
    await sendPINWarningEmail(childData.parentId, childData.displayName, 5, '15min').catch(err => {
      console.error('Failed to send PIN lockout email:', err);
    });
  } else if (newAttempts === 8) {
    // 1-hour lockout
    updateData.pinLockedUntil = Timestamp.fromMillis(Date.now() + 60 * 60 * 1000);
    await sendPINWarningEmail(childData.parentId, childData.displayName, 8, '1hour').catch(err => {
      console.error('Failed to send PIN lockout email:', err);
    });
  } else if (newAttempts === 10) {
    // 24-hour lockout - parent must reset
    updateData.pinLockedUntil = Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000);
    await sendPINWarningEmail(childData.parentId, childData.displayName, 10, '24hour').catch(err => {
      console.error('Failed to send PIN lockout email:', err);
    });
  }

  await childDoc.ref.update(updateData);

  return {
    success: false,
    attemptsRemaining: Math.max(0, 5 - newAttempts),
    lockedUntil: updateData.pinLockedUntil,
    message: newAttempts >= 3 ? 'Too many failed attempts. Account may be locked.' : 'Incorrect PIN',
  };
});

