/**
 * Request Refund
 * 
 * Handles refund requests according to PRD Section 5.4 refund policy:
 * - 7-day money-back guarantee (full refund)
 * - Annual subscription: prorated refund (minus ₩3,000 processing fee)
 * - Monthly/Quarterly: No partial refunds (use remaining time)
 * See PRD Section 5.4
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db } from '../config/firebase';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import * as moment from 'moment-timezone';

const PROCESSING_FEE = 3000; // ₩3,000
const SUBSCRIPTION_AMOUNTS = {
  monthly: 49900,
  quarterly: 134730,
  annual: 479040,
} as const;

type SubscriptionTier = keyof typeof SUBSCRIPTION_AMOUNTS;

/**
 * Request refund for subscription
 * 
 * @param request.data.reason - Refund reason (optional)
 */
export const requestRefund = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'User must be authenticated');
  }

  const parentId = request.auth.uid;
  const { reason } = request.data || {};

  // Get parent document
  const parentDoc = await db.collection('parents').doc(parentId).get();
  if (!parentDoc.exists) {
    throw new HttpsError('not-found', 'Parent account not found');
  }

  const parent = parentDoc.data()!;

  // Check if subscription exists
  if (!parent.subscriptionStatus || parent.subscriptionStatus === 'trial') {
    throw new HttpsError('failed-precondition', 'No active subscription to refund');
  }

  if (!parent.subscriptionStartedAt || !parent.subscriptionTier) {
    throw new HttpsError('failed-precondition', 'Invalid subscription data');
  }

  const subscriptionStart = parent.subscriptionStartedAt.toDate();
  const daysSinceSubscription = moment().diff(moment(subscriptionStart), 'days');
  const tier = parent.subscriptionTier as SubscriptionTier;

  let refundAmount = 0;
  let eligible = false;
  let refundType: 'full' | 'prorated' | 'none' = 'none';

  // 7-day money-back guarantee
  if (daysSinceSubscription <= 7) {
    refundAmount = SUBSCRIPTION_AMOUNTS[tier];
    eligible = true;
    refundType = 'full';
  } else if (tier === 'annual') {
    // Prorated refund for annual subscription
    const monthsElapsed = moment().diff(moment(subscriptionStart), 'months', true);
    const monthsRemaining = 12 - monthsElapsed;

    if (monthsRemaining > 0) {
      refundAmount = Math.floor((monthsRemaining / 12) * SUBSCRIPTION_AMOUNTS.annual) - PROCESSING_FEE;
      if (refundAmount > 0) {
        eligible = true;
        refundType = 'prorated';
      }
    }
  }

  if (!eligible) {
    throw new HttpsError(
      'failed-precondition',
      'Not eligible for refund. Monthly/quarterly subscriptions can only be refunded within 7 days.'
    );
  }

  // Get payment key for refund
  if (!parent.tossPaymentKey) {
    throw new HttpsError('failed-precondition', 'Payment key not found. Cannot process refund.');
  }

  // Process refund with Toss Payments API
  const tossSecretKey = process.env.TOSS_SECRET_KEY;
  if (!tossSecretKey) {
    throw new HttpsError('internal', 'Payment service not configured');
  }

  try {
    // Cancel payment via Toss API
    const cancelResponse = await fetch(
      `https://api.tosspayments.com/v1/payments/${parent.tossPaymentKey}/cancel`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${tossSecretKey}:`).toString('base64')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cancelReason: reason || 'Customer request',
          cancelAmount: refundAmount,
        }),
      }
    );

    if (!cancelResponse.ok) {
      const errorText = await cancelResponse.text();
      console.error('Toss refund failed:', errorText);
      throw new HttpsError('internal', 'Refund processing failed');
    }

    const cancelData = await cancelResponse.json();

    // Update subscription status
    await parentDoc.ref.update({
      subscriptionStatus: 'cancelled',
      cancelledAt: FieldValue.serverTimestamp(),
      refundAmount,
      refundReason: reason || 'Customer request',
      refundType,
      refundProcessedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    // Downgrade all children to demo mode
    const childrenSnapshot = await db
      .collection('children')
      .where('parentId', '==', parentId)
      .get();

    const batch = db.batch();
    childrenSnapshot.docs.forEach((childDoc) => {
      batch.update(childDoc.ref, {
        accountStatus: 'demo',
        updatedAt: FieldValue.serverTimestamp(),
      });
    });
    await batch.commit();

    // Send confirmation email (Korean)
    const { sendSubscriptionActivatedEmail } = await import('../notifications/email');
    // Note: Using subscription email as template - can be customized later
    await sendSubscriptionActivatedEmail(parentId, 'monthly').catch(err => {
      console.error('Failed to send refund confirmation email:', err);
    });

    return {
      success: true,
      refundAmount,
      refundType,
      message: `₩${refundAmount.toLocaleString()} 환불이 처리되었습니다. 3-5 영업일 내에 입금됩니다.`,
    };
  } catch (error) {
    console.error('Error processing refund:', error);
    throw new HttpsError('internal', 'Refund processing failed');
  }
});

