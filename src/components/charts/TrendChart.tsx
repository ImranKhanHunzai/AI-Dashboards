import { useMemo, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { BikeRecord, RevenueConfig, TrendGranularity } from '../../types/bikeData';
import { buildTrendSeries, formatMetricValue } from '../../utils/parseBikeCsv';

interface TrendChartProps {
  records: BikeRecord[];
  revenueConfig: RevenueConfig;
}

export function TrendChart({ records, revenueConfig }: TrendChartProps) {
  const [granularity, setGranularity] = useState<TrendGranularity>('daily');
  const [showTemp, setShowTemp] = useState(true);

  const data = useMemo(() => buildTrendSeries(records, granularity), [records, granularity]);

  const rate = revenueConfig.mode === 'revenue'
    ? revenueConfig.currency === 'KRW'
      ? revenueConfig.rateKrw
      : revenueConfig.rateUsd
    : 1;

  const chartData = useMemo(
    () =>
      data.map((d) => ({
        ...d,
        metric: d.rentals * rate,
      })),
    [data, rate]
  );

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0c1e35]">
            {revenueConfig.mode === 'revenue' ? 'Estimated Revenue Trend' : 'Rental Volume Trend'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {granularity === 'daily'
              ? 'Daily total across filtered records'
              : granularity === 'weekly'
              ? 'Weekly aggregated total (Monday start)'
              : 'Monthly aggregated total'}
            {showTemp ? ' with mean temperature overlay (°C)' : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowTemp((v) => !v)}
            className={`px-2.5 h-7 rounded text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              showTemp
                ? 'bg-[#eff6ff] text-[#1d4ed8] border-[#bfdbfe]'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Temp (°C)
          </button>

          <div
            role="group"
            aria-label="Trend granularity"
            className="flex items-center bg-slate-50 border border-slate-200 rounded p-0.5 h-7"
          >
            {(['daily', 'weekly', 'monthly'] as TrendGranularity[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGranularity(g)}
                className={`px-2 h-full text-xs font-medium rounded-[3px] capitalize transition-colors cursor-pointer ${
                  granularity === g
                    ? 'bg-[#0c1e35] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="h-[290px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 6, right: showTemp ? 8 : 8, left: -6, bottom: 0 }}>
            <defs>
              <linearGradient id="navyAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#1d4e89" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#1d4e89" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
              minTickGap={28}
            />
            <YAxis
              yAxisId="left"
              tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => formatMetricValue(v / rate, revenueConfig, true)}
              width={62}
            />
            {showTemp && (
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => `${v}°`}
                width={38}
              />
            )}
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const d = payload[0].payload as typeof chartData[number];
                return (
                  <div className="bg-[#0c1e35] text-white rounded-md px-3.5 py-2.5 shadow-lg border border-[#1b3f6c] text-xs">
                    <div className="font-semibold text-slate-100 mb-1.5">{d.fullLabel}</div>
                    <div className="space-y-1 font-mono tabular-nums">
                      <div className="flex items-center justify-between gap-6">
                        <span className="text-slate-300 font-sans">
                          {revenueConfig.mode === 'revenue' ? 'Est. Revenue' : 'Rentals'}
                        </span>
                        <span className="font-medium text-white">
                          {formatMetricValue(d.rentals, revenueConfig)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-6">
                        <span className="text-slate-300 font-sans">Avg Temp</span>
                        <span className="text-sky-300">{d.avgTemp.toFixed(1)}°C</span>
                      </div>
                      <div className="flex items-center justify-between gap-6">
                        <span className="text-slate-300 font-sans">Rainfall</span>
                        <span className="text-slate-200">{d.rainfall.toFixed(1)} mm</span>
                      </div>
                    </div>
                  </div>
                );
              }}
            />
            <Area
              yAxisId="left"
              type="monotone"
              dataKey="metric"
              stroke="#132d4e"
              strokeWidth={1.75}
              fill="url(#navyAreaGrad)"
              activeDot={{ r: 4, fill: '#1d4ed8', stroke: '#ffffff', strokeWidth: 1.5 }}
            />
            {showTemp && (
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="avgTemp"
                stroke="#3b82f6"
                strokeWidth={1.5}
                dot={false}
                strokeDasharray="4 3"
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
