/**
 * API Route: Get Brain Map
 * 
 * GET /api/brain-map/[childId]
 * Fetches brain map data for a child
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase/config';
import { doc, getDoc } from 'firebase/firestore';
import { BrainMap } from '@/types/firestore';

export async function GET(
  request: NextRequest,
  { params }: { params: { childId: string } }
) {
  try {
    const childId = params.childId;
    const brainMapRef = doc(db, 'brainMaps', childId);
    const brainMapSnap = await getDoc(brainMapRef);

    if (!brainMapSnap.exists()) {
      return NextResponse.json(
        { error: 'Brain map not found. Learn some words first!' },
        { status: 404 }
      );
    }

    const brainMap = brainMapSnap.data() as BrainMap;

    return NextResponse.json({
      brainMap,
    }, { status: 200 });
  } catch (error) {
    console.error('Error fetching brain map:', error);
    return NextResponse.json(
      { error: 'Failed to fetch brain map', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}









