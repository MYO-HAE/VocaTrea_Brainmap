/**
 * API Route: Fetch Words
 * 
 * GET /api/words?level=2&cluster=Academic Vocabulary&language=en
 * Fetches words by level and/or cluster for a child
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase/config';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { Word } from '@/types/firestore';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const level = searchParams.get('level');
    const cluster = searchParams.get('cluster');
    const language = searchParams.get('language') || 'en'; // 'en' or 'ko'
    const maxResults = parseInt(searchParams.get('limit') || '50');

    // Build query
    const wordsRef = collection(db, 'words');
    let q = query(wordsRef);

    // Filter by level if provided
    if (level) {
      const levelNum = parseInt(level);
      if (isNaN(levelNum) || levelNum < 2 || levelNum > 4) {
        return NextResponse.json(
          { error: 'Invalid level. Must be 2, 3, or 4' },
          { status: 400 }
        );
      }
      q = query(q, where('level', '==', levelNum));
    }

    // Filter by cluster if provided
    if (cluster) {
      q = query(q, where('themeCluster', '==', cluster));
    }

    // Only return approved words
    q = query(q, where('curationStatus', '==', 'approved'));

    // Order by frequency (lower number = more common)
    q = query(q, orderBy('frequency', 'asc'));

    // Limit results
    q = query(q, limit(maxResults));

    const snapshot = await getDocs(q);
    const words: Word[] = [];

    snapshot.forEach((doc) => {
      const data = doc.data();
      words.push({
        ...data,
        // Transform based on language preference
        // For now, return all fields (client will handle language toggle)
      } as Word);
    });

    return NextResponse.json({
      words,
      count: words.length,
      language,
    }, { status: 200 });
  } catch (error) {
    console.error('Error fetching words:', error);
    return NextResponse.json(
      { error: 'Failed to fetch words', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}









