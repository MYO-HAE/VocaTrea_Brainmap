/**
 * Speed Challenge Mission API
 * 
 * Generates a 30-second matching mission with 10 words and definitions
 */

import { NextRequest, NextResponse } from 'next/server';
import { adminDb, adminAuth, initializeAdminApp } from '@/lib/firebase/admin';
import { Word } from '@/types/firestore';

/**
 * POST /api/missions/speed-challenge
 * Generate a new Speed Challenge mission for a child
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
    
    // Get learned words for this child (from subcollection)
    const learnedWordsSnapshot = await adminDb
      .collection('children')
      .doc(childId)
      .collection('learnedWords')
      .limit(50) // Get up to 50 learned words
      .get();

    if (learnedWordsSnapshot.empty) {
      return NextResponse.json(
        { error: 'No learned words found. Learn some words first!' },
        { status: 400 }
      );
    }

    // Get word details for learned words
    const learnedWordIds = learnedWordsSnapshot.docs.map(doc => doc.id);
    const wordsSnapshot = await adminDb
      .collection('words')
      .where('__name__', 'in', learnedWordIds.slice(0, 10)) // Firestore 'in' limit is 10
      .get();

    // If we have more than 10, get additional batches
    let allWords: Word[] = [];
    wordsSnapshot.docs.forEach(doc => {
      allWords.push({ wordId: doc.id, ...doc.data() } as Word);
    });

    // Get remaining words if needed
    if (learnedWordIds.length > 10) {
      const remainingIds = learnedWordIds.slice(10, 20);
      for (const wordId of remainingIds) {
        const wordDoc = await adminDb.collection('words').doc(wordId).get();
        if (wordDoc.exists) {
          allWords.push({ wordId: wordDoc.id, ...wordDoc.data() } as Word);
        }
      }
    }

    // Shuffle and select 10 words
    const shuffled = allWords.sort(() => Math.random() - 0.5);
    const selectedWords = shuffled.slice(0, 10);

    // Generate questions with 4 options each (1 correct + 3 distractors)
    const questions = await Promise.all(
      selectedWords.map(async (word, index) => {
        // Get 3 random distractors from other words
        const distractors = shuffled
          .filter(w => w.wordId !== word.wordId)
          .sort(() => Math.random() - 0.5)
          .slice(0, 3)
          .map(w => w.definitionEn);

        // Combine correct answer with distractors and shuffle
        const options = [word.definitionEn, ...distractors].sort(
          () => Math.random() - 0.5
        );

        return {
          questionId: `q${index + 1}`,
          wordId: word.wordId || '',
          word: word.lemma,
          options,
          correctAnswer: word.definitionEn,
        };
      })
    );

    // Create mission document
    const missionRef = adminDb.collection('missions').doc();
    const missionData = {
      schemaVersion: 2,
      missionId: missionRef.id,
      childId,
      missionType: 'speed_challenge' as const,
      status: 'pending' as const,
      missionData: {
        questions,
        timeLimit: 30,
      },
      maxScore: 10,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await missionRef.set(missionData);

    return NextResponse.json({
      missionId: missionRef.id,
      mission: missionData,
    });
  } catch (error) {
    console.error('Error generating Speed Challenge mission:', error);
    return NextResponse.json(
      { error: 'Failed to generate mission' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/missions/speed-challenge
 * Submit Speed Challenge answers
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

    const { missionId, answers, durationSeconds } = await request.json();

    if (!missionId || !answers) {
      return NextResponse.json(
        { error: 'missionId and answers are required' },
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

    // Score the mission
    const missionData = mission.missionData;
    let correctCount = 0;

    missionData.questions.forEach((question: any) => {
      const userAnswer = answers.find((a: any) => a.questionId === question.questionId);
      if (userAnswer && userAnswer.answer === question.correctAnswer) {
        correctCount++;
        question.correct = true;
        question.userAnswer = userAnswer.answer;
      } else {
        question.correct = false;
        question.userAnswer = userAnswer?.answer || '';
      }
    });

    const score = correctCount;
    const percentage = (score / 10) * 100;

    // Update mission
    await missionDoc.ref.update({
      status: 'completed',
      score,
      'missionData.questions': missionData.questions,
      completedAt: new Date(),
      durationSeconds: durationSeconds || 30,
      updatedAt: new Date(),
    });

    // Update child progress (increment streak if perfect score)
    if (score === 10) {
      const childRef = adminDb.collection('children').doc(mission.childId);
      const childDoc = await childRef.get();
      const currentStreak = childDoc.data()?.currentStreak || 0;
      await childRef.update({
        currentStreak: currentStreak + 1,
        longestStreak: Math.max(currentStreak + 1, childDoc.data()?.longestStreak || 0),
        updatedAt: new Date(),
      });
    }

    return NextResponse.json({
      success: true,
      score,
      maxScore: 10,
      percentage,
      feedback: score === 10 
        ? "Perfect! 10/10 - New pathway unlocked!" 
        : `Great job! You got ${score}/10 correct.`,
    });
  } catch (error) {
    console.error('Error submitting Speed Challenge:', error);
    return NextResponse.json(
      { error: 'Failed to submit mission' },
      { status: 500 }
    );
  }
}






