/**
 * Connection Quest Mission API
 * 
 * Generates synonym/antonym/related word chain missions
 */

import { NextRequest, NextResponse } from 'next/server';
import { adminDb, initializeAdminApp } from '@/lib/firebase/admin';
import { Word } from '@/types/firestore';

/**
 * POST /api/missions/connection-quest
 * Generate a new Connection Quest mission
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

    // Get learned words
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

    // Get word details
    const learnedWordIds = learnedWordsSnapshot.docs.map(doc => doc.id);
    const words: Word[] = [];

    // Fetch words in batches (Firestore 'in' limit is 10)
    for (let i = 0; i < learnedWordIds.length; i += 10) {
      const batch = learnedWordIds.slice(i, i + 10);
      const wordsSnapshot = await adminDb
        .collection('words')
        .where('__name__', 'in', batch)
        .get();

      wordsSnapshot.docs.forEach(doc => {
        words.push({ wordId: doc.id, ...doc.data() } as Word);
      });
    }

    if (words.length < 2) {
      return NextResponse.json(
        { error: 'Need at least 2 learned words for Connection Quest' },
        { status: 400 }
      );
    }

    // Pick a random starting word
    const startWord = words[Math.floor(Math.random() * words.length)];

    // For now, we'll use a simple approach: find words with synonyms/antonyms
    // In production, this would use pre-computed word relationships from Firestore
    // For MVP, we'll generate a mission that asks to create a chain

    // Create mission document
    const missionRef = adminDb.collection('missions').doc();
    const missionData = {
      schemaVersion: 2,
      missionId: missionRef.id,
      childId,
      missionType: 'connection_quest' as const,
      status: 'pending' as const,
      missionData: {
        startWord: startWord.lemma,
        startWordId: startWord.wordId || learnedWordIds[0],
        maxLength: 5, // Challenge: create a chain of up to 5 words
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await missionRef.set(missionData);

    return NextResponse.json({
      missionId: missionRef.id,
      mission: missionData,
      availableWords: words.map(w => ({
        wordId: w.wordId,
        word: w.lemma,
        definition: w.definitionEn,
      })),
    });
  } catch (error) {
    console.error('Error generating Connection Quest mission:', error);
    return NextResponse.json(
      { error: 'Failed to generate mission' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/missions/connection-quest
 * Validate and submit Connection Quest chain
 */
export async function PUT(request: NextRequest) {
  try {
    if (!adminDb) {
      initializeAdminApp(); // This will throw if not initialized
      return NextResponse.json(
        { error: 'Database not available' },
        { status: 500 }
      );
    }

    const { missionId, chain } = await request.json();

    if (!missionId || !chain || !Array.isArray(chain) || chain.length < 2) {
      return NextResponse.json(
        { error: 'missionId and chain (min 2 words) are required' },
        { status: 400 }
      );
    }

    // Get mission
    const missionDoc = await adminDb.collection('missions').doc(missionId).get();
    if (!missionDoc.exists) {
      return NextResponse.json(
        { error: 'Mission not found' },
        { status: 404 }
      );
    }

    const mission = missionDoc.data();
    if (mission?.status !== 'pending' && mission?.status !== 'in_progress') {
      return NextResponse.json(
        { error: 'Mission already completed' },
        { status: 400 }
      );
    }

    // Validate chain
    // For MVP, we'll do basic validation:
    // 1. Check that all words exist
    // 2. Check that relationships are valid (synonym, antonym, related)
    // 3. In production, this would validate against pre-computed word relationships

    const validationResult = await validateChain(chain, mission.childId);

    // Calculate score based on chain length
    const score = Math.min(chain.length * 10, 50); // Max 50 points for 5-word chain

    // Update mission
    await missionDoc.ref.update({
      status: 'completed',
      'missionData.chain': chain,
      'missionData.validated': true,
      'missionData.validationResult': validationResult,
      score,
      maxScore: 50,
      completedAt: new Date(),
      updatedAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      validation: validationResult,
      score,
      maxScore: 50,
      feedback: validationResult.valid
        ? `Excellent! You created a ${chain.length}-word chain!`
        : validationResult.feedback,
    });
  } catch (error) {
    console.error('Error submitting Connection Quest:', error);
    return NextResponse.json(
      { error: 'Failed to submit mission' },
      { status: 500 }
    );
  }
}

/**
 * Validate word chain
 * 
 * For MVP, this does basic validation. In production, this would check
 * against pre-computed word relationships stored in Firestore.
 */
async function validateChain(
  chain: Array<{ wordId: string; word: string; relationship: string }>,
  childId: string
): Promise<{ valid: boolean; score: number; feedback: string }> {
  // Basic validation: check that all words exist and are learned
  const wordIds = chain.map(link => link.wordId);
  
  if (!adminDb) {
    throw new Error('Database not available');
  }

  // Verify all words are learned by this child
  const learnedWordsSnapshot = await adminDb
    .collection('children')
    .doc(childId)
    .collection('learnedWords')
    .where('__name__', 'in', wordIds.slice(0, 10)) // Firestore limit
    .get();

  const learnedWordIds = new Set(learnedWordsSnapshot.docs.map(doc => doc.id));

  // Check remaining words if chain is longer than 10
  if (wordIds.length > 10) {
    for (const wordId of wordIds.slice(10)) {
      const learnedWordDoc = await adminDb
        .collection('children')
        .doc(childId)
        .collection('learnedWords')
        .doc(wordId)
        .get();
      
      if (learnedWordDoc.exists) {
        learnedWordIds.add(wordId);
      }
    }
  }

  // Check if all words in chain are learned
  const allLearned = wordIds.every(id => learnedWordIds.has(id));

  if (!allLearned) {
    return {
      valid: false,
      score: 0,
      feedback: 'All words in the chain must be words you have learned.',
    };
  }

  // Check relationships are valid types
  const validRelationships = ['synonym', 'antonym', 'related'];
  const allRelationshipsValid = chain.every(
    link => validRelationships.includes(link.relationship)
  );

  if (!allRelationshipsValid) {
    return {
      valid: false,
      score: 0,
      feedback: 'All relationships must be synonym, antonym, or related.',
    };
  }

  // For MVP, we accept any valid chain structure
  // In production, we would validate actual semantic relationships
  const score = Math.min(chain.length * 10, 50);

  return {
    valid: true,
    score,
    feedback: `Great chain! You connected ${chain.length} words.`,
  };
}






