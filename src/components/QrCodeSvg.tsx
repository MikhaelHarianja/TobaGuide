import React from 'react';

export function QrCodeSvg({ value, size = 132 }: { value: string; size?: number }) {
  const gridSize = 21;
  const cells: boolean[][] = [];
  let seed = 0;
  for (let i = 0; i < value.length; i++) {
    seed = (seed * 31 + value.charCodeAt(i)) >>> 0;
  }

  const isFinder = (r: number, c: number) => {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= gridSize - 7;
    const inBottomLeft = r >= gridSize - 7 && c < 7;
    if (!inTopLeft && !inTopRight && !inBottomLeft) return null;

    const lr = r >= gridSize - 7 ? r - (gridSize - 7) : r;
    const lc = c >= gridSize - 7 ? c - (gridSize - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  for (let r = 0; r < gridSize; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < gridSize; c++) {
      const finder = isFinder(r, c);
      if (finder !== null) {
        row.push(finder);
      } else {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        row.push((seed & 1) === 1);
      }
    }
    cells.push(row);
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${gridSize + 2} ${gridSize + 2}`}
      className="bg-[#FCFBF8] p-2 rounded-xl border border-[#D8CEB8] shadow-xs"
      role="img"
      aria-label={`QR Code Tiket ${value}`}
    >
      <rect width={gridSize + 2} height={gridSize + 2} fill="#FCFBF8" />
      {cells.map((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect
              key={`${r}-${c}`}
              x={c + 1}
              y={r + 1}
              width={1}
              height={1}
              fill="#153B46"
            />
          ) : null
        )
      )}
    </svg>
  );
}
