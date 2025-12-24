/**
 * Retry Payment
 * 
 * Allows parent to manually retry payment during grace period
 * See PRD Section 5.4
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db } from '../config/firebase';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
// Note: calculateNextBillingDate is not needed for retry - client will create new order

/**
 * Retry payment during grace period
 * 
 * @param request.data.parentId - Parent ID (optional, uses auth.uid if not provided)
 */
export const retryPayment = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'User must be authenticated');
  }

  const parentId = request.data.parentId || request.auth.uid;

  // Get parent document
  const parentDoc = await db.collection('parents').doc(parentId).get();
  if (!parentDoc.exists) {
    throw new HttpsError('not-found', 'Parent account not found');
  }

  const parent = parentDoc.data()!;

  // Verify user owns this account
  if (request.auth.uid !== parentId) {
    throw new HttpsError('permission-denied', 'Not authorized');
  }

  // Check if in grace period
  if (parent.subscriptionStatus !== 'grace_period') {
    throw new HttpsError(
      'failed-precondition',
      'No failed payment to retry. Account is not in grace period.'
    );
  }

  // Check if grace period has expired
  if (parent.gracePeriodEndsAt) {
    const gracePeriodEnd = parent.gracePeriodEndsAt.toMillis();
    if (Date.now() > gracePeriodEnd) {
      throw new HttpsError(
        'failed-precondition',
        'Grace period has expired. Please create a new subscription.'
      );
    }
  }

  // Get the most recent failed order
  const failedOrdersSnapshot = await db
    .collection('orders')
    .where('parentId', '==', parentId)
    .where('status', '==', 'failed')
    .orderBy('createdAt', 'desc')
    .limit(1)
    .get();

  if (failedOrdersSnapshot.empty) {
    throw new HttpsError('not-found', 'No failed payment found');
  }

  const failedOrder = failedOrdersSnapshot.docs[0].data();
  const tier = parent.subscriptionTier || failedOrder.tier;

  if (!tier) {
    throw new HttpsError('failed-precondition', 'No subscription tier found');
  }

  // Create new order for retry
  const orderId = `order_${parentId}_${Date.now()}`;
  const SUBSCRIPTION_AMOUNTS = {
    monthly: 49900,
    quarterly: 134730,
    annual: 479040,
  };

  await db.collection('orders').doc(orderId).set({
    parentId,
    tier,
    amount: SUBSCRIPTION_AMOUNTS[tier as keyof typeof SUBSCRIPTION_AMOUNTS],
    status: 'pending',
    isRetry: true,
    originalOrderId: failedOrdersSnapshot.docs[0].id,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  // Return order details for client to initiate payment
  return {
    orderId,
    amount: SUBSCRIPTION_AMOUNTS[tier as keyof typeof SUBSCRIPTION_AMOUNTS],
    orderName: `Vocab BrainMap ${tier} subscription (retry)`,
    customerName: parent.displayName || 'Customer',
  };
});

