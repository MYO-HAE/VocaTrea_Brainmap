/**
 * Get Monthly Test API
 * 
 * Fetch test details by testId
 */

import { NextRequest, NextResponse } from 'next/server';
import { adminDb, initializeAdminApp } from '@/lib/firebase/admin';

/**
 * GET /api/tests/[testId]
 * Get test details
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { testId: string } }
) {
  try {
    const { testId } = params;

    if (!testId) {
      return NextResponse.json(
        { error: 'testId is required' },
        { status: 400 }
      );
    }

    // Ensure Firebase Admin is initialized
    if (!adminDb) {
      initializeAdminApp(); // This will throw if not initialized
      return NextResponse.json(
        { error: 'Database not available' },
        { status: 500 }
      );
    }

    // Get test document
    const testDoc = await adminDb.collection('tests').doc(testId).get();

    if (!testDoc.exists) {
      return NextResponse.json(
        { error: 'Test not found' },
        { status: 404 }
      );
    }

    const testData = testDoc.data()!;

    // Don't expose correct answers if test is in progress
    if (testData.status === 'in_progress') {
      const questionsWithoutAnswers = testData.questions.map((q: any) => ({
        questionId: q.questionId,
        wordId: q.wordId,
        type: q.type,
        question: q.question,
        options: q.options,
        // Don't include correctAnswer or userAnswer
      }));

      return NextResponse.json({
        test: {
          ...testData,
          questions: questionsWithoutAnswers,
        },
      });
    }

    // If completed, return full test data
    return NextResponse.json({
      test: testData,
    });
  } catch (error: any) {
    console.error('Error fetching test:', error);
    return NextResponse.json(
      { error: 'Failed to fetch test' },
      { status: 500 }
    );
  }
}

