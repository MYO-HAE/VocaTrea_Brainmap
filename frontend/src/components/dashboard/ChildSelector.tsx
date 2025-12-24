/**
 * Child Selector Component
 * 
 * Dropdown to select which child's dashboard to view
 */

'use client';

import { useState } from 'react';
import type { ChildSummary } from '@/types/firestore';

interface ChildSelectorProps {
  children: ChildSummary[];
  selectedChildId: string | null;
  onSelect: (childId: string | null) => void;
}

export default function ChildSelector({
  children,
  selectedChildId,
  onSelect,
}: ChildSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const selectedChild = children.find(c => c.childId === selectedChildId);

  if (children.length === 0) {
    return null;
  }

  if (children.length === 1) {
    return (
      <div className="text-lg font-semibold text-gray-700">
        {children[0].name}
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition-colors"
        aria-label="자녀 선택"
      >
        <span className="text-sm text-gray-600">자녀 선택:</span>
        <span className="font-semibold text-gray-900">
          {selectedChild?.name || '전체'}
        </span>
        <svg
          className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute top-full mt-2 left-0 z-20 bg-white rounded-lg shadow-lg border border-gray-200 min-w-[200px]">
            <button
              onClick={() => {
                onSelect(null);
                setIsOpen(false);
              }}
              className={`w-full text-left px-4 py-2 hover:bg-gray-50 first:rounded-t-lg ${
                selectedChildId === null ? 'bg-blue-50 text-blue-700 font-semibold' : ''
              }`}
            >
              전체 보기
            </button>
            {children.map((child) => (
              <button
                key={child.childId}
                onClick={() => {
                  onSelect(child.childId);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-4 py-2 hover:bg-gray-50 last:rounded-b-lg ${
                  selectedChildId === child.childId
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : ''
                }`}
              >
                {child.name}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}









