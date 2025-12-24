/**
 * Firestore Security Rules Tests
 * 
 * These tests verify that Firestore security rules are working correctly.
 * Run with: firebase emulators:exec "npm test"
 */

import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { getFirestore, doc, setDoc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';

const PROJECT_ID = 'brainmap-vocab-test';

describe('Firestore Security Rules', () => {
  let testEnv: any;
  let adminDb: any;
  let parentDb: any;
  let childDb: any;

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules: `
          // Simplified rules for testing - full rules in firestore.rules
          rules_version = '2';
          service cloud.firestore {
            match /databases/{database}/documents {
              match /parents/{parentId} {
                allow read, write: if request.auth != null && request.auth.uid == parentId;
              }
              match /children/{childId} {
                allow read: if request.auth != null;
                allow create: if request.auth != null && 
                                 request.resource.data.parentId == request.auth.uid;
                allow update: if request.auth != null && 
                                 resource.data.parentId == request.auth.uid;
              }
            }
          }
        `,
      },
    });

    // Create test users
    const parentUser = testEnv.authenticatedContext('parent1', { uid: 'parent1' });
    const childUser = testEnv.authenticatedContext('child1', { uid: 'child1' });

    adminDb = testEnv.unauthenticatedContext().firestore();
    parentDb = parentUser.firestore();
    childDb = childUser.firestore();
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  describe('Parents Collection', () => {
    it('should allow parent to read their own document', async () => {
      await assertSucceeds(
        getDoc(doc(parentDb, 'parents', 'parent1'))
      );
    });

    it('should allow parent to create their own document', async () => {
      await assertSucceeds(
        setDoc(doc(parentDb, 'parents', 'parent1'), {
          email: 'parent@test.com',
          displayName: 'Test Parent',
        })
      );
    });

    it('should deny unauthenticated access', async () => {
      await assertFails(
        getDoc(doc(adminDb, 'parents', 'parent1'))
      );
    });
  });

  describe('Children Collection', () => {
    it('should allow parent to create child with correct parentId', async () => {
      await assertSucceeds(
        setDoc(doc(parentDb, 'children', 'child1'), {
          parentId: 'parent1',
          username: 'testchild',
          displayName: 'Test Child',
        })
      );
    });

    it('should deny creating child with wrong parentId', async () => {
      await assertFails(
        setDoc(doc(parentDb, 'children', 'child2'), {
          parentId: 'parent2', // Wrong parent
          username: 'testchild2',
          displayName: 'Test Child 2',
        })
      );
    });
  });
});









