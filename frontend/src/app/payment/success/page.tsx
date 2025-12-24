'use client';

/**
 * Payment Success Page
 * 
 * Displays payment success message and redirects to dashboard
 */

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

export default function PaymentSuccessPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isVerifying, setIsVerifying] = useState(true);

  const orderId = searchParams.get('orderId');
  const paymentKey = searchParams.get('paymentKey');

  useEffect(() => {
    // Verify payment with backend
    const verifyPayment = async () => {
      if (!orderId) {
        setIsVerifying(false);
        return;
      }

      try {
        // In production, verify payment with backend
        // For now, just show success after a delay
        setTimeout(() => {
          setIsVerifying(false);
        }, 2000);
      } catch (error) {
        console.error('Payment verification error:', error);
        setIsVerifying(false);
      }
    };

    verifyPayment();
  }, [orderId, paymentKey]);

  if (isVerifying) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">결제 확인 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="text-green-500 text-6xl mb-4">✓</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-4">결제가 완료되었습니다!</h2>
        <p className="text-gray-600 mb-6">
          구독이 활성화되었습니다. 이제 모든 프리미엄 기능을 사용하실 수 있습니다.
        </p>
        {orderId && (
          <p className="text-sm text-gray-500 mb-6">
            주문번호: {orderId}
          </p>
        )}
        <div className="space-y-3">
          <Link
            href="/dashboard"
            className="block w-full py-3 px-6 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-semibold"
          >
            대시보드로 이동
          </Link>
          <Link
            href="/brain-map"
            className="block w-full py-2 px-6 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
          >
            학습 시작하기
          </Link>
        </div>
      </div>
    </div>
  );
}








