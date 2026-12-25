import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from 'recharts';
import type { BikeRecord, RevenueConfig } from '../../types/bikeData';
import { buildHourlySeries, formatMetricValue } from '../../utils/parseBikeCsv';

interface HourlyDemandChartProps {
  filtered: BikeRecord[];
  baseline: BikeRecord[];
  revenueConfig: RevenueConfig;
  defaultMode?: 'compare' | 'segments';
}

export function HourlyDemandChart({
  filtered,
  baseline,
  revenueConfig,
  defaultMode = 'compare',
}: HourlyDemandChartProps) {
  const [mode, setMode] = useState<'compare' | 'segments'>(defaultMode);
  const raw = useMemo(() => buildHourlySeries(filtered, baseline), [filtered, baseline]);

  const rate =
    revenueConfig.mode === 'revenue'
      ? revenueConfig.currency === 'KRW'
        ? revenueConfig.rateKrw
        : revenueConfig.rateUsd
      : 1;

  const data = useMemo(
    () =>
      raw.map((d) => ({
        ...d,
        fVal: d.filteredAvg * rate,
        bVal: d.baselineAvg * rate,
        wdVal: d.weekdayAvg * rate,
        weVal: d.weekendAvg * rate,
        holVal: d.holidayAvg * rate,
      })),
    [raw, rate]
  );

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0c1e35]">Hourly Demand Profile</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {mode === 'compare'
              ? 'Average per hour vs full-year baseline'
              : 'Weekday commute peaks vs weekend & holiday leisure curves'}
          </p>
        </div>

        <div
          role="group"
          aria-label="Hourly chart view"
          className="flex items-center bg-slate-50 border border-slate-200 rounded p-0.5 h-7"
        >
          <button
            type="button"
            onClick={() => setMode('compare')}
            className={`px-2.5 h-full text-xs font-medium rounded-[3px] transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'compare'
                ? 'bg-[#0c1e35] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            vs Baseline
          </button>
          <button
            type="button"
            onClick={() => setMode('segments')}
            className={`px-2.5 h-full text-xs font-medium rounded-[3px] transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'segments'
                ? 'bg-[#0c1e35] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Day Segments
          </button>
        </div>
      </div>

      <div className="h-[290px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          {mode === 'compare' ? (
            <BarChart data={data} margin={{ top: 6, right: 6, left: -6, bottom: 0 }} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#64748b', fontSize: 10.5, fontFamily: 'IBM Plex Mono' }}
                tickLine={false}
                axisLine={{ stroke: '#cbd5e1' }}
                interval={2}
              />
              <YAxis
                tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => formatMetricValue(v / rate, revenueConfig, true)}
                width={54}
              />
              <Tooltip
                cursor={{ fill: '#f1f5f9' }}
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const d = payload[0].payload as typeof data[number];
                  const delta =
                    d.baselineAvg > 0
                      ? ((d.filteredAvg - d.baselineAvg) / d.baselineAvg) * 100
                      : 0;
                  return (
                    <div className="bg-[#0c1e35] text-white rounded-md px-3.5 py-2.5 shadow-lg border border-[#1b3f6c] text-xs">
                      <div className="font-semibold text-slate-100 mb-1.5 font-mono">{d.label}</div>
                      <div className="space-y-1 font-mono tabular-nums">
                        <div className="flex items-center justify-between gap-6">
                          <span className="text-slate-300 font-sans">Filtered Avg</span>
                          <span className="font-medium text-white">
                            {formatMetricValue(d.filteredAvg, revenueConfig)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-6">
                          <span className="text-slate-300 font-sans">Annual Baseline</span>
                          <span className="text-slate-300">
                            {formatMetricValue(d.baselineAvg, revenueConfig)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-6 pt-1 border-t border-slate-700">
                          <span className="text-slate-300 font-sans">Delta</span>
                          <span className={delta >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                            {delta >= 0 ? '+' : ''}
                            {delta.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <Legend
                iconType="square"
                wrapperStyle={{ fontSize: 11.5, color: '#475569', paddingTop: 6 }}
              />
              <Bar dataKey="fVal" name="Filtered Avg/hr" fill="#132d4e" radius={[2, 2, 0, 0]} />
              <Bar dataKey="bVal" name="Full-Year Avg/hr" fill="#cbd5e1" radius={[2, 2, 0, 0]} />
            </BarChart>
          ) : (
            <LineChart data={data} margin={{ top: 6, right: 6, left: -6, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#64748b', fontSize: 10.5, fontFamily: 'IBM Plex Mono' }}
                tickLine={false}
                axisLine={{ stroke: '#cbd5e1' }}
                interval={2}
              />
              <YAxis
                tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => formatMetricValue(v / rate, revenueConfig, true)}
                width={54}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const d = payload[0].payload as typeof data[number];
                  return (
                    <div className="bg-[#0c1e35] text-white rounded-md px-3.5 py-2.5 shadow-lg border border-[#1b3f6c] text-xs">
                      <div className="font-semibold text-slate-100 mb-1.5 font-mono">{d.label}</div>
                      <div className="space-y-1 font-mono tabular-nums">
                        <div className="flex items-center justify-between gap-6">
                          <span className="text-slate-300 font-sans">Weekday</span>
                          <span className="text-white">{formatMetricValue(d.weekdayAvg, revenueConfig)}</span>
                        </div>
                        <div className="flex items-center justify-between gap-6">
                          <span className="text-slate-300 font-sans">Weekend</span>
                          <span className="text-sky-300">{formatMetricValue(d.weekendAvg, revenueConfig)}</span>
                        </div>
                        <div className="flex items-center justify-between gap-6">
                          <span className="text-slate-300 font-sans">Holiday</span>
                          <span className="text-slate-300">{formatMetricValue(d.holidayAvg, revenueConfig)}</span>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <Legend
                iconType="plainline"
                wrapperStyle={{ fontSize: 11.5, color: '#475569', paddingTop: 6 }}
              />
              <Line
                type="monotone"
                dataKey="wdVal"
                name="Weekday"
                stroke="#0c1e35"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="weVal"
                name="Weekend"
                stroke="#2563eb"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="holVal"
                name="Holiday"
                stroke="#64748b"
                strokeWidth={1.75}
                strokeDasharray="4 3"
                dot={false}
              />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
