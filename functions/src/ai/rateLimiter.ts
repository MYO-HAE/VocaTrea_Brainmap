/**
 * Rate Limiter for AI Evaluation
 * 
 * Implements rate limiting per PRD Section 5.5
 * Limits: 5/day for trial, unlimited for premium
 */

import { db } from '../config/firebase';
import { Timestamp, FieldValue } from 'firebase-admin/firestore';

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Timestamp;
}

/**
 * Check if AI evaluation request is allowed
 */
export async function checkAIRateLimit(childId: string): Promise<RateLimitResult> {
  const childDoc = await db.collection('children').doc(childId).get();
  
  if (!childDoc.exists) {
    throw new Error('Child not found');
  }

  const child = childDoc.data()!;
  const accountStatus = child.accountStatus || 'trial';
  
  // Premium users: unlimited
  if (accountStatus === 'premium') {
    return {
      allowed: true,
      remaining: -1, // -1 means unlimited
      resetAt: Timestamp.now(),
    };
  }

  // Trial users: 5/day limit
  const todayKST = new Date().toLocaleDateString('en-CA', { 
    timeZone: 'Asia/Seoul' 
  });

  const dailyAI = child.dailyAIEvaluations || { count: 0, date: todayKST };
  
  // Reset if new day
  if (dailyAI.date !== todayKST) {
    await childDoc.ref.update({
      'dailyAIEvaluations.count': 0,
      'dailyAIEvaluations.date': todayKST,
    });
    return {
      allowed: true,
      remaining: 5,
      resetAt: Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000), // Next day
    };
  }

  const currentCount = dailyAI.count || 0;
  const limit = 5;
  const remaining = Math.max(0, limit - currentCount);

  return {
    allowed: currentCount < limit,
    remaining,
    resetAt: Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000), // Next day
  };
}

/**
 * Increment rate limit counter
 */
export async function incrementAIRateLimit(childId: string): Promise<void> {
  const todayKST = new Date().toLocaleDateString('en-CA', { 
    timeZone: 'Asia/Seoul' 
  });

  await db.collection('children').doc(childId).update({
    'dailyAIEvaluations.count': FieldValue.increment(1),
    'dailyAIEvaluations.date': todayKST,
  });
}








