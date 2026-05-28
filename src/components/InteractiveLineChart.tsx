import React, { useState } from 'react';

interface DataPoint {
  label: string; // e.g. "May 28" or "10:30 AM"
  actual?: number | null; 
  predicted?: number | null;
  forecast?: number | null;
  // For 24h MC:
  mean?: number | null;
  p10?: number | null;
  p25?: number | null;
  p75?: number | null;
  p90?: number | null;
}

interface InteractiveLineChartProps {
  data: DataPoint[];
  title: string;
  hasMonteCarloBands?: boolean;
}

export default function InteractiveLineChart({ data, title, hasMonteCarloBands = false }: InteractiveLineChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center border border-dashed border-zinc-800 rounded-lg text-zinc-500 bg-zinc-900/50">
        No analytical data to map
      </div>
    );
  }

  // Find boundaries for scaling
  let maxV = -Infinity;
  let minV = Infinity;

  data.forEach((p) => {
    const vals = [p.actual, p.predicted, p.forecast, p.mean, p.p10, p.p25, p.p75, p.p90].filter(
      (v) => v !== null && v !== undefined
    ) as number[];
    vals.forEach((v) => {
      if (v > maxV) maxV = v;
      if (v < minV) minV = v;
    });
  });

  // Handle flat borders
  if (minV === maxV) {
    minV -= 10;
    maxV += 10;
  } else {
    // Add 8% buffer padding on top and bottom of values
    const diff = maxV - minV;
    minV -= diff * 0.08;
    maxV += diff * 0.08;
  }

  const width = 1000;
  const height = 400;
  const paddingLeft = 65;
  const paddingRight = 40;
  const paddingTop = 30;
  const paddingBottom = 40;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  const getX = (index: number) => {
    if (data.length <= 1) return paddingLeft + chartWidth / 2;
    return paddingLeft + (index / (data.length - 1)) * chartWidth;
  };

  const getY = (value: number) => {
    return paddingTop + chartHeight - ((value - minV) / (maxV - minV)) * chartHeight;
  };

  // Build SVG path generators
  const buildPath = (key: 'actual' | 'predicted' | 'forecast' | 'mean') => {
    let pathStr = '';
    let isFirst = true;

    data.forEach((p, idx) => {
      const v = p[key];
      if (v !== undefined && v !== null) {
        const x = getX(idx);
        const y = getY(v);
        if (isFirst) {
          pathStr = `M ${x} ${y}`;
          isFirst = false;
        } else {
          pathStr += ` L ${x} ${y}`;
        }
      }
    });
    return pathStr;
  };

  // Build SVG filled band paths (outer p10-p90, inner p25-p75)
  const buildBandPath = (keyLow: 'p10' | 'p25', keyHigh: 'p90' | 'p75') => {
    let forwardPoints: string[] = [];
    let backwardPoints: string[] = [];

    data.forEach((p, idx) => {
      const vLow = p[keyLow];
      const vHigh = p[keyHigh];
      if (vLow !== undefined && vLow !== null && vHigh !== undefined && vHigh !== null) {
        const x = getX(idx);
        forwardPoints.push(`${x},${getY(vHigh)}`);
        backwardPoints.unshift(`${x},${getY(vLow)}`);
      }
    });

    if (forwardPoints.length === 0) return '';
    return `M ${forwardPoints.join(' L ')} L ${backwardPoints.join(' L ')} Z`;
  };

  // Generate gridline points
  const gridLinesYCount = 5;
  const yTicks: number[] = [];
  for (let i = 0; i < gridLinesYCount; i++) {
    yTicks.push(minV + (i / (gridLinesYCount - 1)) * (maxV - minV));
  }

  // Safe tick mapping for X axis tags (show up to 6 labels)
  const xTickIndices: number[] = [];
  const xLabelsCount = Math.min(6, data.length);
  const step = data.length > 1 ? Math.floor((data.length - 1) / (xLabelsCount - 1)) : 1;
  for (let i = 0; i < xLabelsCount; i++) {
    const idx = Math.min(i * step, data.length - 1);
    if (!xTickIndices.includes(idx)) {
      xTickIndices.push(idx);
    }
  }

  const hoverX = hoveredIndex !== null ? getX(hoveredIndex) : null;
  const hoveredPoint = hoveredIndex !== null ? data[hoveredIndex] : null;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
        <h4 className="font-sans font-bold tracking-tight text-slate-900 text-sm flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
          {title}
        </h4>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          {!hasMonteCarloBands && (
            <>
              <div className="flex items-center gap-1.5 text-blue-600 font-semibold">
                <span className="w-3 h-0.5 bg-blue-600"></span>
                <span>Actual Close</span>
              </div>
              <div className="flex items-center gap-1.5 text-orange-600 font-semibold">
                <span className="w-3 h-0.5 border-t border-dashed border-orange-600"></span>
                <span>Backtest Run</span>
              </div>
              <div className="flex items-center gap-1.5 text-emerald-600 font-semibold">
                <span className="w-3 h-1 bg-emerald-600 rounded"></span>
                <span>Forecast Horizon</span>
              </div>
            </>
          )}
          {hasMonteCarloBands && (
            <>
              <div className="flex items-center gap-1.5 text-indigo-600 font-semibold">
                <span className="w-2.5 h-2.5 rounded bg-indigo-100 border border-indigo-200"></span>
                <span>Recent History</span>
              </div>
              <div className="flex items-center gap-1.5 text-orange-600 font-semibold">
                <span className="w-2.5 h-0.5 border-t border-dashed border-orange-600"></span>
                <span>Mean Projection</span>
              </div>
              <div className="flex items-center gap-1.5 text-orange-400 font-semibold">
                <span className="w-2.5 h-2 rounded bg-orange-400/20"></span>
                <span>25th–75th Percentile</span>
              </div>
              <div className="flex items-center gap-1.5 text-orange-200 font-semibold">
                <span className="w-2.5 h-1.5 rounded bg-orange-200/10"></span>
                <span>10th–90th Percentile</span>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="relative overflow-visible">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto max-h-[350px] overflow-visible select-none"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const mouseX = ((e.clientX - rect.left) / rect.width) * width;
            // Map mouseX to indices
            const index = Math.round(((mouseX - paddingLeft) / chartWidth) * (data.length - 1));
            if (index >= 0 && index < data.length) {
              setHoveredIndex(index);
            } else {
              setHoveredIndex(null);
            }
          }}
          onMouseLeave={() => setHoveredIndex(null)}
        >
          {/* Vertical Gridlines */}
          {xTickIndices.map((idx) => {
            const x = getX(idx);
            return (
              <line
                key={`grid-x-${idx}`}
                x1={x}
                y1={paddingTop}
                x2={x}
                y2={paddingTop + chartHeight}
                stroke="#e2e8f0"
                strokeWidth={1}
                strokeDasharray="4 4"
              />
            );
          })}

          {/* Horizontal Gridlines & Y Axis Ticks */}
          {yTicks.map((val, i) => {
            const y = getY(val);
            return (
              <g key={`grid-y-${i}`}>
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={width - paddingRight}
                  y2={y}
                  stroke="#f1f5f9"
                  strokeWidth={1}
                />
                <text
                  x={paddingLeft - 10}
                  y={y + 4}
                  fill="#94a3b8"
                  fontSize={11}
                  fontFamily="monospace"
                  textAnchor="end"
                  fontWeight="bold"
                >
                  ${val.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Monte Carlo Bands (if requested) */}
          {hasMonteCarloBands && (
            <>
              {/* Outer band (10th-90th Pct) */}
              <path
                d={buildBandPath('p10', 'p90')}
                fill="rgba(249, 115, 22, 0.05)"
                stroke="none"
              />
              {/* Inner band (25th-75th Pct) */}
              <path
                d={buildBandPath('p25', 'p75')}
                fill="rgba(249, 115, 22, 0.15)"
                stroke="none"
              />
            </>
          )}

          {/* Lines */}
          {!hasMonteCarloBands && (
            <>
              {/* Backtest path */}
              <path
                d={buildPath('predicted')}
                fill="none"
                stroke="#ea580c"
                strokeWidth={2}
                strokeDasharray="4 4"
              />
              {/* Actual Close path */}
              <path
                d={buildPath('actual')}
                fill="none"
                stroke="#2564eb"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Future Forecast path */}
              <path
                d={buildPath('forecast')}
                fill="none"
                stroke="#059669"
                strokeWidth={3.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {hasMonteCarloBands && (
            <>
              {/* History context line */}
              <path
                d={buildPath('actual')}
                fill="none"
                stroke="#4f46e5"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
              {/* Mean Path */}
              <path
                d={buildPath('mean')}
                fill="none"
                stroke="#ea580c"
                strokeWidth={2.5}
                strokeDasharray="3 3"
              />
            </>
          )}

          {/* Draw active nodes for hovering index */}
          {hoverX !== null && hoveredPoint && (
            <g>
              <line
                x1={hoverX}
                y1={paddingTop}
                x2={hoverX}
                y2={paddingTop + chartHeight}
                stroke="#cbd5e1"
                strokeWidth={1.5}
              />
              {/* Highlight actual dot */}
              {hoveredPoint.actual !== undefined && hoveredPoint.actual !== null && (
                <circle
                  cx={hoverX}
                  cy={getY(hoveredPoint.actual)}
                  r={5}
                  fill="#2564eb"
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              )}
              {/* Highlight backtest dot */}
              {hoveredPoint.predicted !== undefined && hoveredPoint.predicted !== null && (
                <circle
                  cx={hoverX}
                  cy={getY(hoveredPoint.predicted)}
                  r={4}
                  fill="#ea580c"
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              )}
              {/* Highlight forecast dot */}
              {hoveredPoint.forecast !== undefined && hoveredPoint.forecast !== null && (
                <circle
                  cx={hoverX}
                  cy={getY(hoveredPoint.forecast)}
                  r={5}
                  fill="#059669"
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              )}
              {/* Highlight mean dot */}
              {hoveredPoint.mean !== undefined && hoveredPoint.mean !== null && (
                <circle
                  cx={hoverX}
                  cy={getY(hoveredPoint.mean)}
                  r={4}
                  fill="#ea580c"
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
              )}
            </g>
          )}

          {/* X Axis Labels */}
          {xTickIndices.map((idx) => {
            const x = getX(idx);
            const p = data[idx];
            return (
              <g key={`lbl-x-${idx}`}>
                <text
                  x={x}
                  y={height - 15}
                  fill="#94a3b8"
                  fontSize={10}
                  fontWeight="semibold"
                  textAnchor="middle"
                >
                  {p.label}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Floating Tooltip Box */}
        {hoveredIndex !== null && hoveredPoint && (
          <div
            className="absolute z-10 p-3 rounded-xl bg-white/95 border border-slate-200 text-xs shadow-xl text-slate-700 pointer-events-none backdrop-blur-sm"
            style={{
              left: `${Math.min(
                Math.max(10, (hoverX ? (hoverX / width) * 100 : 50) - 10),
                80
              )}%`,
              top: '15px',
            }}
          >
            <div className="font-bold text-slate-900 mb-1">{hoveredPoint.label}</div>
            <div className="space-y-1">
              {hoveredPoint.actual !== undefined && hoveredPoint.actual !== null && (
                <div className="flex justify-between items-center gap-4">
                  <span className="text-slate-500 font-medium flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span> Close:
                  </span>
                  <span className="font-extrabold text-blue-600 font-mono">
                    ${hoveredPoint.actual.toFixed(2)}
                  </span>
                </div>
              )}
              {hoveredPoint.predicted !== undefined && hoveredPoint.predicted !== null && (
                <div className="flex justify-between items-center gap-4">
                  <span className="text-slate-500 font-medium flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-orange-500"></span> Backtest:
                  </span>
                  <span className="font-extrabold text-orange-600 font-mono">
                    ${hoveredPoint.predicted.toFixed(2)}
                  </span>
                </div>
              )}
              {hoveredPoint.forecast !== undefined && hoveredPoint.forecast !== null && (
                <div className="flex justify-between items-center gap-4">
                  <span className="text-slate-500 font-medium flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Forecast:
                  </span>
                  <span className="font-extrabold text-emerald-600 font-mono">
                    ${hoveredPoint.forecast.toFixed(2)}
                  </span>
                </div>
              )}
              {hoveredPoint.mean !== undefined && hoveredPoint.mean !== null && (
                <div className="flex justify-between items-center gap-4">
                  <span className="text-slate-500 font-medium flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-orange-400"></span> Mean Path:
                  </span>
                  <span className="font-extrabold text-orange-500 font-mono">
                    ${hoveredPoint.mean.toFixed(2)}
                  </span>
                </div>
              )}
              {hoveredPoint.p10 !== undefined && hoveredPoint.p10 !== null && (
                <div className="flex justify-between items-center gap-4 border-t border-slate-100 pt-1 mt-1 text-[10px]">
                  <span className="text-slate-400 font-medium">90% MC Band:</span>
                  <span className="font-mono text-slate-600 font-bold">
                    ${hoveredPoint.p10.toFixed(2)} - ${hoveredPoint.p90?.toFixed(2)}
                  </span>
                </div>
              )}
              {hoveredPoint.p25 !== undefined && hoveredPoint.p25 !== null && (
                <div className="flex justify-between items-center gap-4 text-[10px]">
                  <span className="text-slate-400 font-medium">50% MC Band:</span>
                  <span className="font-mono text-slate-600 font-bold">
                    ${hoveredPoint.p25.toFixed(2)} - ${hoveredPoint.p75?.toFixed(2)}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
