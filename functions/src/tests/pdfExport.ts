/**
 * PDF Export for Test Results
 * 
 * Generates PDF report for parent dashboard (Korean)
 */

import { db } from '../config/firebase';
import PDFDocument from 'pdfkit';
import { admin } from '../config/firebase';
import { Timestamp } from 'firebase-admin/firestore';

/**
 * Generate PDF report for monthly test results
 * 
 * Stub implementation - returns placeholder data
 * In production, integrate with PDF generation library
 */
export async function generateTestReportPDF(
  childId: string,
  testId: string
): Promise<{ pdfUrl: string; filename: string }> {
  // Get test document
  const testDoc = await db.collection('tests').doc(testId).get();
  if (!testDoc.exists) {
    throw new Error('Test not found');
  }

  const test = testDoc.data()!;

  // Get child document
  const childDoc = await db.collection('children').doc(childId).get();
  if (!childDoc.exists) {
    throw new Error('Child not found');
  }

  const child = childDoc.data()!;

  const filename = `${child.displayName}_${test.testMonth}_어휘력_평가_리포트.pdf`;
  
  // Generate PDF
  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: 50, bottom: 50, left: 50, right: 50 },
  });

  // Buffer to collect PDF data
  const chunks: Buffer[] = [];
  doc.on('data', (chunk) => chunks.push(chunk));
  
  // Add Korean content
  doc.fontSize(24).text(`${child.displayName}님의 ${test.testMonth} 어휘력 평가 리포트`, { align: 'center' });
  doc.moveDown(2);
  
  doc.fontSize(16).text('테스트 정보', { underline: true });
  doc.fontSize(12);
  doc.text(`테스트 월: ${test.testMonth}`);
  doc.text(`학년: ${test.gradeLevel}학년`);
  doc.text(`레벨: ${test.currentLevel || test.level || 'N/A'}`);
  doc.moveDown();
  
  doc.fontSize(16).text('점수', { underline: true });
  doc.fontSize(12);
  doc.text(`원점수: ${test.rawScore || 0}/50`);
  doc.text(`백분율: ${test.percentageScore || 0}%`);
  doc.text(`Big 3 준비도 점수: ${test.big3ReadinessScore || 0}`);
  doc.text(`Big 3 기준선: ${test.big3Threshold || 75}`);
  doc.moveDown();
  
  // Determine readiness status
  const readinessScore = test.big3ReadinessScore || 0;
  let statusText = '';
  if (readinessScore < 60) {
    statusText = '기초 실력 부족';
  } else if (readinessScore < 75) {
    statusText = '입학 가능 수준 근접';
  } else if (readinessScore < 90) {
    statusText = '입학 가능';
  } else {
    statusText = '상위권 입학 가능';
  }
  
  doc.fontSize(16).text('준비도 상태', { underline: true });
  doc.fontSize(12).text(statusText);
  doc.moveDown(2);
  
  doc.fontSize(10).text(`생성일: ${new Date().toLocaleDateString('ko-KR')}`, { align: 'center' });
  doc.text('BrainMap Vocab', { align: 'center' });
  
  doc.end();
  
  // Wait for PDF to finish generating
  await new Promise<void>((resolve, reject) => {
    doc.on('end', resolve);
    doc.on('error', reject);
  });
  
  const pdfBuffer = Buffer.concat(chunks);
  
  // Upload to Firebase Storage
  const bucket = admin.storage().bucket();
  const file = bucket.file(`test-reports/${testId}.pdf`);
  
  await file.save(pdfBuffer, {
    metadata: {
      contentType: 'application/pdf',
      metadata: {
        childId,
        testId,
        testMonth: test.testMonth,
        generatedAt: Timestamp.now().toMillis().toString(),
      },
    },
  });
  
  // Make file publicly readable (or use signed URL for private access)
  await file.makePublic().catch(() => {
    // If makePublic fails, use signed URL instead
  });
  
  // Get public URL or signed URL
  let pdfUrl: string;
  try {
    pdfUrl = `https://storage.googleapis.com/${bucket.name}/test-reports/${testId}.pdf`;
  } catch {
    // Fallback to signed URL if public access fails
    const [url] = await file.getSignedUrl({
      action: 'read',
      expires: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
    });
    pdfUrl = url;
  }
  
  return { pdfUrl, filename };
}


