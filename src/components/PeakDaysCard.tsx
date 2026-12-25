import { useMemo } from 'react';
import type { BikeRecord, RevenueConfig } from '../types/bikeData';
import { aggregateDaily, formatMetricValue } from '../utils/parseBikeCsv';

interface PeakDaysCardProps {
  records: BikeRecord[];
  revenueConfig: RevenueConfig;
}

export function PeakDaysCard({ records, revenueConfig }: PeakDaysCardProps) {
  const { topDays, maxTotal } = useMemo(() => {
    const daily = aggregateDaily(records);
    const sorted = [...daily].sort((a, b) => b.totalRentals - a.totalRentals).slice(0, 6);
    return {
      topDays: sorted,
      maxTotal: sorted[0]?.totalRentals || 1,
    };
  }, [records]);

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-[#0c1e35]">Top Performing Days</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Highest single-day volume inside the current filter selection
        </p>
      </div>

      <div className="space-y-3">
        {topDays.map((day, idx) => {
          const widthPct = Math.max(4, (day.totalRentals / maxTotal) * 100);
          return (
            <div key={day.isoDate} className="space-y-1">
              <div className="flex items-center justify-between text-xs gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono tabular-nums text-slate-400 w-4">{idx + 1}.</span>
                  <span className="font-mono tabular-nums font-medium text-[#0c1e35] whitespace-nowrap">
                    {day.isoDate}
                  </span>
                  <span className="text-slate-500 truncate">
                    {day.dayName} · {day.season} · {day.avgTemp.toFixed(1)}°C
                  </span>
                </div>
                <span className="font-mono tabular-nums font-semibold text-[#0c1e35] shrink-0">
                  {formatMetricValue(day.totalRentals, revenueConfig)}
                </span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden ml-6">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: idx === 0 ? '#0c1e35' : idx < 3 ? '#1d4e89' : '#3b82f6',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
