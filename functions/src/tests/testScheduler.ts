/**
 * Monthly Test Scheduler
 * 
 * Scheduled functions to open and close monthly Big 3 benchmark tests
 * as per PRD Section 4.6
 */

import { onSchedule } from 'firebase-functions/v2/scheduler';
import { Timestamp } from 'firebase-admin/firestore';
import { db } from '../config/firebase';
import * as moment from 'moment-timezone';

/**
 * Scheduled function: Open monthly tests (25th at midnight KST)
 * Creates available test entries for all premium children
 */
export const openMonthlyTests = onSchedule(
  {
    schedule: '0 0 25 * *', // 25th of every month at 00:00 KST
    timeZone: 'Asia/Seoul',
  },
  async (event) => {
    const now = Timestamp.now();
    const testMonth = moment().tz('Asia/Seoul').format('YYYY-MM');
    
    console.log(`Opening monthly tests for ${testMonth}`);

    // Get all premium children
    const children = await db.collection('children')
      .where('accountStatus', '==', 'premium')
      .get();

    console.log(`Found ${children.size} premium children`);

    const batch = db.batch();
    let count = 0;

    for (const childDoc of children.docs) {
      const childId = childDoc.id;
      const availableTestRef = db.collection('availableTests').doc(childId);

      // Check if test already exists for this month
      const existingTest = await availableTestRef.get();
      if (existingTest.exists) {
        const existingData = existingTest.data();
        if (existingData?.testMonth === testMonth) {
          console.log(`Test already exists for child ${childId} in ${testMonth}`);
          continue;
        }
      }

      // Create available test entry
      batch.set(availableTestRef, {
        childId,
        testMonth,
        available: true,
        opened: now,
        createdAt: now,
      });

      count++;
    }

    await batch.commit();
    console.log(`Opened ${count} monthly tests for ${testMonth}`);
  }
);

/**
 * Scheduled function: Close monthly tests (Last day at 11:59pm KST)
 * Runs on days 28-31 to catch month end
 */
export const closeMonthlyTests = onSchedule(
  {
    schedule: '59 23 28-31 * *', // 11:59pm on days 28-31
    timeZone: 'Asia/Seoul',
  },
  async (event) => {
    const today = moment().tz('Asia/Seoul');
    const tomorrow = moment(today).add(1, 'day');

    // Only close if tomorrow is a new month
    if (tomorrow.month() !== today.month()) {
      const now = Timestamp.now();
      const testMonth = today.format('YYYY-MM');
      
      console.log(`Closing monthly tests for ${testMonth}`);

      // Find all available tests
      const availableTests = await db.collection('availableTests')
        .where('available', '==', true)
        .where('testMonth', '==', testMonth)
        .get();

      console.log(`Found ${availableTests.size} tests to close`);

      const batch = db.batch();
      availableTests.docs.forEach((doc) => {
        batch.update(doc.ref, {
          available: false,
          closed: now,
          updatedAt: now,
        });
      });

      await batch.commit();
      console.log(`Closed ${availableTests.size} monthly tests for ${testMonth}`);
    } else {
      console.log('Not end of month yet, skipping close');
    }
  }
);









