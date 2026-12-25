import { AlertTriangle, TrendingUp, Activity } from 'lucide-react';
import type { AnalystInsight } from '../types/bikeData';

interface InsightsSummaryProps {
  insights: AnalystInsight[];
}

export function InsightsSummary({ insights }: InsightsSummaryProps) {
  if (insights.length === 0) return null;

  return (
    <section
      aria-label="Key analytical findings"
      className="bg-white border border-slate-200 rounded-lg px-5 py-4"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 divide-y md:divide-y-0 md:divide-x divide-slate-100">
        {insights.map((item, idx) => {
          const Icon =
            item.tone === 'positive'
              ? TrendingUp
              : item.tone === 'caution'
              ? AlertTriangle
              : Activity;
          const iconColor =
            item.tone === 'positive'
              ? 'text-[#1d4ed8]'
              : item.tone === 'caution'
              ? 'text-amber-700'
              : 'text-slate-600';

          return (
            <div
              key={item.id}
              className={`${idx > 0 ? 'pt-4 md:pt-0 md:pl-5' : ''} min-w-0`}
            >
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-1">
                <Icon className={`w-3.5 h-3.5 shrink-0 ${iconColor}`} />
                <span>{item.label}</span>
              </div>
              <div className="text-sm font-semibold text-[#0c1e35] leading-snug">
                {item.headline}
              </div>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">{item.detail}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
