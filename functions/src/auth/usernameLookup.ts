/**
 * Username to ChildId Lookup
 * 
 * Helper function to find childId by username for login
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { db } from '../config/firebase';

interface UsernameLookupRequest {
  username: string;
}

interface UsernameLookupResponse {
  childId: string;
  displayName: string;
}

/**
 * Lookup childId by username
 * Used for child login flow
 */
export const lookupChildByUsername = onCall(async (request): Promise<UsernameLookupResponse> => {
  const { username } = request.data as UsernameLookupRequest;

  if (!username || username.length < 3) {
    throw new HttpsError('invalid-argument', 'Invalid username');
  }

  // Find child by username
  const children = await db.collection('children')
    .where('username', '==', username)
    .limit(1)
    .get();

  if (children.empty) {
    throw new HttpsError('not-found', 'Username not found');
  }

  const childDoc = children.docs[0];
  const childData = childDoc.data();

  return {
    childId: childDoc.id,
    displayName: childData.displayName,
  };
});









