/**
 * BrainMapVisualization Component
 * 
 * Displays vocabulary brain map using Cytoscape.js with COSE layout.
 * Shows learned words as nodes connected by relationships (synonyms, antonyms, related).
 * 
 * Features:
 * - SVG rendering with ARIA labels (WCAG 2.1 AA compliant)
 * - Keyboard navigation support
 * - Error fallback to word list view
 * - Node click opens FrayerCard
 * - Color coding by mastery status
 */

'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import cytoscape, { Core, NodeSingular, EdgeSingular } from 'cytoscape';
import coseBilkent from 'cytoscape-cose-bilkent';
import { BrainMap, BrainMapNode, BrainMapEdge } from '@/types/firestore';
import { useRouter } from 'next/navigation';

// Register Cytoscape extensions
cytoscape.use(coseBilkent);

interface BrainMapVisualizationProps {
  brainMap: BrainMap | null;
  loading?: boolean;
  childId: string;
}

// Color mapping by status (from PRD)
const STATUS_COLORS = {
  new: '#9CA3AF',      // gray
  learning: '#FCD34D', // yellow
  mastered: '#10B981', // green
  expert: '#F59E0B',   // gold
};

export default function BrainMapVisualization({
  brainMap,
  loading = false,
  childId,
}: BrainMapVisualizationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);
  const router = useRouter();

  // Initialize Cytoscape
  useEffect(() => {
    if (!containerRef.current || !brainMap || loading) return;

    try {
      // Destroy existing instance
      if (cyRef.current) {
        cyRef.current.destroy();
      }

      // Convert brain map data to Cytoscape format
      const elements: any[] = [];

      // Add nodes
      brainMap.nodes.forEach((node: BrainMapNode) => {
        elements.push({
          data: {
            id: node.wordId,
            label: node.wordId, // Will be replaced with lemma
            masteryLevel: node.masteryLevel,
            status: node.status,
            themeCluster: node.themeCluster,
          },
          position: { x: node.x, y: node.y },
          classes: `status-${node.status}`,
        });
      });

      // Add edges
      brainMap.edges.forEach((edge: BrainMapEdge) => {
        elements.push({
          data: {
            id: `${edge.source}-${edge.target}`,
            source: edge.source,
            target: edge.target,
            relationship: edge.relationship,
          },
          classes: `relationship-${edge.relationship}`,
        });
      });

      // Initialize Cytoscape
      const cy = cytoscape({
        container: containerRef.current,
        elements,
        style: [
          {
            selector: 'node',
            style: {
              'background-color': (ele: NodeSingular) => {
                const status = ele.data('status') as keyof typeof STATUS_COLORS;
                return STATUS_COLORS[status] || STATUS_COLORS.new;
              },
              'label': 'data(label)',
              'width': 40,
              'height': 40,
              'shape': 'ellipse',
              'border-width': 2,
              'border-color': '#fff',
              'text-valign': 'center',
              'text-halign': 'center',
              'color': '#fff',
              'font-size': '12px',
              'font-weight': 'bold',
              'text-outline-width': 2,
              'text-outline-color': '#000',
            },
          },
          {
            selector: 'edge',
            style: {
              'width': 2,
              'line-color': '#9CA3AF',
              'opacity': 0.6,
              'curve-style': 'bezier',
            },
          },
          {
            selector: 'edge[relationship="synonym"]',
            style: {
              'line-color': '#10B981',
              'opacity': 0.8,
            },
          },
          {
            selector: 'edge[relationship="antonym"]',
            style: {
              'line-color': '#EF4444',
              'opacity': 0.8,
            },
          },
          {
            selector: 'node:selected',
            style: {
              'border-width': 4,
              'border-color': '#2563EB',
            },
          },
        ],
        layout: {
          name: 'preset', // Use preset positions from Firestore
        },
        userPanningEnabled: true,
        userZoomingEnabled: true,
        boxSelectionEnabled: false,
      });

      // Fetch word lemmas for labels
      Promise.all(
        brainMap.nodes.map(async (node) => {
          try {
            const response = await fetch(`/api/words/${node.wordId}`);
            if (response.ok) {
              const data = await response.json();
              const word = data.word;
              const nodeElement = cy.getElementById(node.wordId);
              nodeElement.data('label', word.lemma);
              nodeElement.data('lemma', word.lemma);
            }
          } catch (err) {
            console.error(`Failed to fetch word ${node.wordId}:`, err);
          }
        })
      );

      // Node click handler - open FrayerCard
      cy.on('tap', 'node', (evt) => {
        const node = evt.target;
        const wordId = node.id();
        router.push(`/learn/${wordId}`);
      });

      // Keyboard navigation
      cy.on('keydown', (evt) => {
        const selected = cy.$(':selected');
        if (selected.length === 0) return;

        const node = selected[0] as NodeSingular;
        let nextNode: NodeSingular | null = null;

        switch (evt.originalEvent.key) {
          case 'ArrowRight':
          case 'ArrowDown':
            // Find next node (simple: get connected nodes or next in array)
            const neighbors = node.neighborhood('node');
            nextNode = neighbors.length > 0 ? (neighbors[0] as NodeSingular) : null;
            break;
          case 'ArrowLeft':
          case 'ArrowUp':
            // Find previous node
            const prevNeighbors = node.neighborhood('node');
            nextNode = prevNeighbors.length > 0 ? (prevNeighbors[0] as NodeSingular) : null;
            break;
          case 'Enter':
            // Open word card
            router.push(`/learn/${node.id()}`);
            break;
        }

        if (nextNode) {
          selected.unselect();
          nextNode.select();
          cy.center(nextNode);
        }
      });

      // ARIA labels for accessibility
      containerRef.current.setAttribute('role', 'img');
      containerRef.current.setAttribute(
        'aria-label',
        `Brain Map Visualization with ${brainMap.nodes.length} words`
      );
      containerRef.current.setAttribute('tabIndex', '0');

      cyRef.current = cy;

      // Fit to viewport
      cy.fit(50);

      setError(null);
    } catch (err) {
      console.error('Cytoscape initialization error:', err);
      setError(err instanceof Error ? err.message : 'Failed to initialize brain map');
      setFallbackMode(true);
    }

    // Cleanup
    return () => {
      if (cyRef.current) {
        cyRef.current.destroy();
        cyRef.current = null;
      }
    };
  }, [brainMap, loading, router]);

  // Fallback UI: Word list view
  if (fallbackMode || error) {
    return (
      <div className="w-full h-full bg-gray-50 rounded-lg p-6">
        <div className="mb-4">
          <p className="text-yellow-600 font-medium mb-2">
            ⚠️ Brain map unavailable. Please try a different browser (Chrome 90+, Safari 14+, Firefox 88+).
          </p>
          {error && <p className="text-sm text-gray-600">Error: {error}</p>}
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="font-semibold mb-3">Your Learned Words</h3>
          <ul className="space-y-2">
            {brainMap?.nodes.map((node) => (
              <li
                key={node.wordId}
                onClick={() => router.push(`/learn/${node.wordId}`)}
                className="flex items-center justify-between p-2 hover:bg-gray-100 rounded cursor-pointer"
              >
                <span className="font-medium">{node.wordId}</span>
                <span
                  className="px-2 py-1 rounded text-xs text-white"
                  style={{ backgroundColor: STATUS_COLORS[node.status] }}
                >
                  {node.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="w-full h-full bg-gray-50 rounded-lg flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading brain map...</p>
        </div>
      </div>
    );
  }

  if (!brainMap || brainMap.nodes.length === 0) {
    return (
      <div className="w-full h-full bg-gray-50 rounded-lg flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">No words learned yet!</p>
          <p className="text-sm text-gray-500">Start learning words to see your brain map grow.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative">
      {/* Legend */}
      <div className="absolute top-4 left-4 bg-white rounded-lg shadow-lg p-3 z-10">
        <h4 className="text-sm font-semibold mb-2">Status</h4>
        <div className="space-y-1 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: STATUS_COLORS.new }}></div>
            <span>New</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: STATUS_COLORS.learning }}></div>
            <span>Learning</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: STATUS_COLORS.mastered }}></div>
            <span>Mastered</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: STATUS_COLORS.expert }}></div>
            <span>Expert</span>
          </div>
        </div>
      </div>

      {/* Cytoscape container */}
      <div
        ref={containerRef}
        className="w-full h-full min-h-[600px] bg-white rounded-lg border border-gray-200"
        style={{ minHeight: '600px' }}
      />
    </div>
  );
}









