/**
 * API Route: PATCH /api/dashboard/email-settings
 * 
 * Updates email digest frequency and notification preferences
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase/config';
import { doc, updateDoc } from 'firebase/firestore';

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { parentId, emailDigestFrequency, notificationPreferences } = body;

    if (!parentId) {
      return NextResponse.json(
        { error: 'Missing parentId', code: 'MISSING_PARAMS' },
        { status: 400 }
      );
    }

    // Validate frequency
    if (emailDigestFrequency && !['daily', 'weekly', 'monthly'].includes(emailDigestFrequency)) {
      return NextResponse.json(
        { error: 'Invalid emailDigestFrequency', code: 'INVALID_PARAMS' },
        { status: 400 }
      );
    }

    // Update parent document
    const parentRef = doc(db, 'parents', parentId);
    const updateData: any = {};

    if (emailDigestFrequency) {
      updateData.emailDigestFrequency = emailDigestFrequency;
    }

    if (notificationPreferences) {
      updateData.notificationPreferences = notificationPreferences;
    }

    updateData.updatedAt = new Date();

    await updateDoc(parentRef, updateData);

    return NextResponse.json({
      success: true,
      message: 'Email settings updated',
    });

  } catch (error: any) {
    console.error('Error updating email settings:', error);
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR', details: error.message },
      { status: 500 }
    );
  }
}









