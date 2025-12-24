/**
 * Update Parent Dashboard Cache
 * 
 * Scheduled function that runs at 2am KST to recalculate all parent
 * dashboard caches from source data. Ensures consistency even if
 * real-time updates fail.
 * 
 * PRD Reference: Section 5.3, Lines 2156-2186
 */

import { onSchedule } from 'firebase-functions/v2/scheduler';
import { db } from '../config/firebase';
import { Timestamp } from 'firebase-admin/firestore';
import * as moment from 'moment-timezone';

/**
 * Calculate child statistics from source data
 */
async function calculateChildStats(childId: string): Promise<{
  weeklyWords: number;
  currentStreak: number;
  big3ReadinessScore: number;
  lastTestScore?: number;
  totalWordsLearned: number;
}> {
  const childDoc = await db.collection('children').doc(childId).get();
  if (!childDoc.exists) {
    throw new Error(`Child ${childId} not found`);
  }

  const child = childDoc.data()!;

  // Calculate weekly words (last 7 days)
  const sevenDaysAgo = Timestamp.fromMillis(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const learnedWordsRef = db.collection('children').doc(childId).collection('learnedWords');
  const recentWords = await learnedWordsRef
    .where('learnedAt', '>=', sevenDaysAgo)
    .get();
  const weeklyWords = recentWords.size;

  // Get current streak from child document
  const currentStreak = child.currentStreak || 0;

  // Get total words learned
  const totalWordsLearned = child.totalWordsLearned || 0;

  // Get last test score and Big 3 readiness score
  const testsRef = db.collection('tests');
  const lastTest = await testsRef
    .where('childId', '==', childId)
    .where('status', '==', 'completed')
    .orderBy('testCompletedAt', 'desc')
    .limit(1)
    .get();

  let lastTestScore: number | undefined;
  let big3ReadinessScore = 0;

  if (!lastTest.empty) {
    const testData = lastTest.docs[0].data();
    lastTestScore = testData.percentageScore;
    big3ReadinessScore = testData.big3ReadinessScore || 0;
  } else {
    // If no test, use child's current readiness score if available
    big3ReadinessScore = child.big3ReadinessScore || 0;
  }

  return {
    weeklyWords,
    currentStreak,
    big3ReadinessScore,
    lastTestScore,
    totalWordsLearned,
  };
}

/**
 * Scheduled function: Update Parent Dashboard Cache (2am KST)
 */
export const updateParentDashboardCache = onSchedule(
  {
    schedule: '0 2 * * *', // 2am KST (same time as brain map regeneration)
    timeZone: 'Asia/Seoul',
  },
  async (event) => {
    console.log('Starting parent dashboard cache update at', moment().tz('Asia/Seoul').format());

    // Get all parents (limit to 500 per run to avoid timeout)
    const parents = await db.collection('parents').limit(500).get();

    console.log(`Processing ${parents.size} parents`);

    let successCount = 0;
    let errorCount = 0;

    for (const parentDoc of parents.docs) {
      try {
        const parentId = parentDoc.id;

        // Get all children for this parent
        const children = await db.collection('children')
          .where('parentId', '==', parentId)
          .get();

        // Calculate summary for each child
        const childrenSummary = await Promise.all(
          children.docs.map(async (childDoc) => {
            try {
              const stats = await calculateChildStats(childDoc.id);
              return {
                childId: childDoc.id,
                name: childDoc.data().displayName,
                weeklyWords: stats.weeklyWords,
                currentStreak: stats.currentStreak,
                big3ReadinessScore: stats.big3ReadinessScore,
                lastTestScore: stats.lastTestScore,
                totalWordsLearned: stats.totalWordsLearned,
                lastUpdated: Timestamp.now(),
              };
            } catch (error) {
              console.error(`Error calculating stats for child ${childDoc.id}:`, error);
              // Return existing summary if calculation fails
              const parentData = parentDoc.data();
              const existingSummary = parentData?.childrenSummary || [];
              return existingSummary.find((cs: any) => cs.childId === childDoc.id) || {
                childId: childDoc.id,
                name: childDoc.data().displayName,
                weeklyWords: 0,
                currentStreak: 0,
                big3ReadinessScore: 0,
                totalWordsLearned: 0,
                lastUpdated: Timestamp.now(),
              };
            }
          })
        );

        // Update parent document
        await parentDoc.ref.update({
          childrenSummary,
          updatedAt: Timestamp.now(),
        });

        successCount++;
      } catch (error) {
        errorCount++;
        console.error(`Error updating cache for parent ${parentDoc.id}:`, error);
      }
    }

    console.log(`Parent dashboard cache update complete: ${successCount} success, ${errorCount} errors`);
    return { successCount, errorCount };
  }
);







