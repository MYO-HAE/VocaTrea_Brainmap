/**
 * Low Engagement Detection
 * 
 * Scheduled function to detect children with low engagement (<3 logins in past 7 days)
 * Sends Korean re-engagement emails to parents
 * Phase 9: Retention Logic
 */

import { onSchedule } from 'firebase-functions/v2/scheduler';
import { Timestamp } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import { sendLowEngagementEmail } from '../notifications/email';

/**
 * Scheduled function: Detect low engagement (8am KST daily)
 * Finds children with <3 logins in past 7 days and sends re-engagement emails
 */
export const detectLowEngagement = onSchedule(
  {
    schedule: '0 8 * * *', // 8am KST daily
    timeZone: 'Asia/Seoul',
  },
  async (event) => {
    console.log('Starting low engagement detection...');

    const sevenDaysAgo = Timestamp.fromDate(
      new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    );

    // Find premium children who haven't logged in for 7+ days
    const inactiveChildren = await db
      .collection('children')
      .where('lastLogin', '<', sevenDaysAgo)
      .where('accountStatus', '==', 'premium')
      .get();

    console.log(`Found ${inactiveChildren.size} inactive premium children`);

    let emailsSent = 0;
    let emailsSkipped = 0;

    for (const childDoc of inactiveChildren.docs) {
      const childData = childDoc.data();
      const childId = childDoc.id;
      const parentId = childData.parentId;

      if (!parentId) {
        console.warn(`Child ${childId} has no parentId, skipping`);
        continue;
      }

      // Get parent document to check notification preferences
      const parentDoc = await db.collection('parents').doc(parentId).get();
      if (!parentDoc.exists) {
        console.warn(`Parent ${parentId} not found for child ${childId}`);
        continue;
      }

      const parentData = parentDoc.data()!;

      // Check if parent has low engagement notifications enabled
      if (parentData.notificationPreferences?.lowEngagement === false) {
        console.log(`Low engagement notifications disabled for parent ${parentId}`);
        emailsSkipped++;
        continue;
      }

      // Check if email is bounced
      if (parentData.emailStatus === 'bounced' || parentData.emailStatus === 'complained') {
        console.log(`Skipping email to ${parentData.email} - status: ${parentData.emailStatus}`);
        emailsSkipped++;
        continue;
      }

      // Calculate days inactive
      const lastLogin = childData.lastLogin?.toMillis() || 0;
      const daysInactive = Math.floor((Date.now() - lastLogin) / (24 * 60 * 60 * 1000));

      // Only send if inactive for 7+ days (to avoid duplicate emails)
      if (daysInactive >= 7) {
        try {
          await sendLowEngagementEmail(parentId, childId, daysInactive);
          emailsSent++;

          // Track that we sent this notification (prevent duplicate sends)
          await childDoc.ref.update({
            lastLowEngagementEmailSent: Timestamp.now(),
            updatedAt: Timestamp.now(),
          });

          console.log(`Sent low engagement email for child ${childId} (${daysInactive} days inactive)`);
        } catch (error) {
          console.error(`Failed to send low engagement email for child ${childId}:`, error);
        }
      }
    }

    console.log(`Low engagement detection completed: ${emailsSent} emails sent, ${emailsSkipped} skipped`);
  }
);








