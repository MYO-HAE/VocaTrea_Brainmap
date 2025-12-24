/**
 * Grace Period Management
 * 
 * Scheduled function to handle grace period expiration and retry attempts
 * See PRD Section 5.4
 */

import { onSchedule } from 'firebase-functions/v2/scheduler';
import { db } from '../config/firebase';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { sendPaymentFailedEmail } from '../notifications/email';

/**
 * Check grace period expiration and send reminders
 * Runs daily at 9am KST
 */
export const checkGracePeriodExpirations = onSchedule(
  {
    schedule: '0 9 * * *', // 9am KST daily
    timeZone: 'Asia/Seoul',
  },
  async (event) => {
    const now = Timestamp.now();
    const nowMillis = now.toMillis();

    // Find parents in grace period
    const gracePeriodParents = await db
      .collection('parents')
      .where('subscriptionStatus', '==', 'grace_period')
      .get();

    for (const parentDoc of gracePeriodParents.docs) {
      const parent = parentDoc.data();
      const gracePeriodEnd = parent.gracePeriodEndsAt?.toMillis();

      if (!gracePeriodEnd) {
        continue;
      }

      const daysRemaining = Math.ceil((gracePeriodEnd - nowMillis) / (24 * 60 * 60 * 1000));

      // Send reminders on days 3, 5, and 7
      if (daysRemaining === 5 || daysRemaining === 3 || daysRemaining === 1) {
        await sendPaymentFailedEmail(parentDoc.id, 7 - daysRemaining + 1);
      }

      // If grace period expired, downgrade to demo
      if (nowMillis >= gracePeriodEnd) {
        // Downgrade all children to demo mode
        const childrenSnapshot = await db
          .collection('children')
          .where('parentId', '==', parentDoc.id)
          .get();

        const batch = db.batch();
        childrenSnapshot.docs.forEach((childDoc) => {
          batch.update(childDoc.ref, {
            accountStatus: 'demo',
            updatedAt: FieldValue.serverTimestamp(),
          });
        });

        // Update parent status
        batch.update(parentDoc.ref, {
          subscriptionStatus: 'cancelled',
          gracePeriodEndsAt: null,
          updatedAt: FieldValue.serverTimestamp(),
        });

        await batch.commit();
      }
    }
  }
);








