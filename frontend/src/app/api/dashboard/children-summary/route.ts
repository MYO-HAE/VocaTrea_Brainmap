/**
 * API Route: GET /api/dashboard/children-summary
 * 
 * Fetches children summary data for parent dashboard
 * Uses cached childrenSummary from parent document with real-time fallback
 * 
 * Note: This route should be called from client-side with Firebase Auth token
 * For MVP, we return the cached summary from parent document
 */

import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // For MVP, this endpoint returns cached data
    // Real-time calculation should be done via Cloud Function
    // Client should fetch parent document directly from Firestore
    
    return NextResponse.json({
      message: 'Use Firestore directly to fetch parent document with childrenSummary cache',
      note: 'This endpoint is a placeholder. Fetch /parents/{parentId} from client with Firebase SDK',
    });

  } catch (error: any) {
    console.error('Error in children summary endpoint:', error);
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR', details: error.message },
      { status: 500 }
    );
  }
}

