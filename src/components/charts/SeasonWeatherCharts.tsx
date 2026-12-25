import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { BikeRecord, KpiMetrics, RevenueConfig } from '../../types/bikeData';
import {
  buildSeasonSeries,
  buildTemperatureBins,
  buildWeatherBandSeries,
  formatMetricValue,
} from '../../utils/parseBikeCsv';

const SEASON_COLORS: Record<string, string> = {
  Winter: '#64748b',
  Spring: '#3b82f6',
  Summer: '#0c1e35',
  Autumn: '#1d4e89',
};

export function SeasonBreakdownChart({
  records,
  revenueConfig,
}: {
  records: BikeRecord[];
  revenueConfig: RevenueConfig;
}) {
  const [metric, setMetric] = useState<'total' | 'avg'>('total');
  const data = useMemo(() => buildSeasonSeries(records), [records]);
  const rate =
    revenueConfig.mode === 'revenue'
      ? revenueConfig.currency === 'KRW'
        ? revenueConfig.rateKrw
        : revenueConfig.rateUsd
      : 1;

  const chartData = useMemo(
    () =>
      data.map((d) => ({
        ...d,
        value: (metric === 'total' ? d.totalRentals : d.avgHourly) * rate,
      })),
    [data, metric, rate]
  );

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0c1e35]">Seasonal Performance</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {metric === 'total' ? 'Share of total filtered volume' : 'Average hourly demand by season'}
          </p>
        </div>
        <div className="flex items-center bg-slate-50 border border-slate-200 rounded p-0.5 h-7">
          <button
            type="button"
            onClick={() => setMetric('total')}
            className={`px-2 h-full text-xs font-medium rounded-[3px] cursor-pointer ${
              metric === 'total' ? 'bg-[#0c1e35] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Total
          </button>
          <button
            type="button"
            onClick={() => setMetric('avg')}
            className={`px-2 h-full text-xs font-medium rounded-[3px] cursor-pointer ${
              metric === 'avg' ? 'bg-[#0c1e35] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Avg/hr
          </button>
        </div>
      </div>

      <div className="h-[235px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 6, right: 8, left: -6, bottom: 0 }} barSize={38}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="season"
              tick={{ fill: '#334155', fontSize: 12, fontWeight: 500 }}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
            />
            <YAxis
              tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => formatMetricValue(v / rate, revenueConfig, true)}
              width={60}
            />
            <Tooltip
              cursor={{ fill: '#f1f5f9' }}
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const d = payload[0].payload as typeof chartData[number];
                return (
                  <div className="bg-[#0c1e35] text-white rounded-md px-3.5 py-2.5 shadow-lg border border-[#1b3f6c] text-xs">
                    <div className="font-semibold text-slate-100 mb-1.5">{d.season}</div>
                    <div className="space-y-1 font-mono tabular-nums">
                      <div className="flex justify-between gap-6">
                        <span className="text-slate-300 font-sans">Total</span>
                        <span>{formatMetricValue(d.totalRentals, revenueConfig)}</span>
                      </div>
                      <div className="flex justify-between gap-6">
                        <span className="text-slate-300 font-sans">Avg/hr</span>
                        <span>{formatMetricValue(d.avgHourly, revenueConfig)}</span>
                      </div>
                      <div className="flex justify-between gap-6">
                        <span className="text-slate-300 font-sans">Share</span>
                        <span className="text-sky-300">{d.sharePct}%</span>
                      </div>
                      <div className="flex justify-between gap-6">
                        <span className="text-slate-300 font-sans">Avg Temp</span>
                        <span>{d.avgTemp}°C</span>
                      </div>
                    </div>
                  </div>
                );
              }}
            />
            <Bar dataKey="value" radius={[3, 3, 0, 0]}>
              {chartData.map((entry) => (
                <Cell key={entry.season} fill={SEASON_COLORS[entry.season] || '#1d4e89'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Compact unboxed summary row */}
      <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-4 gap-2 text-center">
        {data.map((s) => (
          <div key={s.season}>
            <div className="text-[11px] text-slate-500">{s.season}</div>
            <div className="text-xs font-mono tabular-nums font-semibold text-[#0c1e35]">
              {s.sharePct}%
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-400">{s.avgTemp}°C</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TemperatureCurveChart({
  records,
  revenueConfig,
}: {
  records: BikeRecord[];
  revenueConfig: RevenueConfig;
}) {
  const bins = useMemo(() => buildTemperatureBins(records), [records]);
  const rate =
    revenueConfig.mode === 'revenue'
      ? revenueConfig.currency === 'KRW'
        ? revenueConfig.rateKrw
        : revenueConfig.rateUsd
      : 1;

  const data = useMemo(
    () => bins.map((b) => ({ ...b, shortLabel: `${b.min}°`, metric: b.avgRentals * rate })),
    [bins, rate]
  );

  const maxMetric = useMemo(() => Math.max(...data.map((d) => d.avgRentals), 1), [data]);

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-[#0c1e35]">Temperature Response Curve</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Average hourly demand grouped in 4°C intervals — highlights peak riding comfort zone
        </p>
      </div>

      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 6, right: 8, left: -6, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="shortLabel"
              tick={{ fill: '#64748b', fontSize: 10.5, fontFamily: 'IBM Plex Mono' }}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
            />
            <YAxis
              tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => formatMetricValue(v / rate, revenueConfig, true)}
              width={56}
            />
            <Tooltip
              cursor={{ fill: '#f1f5f9' }}
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const d = payload[0].payload as typeof data[number];
                return (
                  <div className="bg-[#0c1e35] text-white rounded-md px-3.5 py-2.5 shadow-lg border border-[#1b3f6c] text-xs">
                    <div className="font-semibold text-slate-100 mb-1.5 font-mono">{d.label}C</div>
                    <div className="space-y-1 font-mono tabular-nums">
                      <div className="flex justify-between gap-6">
                        <span className="text-slate-300 font-sans">Avg/hr</span>
                        <span>{formatMetricValue(d.avgRentals, revenueConfig)}</span>
                      </div>
                      <div className="flex justify-between gap-6">
                        <span className="text-slate-300 font-sans">Sample Size</span>
                        <span className="text-sky-300">{d.hours.toLocaleString()} hrs</span>
                      </div>
                    </div>
                  </div>
                );
              }}
            />
            <Bar dataKey="metric" radius={[2, 2, 0, 0]}>
              {data.map((d) => {
                const ratio = d.avgRentals / maxMetric;
                const fill =
                  ratio > 0.85 ? '#0c1e35' : ratio > 0.65 ? '#1d4e89' : ratio > 0.4 ? '#3b82f6' : '#94a3b8';
                return <Cell key={d.label} fill={fill} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function WeatherImpactChart({
  records,
  revenueConfig,
}: {
  records: BikeRecord[];
  revenueConfig: RevenueConfig;
}) {
  const bands = useMemo(() => buildWeatherBandSeries(records), [records]);
  const rate =
    revenueConfig.mode === 'revenue'
      ? revenueConfig.currency === 'KRW'
        ? revenueConfig.rateKrw
        : revenueConfig.rateUsd
      : 1;

  const data = useMemo(
    () => bands.map((b) => ({ ...b, metric: b.avgRentals * rate })),
    [bands, rate]
  );

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-[#0c1e35]">Precipitation Impact on Demand</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Average hourly demand by rainfall and snowfall severity
        </p>
      </div>

      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 0 }} barSize={24}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
            <XAxis
              type="number"
              tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
              tickFormatter={(v: number) => formatMetricValue(v / rate, revenueConfig, true)}
            />
            <YAxis
              type="category"
              dataKey="band"
              tick={{ fill: '#334155', fontSize: 11.5 }}
              tickLine={false}
              axisLine={false}
              width={126}
            />
            <Tooltip
              cursor={{ fill: '#f1f5f9' }}
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const d = payload[0].payload as typeof data[number];
                return (
                  <div className="bg-[#0c1e35] text-white rounded-md px-3.5 py-2.5 shadow-lg border border-[#1b3f6c] text-xs">
                    <div className="font-semibold text-slate-100 mb-1.5">{d.band}</div>
                    <div className="space-y-1 font-mono tabular-nums">
                      <div className="flex justify-between gap-6">
                        <span className="text-slate-300 font-sans">Avg/hr</span>
                        <span>{formatMetricValue(d.avgRentals, revenueConfig)}</span>
                      </div>
                      <div className="flex justify-between gap-6">
                        <span className="text-slate-300 font-sans">Hours</span>
                        <span>{d.hours.toLocaleString()}</span>
                      </div>
                      {d.band !== 'Clear / Dry' && d.hours > 0 && (
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-300 font-sans">vs Clear</span>
                          <span className="text-rose-300">{d.vsClearPct}%</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              }}
            />
            <Bar dataKey="metric" radius={[0, 3, 3, 0]}>
              {data.map((d, i) => (
                <Cell
                  key={d.band}
                  fill={i === 0 ? '#0c1e35' : i === 1 ? '#1d4e89' : i === 2 ? '#3b82f6' : '#64748b'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function CorrelationPanel({ kpis }: { kpis: KpiMetrics }) {
  const factors = [
    { name: 'Temperature (°C)', r: kpis.tempCorrelation, note: 'Primary positive demand driver' },
    { name: 'Solar Radiation (MJ/m²)', r: kpis.solarCorrelation, note: 'Daylight and clear-sky effect' },
    { name: 'Wind Speed (m/s)', r: kpis.windCorrelation, note: 'Weak daytime correlation' },
    { name: 'Humidity (%)', r: kpis.humidityCorrelation, note: 'Inverse effect during muggy hours' },
    { name: 'Rainfall (mm)', r: kpis.rainCorrelation, note: 'Sharp drop once rain begins' },
    { name: 'Snowfall (cm)', r: kpis.snowCorrelation, note: 'Winter slip & cold deterrent' },
  ].sort((a, b) => Math.abs(b.r) - Math.abs(a.r));

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-[#0c1e35]">
          Environmental Factor Correlations (Pearson r)
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Linear strength with hourly rental volume across functioning hours in your current filter
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500 text-left">
              <th className="py-2 pr-4 font-medium">Variable</th>
              <th className="py-2 px-4 font-medium w-[42%]">Correlation Scale (-1 to +1)</th>
              <th className="py-2 px-3 font-medium text-right">r Value</th>
              <th className="py-2 pl-4 font-medium hidden md:table-cell">Analyst Interpretation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {factors.map((f) => {
              const pct = Math.min(100, Math.abs(f.r) * 100);
              const isPos = f.r >= 0;
              return (
                <tr key={f.name} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-2.5 pr-4 font-medium text-slate-800 whitespace-nowrap">
                    {f.name}
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="relative h-2 bg-slate-100 rounded-full overflow-hidden flex items-center">
                      <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-300 z-10" />
                      {isPos ? (
                        <div
                          className="absolute left-1/2 h-full bg-[#1d4e89] rounded-r-full"
                          style={{ width: `${pct / 2}%` }}
                        />
                      ) : (
                        <div
                          className="absolute h-full bg-slate-500 rounded-l-full"
                          style={{ right: '50%', width: `${pct / 2}%` }}
                        />
                      )}
                    </div>
                  </td>
                  <td
                    className={`py-2.5 px-3 text-right font-mono tabular-nums font-semibold ${
                      isPos ? 'text-[#132d4e]' : 'text-slate-600'
                    }`}
                  >
                    {f.r >= 0 ? '+' : ''}
                    {f.r.toFixed(3)}
                  </td>
                  <td className="py-2.5 pl-4 text-xs text-slate-500 hidden md:table-cell">
                    {f.note}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
