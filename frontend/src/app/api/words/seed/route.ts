/**
 * API Route: Seed Words
 * 
 * POST /api/words/seed
 * Seeds 10 sample words to Firestore (admin only)
 */

import { NextRequest, NextResponse } from 'next/server';
import { seedWords } from '../../../../../functions/src/words/seedWords';
import { adminAuth } from '@/lib/firebase/admin';
import { createServerLogger } from '@/lib/utils/logger';

const logger = createServerLogger();

export async function POST(request: NextRequest) {
  try {
    // Admin authentication check
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized - Missing or invalid authorization header' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    
    if (!adminAuth) {
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      );
    }

    let decodedToken;
    try {
      decodedToken = await adminAuth.verifyIdToken(token);
    } catch (error) {
      return NextResponse.json(
        { error: 'Unauthorized - Invalid token' },
        { status: 401 }
      );
    }

    // Check if user is admin
    const adminEmails = process.env.ADMIN_EMAILS?.split(',') || [];
    const user = await adminAuth.getUser(decodedToken.uid);
    
    if (!user.email || !adminEmails.includes(user.email)) {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      );
    }

    // Additional check: Only allow in development or with explicit flag
    if (process.env.NODE_ENV === 'production' && process.env.ALLOW_WORD_SEEDING !== 'true') {
      return NextResponse.json(
        { error: 'Seeding is disabled in production' },
        { status: 403 }
      );
    }

    const result = await seedWords();
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    logger.error('Error seeding words', error instanceof Error ? error : undefined);
    return NextResponse.json(
      { error: 'Failed to seed words', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}


