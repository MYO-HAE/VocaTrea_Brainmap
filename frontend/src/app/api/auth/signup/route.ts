/**
 * Parent Signup API Route
 * 
 * Creates a new parent account with Firebase Auth and Firestore
 * Calls Cloud Function to handle account creation
 */

import { NextRequest, NextResponse } from 'next/server';
import { parentSignupSchema } from '@/types/validation';
import { translateFirebaseError } from '@/lib/utils/errors';
import { getCloudFunctionUrl } from '@/lib/firebase/admin';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate input
    const validatedData = parentSignupSchema.parse(body);
    const { email, password, displayName, phoneNumber } = validatedData;

    // Call Cloud Function to create parent account
    const functionUrl = getCloudFunctionUrl('createParentAccount');
    
    const response = await fetch(functionUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        data: {
          email,
          password,
          displayName,
          phoneNumber,
        },
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      // Handle Cloud Function errors
      const error = result.error || {};
      return NextResponse.json(
        {
          success: false,
          error: error.code || 'SIGNUP_ERROR',
          message: error.message || '회원가입 중 오류가 발생했습니다.',
        },
        { status: response.status }
      );
    }

    return NextResponse.json(
      {
        success: true,
        userId: result.result?.parentId,
        email: result.result?.email,
        message: '회원가입이 완료되었습니다.',
      },
      { status: 201 }
    );
  } catch (error: any) {
    // Handle validation errors
    if (error.name === 'ZodError') {
      return NextResponse.json(
        {
          success: false,
          error: 'VALIDATION_ERROR',
          message: error.errors[0]?.message || '입력 정보를 확인해주세요.',
          details: error.errors,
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
          message: '서버에 연결할 수 없습니다. 잠시 후 다시 시도해주세요.',
        },
        { status: 503 }
      );
    }

    // Handle other errors
    const errorMessage = translateFirebaseError(error, 'ko');
    return NextResponse.json(
      {
        success: false,
        error: error.code || 'SIGNUP_ERROR',
        message: errorMessage,
      },
      { status: 400 }
    );
  }
}

