/**
 * Start Monthly Test API
 * 
 * Frontend API route that calls the Cloud Function to start a monthly test
 * 
 * Note: In production, this should call the Cloud Function via HTTP
 * or use Firebase Admin SDK. For MVP, we'll use direct HTTP call.
 */

import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/tests/start
 * Start a monthly test for a child
 */
export async function POST(request: NextRequest) {
  try {
    const { childId } = await request.json();

    if (!childId) {
      return NextResponse.json(
        { error: 'childId is required' },
        { status: 400 }
      );
    }

    // Call Cloud Function via HTTP
    // In production, use the actual Cloud Function URL
    const functionUrl = process.env.NEXT_PUBLIC_FIREBASE_FUNCTIONS_URL || 
                       'https://us-central1-brainmap-vocab.cloudfunctions.net';
    
    const response = await fetch(`${functionUrl}/startMonthlyTest`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ data: { childId } }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to start test');
    }

    const result = await response.json();

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    console.error('Error starting monthly test:', error);
    
    // Handle errors
    const errorMessage = error.message || 'Failed to start test';
    const statusCode = error.code === 'failed-precondition' ? 400 : 500;

    return NextResponse.json(
      { error: errorMessage },
      { status: statusCode }
    );
  }
}

