/**
 * Speed Challenge Mission Component
 * 
 * 30-second matching game: match 10 words to definitions
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { SpeedChallengeData, SpeedChallengeQuestion } from '@/types/firestore';

interface SpeedChallengeProps {
  missionId: string;
  missionData: SpeedChallengeData;
  onComplete: (score: number, maxScore: number) => void;
}

export default function SpeedChallenge({
  missionId,
  missionData,
  onComplete,
}: SpeedChallengeProps) {
  const [questions, setQuestions] = useState<SpeedChallengeQuestion[]>(
    missionData.questions || []
  );
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeRemaining, setTimeRemaining] = useState(30);
  const [isComplete, setIsComplete] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Timer countdown
  useEffect(() => {
    if (isComplete || timeRemaining <= 0) {
      if (timeRemaining <= 0 && !isComplete) {
        handleSubmit();
      }
      return;
    }

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeRemaining, isComplete]);

  const handleAnswer = (questionId: string, answer: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: answer,
    }));

    // Auto-advance to next question
    if (currentQuestionIndex < questions.length - 1) {
      setTimeout(() => {
        setCurrentQuestionIndex((prev) => prev + 1);
      }, 300);
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting || isComplete) return;

    setIsSubmitting(true);
    setIsComplete(true);

    try {
      const response = await fetch('/api/missions/speed-challenge', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          missionId,
          answers: Object.entries(answers).map(([questionId, answer]) => ({
            questionId,
            answer,
          })),
          durationSeconds: 30 - timeRemaining,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        onComplete(data.score, data.maxScore);
      } else {
        console.error('Failed to submit:', data.error);
        alert(data.error || 'Failed to submit mission');
      }
    } catch (error) {
      console.error('Error submitting mission:', error);
      alert('Failed to submit mission. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isComplete) {
    const correctCount = Object.entries(answers).filter(
      ([questionId, answer]) => {
        const question = questions.find((q) => q.questionId === questionId);
        return question && question.correctAnswer === answer;
      }
    ).length;

    return (
      <div className="flex flex-col items-center justify-center p-8">
        <div className="text-4xl font-bold mb-4">
          {correctCount === 10 ? '🎉 Perfect!' : 'Great Job!'}
        </div>
        <div className="text-2xl mb-2">
          {correctCount}/10 correct
        </div>
        <div className="text-lg text-gray-600 mb-4">
          {correctCount === 10
            ? 'Perfect! 10/10 - New pathway unlocked!'
            : `You got ${correctCount} out of 10 correct!`}
        </div>
        {isSubmitting && (
          <div className="text-sm text-gray-500">Submitting...</div>
        )}
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];

  if (!currentQuestion) {
    return <div>Loading...</div>;
  }

  return (
    <div className="flex flex-col items-center p-6 max-w-2xl mx-auto">
      {/* Timer */}
      <div className="w-full mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-700">
            Question {currentQuestionIndex + 1} of {questions.length}
          </span>
          <span
            className={`text-2xl font-bold ${
              timeRemaining <= 10 ? 'text-red-600' : 'text-blue-600'
            }`}
          >
            {timeRemaining}s
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all ${
              timeRemaining <= 10 ? 'bg-red-600' : 'bg-blue-600'
            }`}
            style={{ width: `${(timeRemaining / 30) * 100}%` }}
          />
        </div>
      </div>

      {/* Question */}
      <div className="w-full mb-6">
        <h2 className="text-2xl font-bold mb-4 text-center">
          Match the word: <span className="text-blue-600">{currentQuestion.word}</span>
        </h2>

        {/* Answer Options */}
        <div className="space-y-3">
          {currentQuestion.options.map((option, index) => {
            const isSelected = answers[currentQuestion.questionId] === option;
            return (
              <button
                key={index}
                onClick={() => handleAnswer(currentQuestion.questionId, option)}
                className={`w-full p-4 text-left rounded-lg border-2 transition-all ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-200 hover:border-blue-300'
                }`}
              >
                <div className="flex items-center">
                  <div
                    className={`w-6 h-6 rounded-full border-2 mr-3 flex items-center justify-center ${
                      isSelected
                        ? 'border-blue-600 bg-blue-600'
                        : 'border-gray-300'
                    }`}
                  >
                    {isSelected && (
                      <div className="w-2 h-2 rounded-full bg-white" />
                    )}
                  </div>
                  <span className="text-lg">{option}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Progress Indicator */}
      <div className="w-full mt-4">
        <div className="flex gap-2 justify-center">
          {questions.map((_, index) => (
            <div
              key={index}
              className={`h-2 w-8 rounded ${
                index < currentQuestionIndex
                  ? 'bg-green-500'
                  : index === currentQuestionIndex
                  ? 'bg-blue-500'
                  : 'bg-gray-200'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Submit Button (if all answered) */}
      {Object.keys(answers).length === questions.length && (
        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="mt-6 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50"
        >
          {isSubmitting ? 'Submitting...' : 'Submit Answers'}
        </button>
      )}
    </div>
  );
}









