/**
 * Email Settings Component
 * 
 * Toggle settings for email digest frequency and notification preferences
 */

'use client';

import { useState } from 'react';
import type { Parent } from '@/types/firestore';

interface EmailSettingsProps {
  parent: Parent;
  onUpdate: (settings: {
    emailDigestFrequency: 'daily' | 'weekly' | 'monthly';
    notificationPreferences: {
      lowEngagement: boolean;
      testResults: boolean;
      weeklyReport: boolean;
    };
  }) => Promise<void>;
}

export default function EmailSettings({ parent, onUpdate }: EmailSettingsProps) {
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly'>(
    parent.emailDigestFrequency || 'weekly'
  );
  const [preferences, setPreferences] = useState({
    lowEngagement: parent.notificationPreferences?.lowEngagement ?? true,
    testResults: parent.notificationPreferences?.testResults ?? true,
    weeklyReport: parent.notificationPreferences?.weeklyReport ?? true,
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onUpdate({
        emailDigestFrequency: frequency,
        notificationPreferences: preferences,
      });
    } catch (error) {
      console.error('Error updating email settings:', error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="card">
      <h3 className="text-lg font-semibold mb-4">이메일 알림 설정</h3>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            이메일 요약 빈도
          </label>
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as 'daily' | 'weekly' | 'monthly')}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="daily">매일</option>
            <option value="weekly">매주</option>
            <option value="monthly">매월</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            알림 유형
          </label>
          <div className="space-y-2">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={preferences.lowEngagement}
                onChange={(e) =>
                  setPreferences({ ...preferences, lowEngagement: e.target.checked })
                }
                className="mr-2"
              />
              <span className="text-sm text-gray-700">낮은 참여도 알림</span>
            </label>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={preferences.testResults}
                onChange={(e) =>
                  setPreferences({ ...preferences, testResults: e.target.checked })
                }
                className="mr-2"
              />
              <span className="text-sm text-gray-700">테스트 결과 알림</span>
            </label>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={preferences.weeklyReport}
                onChange={(e) =>
                  setPreferences({ ...preferences, weeklyReport: e.target.checked })
                }
                className="mr-2"
              />
              <span className="text-sm text-gray-700">주간 리포트</span>
            </label>
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={isSaving}
          className="btn-primary w-full"
        >
          {isSaving ? '저장 중...' : '설정 저장'}
        </button>
      </div>
    </div>
  );
}









