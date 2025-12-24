/**
 * FrayerCard Component
 * 
 * Displays a word using the Frayer Model with 4 quadrants:
 * - Definition (top-left)
 * - Examples (bottom-left)
 * - Non-examples (bottom-right)
 * - Visual (top-right)
 * 
 * Includes audio playback and "Mark as Learned" functionality.
 */

'use client';

import { useState, useEffect, useRef } from 'react';
import { Word } from '@/types/firestore';
import Image from 'next/image';

interface FrayerCardProps {
  word: Word;
  language?: 'en' | 'ko';
  onMarkAsLearned?: (wordId: string) => Promise<void>;
  childId?: string;
  isLearned?: boolean;
}

export default function FrayerCard({
  word,
  language = 'en',
  onMarkAsLearned,
  childId,
  isLearned = false,
}: FrayerCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [isMarking, setIsMarking] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Play audio pronunciation
  const handlePlayAudio = async () => {
    if (!word.audioUrl) {
      setAudioError(true);
      return;
    }

    try {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }

      const audio = new Audio(word.audioUrl);
      audioRef.current = audio;

      audio.onplay = () => setIsPlaying(true);
      audio.onended = () => setIsPlaying(false);
      audio.onerror = () => {
        setAudioError(true);
        setIsPlaying(false);
      };

      await audio.play();
    } catch (error) {
      console.error('Audio playback error:', error);
      setAudioError(true);
      setIsPlaying(false);
    }
  };

  // Mark word as learned
  const handleMarkAsLearned = async () => {
    if (!onMarkAsLearned || !childId || isLearned) return;

    setIsMarking(true);
    try {
      // Use lemma as wordId if wordId doesn't exist (for seed data)
      const wordId = (word as any).wordId || word.lemma;
      await onMarkAsLearned(wordId);
    } catch (error) {
      console.error('Error marking word as learned:', error);
      // Error toast is handled in parent component
    } finally {
      setIsMarking(false);
    }
  };

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const definition = language === 'ko' ? word.definitionKo : word.definitionEn;

  return (
    <div className="w-full max-w-4xl mx-auto bg-white rounded-lg shadow-lg p-6">
      {/* Header with word and audio */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">{word.lemma}</h2>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span>Level {word.level}</span>
            <span>•</span>
            <span>CEFR {word.cefr}</span>
            {word.tags && word.tags.length > 0 && (
              <>
                <span>•</span>
                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                  {word.tags[0]}
                </span>
              </>
            )}
          </div>
        </div>
        <button
          onClick={handlePlayAudio}
          disabled={!word.audioUrl || audioError || isPlaying}
          className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          aria-label="Play pronunciation"
        >
          {isPlaying ? (
            <>
              <svg className="w-5 h-5 animate-pulse" fill="currentColor" viewBox="0 0 20 20">
                <path d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 00-1 1v2a1 1 0 001 1h6a1 1 0 001-1V9a1 1 0 00-1-1H7z" />
              </svg>
              <span>Playing...</span>
            </>
          ) : audioError ? (
            <>
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6z" clipRule="evenodd" />
              </svg>
              <span>Audio unavailable</span>
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.617.793L4.617 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.617l3.766-3.793a1 1 0 011.617.793zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z" clipRule="evenodd" />
              </svg>
              <span>Play</span>
            </>
          )}
        </button>
      </div>

      {/* Frayer Model Grid - 4 Quadrants */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {/* Top-Left: Definition */}
        <div className="bg-blue-50 rounded-lg p-4 border-2 border-blue-200">
          <h3 className="text-sm font-semibold text-blue-800 mb-2 uppercase">Definition</h3>
          <p className="text-gray-800 leading-relaxed">{definition}</p>
        </div>

        {/* Top-Right: Visual */}
        <div className="bg-green-50 rounded-lg p-4 border-2 border-green-200">
          <h3 className="text-sm font-semibold text-green-800 mb-2 uppercase">Visual</h3>
          {word.visualUrl ? (
            <div className="relative w-full h-48 rounded overflow-hidden">
              <Image
                src={word.visualUrl}
                alt={`Visual representation of ${word.lemma}`}
                fill
                className="object-cover"
                onError={() => {
                  // Fallback if image fails to load
                  console.error('Image failed to load:', word.visualUrl);
                }}
              />
            </div>
          ) : (
            <div className="w-full h-48 bg-gray-200 rounded flex items-center justify-center text-gray-500">
              No image available
            </div>
          )}
        </div>

        {/* Bottom-Left: Examples */}
        <div className="bg-yellow-50 rounded-lg p-4 border-2 border-yellow-200">
          <h3 className="text-sm font-semibold text-yellow-800 mb-2 uppercase">Examples</h3>
          <ul className="space-y-2">
            {word.exampleSentences.map((example, index) => (
              <li key={index} className="text-gray-800 text-sm leading-relaxed">
                • {example}
              </li>
            ))}
          </ul>
        </div>

        {/* Bottom-Right: Non-examples */}
        <div className="bg-red-50 rounded-lg p-4 border-2 border-red-200">
          <h3 className="text-sm font-semibold text-red-800 mb-2 uppercase">Non-examples</h3>
          <ul className="space-y-2">
            {word.nonExamples.map((nonExample, index) => (
              <li key={index} className="text-gray-800 text-sm leading-relaxed">
                • {nonExample}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Footer: Mark as Learned Button */}
      {onMarkAsLearned && childId && (
        <div className="flex justify-end pt-4 border-t">
          {isLearned ? (
            <div className="flex items-center gap-2 text-green-600">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span className="font-medium">Word Learned ✓</span>
            </div>
          ) : (
            <button
              onClick={handleMarkAsLearned}
              disabled={isMarking}
              className="px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              aria-label={`Mark ${word.lemma} as learned`}
            >
              {isMarking ? (
                <>
                  <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Marking...</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span>Mark as Learned</span>
                </>
              )}
            </button>
          )}
        </div>
      )}

      {/* Theme Cluster Badge */}
      {word.themeCluster && (
        <div className="mt-4 pt-4 border-t">
          <span className="text-xs text-gray-500">Theme: </span>
          <span className="text-xs font-medium text-gray-700">{word.themeCluster}</span>
        </div>
      )}
    </div>
  );
}

