/**
 * API Route: Get Single Word
 * 
 * GET /api/words/[wordId]?language=en
 * Fetches a single word by ID
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase/config';
import { doc, getDoc } from 'firebase/firestore';
import { Word } from '@/types/firestore';

export async function GET(
  request: NextRequest,
  { params }: { params: { wordId: string } }
) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const language = searchParams.get('language') || 'en';

    const wordId = params.wordId;
    const wordRef = doc(db, 'words', wordId);
    const wordSnap = await getDoc(wordRef);

    if (!wordSnap.exists()) {
      return NextResponse.json(
        { error: 'Word not found' },
        { status: 404 }
      );
    }

    const word = wordSnap.data() as Word;

    return NextResponse.json({
      word,
      language,
    }, { status: 200 });
  } catch (error) {
    console.error('Error fetching word:', error);
    return NextResponse.json(
      { error: 'Failed to fetch word', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}









