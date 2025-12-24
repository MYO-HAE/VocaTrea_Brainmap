/**
 * API Route: GET /api/dashboard/peer-comparison
 * 
 * Fetches peer comparison data with privacy checks (≥50 students required)
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase/config';
import { collection, query, where, getCountFromServer, getDocs } from 'firebase/firestore';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const childId = searchParams.get('childId');
    const gradeLevel = searchParams.get('gradeLevel');

    if (!childId || !gradeLevel) {
      return NextResponse.json(
        { error: 'Missing childId or gradeLevel', code: 'MISSING_PARAMS' },
        { status: 400 }
      );
    }

    // Privacy check: Count students in same grade
    const gradeQuery = query(
      collection(db, 'children'),
      where('gradeLevel', '==', parseInt(gradeLevel)),
      where('accountStatus', '==', 'premium')
    );

    const gradeCountSnapshot = await getCountFromServer(gradeQuery);
    const gradeCount = gradeCountSnapshot.data().count;

    // Only return comparison if ≥50 students (k-anonymity)
    if (gradeCount < 50) {
      return NextResponse.json({
        available: false,
        message: '더 많은 데이터가 수집되면 또래 비교를 제공합니다',
        gradeCount,
        threshold: 50,
      });
    }

    // Calculate percentile ranking
    // This is a simplified version - in production, use Cloud Function
    // to calculate percentiles from aggregated data
    
    return NextResponse.json({
      available: true,
      gradeCount,
      percentile: null, // Would be calculated by Cloud Function
      message: 'Peer comparison available',
      note: 'Percentile calculation should be done via Cloud Function for performance',
    });

  } catch (error: any) {
    console.error('Error fetching peer comparison:', error);
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR', details: error.message },
      { status: 500 }
    );
  }
}

