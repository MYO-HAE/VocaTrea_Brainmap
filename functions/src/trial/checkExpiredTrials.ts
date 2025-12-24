/**
 * Check and Handle Expired Trials
 * 
 * Scheduled function that runs daily to downgrade expired trials to demo mode
 */

import { onSchedule } from 'firebase-functions/v2/scheduler';
import { Timestamp } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { sendTrialExpirationEmail } from '../notifications/email';

/**
 * Scheduled function: Check trial expirations (1am KST)
 * Runs daily to downgrade expired trials
 */
export const checkTrialExpirations = onSchedule(
  {
    schedule: '0 1 * * *', // 1am daily
    timeZone: 'Asia/Seoul',
  },
  async (event) => {
    const now = Timestamp.now();

    // Find expired trials
    const expiredParents = await db.collection('parents')
      .where('subscriptionStatus', '==', 'trial')
      .where('trialEndsAt', '<=', now)
      .get();

    console.log(`Found ${expiredParents.size} expired trials`);

    for (const parentDoc of expiredParents.docs) {
      const parentId = parentDoc.id;

      // Get all children for this parent
      const children = await db.collection('children')
        .where('parentId', '==', parentId)
        .get();

      // Downgrade all children to Demo Mode
      const batch = db.batch();
      
      children.docs.forEach((childDoc) => {
        batch.update(childDoc.ref, {
          accountStatus: 'demo',
          updatedAt: Timestamp.now(),
        });
      });

      // Update parent status
      batch.update(parentDoc.ref, {
        subscriptionStatus: 'trial_expired',
        updatedAt: Timestamp.now(),
      });

      await batch.commit();

      console.log(`Downgraded ${children.size} children for parent ${parentId} to demo mode`);

      // Send re-engagement email
      await sendTrialExpirationEmail(parentId, 0).catch(err => {
        console.error(`Failed to send trial expiration email to parent ${parentId}:`, err);
      });
    }

    console.log('Trial expiration check completed');
  }
);

