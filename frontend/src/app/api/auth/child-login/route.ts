/**
 * Child Login API Route
 * 
 * Handles child login by username + PIN
 * Uses HTTP calls to Cloud Functions (server-side compatible)
 */

import { NextRequest, NextResponse } from 'next/server';
import { childLoginSchema } from '@/types/validation';
import { translateFirebaseError } from '@/lib/utils/errors';
import { getCloudFunctionUrl } from '@/lib/firebase/admin';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate input
    const validatedData = childLoginSchema.parse(body);
    const { username, pin } = validatedData;

    // Step 1: Lookup childId by username
    const lookupUrl = getCloudFunctionUrl('lookupChildByUsername');
    const lookupResponse = await fetch(lookupUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        data: { username },
      }),
    });

    if (!lookupResponse.ok) {
      const error = await lookupResponse.json();
      return NextResponse.json(
        {
          success: false,
          error: error.error?.code || 'USERNAME_NOT_FOUND',
          message: error.error?.message || 'Username not found.',
        },
        { status: 404 }
      );
    }

    const lookupResult = await lookupResponse.json();
    const { childId, displayName } = lookupResult.result as { childId: string; displayName: string };

    // Step 2: Verify PIN
    const pinUrl = getCloudFunctionUrl('handlePINAttempt');
    const pinResponse = await fetch(pinUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        data: { childId, pin },
      }),
    });

    const pinResult = await pinResponse.json();
    
    if (!pinResponse.ok || !pinResult.result?.success) {
      return NextResponse.json(
        {
          success: false,
          error: pinResult.error?.code || 'INVALID_PIN',
          message: pinResult.error?.message || pinResult.result?.message || 'Incorrect PIN. Please try again.',
          attemptsRemaining: pinResult.result?.attemptsRemaining,
          lockedUntil: pinResult.result?.lockedUntil,
        },
        { status: 401 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        childId,
        displayName,
        message: 'Login successful',
      },
      { status: 200 }
    );
  } catch (error: any) {
    // Handle validation errors
    if (error.name === 'ZodError') {
      return NextResponse.json(
        {
          success: false,
          error: 'VALIDATION_ERROR',
          message: error.errors[0]?.message || 'Please check your input.',
        },
        { status: 400 }
      );
    }

    // Handle network errors
    if (error.message?.includes('fetch')) {
      return NextResponse.json(
        {
          success: false,
          error: 'NETWORK_ERROR',
          message: 'Unable to connect to server. Please try again later.',
        },
        { status: 503 }
      );
    }

    // Handle other errors
    const errorMessage = translateFirebaseError(error, 'en');
    return NextResponse.json(
      {
        success: false,
        error: error.code || 'LOGIN_ERROR',
        message: errorMessage,
      },
      { status: 401 }
    );
  }
}


