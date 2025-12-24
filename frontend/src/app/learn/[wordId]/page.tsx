/**
 * Learn Word Page
 * 
 * Displays a FrayerCard for learning a specific word.
 * Route: /learn/[wordId]
 */

'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import FrayerCard from '@/components/frayer-card/FrayerCard';
import { Word } from '@/types/firestore';
import { showToast, ToastContainer } from '@/components/ui/toast';
import { useAuth } from '@/lib/auth/context';
import { logger } from '@/lib/utils/logger';

export default function LearnWordPage() {
  const params = useParams();
  const router = useRouter();
  const wordId = params.wordId as string;
  const [word, setWord] = useState<Word | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLearned, setIsLearned] = useState(false);
  const [language, setLanguage] = useState<'en' | 'ko'>('en');
  const { childId, isChild, loading: authLoading } = useAuth();

  useEffect(() => {
    if (!authLoading && !isChild) {
      router.push('/child-login');
      return;
    }
  }, [authLoading, isChild, router]);

  // Fetch word data
  useEffect(() => {
    async function fetchWord() {
      try {
        const response = await fetch(`/api/words/${wordId}?language=${language}`);
        if (!response.ok) {
          throw new Error('Failed to fetch word');
        }
        const data = await response.json();
        setWord(data.word);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load word');
      } finally {
        setLoading(false);
      }
    }

    if (wordId) {
      fetchWord();
    }
  }, [wordId, language]);

  // Mark word as learned
  const handleMarkAsLearned = async (wordId: string) => {
    if (!childId) {
      showToast('Please log in to mark words as learned', 'error');
      return;
    }

    try {
      const response = await fetch('/api/words/learn', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ childId, wordId }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to mark word as learned');
      }

      setIsLearned(true);
      showToast('Word marked as learned! 🎉', 'success');
    } catch (err) {
      logger.error('Error marking word as learned', err instanceof Error ? err : undefined, { childId, wordId });
      const errorMessage = err instanceof Error ? err.message : 'Failed to mark word as learned';
      showToast(errorMessage, 'error');
      throw err;
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading word...</p>
        </div>
      </div>
    );
  }

  if (error || !word) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'Word not found'}</p>
          <a href="/" className="text-blue-500 hover:underline">Go back home</a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <ToastContainer />
      <div className="container mx-auto px-4">
        {/* Language Toggle */}
        <div className="mb-4 flex justify-end">
          <div className="inline-flex rounded-lg border border-gray-300 bg-white">
            <button
              onClick={() => setLanguage('en')}
              className={`px-4 py-2 rounded-l-lg ${
                language === 'en'
                  ? 'bg-blue-500 text-white'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              English
            </button>
            <button
              onClick={() => setLanguage('ko')}
              className={`px-4 py-2 rounded-r-lg ${
                language === 'ko'
                  ? 'bg-blue-500 text-white'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              한국어
            </button>
          </div>
        </div>

        {/* Frayer Card */}
        {childId && (
          <FrayerCard
            word={{ ...word, wordId: wordId } as Word & { wordId: string }}
            language={language}
            onMarkAsLearned={handleMarkAsLearned}
            childId={childId}
            isLearned={isLearned}
          />
        )}
      </div>
    </div>
  );
}

