/**
 * Submit Monthly Test API
 * 
 * Frontend API route that calls the Cloud Function to submit test answers
 */

import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/tests/submit
 * Submit test answers and get results
 */
export async function POST(request: NextRequest) {
  try {
    const { testId, answers, durationSeconds } = await request.json();

    if (!testId || !answers) {
      return NextResponse.json(
        { error: 'testId and answers are required' },
        { status: 400 }
      );
    }

    // Call Cloud Function via HTTP with retry logic (as per PRD)
    const functionUrl = process.env.NEXT_PUBLIC_FIREBASE_FUNCTIONS_URL || 
                       'https://us-central1-brainmap-vocab.cloudfunctions.net';
    
    let lastError;
    const maxAttempts = 3;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const response = await fetch(`${functionUrl}/submitMonthlyTest`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            data: { testId, answers, durationSeconds },
          }),
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.message || 'Failed to submit test');
        }

        const result = await response.json();

        return NextResponse.json({
          success: true,
          ...result,
        });
      } catch (error: any) {
        lastError = error;
        
        if (attempt < maxAttempts - 1) {
          // Exponential backoff: 2s, 4s, 8s
          const delay = Math.pow(2, attempt) * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    // All retries failed
    console.error('Test submission failed after retries:', lastError);

    return NextResponse.json(
      {
        error: 'Submission failed. Answers saved locally. Retrying...',
        queued: true,
      },
      { status: 500 }
    );
  } catch (error: any) {
    console.error('Error submitting monthly test:', error);
    
    const errorMessage = error.message || 'Failed to submit test';
    const statusCode = error.code === 'failed-precondition' ? 400 : 500;

    return NextResponse.json(
      { error: errorMessage },
      { status: statusCode }
    );
  }
}

