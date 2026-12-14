import React, { useMemo } from 'react';

interface BarcodeSvgProps {
  code: string;
  height?: number;
}

export const BarcodeSvg: React.FC<BarcodeSvgProps> = ({ code, height = 36 }) => {
  const bars = useMemo(() => {
    const clean = (code || 'CU-000000').trim();
    const pattern: Array<{ x: number; w: number }> = [];
    let cursor = 0;

    // Start guard
    pattern.push({ x: cursor, w: 2 });
    cursor += 4;
    pattern.push({ x: cursor, w: 1 });
    cursor += 3;

    for (let i = 0; i < clean.length; i++) {
      const charCode = clean.charCodeAt(i);
      const b1 = (charCode % 3) + 1;
      const s1 = ((charCode >> 2) % 2) + 1;
      const b2 = ((charCode >> 3) % 3) + 1;
      const s2 = ((charCode >> 5) % 2) + 1;

      pattern.push({ x: cursor, w: b1 });
      cursor += b1 + s1;
      pattern.push({ x: cursor, w: b2 });
      cursor += b2 + s2;
    }

    // End guard
    pattern.push({ x: cursor, w: 1 });
    cursor += 3;
    pattern.push({ x: cursor, w: 2 });
    cursor += 2;

    return { pattern, totalWidth: Math.max(cursor, 60) };
  }, [code]);

  return (
    <svg
      viewBox={`0 0 ${bars.totalWidth} ${height}`}
      className="w-full h-9 text-slate-900"
      aria-label={`บาร์โค้ดรหัส ${code}`}
      role="img"
      preserveAspectRatio="none"
    >
      {bars.pattern.map((bar, idx) => (
        <rect
          key={idx}
          x={bar.x}
          y={0}
          width={bar.w}
          height={height}
          fill="currentColor"
        />
      ))}
    </svg>
  );
};
