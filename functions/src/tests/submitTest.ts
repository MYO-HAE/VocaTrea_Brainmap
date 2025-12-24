/**
 * Submit Monthly Test
 * 
 * Cloud Function to submit test answers and calculate Big 3 Readiness Score
 * Implements scoring logic from PRD Section 4.6
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { Timestamp } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import * as moment from 'moment-timezone';
import { sendTestResultsEmail } from '../notifications/email';

/**
 * Calculate Big 3 Readiness Score (0-100 scale)
 * Based on PRD Section 4.6 scoring algorithm
 */
function calculateBig3ReadinessScore(
  percentageScore: number,
  threshold: number
): number {
  // Map raw score to 0-100 readiness scale with 4 bands
  
  if (percentageScore < threshold * 0.7) {
    // Below 70% of threshold → 0-59 readiness
    return Math.round((percentageScore / (threshold * 0.7)) * 59);
    
  } else if (percentageScore < threshold) {
    // 70%-100% of threshold → 60-74 readiness
    const range = threshold - (threshold * 0.7);
    const position = percentageScore - (threshold * 0.7);
    return Math.round(60 + (position / range) * 14);
    
  } else if (percentageScore < 90) {
    // At threshold to 90% raw → 75-89 readiness
    const range = 90 - threshold;
    const position = percentageScore - threshold;
    return Math.round(75 + (position / range) * 14);
    
  } else {
    // 90%+ raw → 90-100 readiness
    return Math.min(100, Math.round(90 + ((percentageScore - 90) / 10) * 10));
  }
}

/**
 * Get Big 3 threshold based on grade and level
 */
function getBig3Threshold(gradeLevel: number, currentLevel: number): number {
  const thresholds: Record<number, Record<number, number>> = {
    4: { 2: 70, 3: 80, 4: 90 },
    5: { 2: 65, 3: 75, 4: 85 },
    6: { 2: 60, 3: 70, 4: 80 },
  };

  return thresholds[gradeLevel]?.[currentLevel] || 70;
}

/**
 * Submit monthly test answers and calculate scores
 */
export const submitMonthlyTest = onCall(
  {
    maxInstances: 10,
    timeoutSeconds: 60,
  },
  async (request) => {
    const { testId, answers, durationSeconds } = request.data;

    if (!testId || !answers) {
      throw new HttpsError('invalid-argument', 'testId and answers are required');
    }

    // Use server time - NEVER trust client timestamps
    const now = Timestamp.now();

    // Get test document
    const testDoc = await db.collection('tests').doc(testId).get();
    if (!testDoc.exists) {
      throw new HttpsError('not-found', 'Test not found');
    }

    const test = testDoc.data()!;

    // Check if test already completed
    if (test.testCompletedAt) {
      throw new HttpsError(
        'failed-precondition',
        'Test already completed. No retakes allowed.'
      );
    }

    // Validate test is still in progress
    if (test.status !== 'in_progress') {
      throw new HttpsError(
        'failed-precondition',
        'Test is not in progress'
      );
    }

    // Check time limit (30 minutes = 1800 seconds)
    const timeLimit = 30 * 60;
    const actualDuration = durationSeconds || timeLimit;
    if (actualDuration > timeLimit) {
      // Auto-submit if over time limit
      console.warn(`Test ${testId} exceeded time limit`);
    }

    // Get child document for grade/level
    const childDoc = await db.collection('children').doc(test.childId).get();
    if (!childDoc.exists) {
      throw new HttpsError('not-found', 'Child not found');
    }

    const child = childDoc.data()!;
    const gradeLevel = child.gradeLevel || 4;
    const currentLevel = test.level || 2;

    // Score the test
    const questions = test.questions || [];
    let correctCount = 0;

    // Update questions with user answers and correctness
    const scoredQuestions = questions.map((question: any) => {
      const userAnswer = answers.find((a: any) => a.questionId === question.questionId);
      const isCorrect = userAnswer && userAnswer.answer === question.correctAnswer;
      
      if (isCorrect) {
        correctCount++;
      }

      return {
        ...question,
        userAnswer: userAnswer?.answer || '',
        correct: isCorrect,
        timeSpent: userAnswer?.timeSpent || 0,
      };
    });

    // Calculate scores
    const rawScore = correctCount; // 0-50
    const percentageScore = (rawScore / 50) * 100;
    const big3Threshold = getBig3Threshold(gradeLevel, currentLevel);
    const big3ReadinessScore = calculateBig3ReadinessScore(percentageScore, big3Threshold);

    // Determine test month from testStartedAt (handle edge case where test spans month boundary)
    const testStartedAt = test.testStartedAt;
    const testMonth = moment.unix(testStartedAt.seconds).tz('Asia/Seoul').format('YYYY-MM');

    // Update test document
    await testDoc.ref.update({
      questions: scoredQuestions,
      rawScore,
      percentageScore,
      big3Threshold,
      big3ReadinessScore,
      testCompletedAt: now, // Server timestamp
      durationSeconds: actualDuration,
      completedEarly: actualDuration < timeLimit,
      status: 'completed',
      updatedAt: now,
    });

    // Update child's last test score in parent summary cache
    const parentDoc = await db.collection('parents').doc(child.parentId).get();
    if (parentDoc.exists) {
      const parent = parentDoc.data()!;
      const childrenSummary = parent.childrenSummary || [];
      const childSummaryIndex = childrenSummary.findIndex(
        (c: any) => c.childId === test.childId
      );

      if (childSummaryIndex >= 0) {
        childrenSummary[childSummaryIndex] = {
          ...childrenSummary[childSummaryIndex],
          lastTestScore: percentageScore,
          big3ReadinessScore,
          lastUpdated: now,
        };

        await parentDoc.ref.update({
          childrenSummary,
          updatedAt: now,
        });
      }
    }

    // Send email notification to parent (Korean)
    try {
      await sendTestResultsEmail(child.parentId, test.childId, {
        testMonth,
        rawScore,
        percentageScore,
        big3ReadinessScore,
        big3Threshold,
        gradeLevel,
        currentLevel,
      });
    } catch (error) {
      console.error('Failed to send test results email:', error);
      // Don't fail the submission if email fails
    }

    console.log(
      `Test ${testId} completed: ${rawScore}/50 (${percentageScore}%), ` +
      `Big 3 Readiness: ${big3ReadinessScore}`
    );

    return {
      success: true,
      rawScore,
      percentageScore,
      big3ReadinessScore,
      big3Threshold,
      message: 'Test submitted successfully',
    };
  }
);









