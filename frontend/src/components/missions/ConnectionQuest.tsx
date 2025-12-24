/**
 * Connection Quest Mission Component
 * 
 * Create synonym/antonym/related word chains
 */

'use client';

import { useState } from 'react';
import { ConnectionQuestData, ConnectionQuestLink } from '@/types/firestore';

interface ConnectionQuestProps {
  missionId: string;
  missionData: ConnectionQuestData;
  availableWords: Array<{ wordId: string; word: string; definition: string }>;
  onComplete: () => void;
}

export default function ConnectionQuest({
  missionId,
  missionData,
  availableWords,
  onComplete,
}: ConnectionQuestProps) {
  const [chain, setChain] = useState<ConnectionQuestLink[]>([]);
  const [selectedWordId, setSelectedWordId] = useState<string>('');
  const [selectedRelationship, setSelectedRelationship] = useState<
    'synonym' | 'antonym' | 'related'
  >('related');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filter out words already in chain
  const availableWordsFiltered = (availableWords || []).filter(
    (word) => !chain.some((link) => link.wordId === word.wordId)
  );

  const handleAddToChain = () => {
    if (!selectedWordId) {
      setError('Please select a word');
      return;
    }

    const selectedWord = availableWords.find(
      (w) => w.wordId === selectedWordId
    );
    if (!selectedWord) {
      setError('Word not found');
      return;
    }

    // Check chain length limit
    if (chain.length >= (missionData.maxLength || 5)) {
      setError(`Maximum chain length is ${missionData.maxLength || 5} words`);
      return;
    }

    setChain([
      ...chain,
      {
        wordId: selectedWord.wordId,
        word: selectedWord.word,
        relationship: selectedRelationship,
      },
    ]);

    setSelectedWordId('');
    setSelectedRelationship('related');
    setError(null);
  };

  const handleRemoveFromChain = (index: number) => {
    setChain(chain.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (chain.length < 2) {
      setError('Chain must have at least 2 words');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/missions/connection-quest', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          missionId,
          chain,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        onComplete();
      } else {
        setError(data.error || 'Failed to submit mission');
      }
    } catch (error) {
      console.error('Error submitting mission:', error);
      setError('Failed to submit mission. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col items-center p-6 max-w-3xl mx-auto">
      {/* Mission Info */}
      <div className="w-full mb-6">
        <h2 className="text-2xl font-bold mb-2 text-center">
          Connection Quest
        </h2>
        <div className="text-center text-gray-600 mb-4">
          Start with:{' '}
          <span className="font-bold text-blue-600 text-xl">
            {missionData.startWord}
          </span>
        </div>
        <div className="text-sm text-gray-500 text-center mb-4">
          Create a chain of up to {missionData.maxLength || 5} words using
          synonyms, antonyms, or related words
        </div>
      </div>

      {/* Current Chain */}
      <div className="w-full mb-6">
        <h3 className="text-lg font-semibold mb-2">Your Chain:</h3>
        {chain.length === 0 ? (
          <div className="p-4 border-2 border-dashed border-gray-300 rounded-lg text-center text-gray-500">
            Start by adding words to your chain
          </div>
        ) : (
          <div className="space-y-2">
            {/* Start Word */}
            <div className="flex items-center p-3 bg-blue-50 border-2 border-blue-200 rounded-lg">
              <span className="font-semibold text-blue-600">
                {missionData.startWord}
              </span>
              <span className="mx-2 text-gray-400">→</span>
            </div>

            {/* Chain Links */}
            {chain.map((link, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-3 bg-gray-50 border-2 border-gray-200 rounded-lg"
              >
                <div className="flex items-center">
                  <span className="font-semibold text-gray-700">
                    {link.word}
                  </span>
                  <span className="ml-2 text-xs text-gray-500 bg-gray-200 px-2 py-1 rounded">
                    {link.relationship}
                  </span>
                </div>
                <button
                  onClick={() => handleRemoveFromChain(index)}
                  className="text-red-600 hover:text-red-700 text-sm font-medium"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Word to Chain */}
      {chain.length < (missionData.maxLength || 5) && (
        <div className="w-full mb-6 p-4 bg-gray-50 rounded-lg">
          <h3 className="text-lg font-semibold mb-3">Add Next Word:</h3>

          {/* Word Selection */}
          <div className="mb-3">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Word:
            </label>
            <select
              value={selectedWordId}
              onChange={(e) => setSelectedWordId(e.target.value)}
              className="w-full p-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
            >
              <option value="">Choose a word...</option>
              {availableWordsFiltered.map((word) => (
                <option key={word.wordId} value={word.wordId}>
                  {word.word} - {word.definition}
                </option>
              ))}
            </select>
          </div>

          {/* Relationship Selection */}
          <div className="mb-3">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Relationship:
            </label>
            <select
              value={selectedRelationship}
              onChange={(e) =>
                setSelectedRelationship(
                  e.target.value as 'synonym' | 'antonym' | 'related'
                )
              }
              className="w-full p-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
            >
              <option value="synonym">Synonym (similar meaning)</option>
              <option value="antonym">Antonym (opposite meaning)</option>
              <option value="related">Related (connected concept)</option>
            </select>
          </div>

          {/* Add Button */}
          <button
            onClick={handleAddToChain}
            disabled={!selectedWordId}
            className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Add to Chain
          </button>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="w-full mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Submit Button */}
      {chain.length >= 2 && (
        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50"
        >
          {isSubmitting ? 'Submitting...' : 'Submit Chain'}
        </button>
      )}
    </div>
  );
}

