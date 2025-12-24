/**
 * Incremental Brain Map Update
 * 
 * Called when a word is learned to add a new node with fixed positioning.
 * Uses cluster centroid + random offset for immediate feedback (no layout recalculation).
 */

import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { db } from '../config/firebase';
import { doc, getDoc, updateDoc, Timestamp, FieldValue } from 'firebase-admin/firestore';
import { BrainMapNode } from '../types';

/**
 * Add new word node to brain map with fixed positioning
 */
export async function addNewWordNode(
  childId: string,
  wordId: string
): Promise<void> {
  try {
    // Get word data
    const wordRef = doc(db, 'words', wordId);
    const wordSnap = await wordRef.get();
    if (!wordSnap.exists()) {
      throw new Error(`Word ${wordId} not found`);
    }
    const wordData = wordSnap.data();

    // Get existing brain map
    const brainMapRef = doc(db, 'brainMaps', childId);
    const brainMapSnap = await brainMapRef.get();

    let existingNodes: BrainMapNode[] = [];
    let defaultX = 500; // Default center if no existing nodes
    let defaultY = 400;

    if (brainMapSnap.exists()) {
      const brainMapData = brainMapSnap.data();
      existingNodes = brainMapData?.nodes || [];
    }

    // Find cluster centroid
    const themeCluster = wordData.themeCluster || 'Academic Vocabulary';
    const clusterNodes = existingNodes.filter(
      (n: BrainMapNode) => n.themeCluster === themeCluster
    );

    let x: number, y: number;

    if (clusterNodes.length > 0) {
      // Calculate centroid of cluster
      const centroidX = clusterNodes.reduce((sum, n) => sum + n.x, 0) / clusterNodes.length;
      const centroidY = clusterNodes.reduce((sum, n) => sum + n.y, 0) / clusterNodes.length;

      // Add random offset (-80 to +80 pixels)
      const offsetX = (Math.random() - 0.5) * 160;
      const offsetY = (Math.random() - 0.5) * 160;

      x = centroidX + offsetX;
      y = centroidY + offsetY;
    } else {
      // No cluster exists, place near center with random offset
      const offsetX = (Math.random() - 0.5) * 200;
      const offsetY = (Math.random() - 0.5) * 200;
      x = defaultX + offsetX;
      y = defaultY + offsetY;
    }

    // Create new node
    const newNode: BrainMapNode = {
      wordId,
      x,
      y,
      masteryLevel: 0,
      status: 'new',
      themeCluster,
    };

    // Update brain map
    if (brainMapSnap.exists()) {
      // Add to existing brain map
      await updateDoc(brainMapRef, {
        nodes: FieldValue.arrayUnion(newNode),
        lastIncrementalUpdate: Timestamp.now(),
        pendingRegeneration: true,
        nodeCount: FieldValue.increment(1),
      });
    } else {
      // Create new brain map document
      await updateDoc(brainMapRef, {
        schemaVersion: 2,
        childId,
        nodes: [newNode],
        edges: [],
        lastFullRegeneration: Timestamp.now(),
        lastIncrementalUpdate: Timestamp.now(),
        pendingRegeneration: true,
        nodeCount: 1,
        generatedAt: Timestamp.now(),
      });
    }

    console.log(`Added word ${wordId} to brain map for child ${childId}`);
  } catch (error) {
    console.error(`Error adding word to brain map:`, error);
    throw error;
  }
}

/**
 * Firestore trigger: When a word is learned, update brain map incrementally
 * and update parent dashboard cache
 * 
 * PRD Reference: Section 4.7, Lines 1294-1306
 */
export const onWordLearned = onDocumentCreated(
  {
    document: 'children/{childId}/learnedWords/{wordId}',
  },
  async (event) => {
    const childId = event.params.childId;
    const wordId = event.params.wordId;

    try {
      // Update brain map
      await addNewWordNode(childId, wordId);

      // Update parent dashboard cache (real-time invalidation)
      const childDoc = await getDoc(doc(db, 'children', childId));
      if (childDoc.exists()) {
        const childData = childDoc.data();
        const parentId = childData.parentId;

        if (parentId) {
          try {
            const parentRef = doc(db, 'parents', parentId);
            const parentDoc = await getDoc(parentRef);

            if (parentDoc.exists()) {
              const parentData = parentDoc.data();
              const childrenSummary = parentData.childrenSummary || [];
              const childSummaryIndex = childrenSummary.findIndex(
                (cs: any) => cs.childId === childId
              );

              if (childSummaryIndex >= 0) {
                // Update existing child summary
                childrenSummary[childSummaryIndex] = {
                  ...childrenSummary[childSummaryIndex],
                  totalWordsLearned: (childrenSummary[childSummaryIndex].totalWordsLearned || 0) + 1,
                  weeklyWords: (childrenSummary[childSummaryIndex].weeklyWords || 0) + 1,
                  lastUpdated: Timestamp.now(),
                };
              } else {
                // Add new child summary
                childrenSummary.push({
                  childId,
                  name: childData.displayName,
                  weeklyWords: 1,
                  currentStreak: childData.currentStreak || 0,
                  big3ReadinessScore: childData.big3ReadinessScore || 0,
                  totalWordsLearned: 1,
                  lastUpdated: Timestamp.now(),
                });
              }

              await updateDoc(parentRef, {
                childrenSummary,
                updatedAt: Timestamp.now(),
              });
            }
          } catch (cacheError) {
            // Don't fail the trigger if cache update fails
            console.error(`Failed to update parent cache for child ${childId}:`, cacheError);
          }
        }
      }
    } catch (error) {
      console.error(`Failed to update brain map for word ${wordId}:`, error);
      // Don't throw - allow word learning to succeed even if brain map update fails
    }
  }
);



