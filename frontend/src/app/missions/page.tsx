/**
 * Missions Page
 * 
 * Main page for accessing all mission types
 */

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import SpeedChallenge from '@/components/missions/SpeedChallenge';
import SentenceBuilder from '@/components/missions/SentenceBuilder';
import ConnectionQuest from '@/components/missions/ConnectionQuest';
import { Mission, MissionType } from '@/types/firestore';

type MissionView = 'list' | 'speed_challenge' | 'sentence_builder' | 'connection_quest';

export default function MissionsPage() {
  const router = useRouter();
  const [currentView, setCurrentView] = useState<MissionView>('list');
  const [activeMission, setActiveMission] = useState<Mission | null>(null);
  const [childId, setChildId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Get childId from localStorage or session
    // In production, this would come from auth context
    const storedChildId = localStorage.getItem('childId');
    if (storedChildId) {
      setChildId(storedChildId);
    } else {
      // Redirect to login if no childId
      router.push('/child-login');
    }
  }, [router]);

  const startMission = async (missionType: MissionType) => {
    if (!childId) {
      setError('Please log in first');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let endpoint = '';
      switch (missionType) {
        case 'speed_challenge':
          endpoint = '/api/missions/speed-challenge';
          break;
        case 'sentence_builder':
          endpoint = '/api/missions/sentence-builder';
          break;
        case 'connection_quest':
          endpoint = '/api/missions/connection-quest';
          break;
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ childId }),
      });

      const data = await response.json();

      if (response.ok) {
        // Store mission with any additional data (like availableWords for Connection Quest)
        const missionWithExtras = {
          ...data.mission,
          availableWords: data.availableWords || [],
        };
        setActiveMission(missionWithExtras as any);
        setCurrentView(missionType as MissionView);
      } else {
        setError(data.error || data.message || 'Failed to start mission');
      }
    } catch (error) {
      console.error('Error starting mission:', error);
      setError('Failed to start mission. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleMissionComplete = () => {
    // Show completion message and return to list
    setTimeout(() => {
      setCurrentView('list');
      setActiveMission(null);
    }, 2000);
  };

  if (!childId) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="text-xl font-semibold mb-2">Loading...</div>
        </div>
      </div>
    );
  }

  // Mission Views
  if (currentView === 'speed_challenge' && activeMission) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => {
              setCurrentView('list');
              setActiveMission(null);
            }}
            className="mb-4 text-blue-600 hover:text-blue-700 font-medium"
          >
            ← Back to Missions
          </button>
          <SpeedChallenge
            missionId={activeMission.missionId}
            missionData={activeMission.missionData as any}
            onComplete={(score, maxScore) => {
              handleMissionComplete();
            }}
          />
        </div>
      </div>
    );
  }

  if (currentView === 'sentence_builder' && activeMission) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => {
              setCurrentView('list');
              setActiveMission(null);
            }}
            className="mb-4 text-blue-600 hover:text-blue-700 font-medium"
          >
            ← Back to Missions
          </button>
          <SentenceBuilder
            missionId={activeMission.missionId}
            missionData={activeMission.missionData as any}
            childId={childId}
            onComplete={handleMissionComplete}
          />
        </div>
      </div>
    );
  }

  if (currentView === 'connection_quest' && activeMission) {
    // Get available words from mission response
    const availableWords = (activeMission as any).availableWords || [];

    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => {
              setCurrentView('list');
              setActiveMission(null);
            }}
            className="mb-4 text-blue-600 hover:text-blue-700 font-medium"
          >
            ← Back to Missions
          </button>
          <ConnectionQuest
            missionId={activeMission.missionId}
            missionData={activeMission.missionData as any}
            availableWords={availableWords}
            onComplete={handleMissionComplete}
          />
        </div>
      </div>
    );
  }

  // Mission List View
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-3xl font-bold mb-8 text-center">Daily Missions</h1>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-6">
          {/* Speed Challenge Card */}
          <div className="bg-white rounded-lg shadow-md p-6 border-2 border-gray-200">
            <div className="text-4xl mb-4">⚡</div>
            <h2 className="text-xl font-bold mb-2">Speed Challenge</h2>
            <p className="text-gray-600 mb-4">
              Match 10 words to definitions in 30 seconds!
            </p>
            <button
              onClick={() => startMission('speed_challenge')}
              disabled={loading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Starting...' : 'Start Mission'}
            </button>
          </div>

          {/* Sentence Builder Card */}
          <div className="bg-white rounded-lg shadow-md p-6 border-2 border-gray-200">
            <div className="text-4xl mb-4">✍️</div>
            <h2 className="text-xl font-bold mb-2">Sentence Builder</h2>
            <p className="text-gray-600 mb-4">
              Write sentences using learned words. AI will evaluate your work!
            </p>
            <button
              onClick={() => startMission('sentence_builder')}
              disabled={loading}
              className="w-full px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50"
            >
              {loading ? 'Starting...' : 'Start Mission'}
            </button>
          </div>

          {/* Connection Quest Card */}
          <div className="bg-white rounded-lg shadow-md p-6 border-2 border-gray-200">
            <div className="text-4xl mb-4">🔗</div>
            <h2 className="text-xl font-bold mb-2">Connection Quest</h2>
            <p className="text-gray-600 mb-4">
              Create word chains using synonyms, antonyms, or related words!
            </p>
            <button
              onClick={() => startMission('connection_quest')}
              disabled={loading}
              className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 disabled:opacity-50"
            >
              {loading ? 'Starting...' : 'Start Mission'}
            </button>
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-2">How Missions Work</h3>
          <ul className="list-disc list-inside space-y-2 text-gray-700">
            <li>
              <strong>Speed Challenge:</strong> Test your speed and accuracy by
              matching words to definitions in 30 seconds!
            </li>
            <li>
              <strong>Sentence Builder:</strong> Practice using words in
              context. AI will give you personalized feedback! (Trial: 5/day,
              Premium: Unlimited)
            </li>
            <li>
              <strong>Connection Quest:</strong> Build word chains to show how
              words relate to each other. Longer chains = more points!
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

