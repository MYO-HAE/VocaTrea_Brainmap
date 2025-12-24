/**
 * Sentence Builder Mission API
 * 
 * Handles sentence builder mission creation and AI quota checking
 */

import { NextRequest, NextResponse } from 'next/server';
import { adminDb, initializeAdminApp } from '@/lib/firebase/admin';
import { Word } from '@/types/firestore';

/**
 * GET /api/missions/sentence-builder/check-quota
 * Check if child can start Sentence Builder mission (pre-flight check)
 */
export async function GET(request: NextRequest) {
  try {
    if (!adminDb) {
      initializeAdminApp(); // This will throw if not initialized
      return NextResponse.json(
        { error: 'Database not available' },
        { status: 500 }
      );
    }

    const { searchParams } = new URL(request.url);
    const childId = searchParams.get('childId');

    if (!childId) {
      return NextResponse.json(
        { error: 'childId is required' },
        { status: 400 }
      );
    }

    // Get child document
    const childDoc = await adminDb.collection('children').doc(childId).get();
    if (!childDoc.exists) {
      return NextResponse.json(
        { error: 'Child not found' },
        { status: 404 }
      );
    }

    const child = childDoc.data();
    const todayKST = new Date().toLocaleDateString('en-CA', { 
      timeZone: 'Asia/Seoul' 
    }); // YYYY-MM-DD format

    // Reset counter if new day
    if (!child?.dailyAIEvaluations || child.dailyAIEvaluations.date !== todayKST) {
      const allowed = child?.accountStatus === 'trial' ? 5 : 999;
      return NextResponse.json({
        allowed: true,
        remaining: allowed,
      });
    }

    // Check limit for trial users
    if (child.accountStatus === 'trial') {
      const remaining = 5 - (child.dailyAIEvaluations.count || 0);
      if (remaining <= 0) {
        return NextResponse.json({
          allowed: false,
          remaining: 0,
          message: "Daily limit reached (5/day for trial). Upgrade to premium for unlimited AI feedback!",
        });
      }
      return NextResponse.json({
        allowed: true,
        remaining,
      });
    }

    // Premium users: unlimited
    return NextResponse.json({
      allowed: true,
      remaining: 999,
    });
  } catch (error) {
    console.error('Error checking AI quota:', error);
    return NextResponse.json(
      { error: 'Failed to check quota' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/missions/sentence-builder
 * Create a new Sentence Builder mission
 */
export async function POST(request: NextRequest) {
  try {
    if (!adminDb) {
      initializeAdminApp(); // This will throw if not initialized
      return NextResponse.json(
        { error: 'Database not available' },
        { status: 500 }
      );
    }

    const { childId } = await request.json();

    if (!childId) {
      return NextResponse.json(
        { error: 'childId is required' },
        { status: 400 }
      );
    }

    // Get child document
    const childDoc = await adminDb.collection('children').doc(childId).get();
    if (!childDoc.exists) {
      return NextResponse.json(
        { error: 'Child not found' },
        { status: 404 }
      );
    }

    const child = childDoc.data();

    // Pre-flight check: verify AI quota
    const todayKST = new Date().toLocaleDateString('en-CA', { 
      timeZone: 'Asia/Seoul' 
    });
    
    if (child?.accountStatus === 'trial') {
      if (!child?.dailyAIEvaluations || child.dailyAIEvaluations.date !== todayKST) {
        // Reset counter for new day
        await childDoc.ref.update({
          'dailyAIEvaluations.count': 0,
          'dailyAIEvaluations.date': todayKST,
        });
      } else if (child.dailyAIEvaluations.count >= 5) {
        return NextResponse.json(
          {
            error: 'Daily limit reached',
            message: "Daily limit reached (5/day for trial). Upgrade to premium for unlimited AI feedback!",
          },
          { status: 429 }
        );
      }
    }

    // Get a random learned word
    const learnedWordsSnapshot = await adminDb
      .collection('children')
      .doc(childId)
      .collection('learnedWords')
      .limit(50)
      .get();

    if (learnedWordsSnapshot.empty) {
      return NextResponse.json(
        { error: 'No learned words found. Learn some words first!' },
        { status: 400 }
      );
    }

    // Pick a random learned word
    const randomIndex = Math.floor(Math.random() * learnedWordsSnapshot.docs.length);
    const learnedWordDoc = learnedWordsSnapshot.docs[randomIndex];
    const wordId = learnedWordDoc.id;

    // Get word details
    const wordDoc = await adminDb.collection('words').doc(wordId).get();
    if (!wordDoc.exists) {
      return NextResponse.json(
        { error: 'Word not found' },
        { status: 404 }
      );
    }

    const word = { wordId: wordDoc.id, ...wordDoc.data() } as Word;

    // Create mission document
    const missionRef = adminDb.collection('missions').doc();
    const missionData = {
      schemaVersion: 2,
      missionId: missionRef.id,
      childId,
      missionType: 'sentence_builder' as const,
      status: 'pending' as const,
      missionData: {
        wordId: word.wordId || wordId,
        word: word.lemma,
        definition: word.definitionEn,
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await missionRef.set(missionData);

    return NextResponse.json({
      missionId: missionRef.id,
      mission: missionData,
    });
  } catch (error) {
    console.error('Error creating Sentence Builder mission:', error);
    return NextResponse.json(
      { error: 'Failed to create mission' },
      { status: 500 }
    );
  }
}






