/**
 * Feature Flags Management
 * 
 * Uses Firebase Remote Config for feature toggles
 * See PRD Section 5.6
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db } from '../config/firebase';
import { FieldValue } from 'firebase-admin/firestore';

/**
 * Feature flag names
 */
export const FEATURE_FLAGS = {
  AI_EVALUATION_ENABLED: 'ai_evaluation_enabled',
  MONTHLY_TEST_ENABLED: 'monthly_test_enabled',
  LEADERBOARDS_ENABLED: 'leaderboards_enabled',
  SENTENCE_BUILDER_ENABLED: 'sentence_builder_enabled',
} as const;

/**
 * Default feature flag values
 */
const DEFAULT_FLAGS = {
  [FEATURE_FLAGS.AI_EVALUATION_ENABLED]: true,
  [FEATURE_FLAGS.MONTHLY_TEST_ENABLED]: true,
  [FEATURE_FLAGS.LEADERBOARDS_ENABLED]: true,
  [FEATURE_FLAGS.SENTENCE_BUILDER_ENABLED]: true,
};

/**
 * Check if a feature is enabled
 * 
 * In production, this would fetch from Firebase Remote Config
 * For now, we use Firestore as a fallback
 */
export async function isFeatureEnabled(flagName: string): Promise<boolean> {
  try {
    // Try to get from Firestore feature flags collection
    const flagDoc = await db.collection('featureFlags').doc(flagName).get();

    if (flagDoc.exists) {
      const flag = flagDoc.data()!;
      return flag.enabled === true;
    }

    // Return default value
    return DEFAULT_FLAGS[flagName as keyof typeof DEFAULT_FLAGS] ?? false;
  } catch (error) {
    console.error(`Error checking feature flag ${flagName}:`, error);
    // Fail safe: return default value
    return DEFAULT_FLAGS[flagName as keyof typeof DEFAULT_FLAGS] ?? false;
  }
}

/**
 * Update feature flag (Admin only)
 * 
 * @param request.data.flagName - Feature flag name
 * @param request.data.value - Boolean value
 * @param request.data.reason - Reason for change
 */
export const updateFeatureFlag = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'User must be authenticated');
  }

  // Check if user is admin (in production, verify via custom claims)
  // For now, we'll check a simple admin collection
  const userDoc = await db.collection('admins').doc(request.auth.uid).get();
  if (!userDoc.exists) {
    throw new HttpsError('permission-denied', 'Admin access required');
  }

  const { flagName, value, reason } = request.data;

  if (!flagName || typeof value !== 'boolean') {
    throw new HttpsError('invalid-argument', 'Invalid flag name or value');
  }

  // Validate flag name
  if (!Object.values(FEATURE_FLAGS).includes(flagName)) {
    throw new HttpsError('invalid-argument', 'Invalid feature flag name');
  }

  // Update Firestore
  await db.collection('featureFlags').doc(flagName).set(
    {
      enabled: value,
      updatedBy: request.auth.uid,
      updatedAt: FieldValue.serverTimestamp(),
      reason: reason || 'No reason provided',
    },
    { merge: true }
  );

  // Log change
  await db.collection('featureFlagChanges').add({
    flagName,
    newValue: value,
    changedBy: request.auth.uid,
    reason: reason || 'No reason provided',
    timestamp: FieldValue.serverTimestamp(),
  });

  return { success: true, flagName, value };
});

/**
 * Get all feature flags
 */
export const getFeatureFlags = onCall(async (request) => {
  const flagsSnapshot = await db.collection('featureFlags').get();
  const flags: Record<string, boolean> = {};

  flagsSnapshot.docs.forEach((doc) => {
    flags[doc.id] = doc.data().enabled === true;
  });

  // Merge with defaults for flags not in Firestore
  Object.entries(DEFAULT_FLAGS).forEach(([key, value]) => {
    if (!(key in flags)) {
      flags[key] = value;
    }
  });

  return flags;
});








