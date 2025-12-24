/**
 * Sentence Builder Mission Component
 * 
 * AI-evaluated sentence writing mission with pre-flight quota check
 */

'use client';

import { useState, useEffect } from 'react';
import { SentenceBuilderData } from '@/types/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { initializeApp } from 'firebase/app';
import { getFirebaseConfig } from '@/lib/firebase/config';

interface SentenceBuilderProps {
  missionId: string;
  missionData: SentenceBuilderData;
  childId: string;
  onComplete: () => void;
}

export default function SentenceBuilder({
  missionId,
  missionData,
  childId,
  onComplete,
}: SentenceBuilderProps) {
  const [sentence, setSentence] = useState('');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState<{
    correct: boolean;
    feedback: string;
  } | null>(null);
  const [quotaInfo, setQuotaInfo] = useState<{
    allowed: boolean;
    remaining: number;
    message?: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Check quota on mount
  useEffect(() => {
    checkQuota();
  }, []);

  const checkQuota = async () => {
    try {
      const response = await fetch(
        `/api/missions/sentence-builder/check-quota?childId=${childId}`
      );
      const data = await response.json();

      if (response.ok) {
        setQuotaInfo(data);
        if (!data.allowed) {
          setError(data.message || 'Daily limit reached');
        }
      } else {
        setError(data.error || 'Failed to check quota');
      }
    } catch (error) {
      console.error('Error checking quota:', error);
      setError('Failed to check quota');
    }
  };

  const handleSubmit = async () => {
    if (!sentence.trim() || isEvaluating) return;

    setError(null);
    setIsEvaluating(true);

    try {
      // Initialize Firebase Functions
      const app = initializeApp(getFirebaseConfig());
      const functions = getFunctions(app);
      const evaluateSentenceFn = httpsCallable(functions, 'evaluateSentence');

      const result = await evaluateSentenceFn({
        wordId: missionData.wordId,
        sentence: sentence.trim(),
        childId,
        missionId,
      });

      const data = result.data as {
        feedback: string;
        correct: boolean;
        timestamp: any;
      };

      setEvaluationResult({
        correct: data.correct,
        feedback: data.feedback,
      });

      // Update quota info
      if (quotaInfo && quotaInfo.remaining < 999) {
        setQuotaInfo({
          ...quotaInfo,
          remaining: Math.max(0, quotaInfo.remaining - 1),
        });
      }

      // Call onComplete after showing result
      setTimeout(() => {
        onComplete();
      }, 3000);
    } catch (error: any) {
      console.error('Error evaluating sentence:', error);
      
      if (error.code === 'resource-exhausted') {
        setError(
          error.message ||
            'Daily limit reached. Upgrade to premium for unlimited AI feedback!'
        );
      } else if (error.code === 'functions/unavailable') {
        setError(
          "Our AI is busy right now. We've saved your sentence and will evaluate it shortly!"
        );
      } else {
        setError('Failed to evaluate sentence. Please try again.');
      }
    } finally {
      setIsEvaluating(false);
    }
  };

  if (quotaInfo && !quotaInfo.allowed) {
    return (
      <div className="flex flex-col items-center justify-center p-8 max-w-2xl mx-auto">
        <div className="text-2xl font-bold mb-4 text-red-600">
          Daily Limit Reached
        </div>
        <div className="text-lg text-gray-700 mb-4 text-center">
          {quotaInfo.message ||
            'Daily limit reached (5/day for trial). Upgrade to premium for unlimited AI feedback!'}
        </div>
        <button
          onClick={() => window.location.href = '/subscription'}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
        >
          Upgrade to Premium
        </button>
      </div>
    );
  }

  if (evaluationResult) {
    return (
      <div className="flex flex-col items-center justify-center p-8 max-w-2xl mx-auto">
        <div
          className={`text-4xl font-bold mb-4 ${
            evaluationResult.correct ? 'text-green-600' : 'text-orange-600'
          }`}
        >
          {evaluationResult.correct ? '✅ Great Job!' : '💡 Keep Trying!'}
        </div>
        <div className="text-lg text-gray-700 mb-4 text-center">
          {evaluationResult.feedback}
        </div>
        <div className="text-sm text-gray-500">
          {quotaInfo && quotaInfo.remaining < 999
            ? `${quotaInfo.remaining} AI evaluations remaining today`
            : 'Unlimited AI evaluations'}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center p-6 max-w-2xl mx-auto">
      {/* Mission Info */}
      <div className="w-full mb-6">
        <h2 className="text-2xl font-bold mb-2 text-center">
          Sentence Builder Mission
        </h2>
        <div className="text-center text-gray-600 mb-4">
          Write a sentence using the word:{' '}
          <span className="font-bold text-blue-600 text-xl">
            {missionData.word}
          </span>
        </div>
        <div className="text-sm text-gray-500 text-center mb-4">
          Definition: {missionData.definition}
        </div>
        {quotaInfo && quotaInfo.remaining < 999 && (
          <div className="text-sm text-blue-600 text-center mb-2">
            {quotaInfo.remaining} AI evaluations remaining today
          </div>
        )}
      </div>

      {/* Sentence Input */}
      <div className="w-full mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Your Sentence:
        </label>
        <textarea
          value={sentence}
          onChange={(e) => setSentence(e.target.value)}
          placeholder="Write a sentence using the word above..."
          className="w-full p-4 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none resize-none"
          rows={4}
          maxLength={200}
          disabled={isEvaluating}
        />
        <div className="text-sm text-gray-500 mt-1 text-right">
          {sentence.length}/200 characters
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="w-full mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Submit Button */}
      <button
        onClick={handleSubmit}
        disabled={!sentence.trim() || isEvaluating}
        className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        aria-label={isEvaluating ? "AI is evaluating your sentence" : "Submit sentence for evaluation"}
      >
        {isEvaluating ? (
          <span className="flex items-center">
            <svg
              className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            AI is evaluating...
          </span>
        ) : (
          'Submit Sentence'
        )}
      </button>
    </div>
  );
}


