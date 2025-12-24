/**
 * Start Monthly Test
 * 
 * Cloud Function to start a monthly Big 3 benchmark test
 * Validates test availability and creates test session
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { Timestamp } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import * as moment from 'moment-timezone';
import { generateTestQuestions } from './questionGenerator';

/**
 * Start a monthly test for a child
 * 
 * CRITICAL: All timestamp validation uses server-side timestamps
 * Never trust client timestamps (as per PRD Section 4.6)
 */
export const startMonthlyTest = onCall(
  {
    maxInstances: 10,
    timeoutSeconds: 60,
  },
  async (request) => {
    const { childId } = request.data;

    if (!childId) {
      throw new HttpsError('invalid-argument', 'childId is required');
    }

    // Use server time - NEVER trust client timestamps
    const now = Timestamp.now();
    const testMonth = moment.unix(now.seconds).tz('Asia/Seoul').format('YYYY-MM');

    // Get child document
    const childDoc = await db.collection('children').doc(childId).get();
    if (!childDoc.exists) {
      throw new HttpsError('not-found', 'Child not found');
    }

    const child = childDoc.data()!;
    
    // Check if child is premium
    if (child.accountStatus !== 'premium') {
      throw new HttpsError(
        'failed-precondition',
        'Monthly tests are only available for premium accounts'
      );
    }

    // Check if test is available for this month
    const availableTestDoc = await db.collection('availableTests').doc(childId).get();
    
    if (!availableTestDoc.exists) {
      throw new HttpsError(
        'failed-precondition',
        'Test not available this month'
      );
    }

    const availableTest = availableTestDoc.data()!;
    
    if (!availableTest.available || availableTest.testMonth !== testMonth) {
      throw new HttpsError(
        'failed-precondition',
        'Test not available this month'
      );
    }

    // Check if child already took test this month
    const existingTestDoc = await db.collection('tests')
      .doc(`${childId}_${testMonth}`)
      .get();

    if (existingTestDoc.exists) {
      const existingTest = existingTestDoc.data()!;
      if (existingTest.testCompletedAt) {
        throw new HttpsError(
          'failed-precondition',
          'Test already completed this month. No retakes allowed.'
        );
      }
      // If test exists but not completed, return existing test
      return {
        testId: existingTestDoc.id,
        test: existingTest,
        message: 'Resuming existing test session',
      };
    }

    // Get child's learned words for question generation
    const learnedWordsSnapshot = await db
      .collection('children')
      .doc(childId)
      .collection('learnedWords')
      .get();

    if (learnedWordsSnapshot.empty) {
      throw new HttpsError(
        'failed-precondition',
        'No learned words found. Learn some words first!'
      );
    }

    // Generate test questions (50 questions total)
    const questions = await generateTestQuestions(
      childId,
      child.currentLevel || 2,
      learnedWordsSnapshot.docs.map(doc => doc.id)
    );

    // Create test session
    const testId = `${childId}_${testMonth}`;
    const testRef = db.collection('tests').doc(testId);
    
    const testData = {
      schemaVersion: 2,
      childId,
      testMonth,
      testStartedAt: now, // Server timestamp
      level: child.currentLevel || 2,
      gradeLevel: child.gradeLevel || 4,
      questions,
      status: 'in_progress',
      createdAt: now,
    };

    await testRef.set(testData);

    console.log(`Test session created: ${testId} for child ${childId}`);

    return {
      testId,
      test: testData,
      message: 'Test started successfully',
    };
  }
);









