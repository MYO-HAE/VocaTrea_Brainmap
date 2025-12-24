'use client';

/**
 * Parent Dashboard (Korean UI)
 * 
 * Main dashboard for parents to view children's progress
 * Phase 7: Overview Screen & Child Comparison, Email Settings, Data Export
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { auth, db } from '@/lib/firebase/config';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, onSnapshot, updateDoc } from 'firebase/firestore';
import type { Parent, ChildSummary } from '@/types/firestore';
import ChildSelector from '@/components/dashboard/ChildSelector';
import ComparisonModeToggle from '@/components/dashboard/ComparisonModeToggle';
import ChildComparisonCard from '@/components/dashboard/ChildComparisonCard';
import EmailBounceBanner from '@/components/dashboard/EmailBounceBanner';
import EmailSettings from '@/components/dashboard/EmailSettings';
import ChannelTalkWidget from '@/components/dashboard/ChannelTalkWidget';
import Badge from '@/components/ui/badge';
import { logger } from '@/lib/utils/logger';

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [parentData, setParentData] = useState<Parent | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [isComparisonMode, setIsComparisonMode] = useState(false);
  const [showEmailSettings, setShowEmailSettings] = useState(false);
  const [peerComparison, setPeerComparison] = useState<{
    available: boolean;
    percentile?: number;
    message?: string;
  } | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        router.push('/login');
        return;
      }

      setUser(currentUser);

      // Fetch parent data with real-time listener
      const parentRef = doc(db, 'parents', currentUser.uid);
      const unsubscribeParent = onSnapshot(
        parentRef,
        (snapshot) => {
          if (snapshot.exists()) {
            setParentData(snapshot.data() as Parent);
          }
          setIsLoading(false);
        },
        (error) => {
          logger.error('Error fetching parent data', error instanceof Error ? error : undefined, { userId: currentUser.uid });
          setIsLoading(false);
        }
      );

      return () => unsubscribeParent();
    });

    return () => unsubscribe();
  }, [router]);

  // Fetch peer comparison when child is selected
  useEffect(() => {
    if (!selectedChildId || !parentData) return;

    const fetchPeerComparison = async () => {
      const child = parentData.childrenSummary?.find((c) => c.childId === selectedChildId);
      if (!child) return;

      // Fetch child document to get gradeLevel
      const childDoc = await getDoc(doc(db, 'children', selectedChildId));
      if (!childDoc.exists()) return;

      const gradeLevel = childDoc.data().gradeLevel;

      try {
        const response = await fetch(
          `/api/dashboard/peer-comparison?childId=${selectedChildId}&gradeLevel=${gradeLevel}`
        );
        const data = await response.json();
        setPeerComparison(data);
      } catch (error) {
        logger.error('Error fetching peer comparison', error instanceof Error ? error : undefined, { childId: selectedChildId, gradeLevel });
      }
    };

    fetchPeerComparison();
  }, [selectedChildId, parentData]);

  const handleUpdateEmailSettings = async (settings: {
    emailDigestFrequency: 'daily' | 'weekly' | 'monthly';
    notificationPreferences: {
      lowEngagement: boolean;
      testResults: boolean;
      weeklyReport: boolean;
    };
  }) => {
    if (!user) return;

    try {
      const response = await fetch('/api/dashboard/email-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parentId: user.uid,
          ...settings,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update email settings');
      }

      // Update local state
      const parentRef = doc(db, 'parents', user.uid);
      await updateDoc(parentRef, {
        emailDigestFrequency: settings.emailDigestFrequency,
        notificationPreferences: settings.notificationPreferences,
        updatedAt: new Date(),
      });
    } catch (error) {
      logger.error('Error updating email settings', error instanceof Error ? error : undefined, { parentId: user?.uid });
      throw error;
    }
  };

  const handleDataExport = async () => {
    if (!user) return;

    if (!confirm('데이터 내보내기를 요청하시겠습니까? 처리에는 최대 24시간이 소요됩니다.')) {
      return;
    }

    try {
      const response = await fetch('/api/dashboard/data-export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parentId: user.uid }),
      });

      const data = await response.json();
      if (data.success) {
        alert('데이터 내보내기 요청이 접수되었습니다. 처리 완료 시 이메일로 다운로드 링크를 보내드립니다.');
      }
    } catch (error) {
      logger.error('Error initiating data export', error instanceof Error ? error : undefined, { parentId: user?.uid });
      alert('데이터 내보내기 요청에 실패했습니다. 다시 시도해주세요.');
    }
  };

  const handleUpdateEmail = () => {
    // Navigate to account settings or open modal
    alert('이메일 변경 기능은 계정 설정 페이지에서 이용하실 수 있습니다.');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">로딩 중...</p>
      </div>
    );
  }

  if (!user || !parentData) {
    return null;
  }

  const children = parentData.childrenSummary || [];
  const displayedChildren = selectedChildId
    ? children.filter((c) => c.childId === selectedChildId)
    : children;

  // Generate mock weekly trend data (in production, fetch from Firestore)
  const getWeeklyTrend = (child: ChildSummary): number[] => {
    // Mock data - in production, fetch last 4 weeks from Firestore
    return [8, 10, 12, child.weeklyWords];
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Channel Talk Widget - Only on parent dashboard */}
      {parentData && <ChannelTalkWidget parent={parentData} />}
      
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">대시보드</h1>
            <p className="text-gray-600">
              안녕하세요, <span className="font-semibold">{parentData.displayName}</span>님
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowEmailSettings(!showEmailSettings)}
              className="px-4 py-2 text-sm text-gray-700 hover:text-gray-900"
              aria-label="이메일 설정 열기"
            >
              이메일 설정
            </button>
            <button
              onClick={handleDataExport}
              className="px-4 py-2 text-sm text-gray-700 hover:text-gray-900"
              aria-label="데이터 내보내기 요청"
            >
              데이터 내보내기
            </button>
            <button
              onClick={() => signOut(auth)}
              className="px-4 py-2 text-sm text-gray-700 hover:text-gray-900"
              aria-label="로그아웃"
            >
              로그아웃
            </button>
          </div>
        </div>

        {/* Subscription Status */}
        <div className="mb-6">
          <Badge
            variant={
              parentData.subscriptionStatus === 'premium'
                ? 'success'
                : parentData.subscriptionStatus === 'trial'
                ? 'info'
                : 'warning'
            }
            size="lg"
          >
            {parentData.subscriptionStatus === 'trial'
              ? '무료 체험 중'
              : parentData.subscriptionStatus === 'premium'
              ? '프리미엄'
              : '체험 종료'}
          </Badge>
        </div>

        {/* Email Bounce Banner */}
        <EmailBounceBanner parent={parentData} onUpdateEmail={handleUpdateEmail} />

        {/* Email Settings Panel */}
        {showEmailSettings && (
          <div className="mb-6">
            <EmailSettings parent={parentData} onUpdate={handleUpdateEmailSettings} />
          </div>
        )}

        {/* Child Selector and Comparison Toggle */}
        {children.length > 0 && (
          <div className="flex items-center justify-between mb-6">
            <ChildSelector
              children={children}
              selectedChildId={selectedChildId}
              onSelect={setSelectedChildId}
            />
            <ComparisonModeToggle
              isComparisonMode={isComparisonMode}
              onToggle={setIsComparisonMode}
              childrenCount={children.length}
            />
          </div>
        )}

        {/* Main Content */}
        {children.length === 0 ? (
          <div className="card">
            <p className="text-gray-600 mb-4">등록된 자녀가 없습니다.</p>
            <button className="btn-primary">첫 번째 자녀 추가하기</button>
          </div>
        ) : isComparisonMode && children.length >= 2 ? (
          // Comparison Mode
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {children.map((child) => (
              <ChildComparisonCard
                key={child.childId}
                child={child}
                weeklyTrend={getWeeklyTrend(child)}
                onClick={() => setSelectedChildId(child.childId)}
              />
            ))}
          </div>
        ) : (
          // Single Child View
          <div className="space-y-6">
            {displayedChildren.map((child) => (
              <div key={child.childId} className="card">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-semibold text-gray-900">{child.name}</h2>
                  <button
                    onClick={() => router.push(`/brain-map?childId=${child.childId}`)}
                    className="px-4 py-2 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                    aria-label={`${child.name}의 브레인맵 보기`}
                  >
                    브레인맵 보기
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">이번 주 학습 단어</p>
                    <p className="text-2xl font-bold text-gray-900">{child.weeklyWords}개</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">현재 연속 학습일</p>
                    <p className="text-2xl font-bold text-gray-900">{child.currentStreak}일</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Big 3 준비도</p>
                    <p className="text-2xl font-bold text-gray-900">{child.big3ReadinessScore}점</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">누적 학습 단어</p>
                    <p className="text-2xl font-bold text-gray-900">{child.totalWordsLearned}개</p>
                  </div>
                </div>

                {child.lastTestScore !== undefined && (
                  <div className="mb-6">
                    <p className="text-sm text-gray-600 mb-1">이번 달 테스트 점수</p>
                    <p className="text-xl font-semibold text-gray-900">{child.lastTestScore}%</p>
                  </div>
                )}

                {/* Peer Comparison */}
                {selectedChildId === child.childId && peerComparison && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    {peerComparison.available ? (
                      <div>
                        <p className="text-sm text-gray-600 mb-2">또래 비교</p>
                        {peerComparison.percentile !== null && peerComparison.percentile !== undefined ? (
                          <p className="text-lg font-semibold text-gray-900">
                            같은 연령대 중 상위 {100 - peerComparison.percentile}%
                          </p>
                        ) : (
                          <p className="text-sm text-gray-500">
                            {peerComparison.message || '또래 비교 데이터를 계산 중입니다...'}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">{peerComparison.message}</p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
