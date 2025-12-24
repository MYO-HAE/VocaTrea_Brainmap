/**
 * AI Sentence Evaluation Cloud Function
 * 
 * Evaluates child's sentence using Claude 3 Haiku with content moderation
 * Implements retry queue and daily counter management
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { initializeApp } from 'firebase-admin/app';
import Filter from 'bad-words';

// Initialize Firebase Admin
if (!initializeApp.length) {
  initializeApp();
}

const db = getFirestore();

// Configure profanity filter with educational whitelist
const profanityFilter = new Filter();
profanityFilter.removeWords('assessment', 'analysis', 'assignment'); // Educational terms

/**
 * Callable function to evaluate a sentence
 */
export const evaluateSentence = onCall(async (request) => {
  const { wordId, sentence, childId, missionId } = request.data;

  if (!wordId || !sentence || !childId) {
    throw new HttpsError('invalid-argument', 'Missing required fields');
  }

  // Rate limiting check
  const { checkAIRateLimit, incrementAIRateLimit } = await import('./rateLimiter');
  const rateLimitResult = await checkAIRateLimit(childId);
  
  if (!rateLimitResult.allowed) {
    throw new HttpsError(
      'resource-exhausted',
      `Daily limit reached (5/day for trial). Upgrade to premium for unlimited AI feedback! Reset at: ${rateLimitResult.resetAt.toDate().toLocaleString('en-US', { timeZone: 'Asia/Seoul' })}`
    );
  }

  // Content moderation check BEFORE sending to Claude
  if (profanityFilter.isProfane(sentence)) {
    return {
      feedback: "Please use appropriate language. Try writing your sentence again.",
      correct: false,
      flagged: true,
      timestamp: Timestamp.now(),
    };
  }

  // Get word data
  const wordDoc = await db.collection('words').doc(wordId).get();
  if (!wordDoc.exists) {
    throw new HttpsError('not-found', 'Word not found');
  }

  const word = wordDoc.data();

  try {
    // Import Anthropic SDK (install: npm install @anthropic-ai/sdk)
    // For now, we'll use a placeholder that returns structured response
    // TODO: Replace with actual Claude API call when API key is configured
    
    const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
    
    if (!ANTHROPIC_API_KEY) {
      // Fallback: Use keyword matching if API key not configured
      console.warn('ANTHROPIC_API_KEY not configured, using fallback evaluation');
      const result = fallbackEvaluation(word, sentence);
      
      // Update word progress
      await updateWordProgress(childId, wordId, result.correct);
      
      // Increment daily counter
      await incrementAIRateLimit(childId);
      
      // Update mission if provided
      if (missionId) {
        await updateMissionWithResult(missionId, childId, sentence, result);
      }
      
      return {
        feedback: result.feedback,
        correct: result.correct,
        timestamp: Timestamp.now(),
      };
    }

    // Actual Claude API call (when configured)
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

    // Parse JSON response with fallback
    let result;
    try {
      const jsonText = message.content[0].type === 'text' 
        ? message.content[0].text.trim() 
        : '';
      result = JSON.parse(jsonText);

      // Validation
      if (typeof result.correct !== 'boolean' || typeof result.feedback !== 'string') {
        throw new Error('Invalid JSON structure');
      }
    } catch (parseError) {
      // Fallback: Use keyword matching if JSON parsing fails
      console.error('Failed to parse Claude response:', parseError);
      result = fallbackEvaluation(word, sentence);

      // Log parsing failures for monitoring
      await db.collection('aiEvaluationErrors').add({
        childId,
        wordId,
        sentence,
        rawResponse: message.content[0].type === 'text' ? message.content[0].text : '',
        error: parseError instanceof Error ? parseError.message : 'Unknown error',
        timestamp: Timestamp.now(),
      });
    }

    const { correct: isCorrect, feedback } = result;

    // Update word progress
    await updateWordProgress(childId, wordId, isCorrect);

    // Increment daily counter
    await incrementAIRateLimit(childId);

    // Update mission if provided
    if (missionId) {
      await updateMissionWithResult(missionId, childId, sentence, result);
    }

    return {
      feedback,
      correct: isCorrect,
      timestamp: Timestamp.now(),
    };
  } catch (error: any) {
    console.error('AI evaluation failed:', error);

    // Queue for retry if Claude API is down (503) or rate limited (429)
    if (error.status === 503 || error.status === 429) {
      await queueForRetry(childId, wordId, sentence, missionId);
      return {
        feedback: "Our AI is busy right now. We've saved your sentence and will evaluate it shortly!",
        correct: null,
        queued: true,
        timestamp: Timestamp.now(),
      };
    }

    throw new HttpsError('internal', 'AI evaluation service temporarily unavailable');
  }
});

/**
 * Fallback evaluation using keyword matching
 */
function fallbackEvaluation(word: any, sentence: string): { correct: boolean; feedback: string } {
  const sentenceLower = sentence.toLowerCase();
  const wordLower = word.lemma.toLowerCase();
  
  // Check if word is used in sentence
  if (!sentenceLower.includes(wordLower)) {
    return {
      correct: false,
      feedback: `Your sentence doesn't use the word "${word.lemma}". Try again!`,
    };
  }

  // Simple heuristic: if word appears and sentence is reasonable length, consider it correct
  // This is a basic fallback - real evaluation should use Claude
  const isReasonableLength = sentence.length >= 10 && sentence.length <= 200;
  
  if (isReasonableLength) {
    return {
      correct: true,
      feedback: `Great job using "${word.lemma}" in your sentence! Keep practicing!`,
    };
  }

  return {
    correct: false,
    feedback: `Your sentence is too ${sentence.length < 10 ? 'short' : 'long'}. Try writing a complete sentence!`,
  };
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
    
    // Increase mastery if correct, decrease if incorrect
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
 * Update mission with evaluation result
 */
async function updateMissionWithResult(
  missionId: string,
  childId: string,
  sentence: string,
  result: { correct: boolean; feedback: string }
): Promise<void> {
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

/**
 * Queue evaluation for retry
 */
async function queueForRetry(
  childId: string,
  wordId: string,
  sentence: string,
  missionId?: string
): Promise<void> {
  const childDoc = await db.collection('children').doc(childId).get();
  const child = childDoc.data();
  const isPremium = child?.accountStatus === 'premium';

  // Check queue size by priority
  const premiumQueueSize = await db.collection('evaluationQueue')
    .where('status', '==', 'pending')
    .where('priority', '==', 'high')
    .count()
    .get();

  const regularQueueSize = await db.collection('evaluationQueue')
    .where('status', '==', 'pending')
    .where('priority', '==', 'normal')
    .count()
    .get();

  // Premium users: max 5000, Regular: max 1000
  const maxAllowed = isPremium ? 5000 : 1000;
  const currentCount = isPremium
    ? premiumQueueSize.data().count
    : regularQueueSize.data().count;

  if (currentCount >= maxAllowed) {
    throw new HttpsError(
      'resource-exhausted',
      isPremium
        ? 'Service temporarily overloaded. Retry in 30 minutes.'
        : 'Trial user queue full. Upgrade to premium for priority processing.'
    );
  }

  // Add to queue with priority
  await db.collection('evaluationQueue').add({
    childId,
    wordId,
    sentence,
    missionId: missionId || null,
    attempts: 0,
    maxAttempts: 3,
    priority: isPremium ? 'high' : 'normal',
    createdAt: Timestamp.now(),
    status: 'pending',
  });
}


