/**
 * Reset Daily AI Evaluation Counters
 * 
 * Scheduled function that runs at midnight KST to reset all children's
 * daily AI evaluation counters. Ensures trial users get fresh 5/day limit.
 * 
 * PRD Reference: Section 5.3, Lines 2072-2093
 */

import { onSchedule } from 'firebase-functions/v2/scheduler';
import { db } from '../config/firebase';
import { Timestamp } from 'firebase-admin/firestore';
import * as moment from 'moment-timezone';

/**
 * Scheduled function: Reset Daily AI Counters (Midnight KST)
 */
export const resetDailyAICounters = onSchedule(
  {
    schedule: '0 0 * * *', // Midnight KST
    timeZone: 'Asia/Seoul',
  },
  async (event) => {
    const todayKST = moment().tz('Asia/Seoul').format('YYYY-MM-DD');

    console.log(`Resetting AI counters for all trial children: → ${todayKST}`);

    // Reset all trial children (only trial users have daily limits)
    // This is more reliable than date-based query and doesn't require an index
    const children = await db.collection('children')
      .where('accountStatus', '==', 'trial')
      .get();

    console.log(`Found ${children.size} trial children to process`);

    // Batch update for efficiency
    let count = 0;
    const BATCH_SIZE = 500; // Firestore batch limit
    let batch = db.batch();
    let batchCount = 0;

    for (const doc of children.docs) {
      const child = doc.data();
      const currentDate = child.dailyAIEvaluations?.date;

      // Only reset if date is not today (avoid unnecessary writes)
      // Also initialize field if it doesn't exist
      if (currentDate !== todayKST) {
        batch.update(doc.ref, {
          'dailyAIEvaluations.count': 0,
          'dailyAIEvaluations.date': todayKST,
          updatedAt: Timestamp.now(),
        });
        count++;
        batchCount++;

        // Commit batch if we hit the limit
        if (batchCount >= BATCH_SIZE) {
          await batch.commit();
          batch = db.batch();
          batchCount = 0;
        }
      }
    }

    // Commit remaining updates
    if (batchCount > 0) {
      await batch.commit();
    }

    if (count > 0) {
      console.log(`Reset AI counters for ${count} children`);
    } else {
      console.log('No children needed counter reset (all already have today\'s date)');
    }

    return { resetCount: count };
  }
);


