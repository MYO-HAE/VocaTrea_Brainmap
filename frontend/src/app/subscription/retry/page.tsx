'use client';

/**
 * Payment Retry Page
 * 
 * Allows parent to retry payment during grace period
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { auth, db } from '@/lib/firebase/config';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import type { Parent } from '@/types/firestore';

export default function RetryPaymentPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [parentData, setParentData] = useState<Parent | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        router.push('/login');
        return;
      }

      setUser(currentUser);

      // Fetch parent data
      const parentRef = doc(db, 'parents', currentUser.uid);
      const parentSnap = await getDoc(parentRef);
      if (parentSnap.exists()) {
        const data = parentSnap.data() as Parent;
        setParentData(data);

        // Check if in grace period
        if (data.subscriptionStatus !== 'grace_period') {
          router.push('/subscription');
          return;
        }
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [router]);

  const handleRetry = async () => {
    if (!user) return;

    setIsProcessing(true);
    setError(null);

    try {
      // Call Cloud Function to retry payment
      const { getFunctions, httpsCallable } = await import('firebase/functions');
      const functions = getFunctions();
      const retryPayment = httpsCallable(functions, 'retryPayment');

      const result = await retryPayment({ parentId: user.uid });
      const { orderId, amount, orderName, customerName } = result.data as {
        orderId: string;
        amount: number;
        orderName: string;
        customerName: string;
      };

      // Redirect to payment checkout
      const paymentUrl = `/api/payments/initiate?orderId=${orderId}&amount=${amount}&orderName=${encodeURIComponent(orderName)}&customerName=${encodeURIComponent(customerName)}`;
      window.location.href = paymentUrl;
    } catch (err: any) {
      console.error('Payment retry error:', err);
      setError(err.message || '결제 재시도에 실패했습니다. 다시 시도해주세요.');
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">로딩 중...</p>
        </div>
      </div>
    );
  }

  if (!parentData || parentData.subscriptionStatus !== 'grace_period') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
          <p className="text-gray-600 mb-6">결제 재시도가 필요하지 않습니다.</p>
          <Link
            href="/subscription"
            className="inline-block py-3 px-6 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
          >
            구독 페이지로 이동
          </Link>
        </div>
      </div>
    );
  }

  const gracePeriodEnd = parentData.gracePeriodEndsAt
    ? new Date(parentData.gracePeriodEndsAt.toMillis())
    : null;
  const daysRemaining = gracePeriodEnd
    ? Math.ceil((gracePeriodEnd.getTime() - Date.now()) / (24 * 60 * 60 * 1000))
    : 0;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
        <div className="text-center mb-6">
          <div className="text-yellow-500 text-5xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">결제 재시도</h2>
          <p className="text-gray-600">
            결제가 실패했습니다. {daysRemaining}일 이내에 결제를 완료해주세요.
          </p>
        </div>

        {gracePeriodEnd && (
          <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-sm text-yellow-800">
              <strong>만료일:</strong> {gracePeriodEnd.toLocaleDateString('ko-KR')} {gracePeriodEnd.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        <div className="space-y-3">
          <button
            onClick={handleRetry}
            disabled={isProcessing}
            className="w-full py-3 px-6 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isProcessing ? '처리 중...' : '결제 재시도하기'}
          </button>
          <Link
            href="/subscription"
            className="block w-full py-2 px-6 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-center"
          >
            다른 플랜 선택하기
          </Link>
          <Link
            href="/dashboard"
            className="block w-full py-2 px-6 text-gray-600 hover:text-gray-800 text-center text-sm"
          >
            나중에 하기
          </Link>
        </div>
      </div>
    </div>
  );
}








