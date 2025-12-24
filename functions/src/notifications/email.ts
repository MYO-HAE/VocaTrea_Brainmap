/**
 * Email Notification Functions
 * 
 * Handles sending emails via SendGrid
 * All emails to parents are in Korean
 */

import { db } from '../config/firebase';
import { Timestamp } from 'firebase-admin/firestore';

// Initialize SendGrid
let sgMail: any = null;
try {
  sgMail = require('@sendgrid/mail');
  if (process.env.SENDGRID_API_KEY) {
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);
  }
} catch (error) {
  console.warn('SendGrid not available:', error);
}

/**
 * Helper function to send email via SendGrid
 */
async function sendEmail(
  to: string,
  subject: string,
  htmlContent: string,
  textContent?: string
): Promise<void> {
  if (!sgMail || !process.env.SENDGRID_API_KEY) {
    console.log('SendGrid not configured. Email stub:', { to, subject, htmlContent });
    return;
  }

  const fromEmail = process.env.SENDGRID_FROM_EMAIL || 'noreply@brainmap.co.kr';

  try {
    await sgMail.send({
      to,
      from: fromEmail,
      subject,
      text: textContent || htmlContent.replace(/<[^>]*>/g, ''),
      html: htmlContent,
    });
  } catch (error: any) {
    console.error('SendGrid error:', error);
    // Don't throw - log and continue (graceful degradation)
    if (error.response) {
      console.error('SendGrid response:', error.response.body);
    }
  }
}

/**
 * Send test results email to parent (Korean)
 * 
 * This is a stub implementation. In production, integrate with SendGrid API.
 * See PRD Section 4.6 and Appendix G for email template examples.
 */
export async function sendTestResultsEmail(
  parentId: string,
  childId: string,
  testResults: {
    testMonth: string;
    rawScore: number;
    percentageScore: number;
    big3ReadinessScore: number;
    big3Threshold: number;
    gradeLevel: number;
    currentLevel: number;
  }
): Promise<void> {
  // Get parent document
  const parentDoc = await db.collection('parents').doc(parentId).get();
  if (!parentDoc.exists) {
    throw new Error('Parent not found');
  }

  const parent = parentDoc.data()!;
  const email = parent.email;

  // Get child document for name
  const childDoc = await db.collection('children').doc(childId).get();
  if (!childDoc.exists) {
    throw new Error('Child not found');
  }

  const child = childDoc.data()!;
  const childName = child.displayName;

  // Check if parent has email notifications enabled
  if (parent.emailStatus === 'bounced' || parent.emailStatus === 'complained') {
    console.log(`Skipping email to ${email} - status: ${parent.emailStatus}`);
    return;
  }

  // Determine readiness status
  let readinessStatus: string;
  let statusColor: string;
  if (testResults.big3ReadinessScore < 60) {
    readinessStatus = '기초 실력 부족';
    statusColor = 'red';
  } else if (testResults.big3ReadinessScore < 75) {
    readinessStatus = '입학 가능 수준 근접';
    statusColor = 'yellow';
  } else if (testResults.big3ReadinessScore < 90) {
    readinessStatus = '입학 가능';
    statusColor = 'green';
  } else {
    readinessStatus = '상위권 입학 가능';
    statusColor = 'gold';
  }

  // TODO: Integrate with SendGrid API
  // For now, log the email content
  const emailContent = {
    to: email,
    subject: `${childName}님의 ${testResults.testMonth} Big 3 준비도 테스트 결과 📊`,
    template: 'test_results',
    data: {
      childName,
      testMonth: testResults.testMonth,
      rawScore: testResults.rawScore,
      percentageScore: testResults.percentageScore,
      big3ReadinessScore: testResults.big3ReadinessScore,
      readinessStatus,
      statusColor,
      big3Threshold: testResults.big3Threshold,
      gradeLevel: testResults.gradeLevel,
      currentLevel: testResults.currentLevel,
    },
  };

  // Generate HTML email content
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #2563EB; color: white; padding: 20px; text-align: center; }
        .content { background-color: #f9fafb; padding: 20px; }
        .score { font-size: 24px; font-weight: bold; color: ${statusColor === 'red' ? '#EF4444' : statusColor === 'yellow' ? '#FCD34D' : statusColor === 'green' ? '#10B981' : '#F59E0B'}; }
        .footer { text-align: center; padding: 20px; color: #6B7280; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Big 3 준비도 테스트 결과</h1>
        </div>
        <div class="content">
          <p>안녕하세요 ${parent.displayName}님,</p>
          <p>${childName}님의 ${testResults.testMonth} Big 3 준비도 테스트 결과를 알려드립니다.</p>
          <h2>테스트 결과</h2>
          <p><strong>원점수:</strong> ${testResults.rawScore}점</p>
          <p><strong>백분율:</strong> ${testResults.percentageScore}%</p>
          <p><strong>Big 3 준비도 점수:</strong> <span class="score">${testResults.big3ReadinessScore}점</span></p>
          <p><strong>준비도 상태:</strong> ${readinessStatus}</p>
          <p><strong>Big 3 기준선:</strong> ${testResults.big3Threshold}점</p>
          <p><strong>학년:</strong> ${testResults.gradeLevel}학년</p>
          <p><strong>현재 레벨:</strong> ${testResults.currentLevel}</p>
        </div>
        <div class="footer">
          <p>BrainMap Vocab</p>
        </div>
      </div>
    </body>
    </html>
  `;

  await sendEmail(email, emailContent.subject, htmlContent);

  // Update parent's email tracking
  await parentDoc.ref.update({
    lastEmailSentAt: Timestamp.now(),
    totalEmailsSent: (parent.totalEmailsSent || 0) + 1,
    updatedAt: Timestamp.now(),
  });
}

/**
 * Send low engagement alert email (Korean)
 */
export async function sendLowEngagementEmail(
  parentId: string,
  childId: string,
  daysInactive: number
): Promise<void> {
  // Get parent document
  const parentDoc = await db.collection('parents').doc(parentId).get();
  if (!parentDoc.exists) {
    throw new Error('Parent not found');
  }

  const parent = parentDoc.data()!;
  const email = parent.email;

  // Get child document for name
  const childDoc = await db.collection('children').doc(childId).get();
  if (!childDoc.exists) {
    throw new Error('Child not found');
  }

  const child = childDoc.data()!;
  const childName = child.displayName;

  // Check if parent has email notifications enabled
  if (parent.emailStatus === 'bounced' || parent.emailStatus === 'complained') {
    console.log(`Skipping email to ${email} - status: ${parent.emailStatus}`);
    return;
  }

  const emailContent = {
    to: email,
    subject: `${childName}님이 7일간 학습하지 않았습니다`,
    template: 'low_engagement_alert',
    data: {
      childName,
      daysInactive,
      displayName: parent.displayName,
      // Include re-engagement message
      message: `${childName}님이 최근 ${daysInactive}일간 로그인하지 않았습니다. 학습 습관 유지를 위해 하루 10분씩 꾸준히 학습해보세요!`,
    },
  };

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #F59E0B; color: white; padding: 20px; text-align: center; }
        .content { background-color: #f9fafb; padding: 20px; }
        .footer { text-align: center; padding: 20px; color: #6B7280; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>학습 활동 알림</h1>
        </div>
        <div class="content">
          <p>안녕하세요 ${parent.displayName}님,</p>
          <p>${childName}님이 최근 ${daysInactive}일간 로그인하지 않았습니다.</p>
          <p>학습 습관 유지를 위해 하루 10분씩 꾸준히 학습해보세요!</p>
          <p>BrainMap Vocab에서 ${childName}님의 학습을 응원합니다.</p>
        </div>
        <div class="footer">
          <p>BrainMap Vocab</p>
        </div>
      </div>
    </body>
    </html>
  `;

  await sendEmail(email, emailContent.subject, htmlContent);

  // Update parent's email tracking
  await parentDoc.ref.update({
    lastEmailSentAt: Timestamp.now(),
    totalEmailsSent: (parent.totalEmailsSent || 0) + 1,
    updatedAt: Timestamp.now(),
  });
}

/**
 * Send trial expiration email (Korean)
 */
export async function sendTrialExpirationEmail(
  parentId: string,
  daysRemaining: number
): Promise<void> {
  const parentDoc = await db.collection('parents').doc(parentId).get();
  if (!parentDoc.exists) {
    throw new Error('Parent not found');
  }

  const parent = parentDoc.data()!;
  const email = parent.email;

  if (parent.emailStatus === 'bounced' || parent.emailStatus === 'complained') {
    console.log(`Skipping email to ${email} - status: ${parent.emailStatus}`);
    return;
  }

  const subject = daysRemaining > 0 
    ? `무료 체험 기간이 ${daysRemaining}일 남았습니다`
    : '무료 체험 기간이 종료되었습니다';

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #2563EB; color: white; padding: 20px; text-align: center; }
        .content { background-color: #f9fafb; padding: 20px; }
        .footer { text-align: center; padding: 20px; color: #6B7280; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>체험 기간 알림</h1>
        </div>
        <div class="content">
          <p>안녕하세요 ${parent.displayName}님,</p>
          ${daysRemaining > 0 
            ? `<p>무료 체험 기간이 ${daysRemaining}일 남았습니다. 계속해서 학습을 이어가시려면 구독을 시작해주세요.</p>`
            : '<p>무료 체험 기간이 종료되었습니다. 계속해서 학습을 이어가시려면 구독을 시작해주세요.</p>'
          }
        </div>
        <div class="footer">
          <p>BrainMap Vocab</p>
        </div>
      </div>
    </body>
    </html>
  `;

  await sendEmail(email, subject, htmlContent);

  await parentDoc.ref.update({
    lastEmailSentAt: Timestamp.now(),
    totalEmailsSent: (parent.totalEmailsSent || 0) + 1,
    updatedAt: Timestamp.now(),
  });
}

/**
 * Send subscription activated email (Korean)
 */
export async function sendSubscriptionActivatedEmail(
  parentId: string,
  tier: 'monthly' | 'quarterly' | 'annual'
): Promise<void> {
  const parentDoc = await db.collection('parents').doc(parentId).get();
  if (!parentDoc.exists) {
    throw new Error('Parent not found');
  }

  const parent = parentDoc.data()!;
  const email = parent.email;

  if (parent.emailStatus === 'bounced' || parent.emailStatus === 'complained') {
    console.log(`Skipping email to ${email} - status: ${parent.emailStatus}`);
    return;
  }

  const tierNames = {
    monthly: '월간',
    quarterly: '분기',
    annual: '연간',
  };

  const emailContent = {
    to: email,
    subject: '구독이 시작되었습니다',
    template: 'subscription_activated',
    data: {
      tier: tierNames[tier],
      displayName: parent.displayName,
    },
  };

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #10B981; color: white; padding: 20px; text-align: center; }
        .content { background-color: #f9fafb; padding: 20px; }
        .footer { text-align: center; padding: 20px; color: #6B7280; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>구독 시작</h1>
        </div>
        <div class="content">
          <p>안녕하세요 ${parent.displayName}님,</p>
          <p>${tierNames[tier]} 구독이 시작되었습니다.</p>
          <p>이제 무제한으로 BrainMap Vocab의 모든 기능을 사용하실 수 있습니다.</p>
        </div>
        <div class="footer">
          <p>BrainMap Vocab</p>
        </div>
      </div>
    </body>
    </html>
  `;

  await sendEmail(email, emailContent.subject, htmlContent);

  // Update parent's email tracking
  await parentDoc.ref.update({
    lastEmailSentAt: Timestamp.now(),
    totalEmailsSent: (parent.totalEmailsSent || 0) + 1,
    updatedAt: Timestamp.now(),
  });
}

/**
 * Send PIN warning email to parent (Korean)
 */
export async function sendPINWarningEmail(
  parentId: string,
  childName: string,
  attempts: number,
  lockoutType?: 'warning' | '15min' | '1hour' | '24hour'
): Promise<void> {
  const parentDoc = await db.collection('parents').doc(parentId).get();
  if (!parentDoc.exists) {
    throw new Error('Parent not found');
  }

  const parent = parentDoc.data()!;
  const email = parent.email;

  if (parent.emailStatus === 'bounced' || parent.emailStatus === 'complained') {
    console.log(`Skipping email to ${email} - status: ${parent.emailStatus}`);
    return;
  }

  let subject: string;
  let message: string;

  if (lockoutType === 'warning') {
    subject = `${childName}님의 PIN 입력 오류 알림`;
    message = `${childName}님이 PIN을 ${attempts}회 잘못 입력했습니다. 계속 실패할 경우 계정이 잠길 수 있습니다.`;
  } else if (lockoutType === '15min') {
    subject = `${childName}님의 계정이 15분간 잠겼습니다`;
    message = `${childName}님의 계정이 15분간 잠겼습니다. 15분 후 다시 시도해주세요.`;
  } else if (lockoutType === '1hour') {
    subject = `${childName}님의 계정이 1시간간 잠겼습니다`;
    message = `${childName}님의 계정이 1시간간 잠겼습니다. 1시간 후 다시 시도해주세요.`;
  } else if (lockoutType === '24hour') {
    subject = `${childName}님의 계정이 24시간간 잠겼습니다 - PIN 재설정 필요`;
    message = `${childName}님의 계정이 24시간간 잠겼습니다. 대시보드에서 PIN을 재설정해주세요.`;
  } else {
    subject = `${childName}님의 PIN 입력 오류 알림`;
    message = `${childName}님이 PIN을 ${attempts}회 잘못 입력했습니다.`;
  }

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #F59E0B; color: white; padding: 20px; text-align: center; }
        .content { background-color: #f9fafb; padding: 20px; }
        .footer { text-align: center; padding: 20px; color: #6B7280; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>PIN 입력 오류 알림</h1>
        </div>
        <div class="content">
          <p>안녕하세요 ${parent.displayName}님,</p>
          <p>${message}</p>
          ${lockoutType === '24hour' ? '<p>대시보드에서 PIN을 재설정할 수 있습니다.</p>' : ''}
        </div>
        <div class="footer">
          <p>BrainMap Vocab</p>
        </div>
      </div>
    </body>
    </html>
  `;

  await sendEmail(email, subject, htmlContent);

  await parentDoc.ref.update({
    lastEmailSentAt: Timestamp.now(),
    totalEmailsSent: (parent.totalEmailsSent || 0) + 1,
    updatedAt: Timestamp.now(),
  });
}

/**
 * Send payment failed email (Korean)
 */
export async function sendPaymentFailedEmail(
  parentId: string,
  day: number,
  failureCode?: string
): Promise<void> {
  const parentDoc = await db.collection('parents').doc(parentId).get();
  if (!parentDoc.exists) {
    throw new Error('Parent not found');
  }

  const parent = parentDoc.data()!;
  const email = parent.email;

  if (parent.emailStatus === 'bounced' || parent.emailStatus === 'complained') {
    console.log(`Skipping email to ${email} - status: ${parent.emailStatus}`);
    return;
  }

  const emailContent = {
    to: email,
    subject: day === 1 ? '결제 실패 안내' : `결제 재시도 안내 (${day}일차)`,
    template: 'payment_failed',
    data: {
      day,
      failureCode: failureCode || 'unknown',
      displayName: parent.displayName,
      gracePeriodEndsAt: parent.gracePeriodEndsAt,
    },
  };

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #EF4444; color: white; padding: 20px; text-align: center; }
        .content { background-color: #f9fafb; padding: 20px; }
        .footer { text-align: center; padding: 20px; color: #6B7280; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>결제 안내</h1>
        </div>
        <div class="content">
          <p>안녕하세요 ${parent.displayName}님,</p>
          <p>결제 처리 중 문제가 발생했습니다.</p>
          <p>${day === 1 ? '첫 시도' : `${day}일차 재시도`}가 실패했습니다.</p>
          ${failureCode ? `<p>오류 코드: ${failureCode}</p>` : ''}
          <p>결제 정보를 확인하고 다시 시도해주세요.</p>
        </div>
        <div class="footer">
          <p>BrainMap Vocab</p>
        </div>
      </div>
    </body>
    </html>
  `;

  await sendEmail(email, emailContent.subject, htmlContent);

  // Update parent's email tracking
  await parentDoc.ref.update({
    lastEmailSentAt: Timestamp.now(),
    totalEmailsSent: (parent.totalEmailsSent || 0) + 1,
    updatedAt: Timestamp.now(),
  });
}


