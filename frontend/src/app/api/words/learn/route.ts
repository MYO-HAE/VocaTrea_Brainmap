/**
 * API Route: Mark Word as Learned
 * 
 * POST /api/words/learn
 * Marks a word as learned for a child and updates progress
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase/config';
import { collection, doc, setDoc, getDoc, updateDoc, increment, serverTimestamp, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { z } from 'zod';
import { createServerLogger } from '@/lib/utils/logger';

const logger = createServerLogger();

const learnWordSchema = z.object({
  childId: z.string().min(1, 'Child ID is required'),
  wordId: z.string().min(1, 'Word ID is required'),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = learnWordSchema.parse(body);

    const { childId, wordId } = validated;

    // Verify word exists
    const wordRef = doc(db, 'words', wordId);
    const wordSnap = await getDoc(wordRef);
    if (!wordSnap.exists()) {
      return NextResponse.json(
        { error: 'Word not found' },
        { status: 404 }
      );
    }

    // Check if word already learned
    const learnedWordRef = doc(db, 'children', childId, 'learnedWords', wordId);
    const learnedWordSnap = await getDoc(learnedWordRef);

    if (learnedWordSnap.exists()) {
      return NextResponse.json(
        { error: 'Word already learned', wordId },
        { status: 400 }
      );
    }

    // Add to learned words subcollection
    await setDoc(learnedWordRef, {
      childId,
      wordId,
      learnedAt: serverTimestamp(),
      masteryLevel: 0, // New word starts at 0
      status: 'new',
      nextReviewDate: serverTimestamp(), // Will be calculated by spaced repetition
      reviewCount: 0,
      correctCount: 0,
      createdAt: serverTimestamp(),
    });

    // Get child document to check streak
    const childRef = doc(db, 'children', childId);
    const childSnap = await getDoc(childRef);
    const childData = childSnap.data();

    if (!childData) {
      return NextResponse.json(
        { error: 'Child not found' },
        { status: 404 }
      );
    }

    // Check if this is the first word learned today (for streak)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStart = Timestamp.fromDate(today);

    // Check learned words from today
    const learnedWordsTodayRef = collection(db, 'children', childId, 'learnedWords');
    const todayQuery = query(
      learnedWordsTodayRef,
      where('learnedAt', '>=', todayStart)
    );
    const todaySnap = await getDocs(todayQuery);
    const isFirstWordToday = todaySnap.size === 0;

    // Update child progress
    const updateData: any = {
      totalWordsLearned: increment(1),
      updatedAt: serverTimestamp(),
    };

    // Update streak if this is the first word learned today
    if (isFirstWordToday) {
      const lastLogin = childData.lastLogin;
      const currentStreak = childData.currentStreak || 0;
      const longestStreak = childData.longestStreak || 0;

      if (lastLogin) {
        const lastLoginDate = lastLogin.toDate();
        lastLoginDate.setHours(0, 0, 0, 0);
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        // If last login was yesterday, increment streak
        if (lastLoginDate.getTime() === yesterday.getTime()) {
          const newStreak = currentStreak + 1;
          updateData.currentStreak = newStreak;
          if (newStreak > longestStreak) {
            updateData.longestStreak = newStreak;
          }
        } else if (lastLoginDate.getTime() < yesterday.getTime()) {
          // Streak broken, reset to 1
          updateData.currentStreak = 1;
        }
      } else {
        // First time learning, start streak at 1
        updateData.currentStreak = 1;
      }
    }

    // Update last login to today
    updateData.lastLogin = serverTimestamp();

    await updateDoc(childRef, updateData);

    // Brain map update is handled automatically by Firestore trigger (onWordLearned)
    // Update parent dashboard cache
    try {
      const parentRef = doc(db, 'parents', childData.parentId);
      const parentSnap = await getDoc(parentRef);
      
      if (parentSnap.exists()) {
        const parentData = parentSnap.data();
        const childrenSummary = parentData.childrenSummary || [];
        const childSummaryIndex = childrenSummary.findIndex((cs: any) => cs.childId === childId);
        
        if (childSummaryIndex >= 0) {
          // Update existing child summary
          childrenSummary[childSummaryIndex] = {
            ...childrenSummary[childSummaryIndex],
            totalWordsLearned: (childrenSummary[childSummaryIndex].totalWordsLearned || 0) + 1,
            weeklyWords: (childrenSummary[childSummaryIndex].weeklyWords || 0) + 1,
            currentStreak: updateData.currentStreak || childrenSummary[childSummaryIndex].currentStreak || 0,
            lastUpdated: serverTimestamp(),
          };
        } else {
          // Add new child summary
          childrenSummary.push({
            childId,
            name: childData.displayName,
            weeklyWords: 1,
            currentStreak: updateData.currentStreak || 0,
            big3ReadinessScore: 0,
            totalWordsLearned: 1,
            lastUpdated: serverTimestamp(),
          });
        }
        
        await updateDoc(parentRef, {
          childrenSummary,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (cacheError) {
      // Don't fail the request if cache update fails
      logger.error('Failed to update parent dashboard cache', cacheError instanceof Error ? cacheError : undefined, { childId });
    }

    return NextResponse.json({
      success: true,
      wordId,
      message: 'Word marked as learned',
    }, { status: 200 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }

    logger.error('Error marking word as learned', error instanceof Error ? error : undefined, { childId, wordId });
    return NextResponse.json(
      { error: 'Failed to mark word as learned', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

