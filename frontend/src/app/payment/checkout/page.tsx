'use client';

/**
 * Payment Checkout Page
 * 
 * Handles Toss Payments integration
 * In production, this would use the Toss Payments SDK
 */

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Script from 'next/script';

export default function CheckoutPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const orderId = searchParams.get('orderId');
  const amount = searchParams.get('amount');
  const orderName = searchParams.get('orderName');
  const customerName = searchParams.get('customerName');

  useEffect(() => {
    if (!orderId || !amount) {
      setError('결제 정보가 올바르지 않습니다.');
      setIsLoading(false);
      return;
    }

    // Load Toss Payments SDK
    // In production, use the actual Toss Payments SDK
    // For MVP, we'll show a placeholder
    setIsLoading(false);
  }, [orderId, amount]);

  const handlePayment = async () => {
    if (!orderId || !amount) return;

    try {
      // In production, this would use Toss Payments SDK
      // For MVP, we'll simulate payment success for testing
      const tossClientKey = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY;

      if (!tossClientKey) {
        // Development mode: simulate payment
        console.log('Development mode: Simulating payment success');
        router.push(`/payment/success?orderId=${orderId}`);
        return;
      }

      // Production: Use Toss Payments SDK
      // This is a placeholder - actual implementation would use @tosspayments/payment-widget-sdk
      alert('Toss Payments SDK integration required. See PRD Section 5.4 for implementation details.');
    } catch (err: any) {
      setError(err.message || '결제 처리 중 오류가 발생했습니다.');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">결제 페이지 로딩 중...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="text-red-500 text-5xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">결제 오류</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => router.push('/subscription')}
            className="w-full py-3 px-6 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
          >
            구독 페이지로 돌아가기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">결제 정보</h2>

        <div className="space-y-4 mb-6">
          <div className="flex justify-between">
            <span className="text-gray-600">주문명:</span>
            <span className="font-semibold">{orderName || '구독'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">결제 금액:</span>
            <span className="font-semibold text-lg">₩{amount ? parseInt(amount).toLocaleString() : '0'}</span>
          </div>
        </div>

        {/* Toss Payments Widget would be rendered here */}
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <p className="text-sm text-gray-600 text-center">
            Toss Payments 결제 위젯이 여기에 표시됩니다.
            <br />
            (프로덕션에서는 @tosspayments/payment-widget-sdk 사용)
          </p>
        </div>

        <button
          onClick={handlePayment}
          className="w-full py-3 px-6 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-semibold"
        >
          결제하기
        </button>

        <button
          onClick={() => router.push('/subscription')}
          className="w-full mt-3 py-2 px-6 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
        >
          취소
        </button>
      </div>
    </div>
  );
}








