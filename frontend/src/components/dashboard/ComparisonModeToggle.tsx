/**
 * Comparison Mode Toggle Component
 * 
 * Button to toggle between single child view and comparison view
 */

'use client';

interface ComparisonModeToggleProps {
  isComparisonMode: boolean;
  onToggle: (enabled: boolean) => void;
  childrenCount: number;
}

export default function ComparisonModeToggle({
  isComparisonMode,
  onToggle,
  childrenCount,
}: ComparisonModeToggleProps) {
  if (childrenCount < 2) {
    return null; // Only show if 2+ children
  }

  return (
    <button
      onClick={() => onToggle(!isComparisonMode)}
      className={`px-4 py-2 rounded-lg border transition-colors ${
        isComparisonMode
          ? 'bg-blue-500 text-white border-blue-500 hover:bg-blue-600'
          : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
      }`}
      aria-label="비교 모드"
    >
      {isComparisonMode ? '✓ 비교 모드' : '비교 모드'}
    </button>
  );
}









