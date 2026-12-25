import { useMemo, useState } from 'react';
import type { BikeRecord, RevenueConfig } from '../../types/bikeData';
import { buildHeatmapMatrix, formatMetricValue } from '../../utils/parseBikeCsv';

interface DemandHeatmapProps {
  records: BikeRecord[];
  revenueConfig: RevenueConfig;
}

function getHeatColor(ratio: number): string {
  if (ratio <= 0) return '#f1f5f9';
  if (ratio < 0.15) return '#dbeafe';
  if (ratio < 0.3) return '#bfdbfe';
  if (ratio < 0.45) return '#93c5fd';
  if (ratio < 0.6) return '#60a5fa';
  if (ratio < 0.75) return '#2563eb';
  if (ratio < 0.9) return '#1d4e89';
  return '#0c1e35';
}

export function DemandHeatmap({ records, revenueConfig }: DemandHeatmapProps) {
  const matrix = useMemo(() => buildHeatmapMatrix(records), [records]);
  const [hovered, setHovered] = useState<{ day: string; hour: number; avg: number; count: number } | null>(null);

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0c1e35]">Day-of-Week × Hour Demand Heatmap</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Average hourly volume revealing commute corridors (Mon–Fri 08:00 & 18:00) vs weekend afternoons
          </p>
        </div>

        <div className="text-xs font-mono tabular-nums text-slate-600 h-5 flex items-center">
          {hovered ? (
            <span>
              <span className="font-semibold text-[#0c1e35]">{hovered.day}</span>{' '}
              {String(hovered.hour).padStart(2, '0')}:00 —{' '}
              <span className="font-semibold text-[#1d4ed8]">
                {formatMetricValue(hovered.avg, revenueConfig)}
              </span>
              /hr ({hovered.count} obs)
            </span>
          ) : (
            <span className="text-slate-400 font-sans">Hover any cell to inspect exact average</span>
          )}
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="min-w-[680px]">
          {/* Hour axis */}
          <div className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] gap-1 mb-1">
            <div />
            {Array.from({ length: 24 }, (_, h) => (
              <div
                key={h}
                className="text-[10px] font-mono tabular-nums text-slate-500 text-center"
              >
                {String(h).padStart(2, '0')}
              </div>
            ))}
          </div>

          {/* Rows */}
          <div className="space-y-1">
            {matrix.cells.map((row, dayIdx) => (
              <div
                key={matrix.days[dayIdx]}
                className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] gap-1 items-center"
              >
                <div className="text-xs font-medium text-slate-700 pr-2 text-right">
                  {matrix.days[dayIdx]}
                </div>
                {row.map((cell) => {
                  const ratio = matrix.maxAvg > 0 ? cell.avg / matrix.maxAvg : 0;
                  const bg = getHeatColor(ratio);
                  return (
                    <button
                      key={cell.hour}
                      type="button"
                      onMouseEnter={() =>
                        setHovered({
                          day: matrix.days[dayIdx],
                          hour: cell.hour,
                          avg: cell.avg,
                          count: cell.count,
                        })
                      }
                      onFocus={() =>
                        setHovered({
                          day: matrix.days[dayIdx],
                          hour: cell.hour,
                          avg: cell.avg,
                          count: cell.count,
                        })
                      }
                      onMouseLeave={() => setHovered(null)}
                      aria-label={`${matrix.days[dayIdx]} ${String(cell.hour).padStart(2, '0')}:00 average ${formatMetricValue(cell.avg, revenueConfig)}`}
                      className="h-7 rounded-[3px] transition-transform hover:scale-105 hover:ring-1 hover:ring-[#0c1e35] focus:outline-none focus:ring-1 focus:ring-[#1d4ed8] cursor-default"
                      style={{ backgroundColor: bg }}
                    />
                  );
                })}
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="mt-3 flex items-center justify-end gap-2 text-[11px] text-slate-500 font-mono tabular-nums">
            <span>0</span>
            <div className="flex items-center gap-0.5">
              {[0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95].map((v) => (
                <span
                  key={v}
                  className="w-4 h-2.5 rounded-[2px] inline-block"
                  style={{ backgroundColor: getHeatColor(v) }}
                />
              ))}
            </div>
            <span>{formatMetricValue(matrix.maxAvg, revenueConfig, true)}/hr</span>
          </div>
        </div>
      </div>
    </div>
  );
}
