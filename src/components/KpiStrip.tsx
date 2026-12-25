import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { KpiMetrics, RevenueConfig } from '../types/bikeData';
import { formatDateShort, formatMetricValue } from '../utils/parseBikeCsv';

interface KpiStripProps {
  kpis: KpiMetrics;
  revenueConfig: RevenueConfig;
  isFiltered: boolean;
}

function DeltaIndicator({ value, suffix = 'vs full-year avg' }: { value: number; suffix?: string }) {
  if (Math.abs(value) < 0.1) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-slate-500 font-medium tabular-nums">
        <Minus className="w-3.5 h-3.5" />
        <span>0.0% {suffix}</span>
      </span>
    );
  }
  const positive = value > 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-xs font-medium tabular-nums ${
        positive ? 'text-emerald-700' : 'text-rose-700'
      }`}
    >
      {positive ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
      <span>
        {positive ? '+' : ''}
        {value.toFixed(1)}% {suffix}
      </span>
    </span>
  );
}

export function KpiStrip({ kpis, revenueConfig, isFiltered }: KpiStripProps) {
  const isRev = revenueConfig.mode === 'revenue';
  const rateLabel =
    revenueConfig.currency === 'KRW'
      ? `₩${revenueConfig.rateKrw.toLocaleString()}/ride`
      : `$${revenueConfig.rateUsd.toFixed(2)}/ride`;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {/* KPI 1: Total Volume / Revenue */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-medium text-slate-600">
            {isRev ? 'Est. Total Revenue' : 'Total Bike Rentals'}
          </h3>
          {isRev && <span className="text-[11px] text-slate-500 font-mono tabular-nums">{rateLabel}</span>}
        </div>
        <div className="mt-2.5 text-[28px] leading-tight font-semibold tracking-tight text-[#0c1e35] font-mono tabular-nums">
          {formatMetricValue(kpis.totalRentals, revenueConfig)}
        </div>
        <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
          <span>{kpis.shareOfFullYearPct.toFixed(1)}% of annual volume</span>
          <span>{kpis.uniqueDays} days</span>
        </div>
      </div>

      {/* KPI 2: Avg Daily */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-medium text-slate-600">
            {isRev ? 'Avg Daily Revenue' : 'Avg Daily Rentals'}
          </h3>
          <span className="text-[11px] text-slate-500 font-mono tabular-nums">
            {kpis.uptimePct.toFixed(1)}% uptime
          </span>
        </div>
        <div className="mt-2.5 text-[28px] leading-tight font-semibold tracking-tight text-[#0c1e35] font-mono tabular-nums">
          {formatMetricValue(kpis.avgDailyRentals, revenueConfig)}
        </div>
        <div className="mt-2.5">
          {isFiltered ? (
            <DeltaIndicator value={kpis.deltaAvgDailyVsBaselinePct} />
          ) : (
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {kpis.nonFunctioningHours.toLocaleString()} offline hrs recorded
            </span>
          )}
        </div>
      </div>

      {/* KPI 3: Avg Hourly */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-medium text-slate-600">
            {isRev ? 'Avg Hourly Revenue' : 'Avg Hourly Demand'}
          </h3>
          <span className="text-[11px] text-slate-500 font-mono tabular-nums">
            Med {formatMetricValue(kpis.medianHourly, revenueConfig)}
          </span>
        </div>
        <div className="mt-2.5 text-[28px] leading-tight font-semibold tracking-tight text-[#0c1e35] font-mono tabular-nums">
          {formatMetricValue(kpis.avgHourlyAll, revenueConfig)}
        </div>
        <div className="mt-2.5">
          {isFiltered ? (
            <DeltaIndicator value={kpis.deltaAvgHourlyVsBaselinePct} />
          ) : (
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {formatMetricValue(kpis.avgHourlyFunctioning, revenueConfig)} active-hour avg
            </span>
          )}
        </div>
      </div>

      {/* KPI 4: Peak Hour */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-medium text-slate-600">
            {isRev ? 'Peak Hour Revenue' : 'Peak Hour Demand'}
          </h3>
          <span className="text-[11px] text-slate-500 font-mono tabular-nums">
            {kpis.peakDate !== '—' ? `${String(kpis.peakHour).padStart(2, '0')}:00` : '—'}
          </span>
        </div>
        <div className="mt-2.5 text-[28px] leading-tight font-semibold tracking-tight text-[#0c1e35] font-mono tabular-nums">
          {formatMetricValue(kpis.peakRentals, revenueConfig)}
        </div>
        <div className="mt-2.5 text-xs text-slate-500 font-mono tabular-nums">
          {formatDateShort(kpis.peakDate)} · r={kpis.tempCorrelation >= 0 ? '+' : ''}
          {kpis.tempCorrelation.toFixed(2)} temp
        </div>
      </div>
    </div>
  );
}
