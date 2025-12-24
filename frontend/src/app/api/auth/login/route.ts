/**
 * Parent Login API Route
 * 
 * Authenticates parent using Firebase Auth
 */

import { NextRequest, NextResponse } from 'next/server';
import { parentLoginSchema } from '@/types/validation';
import { translateFirebaseError } from '@/lib/utils/errors';
import { createServerLogger } from '@/lib/utils/logger';

const logger = createServerLogger();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate input
    const validatedData = parentLoginSchema.parse(body);
    const { email, password } = validatedData;

    // For MVP, authentication should be handled client-side with Firebase Auth
    // This API route is a placeholder - actual login happens in the component
    // The component uses signInWithEmailAndPassword directly from Firebase Auth
    
    // Return success to allow client-side auth flow
    return NextResponse.json(
      {
        success: true,
        message: 'Please use Firebase Auth client SDK for login',
      },
      { status: 200 }
    );
  } catch (error: any) {
    logger.error('Login error', error instanceof Error ? error : undefined);

    // Handle validation errors
    if (error.name === 'ZodError') {
      return NextResponse.json(
        {
          success: false,
          error: 'VALIDATION_ERROR',
          message: error.errors[0]?.message || '입력 정보를 확인해주세요.',
        },
        { status: 400 }
      );
    }

    // Handle Firebase errors
    const errorMessage = translateFirebaseError(error, 'ko');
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

