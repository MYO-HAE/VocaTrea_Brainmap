/**
 * Handle Payment Failed
 * 
 * Processes failed payment and initiates grace period
 * See PRD Section 5.4
 */

import { onRequest } from 'firebase-functions/v2/https';
import { db } from '../config/firebase';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { sendPaymentFailedEmail } from '../notifications/email';

/**
 * Handle payment failure webhook from Toss Payments
 * 
 * POST /api/payments/failed
 * Body: { orderId, failureCode }
 */
export const handlePaymentFailed = onRequest(async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).send('Method not allowed');
    return;
  }

  try {
    const { orderId, failureCode } = req.body;

    if (!orderId) {
      res.status(400).send('Missing orderId');
      return;
    }

    // Get order document
    const orderDoc = await db.collection('orders').doc(orderId).get();
    if (!orderDoc.exists) {
      res.status(404).send('Order not found');
      return;
    }

    const order = orderDoc.data()!;
    const parentId = order.parentId;

    // Get parent document
    const parentDoc = await db.collection('parents').doc(parentId).get();
    if (!parentDoc.exists) {
      res.status(404).send('Parent not found');
      return;
    }

    // Start 7-day grace period
    const gracePeriodEnd = Timestamp.fromMillis(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // Update order status
    await orderDoc.ref.update({
      status: 'failed',
      failureCode: failureCode || 'unknown',
      failedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    // Update parent subscription status
    await parentDoc.ref.update({
      subscriptionStatus: 'grace_period',
      gracePeriodEndsAt: gracePeriodEnd,
      paymentRetryCount: 0,
      lastPaymentError: failureCode || 'unknown',
      updatedAt: FieldValue.serverTimestamp(),
    });

    // Send Korean email (Day 1 of grace period)
    await sendPaymentFailedEmail(parentId, 1, failureCode);

    // Schedule retry attempts (Days 3, 5, 7)
    // Note: This would typically be done via a scheduled Cloud Function
    // For now, we'll create a document that a scheduled function can process
    await db.collection('paymentRetries').add({
      parentId,
      orderId,
      scheduledFor: Timestamp.fromMillis(Date.now() + 3 * 24 * 60 * 60 * 1000), // Day 3
      attemptNumber: 1,
      status: 'scheduled',
      createdAt: FieldValue.serverTimestamp(),
    });

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error handling payment failure:', error);
    res.status(500).send('Internal server error');
  }
});








