/**
 * Firebase Cloud Functions for BrainMap Vocab
 * 
 * This file exports all cloud functions for the application.
 * Functions are organized by feature in separate modules.
 */

// Auth functions
export { handlePINAttempt } from './auth/pinAuth';
export { createChild, resetChildPIN } from './auth/childManagement';
export { lookupChildByUsername } from './auth/usernameLookup';
export { createParentAccount } from './auth/parentManagement';

// Trial functions
export { checkTrialExpirations } from './trial/checkExpiredTrials';

// Word functions
export { seedWords } from './words/seedWords';

// Brain map functions
export { regenerateBrainMaps } from './brainmap/regenerateBrainMaps';
export { onWordLearned } from './brainmap/incrementalUpdate';

// AI functions (Phase 5)
export { evaluateSentence } from './ai/evaluateSentence';
export { resetDailyAICounters } from './ai/resetCounters';
export { processEvaluationQueue } from './ai/processQueue';

// Test functions (Phase 6)
export { openMonthlyTests, closeMonthlyTests } from './tests/testScheduler';
export { startMonthlyTest } from './tests/startTest';
export { submitMonthlyTest } from './tests/submitTest';

// Payment functions (Phase 8)
export { createPayment } from './payments/createPayment';
export { handlePaymentSuccess } from './payments/handlePaymentSuccess';
export { handlePaymentFailed } from './payments/handlePaymentFailed';
export { retryPayment } from './payments/retryPayment';
export { requestRefund } from './payments/requestRefund';
export { checkGracePeriodExpirations } from './payments/gracePeriod';

// Feature flags (Phase 8)
export { updateFeatureFlag, getFeatureFlags, isFeatureEnabled } from './featureFlags/featureFlags';

// Engagement functions (Phase 9)
export { detectLowEngagement } from './engagement/lowEngagement';
export { checkMilestoneAchievements } from './engagement/bonusWordPacks';

// Dashboard functions
export { updateParentDashboardCache } from './dashboard/updateCache';

// Circuit breaker is exported for use in other modules but not as a Cloud Function
