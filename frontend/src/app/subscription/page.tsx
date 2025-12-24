'use client';

/**
 * Subscription Page
 * 
 * Display subscription plans and handle payment initiation
 * Korean UI for parents
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { auth, db } from '@/lib/firebase/config';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import type { Parent } from '@/types/firestore';
import Badge from '@/components/ui/badge';

type SubscriptionTier = 'monthly' | 'quarterly' | 'annual';

interface SubscriptionPlan {
  tier: SubscriptionTier;
  name: string;
  price: number;
  monthlyPrice: number;
  discount?: string;
  maxChildren: number;
  features: string[];
  popular?: boolean;
}

const PLANS: SubscriptionPlan[] = [
  {
    tier: 'monthly',
    name: '월간',
    price: 49900,
    monthlyPrice: 49900,
    maxChildren: 3,
    features: [
      '무제한 단어 학습',
      '전체 브레인맵 기능',
      '모든 미션 타입',
      '무제한 AI 문장 평가',
      '월간 Big 3 준비도 테스트',
      '주간 토너먼트 참여',
      '학부모 대시보드',
    ],
  },
  {
    tier: 'quarterly',
    name: '분기',
    price: 134730,
    monthlyPrice: 44910,
    discount: '10% 할인',
    maxChildren: 3,
    features: [
      '월간 플랜의 모든 기능',
      '3개월 선결제',
      '월 ₩44,910 (월간 대비 10% 할인)',
    ],
  },
  {
    tier: 'annual',
    name: '연간',
    price: 479040,
    monthlyPrice: 39920,
    discount: '20% 할인 + 200개 보너스 단어',
    maxChildren: 5,
    popular: true,
    features: [
      '월간 플랜의 모든 기능',
      '최대 5명 자녀 등록 가능',
      '월 ₩39,920 (월간 대비 20% 할인)',
      '200개 보너스 단어 팩',
      '연간 ₩160,000 절약',
    ],
  },
];

export default function SubscriptionPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [parentData, setParentData] = useState<Parent | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTier, setSelectedTier] = useState<SubscriptionTier | null>(null);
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
        setParentData(parentSnap.data() as Parent);
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [router]);

  const handleSubscribe = async (tier: SubscriptionTier) => {
    if (!user) {
      router.push('/login');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      // Call Cloud Function to create payment order
      const { getFunctions, httpsCallable } = await import('firebase/functions');
      const functions = getFunctions();
      const createPayment = httpsCallable(functions, 'createPayment');

      const result = await createPayment({ tier });
      const { orderId, amount, orderName, customerName } = result.data as {
        orderId: string;
        amount: number;
        orderName: string;
        customerName: string;
      };

      // Initialize Toss Payments
      // Note: In production, load Toss Payments SDK from CDN
      // For now, redirect to payment API route
      const paymentUrl = `/api/payments/initiate?orderId=${orderId}&amount=${amount}&orderName=${encodeURIComponent(orderName)}&customerName=${encodeURIComponent(customerName)}`;
      window.location.href = paymentUrl;
    } catch (err: any) {
      console.error('Payment initiation error:', err);
      setError(err.message || '결제 시작에 실패했습니다. 다시 시도해주세요.');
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

  const currentStatus = parentData?.subscriptionStatus || 'trial';

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">구독 플랜 선택</h1>
          <p className="text-lg text-gray-600">
            Big 3 준비를 위한 최고의 어휘 학습 플랫폼
          </p>
        </div>

        {/* Current Status */}
        {currentStatus === 'premium' && (
          <div className="mb-8 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-green-800">
              ✅ 현재 <strong>{parentData?.subscriptionTier === 'annual' ? '연간' : parentData?.subscriptionTier === 'quarterly' ? '분기' : '월간'}</strong> 플랜을 사용 중입니다.
            </p>
            {parentData?.subscriptionExpiresAt && (
              <p className="text-sm text-green-600 mt-2">
                만료일: {new Date(parentData.subscriptionExpiresAt.toMillis()).toLocaleDateString('ko-KR')}
              </p>
            )}
          </div>
        )}

        {currentStatus === 'grace_period' && (
          <div className="mb-8 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-yellow-800">
              ⚠️ 결제가 실패했습니다. 7일 이내에 결제를 완료해주세요.
            </p>
            <Link
              href="/subscription/retry"
              className="mt-2 inline-block text-yellow-700 underline"
            >
              결제 재시도하기
            </Link>
          </div>
        )}

        {/* Plans Grid */}
        <div className="grid md:grid-cols-3 gap-8 mb-12">
          {PLANS.map((plan) => (
            <div
              key={plan.tier}
              className={`relative bg-white rounded-lg shadow-lg p-8 border-2 ${
                plan.popular
                  ? 'border-blue-500 transform scale-105'
                  : 'border-gray-200'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <Badge className="bg-blue-500 text-white px-4 py-1">
                    인기 플랜
                  </Badge>
                </div>
              )}

              <div className="text-center mb-6">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                {plan.discount && (
                  <Badge className="bg-green-100 text-green-800 mb-2">
                    {plan.discount}
                  </Badge>
                )}
                <div className="mt-4">
                  <span className="text-4xl font-bold text-gray-900">
                    ₩{plan.monthlyPrice.toLocaleString()}
                  </span>
                  <span className="text-gray-600">/월</span>
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  총 ₩{plan.price.toLocaleString()}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  최대 {plan.maxChildren}명 자녀
                </p>
              </div>

              <ul className="space-y-3 mb-8">
                {plan.features.map((feature, idx) => (
                  <li key={idx} className="flex items-start">
                    <span className="text-green-500 mr-2">✓</span>
                    <span className="text-gray-700">{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleSubscribe(plan.tier)}
                disabled={isProcessing || currentStatus === 'premium'}
                className={`w-full py-3 px-6 rounded-lg font-semibold transition-colors ${
                  plan.popular
                    ? 'bg-blue-500 text-white hover:bg-blue-600'
                    : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {isProcessing && selectedTier === plan.tier
                  ? '처리 중...'
                  : currentStatus === 'premium'
                  ? '현재 플랜'
                  : '구독하기'}
              </button>
            </div>
          ))}
        </div>

        {error && (
          <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Footer Info */}
        <div className="text-center text-sm text-gray-600">
          <p>7일 환불 보증 | 안전한 결제 | 연간 플랜 구독 시 최대 5명 자녀 등록 가능</p>
          <Link href="/dashboard" className="mt-4 inline-block text-blue-600 hover:underline">
            ← 대시보드로 돌아가기
          </Link>
        </div>
      </div>
    </div>
  );
}








