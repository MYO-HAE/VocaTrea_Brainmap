/**
 * Firestore Circuit Breaker
 * 
 * Prevents Firestore quota exhaustion by throttling non-critical operations
 * See PRD Section 5.5
 */

import { db } from '../config/firebase';
import { FieldValue } from 'firebase-admin/firestore';

/**
 * Operation priority levels
 */
export enum OperationPriority {
  HIGH = 'high',
  MEDIUM = 'medium',
  LOW = 'low',
}

/**
 * Circuit breaker state
 */
interface CircuitBreakerState {
  isOpen: boolean;
  failureCount: number;
  lastFailureTime: number;
  threshold: number; // reads/sec threshold
}

/**
 * Circuit breaker instance
 */
class FirestoreCircuitBreaker {
  private state: CircuitBreakerState = {
    isOpen: false,
    failureCount: 0,
    lastFailureTime: 0,
    threshold: 450, // reads/sec threshold (PRD: 450)
  };

  /**
   * Execute operation with circuit breaker protection
   */
  async execute<T>(
    operation: () => Promise<T>,
    priority: OperationPriority = OperationPriority.MEDIUM
  ): Promise<T> {
    // Check if circuit is open
    if (this.state.isOpen) {
      const timeSinceLastFailure = Date.now() - this.state.lastFailureTime;

      // If less than 1 minute since last failure, throttle low-priority operations
      if (timeSinceLastFailure < 60000) {
        if (priority === OperationPriority.LOW) {
          throw new Error('Service temporarily throttled. Please try again later.');
        }
      } else {
        // Reset circuit after 1 minute
        this.state.isOpen = false;
        this.state.failureCount = 0;
      }
    }

    try {
      const result = await operation();
      // Success: reset failure count
      this.state.failureCount = 0;
      this.state.isOpen = false;
      return result;
    } catch (error: any) {
      // Check if it's a resource-exhausted error
      if (error.code === 'resource-exhausted' || error.message?.includes('quota')) {
        this.state.failureCount++;
        this.state.lastFailureTime = Date.now();

        // Open circuit after 5 consecutive failures
        if (this.state.failureCount >= 5) {
          this.state.isOpen = true;
          await this.alertDevTeam('firestore_quota_exceeded', {
            readsPerSec: 'approaching 500',
            action: 'throttling non-critical operations',
            failureCount: this.state.failureCount,
          });
        }
      }

      throw error;
    }
  }

  /**
   * Alert dev team (stub implementation)
   */
  private async alertDevTeam(event: string, data: Record<string, any>): Promise<void> {
    // Log to Firestore for monitoring
    await db.collection('alerts').add({
      event,
      data,
      timestamp: FieldValue.serverTimestamp(),
      severity: 'high',
    });

    // In production, send to Slack/PagerDuty/etc
    console.error(`[ALERT] ${event}:`, data);
  }

  /**
   * Get current circuit breaker state
   */
  getState(): CircuitBreakerState {
    return { ...this.state };
  }

  /**
   * Reset circuit breaker (for testing/admin use)
   */
  reset(): void {
    this.state = {
      isOpen: false,
      failureCount: 0,
      lastFailureTime: 0,
      threshold: 450,
    };
  }
}

// Singleton instance
export const circuitBreaker = new FirestoreCircuitBreaker();

/**
 * Helper function to classify operation priority
 */
export function getOperationPriority(operation: string): OperationPriority {
  const highPriorityOps = ['login', 'testSubmission', 'payment', 'createPayment'];
  const lowPriorityOps = ['leaderboardUpdate', 'brainMapPNGCache', 'analytics'];

  if (highPriorityOps.includes(operation)) {
    return OperationPriority.HIGH;
  } else if (lowPriorityOps.includes(operation)) {
    return OperationPriority.LOW;
  } else {
    return OperationPriority.MEDIUM;
  }
}








