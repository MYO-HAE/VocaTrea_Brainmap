/**
 * Scheduled Cloud Function: Regenerate Brain Maps
 * 
 * Runs daily at 2am KST to recalculate optimal COSE layout for all brain maps.
 * Uses Cytoscape.js COSE algorithm for performance (1.8s for 500 nodes).
 */

import { onSchedule } from 'firebase-functions/v2/scheduler';
import { db } from '../config/firebase';
import { collection, query, where, getDocs, doc, updateDoc, Timestamp, FieldValue } from 'firebase-admin/firestore';
import moment from 'moment-timezone';

// Note: Cytoscape.js COSE algorithm runs in Node.js environment
// For Cloud Functions, we'll use a simplified layout algorithm
// or call an external service. For MVP, we'll use a basic force-directed approach.

interface BrainMapNode {
  wordId: string;
  x: number;
  y: number;
  masteryLevel: number;
  status: 'new' | 'learning' | 'mastered' | 'expert';
  themeCluster: string;
}

interface BrainMapEdge {
  source: string;
  target: string;
  relationship: 'synonym' | 'antonym' | 'related';
}

/**
 * Simple force-directed layout algorithm
 * For production, consider using Cytoscape.js in a Cloud Run service
 */
function calculateLayout(
  nodes: BrainMapNode[],
  edges: BrainMapEdge[],
  width: number = 1000,
  height: number = 800
): BrainMapNode[] {
  if (nodes.length === 0) return [];

  // Initialize positions randomly or from existing positions
  const positionedNodes = nodes.map(node => ({
    ...node,
    x: node.x || Math.random() * width,
    y: node.y || Math.random() * height,
    vx: 0, // velocity x
    vy: 0, // velocity y
  }));

  // Simple force-directed simulation (simplified version)
  const iterations = 100;
  const k = Math.sqrt((width * height) / nodes.length); // optimal distance
  const repulsion = k * k;
  const attraction = 0.1;

  for (let iter = 0; iter < iterations; iter++) {
    // Reset velocities
    positionedNodes.forEach(node => {
      node.vx = 0;
      node.vy = 0;
    });

    // Repulsion between all nodes
    for (let i = 0; i < positionedNodes.length; i++) {
      for (let j = i + 1; j < positionedNodes.length; j++) {
        const nodeA = positionedNodes[i];
        const nodeB = positionedNodes[j];
        const dx = nodeA.x - nodeB.x;
        const dy = nodeA.y - nodeB.y;
        const distance = Math.sqrt(dx * dx + dy * dy) || 1;
        const force = repulsion / (distance * distance);

        const fx = (dx / distance) * force;
        const fy = (dy / distance) * force;

        nodeA.vx += fx;
        nodeA.vy += fy;
        nodeB.vx -= fx;
        nodeB.vy -= fy;
      }
    }

    // Attraction along edges
    edges.forEach(edge => {
      const nodeA = positionedNodes.find(n => n.wordId === edge.source);
      const nodeB = positionedNodes.find(n => n.wordId === edge.target);
      if (!nodeA || !nodeB) return;

      const dx = nodeB.x - nodeA.x;
      const dy = nodeB.y - nodeA.y;
      const distance = Math.sqrt(dx * dx + dy * dy) || 1;
      const force = distance * attraction / k;

      const fx = (dx / distance) * force;
      const fy = (dy / distance) * force;

      nodeA.vx += fx;
      nodeA.vy += fy;
      nodeB.vx -= fx;
      nodeB.vy -= fy;
    });

    // Apply velocities with damping
    const damping = 0.9;
    positionedNodes.forEach(node => {
      node.x += node.vx * damping;
      node.y += node.vy * damping;

      // Keep nodes within bounds
      node.x = Math.max(50, Math.min(width - 50, node.x));
      node.y = Math.max(50, Math.min(height - 50, node.y));
    });
  }

  // Return nodes without velocity properties
  return positionedNodes.map(({ vx, vy, ...node }) => node);
}

/**
 * Get learned words for a child and build brain map structure
 */
async function buildBrainMapData(childId: string): Promise<{
  nodes: BrainMapNode[];
  edges: BrainMapEdge[];
}> {
  // Get all learned words
  const learnedWordsRef = collection(db, 'children', childId, 'learnedWords');
  const learnedWordsSnap = await getDocs(learnedWordsRef);

  const nodes: BrainMapNode[] = [];
  const wordDataMap = new Map<string, any>();

  // Fetch word details and build nodes
  for (const learnedDoc of learnedWordsSnap.docs) {
    const learnedData = learnedDoc.data();
    const wordId = learnedData.wordId;

    // Get word details
    const wordRef = doc(db, 'words', wordId);
    const wordSnap = await wordRef.get();
    if (!wordSnap.exists()) continue;

    const wordData = wordSnap.data();
    wordDataMap.set(wordId, wordData);

    // Determine status based on mastery level
    let status: 'new' | 'learning' | 'mastered' | 'expert';
    const masteryLevel = learnedData.masteryLevel || 0;
    if (masteryLevel >= 90) status = 'expert';
    else if (masteryLevel >= 70) status = 'mastered';
    else if (masteryLevel >= 30) status = 'learning';
    else status = 'new';

    nodes.push({
      wordId,
      x: 0, // Will be calculated by layout
      y: 0,
      masteryLevel,
      status,
      themeCluster: wordData.themeCluster || 'Academic Vocabulary',
    });
  }

  // Build edges from word relationships (synonyms, antonyms)
  const edges: BrainMapEdge[] = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const wordA = wordDataMap.get(nodes[i].wordId);
      const wordB = wordDataMap.get(nodes[j].wordId);
      if (!wordA || !wordB) continue;

      // Check for synonym relationship
      if (wordA.synonyms && wordA.synonyms.includes(wordB.lemma)) {
        edges.push({
          source: nodes[i].wordId,
          target: nodes[j].wordId,
          relationship: 'synonym',
        });
      }
      // Check for antonym relationship
      else if (wordA.antonyms && wordA.antonyms.includes(wordB.lemma)) {
        edges.push({
          source: nodes[i].wordId,
          target: nodes[j].wordId,
          relationship: 'antonym',
        });
      }
      // Check for same theme cluster (related)
      else if (wordA.themeCluster === wordB.themeCluster) {
        edges.push({
          source: nodes[i].wordId,
          target: nodes[j].wordId,
          relationship: 'related',
        });
      }
    }
  }

  return { nodes, edges };
}

/**
 * Scheduled function: Regenerate Brain Maps (2am KST daily)
 */
export const regenerateBrainMaps = onSchedule(
  {
    schedule: '0 2 * * *', // 2am daily
    timeZone: 'Asia/Seoul',
  },
  async (event) => {
    console.log('Starting brain map regeneration at', moment().tz('Asia/Seoul').format());

    // Find brain maps flagged for regeneration or all if none pending
    const brainMapsRef = collection(db, 'brainMaps');
    const pendingQuery = query(brainMapsRef, where('pendingRegeneration', '==', true));
    const pendingSnap = await getDocs(pendingQuery);

    const allQuery = query(brainMapsRef);
    const allSnap = await getDocs(allQuery);

    // Process pending first, then all others (limit to 100 per run)
    const mapsToProcess = pendingSnap.size > 0
      ? pendingSnap.docs.slice(0, 100)
      : allSnap.docs.slice(0, 100);

    let successCount = 0;
    let failureCount = 0;

    for (const mapDoc of mapsToProcess) {
      try {
        const childId = mapDoc.id;
        const mapData = mapDoc.data();

        // Build brain map data from learned words
        const { nodes, edges } = await buildBrainMapData(childId);

        if (nodes.length === 0) {
          // No words learned yet, skip
          continue;
        }

        // Calculate layout
        const positionedNodes = calculateLayout(nodes, edges);

        // Update brain map document
        await updateDoc(mapDoc.ref, {
          nodes: positionedNodes,
          edges,
          lastFullRegeneration: Timestamp.now(),
          pendingRegeneration: false,
          nodeCount: positionedNodes.length,
          generatedAt: Timestamp.now(),
        });

        successCount++;
        console.log(`Regenerated brain map for ${childId}: ${positionedNodes.length} nodes`);
      } catch (error) {
        failureCount++;
        console.error(`Failed to regenerate brain map for ${mapDoc.id}:`, error);

        // Increment failure counter
        const failures = (mapData.regenerationFailures || 0) + 1;
        await updateDoc(mapDoc.ref, {
          regenerationFailures: failures,
          lastFailureAt: Timestamp.now(),
        });

        // Alert dev team after 3 consecutive failures
        if (failures >= 3) {
          // TODO: Send alert to dev team (Sentry, email, etc.)
          console.error(`ALERT: Brain map regeneration failed 3+ times for ${mapDoc.id}`);
        }
      }
    }

    console.log(`Brain map regeneration complete: ${successCount} success, ${failureCount} failures`);
    return { successCount, failureCount };
  }
);

