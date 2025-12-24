/**
 * Shared Type Definitions for Cloud Functions
 */

export interface BrainMapNode {
  wordId: string;
  x: number;
  y: number;
  masteryLevel: number;
  status: 'new' | 'learning' | 'mastered' | 'expert';
  themeCluster: string;
}

export interface BrainMapEdge {
  source: string;
  target: string;
  relationship: 'synonym' | 'antonym' | 'related';
}

export interface Word {
  wordId?: string;
  lemma: string;
  cefr: string;
  level: number;
  definitionEn: string;
  definitionKo: string;
  exampleSentences?: string[];
  nonExamples?: string[];
  visualUrl: string;
  audioUrl?: string;
  audioProvider?: string;
  themeCluster: string;
  tags?: string[];
  difficulty?: string;
  frequency?: number;
  synonyms?: string[];
  antonyms?: string[];
  curationStatus: 'pending' | 'reviewed' | 'approved';
  reviewedBy?: string;
  reviewedAt?: any;
  createdAt?: any;
  updatedAt?: any;
}

