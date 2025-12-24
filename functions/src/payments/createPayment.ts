/**
 * Create Payment Order
 * 
 * Creates a payment order in Firestore and returns order details for Toss Payments
 * See PRD Section 5.4
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db } from '../config/firebase';
import { FieldValue } from 'firebase-admin/firestore';

const SUBSCRIPTION_AMOUNTS = {
  monthly: 49900,
  quarterly: 134730,
  annual: 479040,
} as const;

export type SubscriptionTier = keyof typeof SUBSCRIPTION_AMOUNTS;

/**
 * Create payment order for subscription
 * 
 * @param request.data.tier - Subscription tier: 'monthly' | 'quarterly' | 'annual'
 */
export const createPayment = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'User must be authenticated');
  }

  const { tier } = request.data;

  if (!tier || !(tier in SUBSCRIPTION_AMOUNTS)) {
    throw new HttpsError('invalid-argument', 'Invalid subscription tier');
  }

  const parentId = request.auth.uid;

  // Get parent document
  const parentDoc = await db.collection('parents').doc(parentId).get();
  if (!parentDoc.exists) {
    throw new HttpsError('not-found', 'Parent account not found');
  }

  const parent = parentDoc.data()!;
  const amount = SUBSCRIPTION_AMOUNTS[tier as SubscriptionTier];

  // Generate unique order ID
  const orderId = `order_${parentId}_${Date.now()}`;

  // Create order document
  await db.collection('orders').doc(orderId).set({
    parentId,
    tier,
    amount,
    status: 'pending',
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  return {
    orderId,
    amount,
    orderName: `Vocab BrainMap ${tier} subscription`,
    customerName: parent.displayName || 'Customer',
  };
});








