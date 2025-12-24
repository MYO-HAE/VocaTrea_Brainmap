/**
 * Handle Payment Success
 * 
 * Processes successful payment from Toss Payments webhook
 * Updates parent subscription and upgrades all children to premium
 * See PRD Section 5.4
 */

import { onRequest } from 'firebase-functions/v2/https';
import { db } from '../config/firebase';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { sendSubscriptionActivatedEmail } from '../notifications/email';

const SUBSCRIPTION_DURATIONS = {
  monthly: 30,
  quarterly: 90,
  annual: 365,
} as const;

type SubscriptionTier = keyof typeof SUBSCRIPTION_DURATIONS;

// Export calculateNextBillingDate for use in other modules
export function calculateNextBillingDate(tier: SubscriptionTier): Timestamp {
  const days = SUBSCRIPTION_DURATIONS[tier];
  const now = Date.now();
  const nextBilling = now + days * 24 * 60 * 60 * 1000;
  return Timestamp.fromMillis(nextBilling);
}


/**
 * Handle payment success webhook from Toss Payments
 * 
 * POST /api/payments/success
 * Body: { orderId, paymentKey, amount }
 */
export const handlePaymentSuccess = onRequest(async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).send('Method not allowed');
    return;
  }

  try {
    const { orderId, paymentKey, amount } = req.body;

    if (!orderId || !paymentKey || !amount) {
      res.status(400).send('Missing required fields');
      return;
    }

    // Verify payment with Toss API
    const tossSecretKey = process.env.TOSS_SECRET_KEY;
    if (!tossSecretKey) {
      console.error('TOSS_SECRET_KEY not configured');
      res.status(500).send('Payment verification failed');
      return;
    }

    // Verify payment with Toss API
    const verificationResponse = await fetch(
      `https://api.tosspayments.com/v1/payments/${paymentKey}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Basic ${Buffer.from(`${tossSecretKey}:`).toString('base64')}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!verificationResponse.ok) {
      console.error('Toss payment verification failed:', await verificationResponse.text());
      res.status(400).send('Payment verification failed');
      return;
    }

    const paymentData = await verificationResponse.json();

    // Get order document
    const orderDoc = await db.collection('orders').doc(orderId).get();
    if (!orderDoc.exists) {
      res.status(404).send('Order not found');
      return;
    }

    const order = orderDoc.data()!;
    const parentId = order.parentId;
    const tier = order.tier as SubscriptionTier;

    // Verify amount matches
    if (paymentData.totalAmount !== order.amount) {
      console.error(`Amount mismatch: expected ${order.amount}, got ${paymentData.totalAmount}`);
      res.status(400).send('Amount mismatch');
      return;
    }

    // Update order status
    await orderDoc.ref.update({
      status: 'completed',
      paymentKey,
      completedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    // Update parent subscription
    const now = Timestamp.now();
    await db.collection('parents').doc(parentId).update({
      subscriptionStatus: 'premium',
      subscriptionTier: tier,
      subscriptionStartedAt: now,
      subscriptionExpiresAt: calculateNextBillingDate(tier),
      lastPaymentDate: now,
      nextBillingDate: calculateNextBillingDate(tier),
      tossCustomerId: paymentData.customer?.id || parentId,
      tossPaymentKey: paymentKey,
      gracePeriodEndsAt: null,
      paymentRetryCount: 0,
      updatedAt: FieldValue.serverTimestamp(),
    });

    // Upgrade all children to premium
    const childrenSnapshot = await db
      .collection('children')
      .where('parentId', '==', parentId)
      .get();

    const batch = db.batch();
    childrenSnapshot.docs.forEach((childDoc) => {
      batch.update(childDoc.ref, {
        accountStatus: 'premium',
        updatedAt: FieldValue.serverTimestamp(),
      });
    });
    await batch.commit();

    // Send confirmation email (Korean)
    await sendSubscriptionActivatedEmail(parentId, tier);

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error handling payment success:', error);
    res.status(500).send('Internal server error');
  }
});

