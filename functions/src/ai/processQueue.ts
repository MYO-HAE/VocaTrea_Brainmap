/**
 * Process AI Evaluation Retry Queue
 * 
 * Scheduled function that runs every 15 minutes to process failed
 * AI evaluations from the evaluationQueue collection.
 * Processes premium users first (priority: high), then trial users.
 * 
 * PRD Reference: Section 5.3, Lines 2188-2220
 */

import { onSchedule } from 'firebase-functions/v2/scheduler';
import { db } from '../config/firebase';
import { Timestamp, FieldValue } from 'firebase-admin/firestore';

/**
 * Retry evaluation for a queued item
 */
async function retryEvaluation(
  childId: string,
  wordId: string,
  sentence: string,
  missionId?: string
): Promise<{ correct: boolean; feedback: string }> {
  // Get word data
  const wordDoc = await db.collection('words').doc(wordId).get();
  if (!wordDoc.exists) {
    throw new Error('Word not found');
  }

  const word = wordDoc.data()!;

  // Import Anthropic SDK
  const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

  if (!ANTHROPIC_API_KEY) {
    // Fallback evaluation
    const sentenceLower = sentence.toLowerCase();
    const wordLower = word.lemma.toLowerCase();

    if (!sentenceLower.includes(wordLower)) {
      return {
        correct: false,
        feedback: `Your sentence doesn't use the word "${word.lemma}". Try again!`,
      };
    }

    return {
      correct: true,
      feedback: `Great job using "${word.lemma}" in your sentence! Keep practicing!`,
    };
  }

  // Use Claude API
  const { Anthropic } = await import('@anthropic-ai/sdk');
  const anthropic = new Anthropic({
    apiKey: ANTHROPIC_API_KEY,
  });

  const message = await anthropic.messages.create({
    model: 'claude-3-haiku-20240307',
    max_tokens: 200,
    temperature: 0.3,
    messages: [{
      role: 'user',
      content: `Evaluate if this sentence correctly uses the word "${word.lemma}" (meaning: ${word.definitionEn}):

"${sentence}"

Respond ONLY with valid JSON in this exact format:
{
  "correct": true or false,
  "feedback": "Encouraging feedback for a 10-year-old in simple English (2-3 sentences)"
}

Do not include any text outside the JSON object.`,
    }],
  });

  // Parse JSON response
  let result;
  try {
    const jsonText = message.content[0].type === 'text'
      ? message.content[0].text.trim()
      : '';
    result = JSON.parse(jsonText);

    if (typeof result.correct !== 'boolean' || typeof result.feedback !== 'string') {
      throw new Error('Invalid JSON structure');
    }
  } catch (parseError) {
    // Fallback
    const sentenceLower = sentence.toLowerCase();
    const wordLower = word.lemma.toLowerCase();
    result = {
      correct: sentenceLower.includes(wordLower),
      feedback: 'Evaluation completed. Keep practicing!',
    };
  }

  return result;
}

/**
 * Update word progress based on evaluation
 */
async function updateWordProgress(childId: string, wordId: string, isCorrect: boolean): Promise<void> {
  const learnedWordRef = db
    .collection('children')
    .doc(childId)
    .collection('learnedWords')
    .doc(wordId);

  const learnedWordDoc = await learnedWordRef.get();

  if (learnedWordDoc.exists) {
    const currentData = learnedWordDoc.data();
    const masteryLevel = currentData?.masteryLevel || 0;

    const newMasteryLevel = isCorrect
      ? Math.min(100, masteryLevel + 10)
      : Math.max(0, masteryLevel - 5);

    await learnedWordRef.update({
      masteryLevel: newMasteryLevel,
      lastReviewed: Timestamp.now(),
      reviewCount: FieldValue.increment(1),
    });
  }
}

/**
 * Scheduled function: Process Evaluation Queue (Every 15 minutes)
 */
export const processEvaluationQueue = onSchedule(
  {
    schedule: 'every 15 minutes',
    timeZone: 'Asia/Seoul',
  },
  async (event) => {
    console.log('Processing AI evaluation queue at', new Date().toISOString());

    // Get pending evaluations, ordered by priority (high first) then creation time
    // Note: 'high' < 'normal' alphabetically, so use ASC to get 'high' first
    const pendingEvaluations = await db.collection('evaluationQueue')
      .where('status', '==', 'pending')
      .where('attempts', '<', 3)
      .orderBy('priority', 'asc') // 'high' comes before 'normal' alphabetically
      .orderBy('createdAt', 'asc')
      .limit(50) // Process 50 at a time
      .get();

    console.log(`Found ${pendingEvaluations.size} pending evaluations`);

    let successCount = 0;
    let failureCount = 0;

    for (const doc of pendingEvaluations.docs) {
      try {
        const { childId, wordId, sentence, missionId } = doc.data();

        // Retry evaluation
        const result = await retryEvaluation(childId, wordId, sentence, missionId);

        // Update word progress
        await updateWordProgress(childId, wordId, result.correct);

        // Update mission if provided
        if (missionId) {
          const missionRef = db.collection('missions').doc(missionId);
          await missionRef.update({
            status: 'completed',
            'missionData.sentence': sentence,
            'missionData.evaluationResult': {
              correct: result.correct,
              feedback: result.feedback,
              timestamp: Timestamp.now(),
            },
            score: result.correct ? 1 : 0,
            maxScore: 1,
            completedAt: Timestamp.now(),
            updatedAt: Timestamp.now(),
          });
        }

        // Mark as completed
        await doc.ref.update({
          status: 'completed',
          completedAt: Timestamp.now(),
        });

        successCount++;
      } catch (error) {
        // Increment attempt counter
        const currentAttempts = doc.data().attempts || 0;
        await doc.ref.update({
          attempts: FieldValue.increment(1),
          lastAttempt: Timestamp.now(),
        });

        // After 3 attempts, mark as failed
        if (currentAttempts >= 2) {
          await doc.ref.update({ status: 'failed' });
        }

        failureCount++;
        console.error(`Failed to process evaluation ${doc.id}:`, error);
      }
    }

    console.log(`Queue processing complete: ${successCount} success, ${failureCount} failures`);
    return { successCount, failureCount };
  }
);

