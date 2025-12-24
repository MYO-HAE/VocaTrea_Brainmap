/**
 * Firestore Data Type Definitions
 * 
 * TypeScript interfaces matching the Firestore schema from PRD Section 5.2
 */

import { Timestamp } from 'firebase/firestore';

// Parent Account
export interface Parent {
  schemaVersion: number;
  email: string;
  passwordHash?: string; // Only in backend
  displayName: string;
  phoneNumber?: string;
  
  // Subscription
  subscriptionStatus: 'trial' | 'premium' | 'cancelled' | 'grace_period' | 'trial_expired';
  subscriptionTier?: 'monthly' | 'quarterly' | 'annual';
  subscriptionStartedAt?: Timestamp;
  subscriptionExpiresAt?: Timestamp;
  
  // Trial tracking
  trialStartedAt: Timestamp | null;
  trialEndsAt: Timestamp | null;
  accountCreatedAt: Timestamp;
  
  // Payment
  tossCustomerId?: string;
  paymentMethod?: string;
  lastPaymentDate?: Timestamp;
  nextBillingDate?: Timestamp;
  
  // Grace period
  gracePeriodEndsAt?: Timestamp | null;
  paymentRetryCount?: number;
  
  // Email tracking
  emailStatus?: 'active' | 'bounced' | 'complained';
  emailBounceReason?: 'Permanent' | 'Transient' | null;
  lastEmailSentAt?: Timestamp;
  totalEmailsSent?: number;
  emailBounceNotified?: boolean;
  
  // Preferences
  emailDigestFrequency?: 'daily' | 'weekly' | 'monthly';
  notificationPreferences?: {
    lowEngagement: boolean;
    testResults: boolean;
    weeklyReport: boolean;
  };
  
  // Denormalized cache
  childrenSummary?: ChildSummary[];
  
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Child Summary (cached in parent document)
export interface ChildSummary {
  childId: string;
  name: string;
  weeklyWords: number;
  currentStreak: number;
  big3ReadinessScore: number;
  lastTestScore?: number;
  totalWordsLearned: number;
  lastUpdated: Timestamp;
}

// Child Account
export interface Child {
  schemaVersion: number;
  parentId: string;
  username: string;
  displayName: string;
  
  // Authentication
  authMethod: 'pin';
  pinHash?: string; // Only in backend
  pinAttempts: number;
  pinLockedUntil: Timestamp | null;
  lastFailedAttempt: Timestamp | null;
  
  // Profile
  gradeLevel: number;
  birthDate: string; // YYYY-MM-DD
  currentLevel: number; // 2-4
  
  // Diagnostic
  diagnosticTestCompleted?: boolean;
  diagnosticTestScore?: number;
  diagnosticTestConfidence?: 'high' | 'medium' | 'low';
  skippedDiagnostic?: boolean;
  
  // Progress
  totalWordsLearned: number;
  masteredWords: number;
  currentStreak: number;
  longestStreak: number;
  
  // AI usage
  dailyAIEvaluations?: {
    count: number;
    date: string; // YYYY-MM-DD in KST
  };
  
  // Engagement
  lastLogin?: Timestamp;
  totalLoginDays?: number;
  totalMinutesLearned?: number;
  
  // Onboarding
  onboarding?: {
    completed: boolean;
    completedAt: Timestamp;
    skipped: boolean;
  };
  
  // Account status
  accountStatus: 'trial' | 'premium' | 'demo';
  
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Word (Master Database)
export interface Word {
  schemaVersion: number;
  wordId?: string; // Optional - document ID can be used as wordId
  lemma: string;
  cefr: string;
  level: number;
  
  // Frayer Model content
  definitionEn: string;
  definitionKo: string;
  exampleSentences: string[];
  nonExamples: string[];
  visualUrl: string;
  
  // Audio
  audioUrl?: string;
  audioProvider?: string;
  
  // Metadata
  themeCluster: string;
  tags?: string[];
  difficulty?: string;
  frequency?: number;
  synonyms?: string[];
  antonyms?: string[];
  
  // Curation
  curationStatus: 'pending' | 'reviewed' | 'approved';
  reviewedBy?: string;
  reviewedAt?: Timestamp;
  
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Brain Map
export interface BrainMap {
  schemaVersion: number;
  childId: string;
  nodes: BrainMapNode[];
  edges: BrainMapEdge[];
  lastFullRegeneration: Timestamp;
  lastIncrementalUpdate?: Timestamp;
  pendingRegeneration: boolean;
  nodeCount: number;
  generatedAt: Timestamp;
}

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

// Test (Monthly benchmark)
export interface Test {
  schemaVersion: number;
  childId: string;
  testMonth: string; // YYYY-MM
  testStartedAt: Timestamp;
  testCompletedAt?: Timestamp;
  
  level: number;
  gradeLevel: number;
  
  questions: TestQuestion[];
  
  // Scoring
  rawScore?: number;
  percentageScore?: number;
  big3Threshold?: number;
  big3ReadinessScore?: number;
  
  // Metadata
  durationSeconds?: number;
  completedEarly?: boolean;
  
  createdAt: Timestamp;
}

export interface TestQuestion {
  questionId: string;
  wordId: string;
  type: 'multiple_choice' | 'sentence_completion' | 'synonym_antonym';
  correctAnswer: string;
  userAnswer?: string;
  correct?: boolean;
  timeSpent?: number;
}

// Mission Types
export type MissionType = 'speed_challenge' | 'sentence_builder' | 'connection_quest';

export interface Mission {
  schemaVersion: number;
  missionId: string;
  childId: string;
  missionType: MissionType;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  
  // Mission-specific data
  missionData: SpeedChallengeData | SentenceBuilderData | ConnectionQuestData;
  
  // Results
  score?: number;
  maxScore?: number;
  completedAt?: Timestamp;
  durationSeconds?: number;
  
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Speed Challenge Mission Data
export interface SpeedChallengeData {
  questions: SpeedChallengeQuestion[];
  timeLimit: number; // 30 seconds
  startedAt?: Timestamp;
}

export interface SpeedChallengeQuestion {
  questionId: string;
  wordId: string;
  word: string;
  options: string[]; // 4 options including correct definition
  correctAnswer: string;
  userAnswer?: string;
  correct?: boolean;
}

// Sentence Builder Mission Data
export interface SentenceBuilderData {
  wordId: string;
  word: string;
  definition: string;
  sentence?: string; // User's submitted sentence
  evaluationResult?: SentenceEvaluationResult;
}

export interface SentenceEvaluationResult {
  correct: boolean;
  feedback: string;
  timestamp: Timestamp;
  flagged?: boolean; // Content moderation flag
}

// Connection Quest Mission Data
export interface ConnectionQuestData {
  startWord: string;
  startWordId: string;
  targetWord?: string;
  targetWordId?: string;
  chain: ConnectionQuestLink[]; // User's submitted chain
  maxLength: number;
  validated?: boolean;
  validationResult?: ConnectionQuestValidation;
}

export interface ConnectionQuestLink {
  wordId: string;
  word: string;
  relationship: 'synonym' | 'antonym' | 'related';
}

export interface ConnectionQuestValidation {
  valid: boolean;
  score: number; // Points based on chain length
  feedback: string;
}

// AI Evaluation Queue (for retry mechanism)
export interface EvaluationQueue {
  queueId: string;
  childId: string;
  wordId: string;
  sentence: string;
  attempts: number;
  maxAttempts: number;
  priority: 'high' | 'normal';
  status: 'pending' | 'completed' | 'failed';
  createdAt: Timestamp;
  lastAttempt?: Timestamp;
  completedAt?: Timestamp;
}

