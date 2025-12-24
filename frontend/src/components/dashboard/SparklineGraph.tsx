/**
 * Sparkline Graph Component
 * 
 * Mini trend graph showing last 4 weeks of data
 */

'use client';

interface SparklineGraphProps {
  data: number[]; // Array of values for last 4 weeks
  color?: string;
  height?: number;
  width?: number;
}

export default function SparklineGraph({
  data,
  color = '#2563EB',
  height = 40,
  width = 100,
}: SparklineGraphProps) {
  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-gray-400 text-xs"
        style={{ width, height }}
      >
        데이터 없음
      </div>
    );
  }

  // Normalize data to fit within graph bounds
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;

  const padding = 4;
  const graphWidth = width - padding * 2;
  const graphHeight = height - padding * 2;

  const points = data.map((value, index) => {
    const x = padding + (index / (data.length - 1 || 1)) * graphWidth;
    const y = padding + graphHeight - ((value - min) / range) * graphHeight;
    return `${x},${y}`;
  });

  const pathData = `M ${points.join(' L ')}`;

  return (
    <svg width={width} height={height} className="overflow-visible">
      <path
        d={pathData}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Optional: Add area fill */}
      <path
        d={`${pathData} L ${width - padding},${height - padding} L ${padding},${height - padding} Z`}
        fill={color}
        fillOpacity="0.1"
      />
    </svg>
  );
}









