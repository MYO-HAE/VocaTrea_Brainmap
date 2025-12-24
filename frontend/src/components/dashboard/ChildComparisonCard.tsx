/**
 * Child Comparison Card Component
 * 
 * Card displaying child metrics in comparison mode
 */

'use client';

import SparklineGraph from './SparklineGraph';
import type { ChildSummary } from '@/types/firestore';

interface ChildComparisonCardProps {
  child: ChildSummary;
  weeklyTrend?: number[]; // Last 4 weeks of weeklyWords
  onClick?: () => void;
}

export default function ChildComparisonCard({
  child,
  weeklyTrend = [],
  onClick,
}: ChildComparisonCardProps) {
  // Determine border color based on performance
  const getBorderColor = () => {
    if (child.big3ReadinessScore >= 75) return 'border-green-500';
    if (child.big3ReadinessScore >= 60) return 'border-yellow-500';
    return 'border-gray-300';
  };

  const getReadinessBadge = () => {
    if (child.big3ReadinessScore >= 90) return { text: 'Big 3 고급', color: 'bg-yellow-100 text-yellow-800' };
    if (child.big3ReadinessScore >= 75) return { text: 'Big 3 준비', color: 'bg-green-100 text-green-800' };
    if (child.big3ReadinessScore >= 60) return { text: '준비 중', color: 'bg-yellow-100 text-yellow-800' };
    return { text: '기초', color: 'bg-gray-100 text-gray-800' };
  };

  const badge = getReadinessBadge();

  return (
    <div
      className={`card border-2 ${getBorderColor()} cursor-pointer hover:shadow-lg transition-shadow`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-semibold text-gray-900">{child.name}</h3>
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${badge.color}`}>
          {badge.text}
        </span>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">이번 주 학습 단어</span>
          <span className="font-semibold text-gray-900">{child.weeklyWords}개</span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">현재 연속 학습일</span>
          <span className="font-semibold text-gray-900">{child.currentStreak}일</span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Big 3 준비도</span>
          <span className="font-semibold text-gray-900">{child.big3ReadinessScore}점</span>
        </div>

        {child.lastTestScore !== undefined && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">이번 달 테스트 점수</span>
            <span className="font-semibold text-gray-900">{child.lastTestScore}%</span>
          </div>
        )}

        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">누적 학습 단어</span>
          <span className="font-semibold text-gray-900">{child.totalWordsLearned}개</span>
        </div>

        {weeklyTrend.length > 0 && (
          <div className="pt-2 border-t border-gray-200">
            <div className="text-xs text-gray-500 mb-1">최근 4주 추이</div>
            <SparklineGraph data={weeklyTrend} color="#2563EB" width={120} height={30} />
          </div>
        )}
      </div>
    </div>
  );
}









