'use client';

/**
 * Payment Fail Page
 * 
 * Displays payment failure message and allows retry
 */

import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

export default function PaymentFailPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const orderId = searchParams.get('orderId');
  const errorCode = searchParams.get('errorCode');
  const errorMessage = searchParams.get('errorMessage');

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="text-red-500 text-6xl mb-4">✗</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-4">결제에 실패했습니다</h2>
        <p className="text-gray-600 mb-4">
          결제 처리 중 오류가 발생했습니다. 다시 시도해주세요.
        </p>
        {errorMessage && (
          <p className="text-sm text-red-600 mb-6 bg-red-50 p-3 rounded">
            {errorMessage}
          </p>
        )}
        {errorCode && (
          <p className="text-xs text-gray-500 mb-6">
            오류 코드: {errorCode}
          </p>
        )}
        <div className="space-y-3">
          <Link
            href="/subscription"
            className="block w-full py-3 px-6 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-semibold"
          >
            다시 시도하기
          </Link>
          <Link
            href="/dashboard"
            className="block w-full py-2 px-6 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
          >
            대시보드로 돌아가기
          </Link>
        </div>
        <div className="mt-6 pt-6 border-t border-gray-200">
          <p className="text-sm text-gray-600 mb-2">문제가 계속되나요?</p>
          <Link href="/dashboard" className="text-sm text-blue-600 hover:underline">
            고객지원 문의하기
          </Link>
        </div>
      </div>
    </div>
  );
}








