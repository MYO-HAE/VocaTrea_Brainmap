/**
 * Brain Map Page
 * 
 * Displays the child's vocabulary brain map visualization.
 * Route: /brain-map
 */

'use client';

import { useEffect, useState } from 'react';
import BrainMapVisualization from '@/components/brain-map/BrainMapVisualization';
import { BrainMap } from '@/types/firestore';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { useAuth } from '@/lib/auth/context';
import { useRouter } from 'next/navigation';
import { logger } from '@/lib/utils/logger';

export default function BrainMapPage() {
  const [brainMap, setBrainMap] = useState<BrainMap | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { childId, isChild, loading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !isChild) {
      // Redirect to login if not a child
      router.push('/child-login');
      return;
    }
  }, [authLoading, isChild, router]);

  useEffect(() => {
    if (!childId || authLoading) {
      setLoading(false);
      return;
    }

    const brainMapRef = doc(db, 'brainMaps', childId);

    // Set up real-time listener
    const unsubscribe = onSnapshot(
      brainMapRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data() as BrainMap;
          setBrainMap(data);
          setError(null);
        } else {
          // Brain map doesn't exist yet (no words learned)
          setBrainMap(null);
        }
        setLoading(false);
      },
      (err) => {
        logger.error('Error fetching brain map', err instanceof Error ? err : undefined, { childId });
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [childId, authLoading]);

  if (authLoading || !childId) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Your Brain Map</h1>
          <p className="text-gray-600">
            Visualize your vocabulary network. Click on any word to learn more!
          </p>
          {brainMap && (
            <p className="text-sm text-gray-500 mt-2">
              {brainMap.nodeCount} words learned • Last updated:{' '}
              {brainMap.lastIncrementalUpdate
                ? new Date(brainMap.lastIncrementalUpdate.toMillis()).toLocaleDateString()
                : new Date(brainMap.lastFullRegeneration.toMillis()).toLocaleDateString()}
            </p>
          )}
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6">
          <BrainMapVisualization
            brainMap={brainMap}
            loading={loading}
            childId={childId}
          />
        </div>
      </div>
    </div>
  );
}


