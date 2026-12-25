import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  CloudRain,
  Download,
  Menu,
  RotateCcw,
  Settings2,
  Table2,
  X,
} from 'lucide-react';
import type {
  BikeRecord,
  CurrencyCode,
  DatasetBounds,
  FilterState,
  MetricMode,
  RevenueConfig,
  ViewTab,
} from './types/bikeData';
import {
  buildDynamicInsights,
  computeKpis,
  countActiveFilters,
  createDefaultFilters,
  exportFilteredCsv,
  filterRecords,
  parseBikeCsv,
} from './utils/parseBikeCsv';
import { FilterBar } from './components/FilterBar';
import { KpiStrip } from './components/KpiStrip';
import { InsightsSummary } from './components/InsightsSummary';
import { TrendChart } from './components/charts/TrendChart';
import { HourlyDemandChart } from './components/charts/HourlyDemandChart';
import {
  CorrelationPanel,
  SeasonBreakdownChart,
  TemperatureCurveChart,
  WeatherImpactChart,
} from './components/charts/SeasonWeatherCharts';
import { DemandHeatmap } from './components/charts/DemandHeatmap';
import { PeakDaysCard } from './components/PeakDaysCard';
import { DataTable } from './components/DataTable';

const CSV_URL = '/assets/aistudio/Seoul_bicycle_rental_dataset_60b786e5.csv';

const NAV_ITEMS: { id: ViewTab; label: string; icon: typeof BarChart3 }[] = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'demand', label: 'Demand Patterns', icon: CalendarClock },
  { id: 'weather', label: 'Weather Impact', icon: CloudRain },
  { id: 'explorer', label: 'Data Explorer', icon: Table2 },
];

const VIEW_TITLES: Record<ViewTab, string> = {
  overview: 'Overview',
  demand: 'Demand Patterns',
  weather: 'Weather Impact',
  explorer: 'Data Explorer',
};

export default function App() {
  const [records, setRecords] = useState<BikeRecord[]>([]);
  const [bounds, setBounds] = useState<DatasetBounds | null>(null);
  const [filters, setFilters] = useState<FilterState | null>(null);
  const [activeTab, setActiveTab] = useState<ViewTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [revenueConfig, setRevenueConfig] = useState<RevenueConfig>({
    mode: 'rentals',
    currency: 'KRW',
    rateKrw: 1000,
    rateUsd: 0.75,
  });
  const [showRatePopover, setShowRatePopover] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(CSV_URL);
      if (!response.ok) {
        throw new Error(`Failed to load dataset (${response.status})`);
      }
      const text = await response.text();
      const parsed = parseBikeCsv(text);
      if (parsed.records.length === 0) {
        throw new Error('Dataset parsed with zero records');
      }
      setRecords(parsed.records);
      setBounds(parsed.bounds);
      setFilters(createDefaultFilters(parsed.bounds));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dataset');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filteredRecords = useMemo(() => {
    if (!filters) return records;
    return filterRecords(records, filters);
  }, [records, filters]);

  const kpis = useMemo(
    () => computeKpis(filteredRecords, records),
    [filteredRecords, records]
  );

  const insights = useMemo(
    () => buildDynamicInsights(filteredRecords, kpis),
    [filteredRecords, kpis]
  );

  const activeFilterCount = bounds && filters ? countActiveFilters(filters, bounds) : 0;

  const handleResetFilters = () => {
    if (bounds) setFilters(createDefaultFilters(bounds));
  };

  const handleModeChange = (mode: MetricMode) => {
    setRevenueConfig((prev) => ({ ...prev, mode }));
  };

  return (
    <div className="min-h-screen flex bg-[#f4f6f9] text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-950/50 z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Deep-Navy Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[244px] shrink-0 bg-[#0c1e35] text-slate-100 flex flex-col border-r border-[#1a3150] transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-14 px-5 flex items-center justify-between border-b border-[#1a3150]">
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('overview');
              setMobileMenuOpen(false);
            }}
            className="text-[15px] font-semibold tracking-tight text-white whitespace-nowrap"
          >
            Seoul Bike
          </a>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white p-1"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setMobileMenuOpen(false);
                }}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3 h-9 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#173558] text-white'
                    : 'text-slate-300 hover:bg-[#132d4e] hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#60a5fa]' : 'text-slate-400'}`} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Dataset Scope Footer */}
        <div className="px-5 py-4 border-t border-[#1a3150] text-xs space-y-2">
          <div className="text-slate-400 font-medium">Dataset Scope</div>
          <div className="font-mono tabular-nums text-slate-200">
            Dec 2017 – Nov 2018
          </div>
          {bounds && (
            <div className="font-mono tabular-nums text-slate-400 text-[11px] leading-relaxed">
              {filteredRecords.length.toLocaleString()} / {bounds.totalRecords.toLocaleString()} hrs
              <br />
              {kpis.uniqueDays} / {bounds.totalDays} days active
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar — 1 row, crisp breadcrumbs left, actions right */}
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 rounded text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 flex items-center gap-2 whitespace-nowrap truncate">
              <span className="hidden sm:inline">Analytics</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="font-semibold text-[#0c1e35]">{VIEW_TITLES[activeTab]}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Metric Mode Toggle: Rentals | Est. Revenue */}
            <div className="relative">
              <div className="flex items-center bg-slate-100 border border-slate-200 rounded-md p-0.5 h-8">
                <button
                  type="button"
                  onClick={() => handleModeChange('rentals')}
                  className={`px-2.5 h-full text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                    revenueConfig.mode === 'rentals'
                      ? 'bg-white text-[#0c1e35] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Rentals
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange('revenue')}
                  className={`px-2.5 h-full text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                    revenueConfig.mode === 'revenue'
                      ? 'bg-white text-[#0c1e35] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Est. Revenue
                </button>
                <button
                  type="button"
                  onClick={() => setShowRatePopover((v) => !v)}
                  title="Configure fare rate assumption"
                  aria-label="Configure fare rate assumption"
                  className="px-1.5 h-full text-slate-500 hover:text-[#0c1e35] cursor-pointer"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {showRatePopover && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-lg shadow-lg p-4 z-40">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-[#0c1e35]">Fare Rate Assumption</span>
                    <button
                      type="button"
                      onClick={() => setShowRatePopover(false)}
                      className="text-slate-400 hover:text-slate-700"
                      aria-label="Close fare settings"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 mb-3 leading-relaxed">
                    Multiplies real CSV rental counts by an assumed average fare per ride to model revenue.
                  </p>
                  <div className="flex items-center gap-1.5 mb-3">
                    {(['KRW', 'USD'] as CurrencyCode[]).map((cur) => (
                      <button
                        key={cur}
                        type="button"
                        onClick={() => setRevenueConfig((prev) => ({ ...prev, currency: cur, mode: 'revenue' }))}
                        className={`flex-1 h-7 text-xs font-medium rounded border cursor-pointer ${
                          revenueConfig.currency === cur
                            ? 'bg-[#0c1e35] text-white border-[#0c1e35]'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {cur}
                      </button>
                    ))}
                  </div>
                  {revenueConfig.currency === 'KRW' ? (
                    <label className="block">
                      <span className="text-[11px] text-slate-600">KRW per rental (₩)</span>
                      <input
                        type="number"
                        min={100}
                        step={100}
                        value={revenueConfig.rateKrw}
                        onChange={(e) =>
                          setRevenueConfig((prev) => ({
                            ...prev,
                            rateKrw: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="mt-1 w-full h-8 px-2.5 bg-slate-50 border border-slate-200 rounded text-xs font-mono tabular-nums focus:outline-none focus:border-[#1d4ed8]"
                      />
                    </label>
                  ) : (
                    <label className="block">
                      <span className="text-[11px] text-slate-600">USD per rental ($)</span>
                      <input
                        type="number"
                        min={0.1}
                        step={0.05}
                        value={revenueConfig.rateUsd}
                        onChange={(e) =>
                          setRevenueConfig((prev) => ({
                            ...prev,
                            rateUsd: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="mt-1 w-full h-8 px-2.5 bg-slate-50 border border-slate-200 rounded text-xs font-mono tabular-nums focus:outline-none focus:border-[#1d4ed8]"
                      />
                    </label>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={filteredRecords.length === 0}
              onClick={() => exportFilteredCsv(filteredRecords)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-medium bg-[#0c1e35] text-white hover:bg-[#132d4e] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
          </div>
        </header>

        {/* Persistent Custom Filter Ribbon */}
        {bounds && filters && (
          <FilterBar
            filters={filters}
            bounds={bounds}
            onChange={setFilters}
            onReset={handleResetFilters}
            filteredCount={filteredRecords.length}
          />
        )}

        {/* Viewport Body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1600px] w-full mx-auto space-y-5">
          {loading ? (
            <div className="space-y-5 animate-pulse">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((k) => (
                  <div key={k} className="bg-white border border-slate-200 rounded-lg p-5 h-[116px]" />
                ))}
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                <div className="xl:col-span-8 bg-white border border-slate-200 rounded-lg h-[364px]" />
                <div className="xl:col-span-4 bg-white border border-slate-200 rounded-lg h-[364px]" />
              </div>
              <div className="bg-white border border-slate-200 rounded-lg h-[260px]" />
            </div>
          ) : error ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center max-w-lg mx-auto mt-10">
              <h2 className="text-base font-semibold text-[#0c1e35]">Unable to load rental dataset</h2>
              <p className="mt-2 text-xs text-slate-600">{error}</p>
              <button
                type="button"
                onClick={() => void loadData()}
                className="mt-4 inline-flex items-center gap-1.5 h-8 px-4 rounded-md bg-[#0c1e35] text-white text-xs font-medium hover:bg-[#132d4e] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
              <h2 className="text-base font-semibold text-[#0c1e35]">No records match the current filters</h2>
              <p className="mt-1.5 text-xs text-slate-500 max-w-md mx-auto">
                Try widening your temperature range, selecting additional seasons, or resetting all filters back to the full year dataset.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 inline-flex items-center gap-1.5 h-8 px-4 rounded-md bg-[#0c1e35] text-white text-xs font-medium hover:bg-[#132d4e] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            </div>
          ) : (
            <>
              {/* Real-Time KPI Strip shown across Overview, Demand, and Weather */}
              {activeTab !== 'explorer' && (
                <KpiStrip
                  kpis={kpis}
                  revenueConfig={revenueConfig}
                  isFiltered={activeFilterCount > 0}
                />
              )}

              {/* OVERVIEW */}
              {activeTab === 'overview' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                    <div className="xl:col-span-8">
                      <TrendChart records={filteredRecords} revenueConfig={revenueConfig} />
                    </div>
                    <div className="xl:col-span-4">
                      <SeasonBreakdownChart records={filteredRecords} revenueConfig={revenueConfig} />
                    </div>
                  </div>

                  <HourlyDemandChart
                    filtered={filteredRecords}
                    baseline={records}
                    revenueConfig={revenueConfig}
                    defaultMode="compare"
                  />

                  <InsightsSummary insights={insights} />
                </div>
              )}

              {/* DEMAND PATTERNS */}
              {activeTab === 'demand' && (
                <div className="space-y-5">
                  <DemandHeatmap records={filteredRecords} revenueConfig={revenueConfig} />

                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                    <div className="xl:col-span-7">
                      <HourlyDemandChart
                        filtered={filteredRecords}
                        baseline={records}
                        revenueConfig={revenueConfig}
                        defaultMode="segments"
                      />
                    </div>
                    <div className="xl:col-span-5">
                      <PeakDaysCard records={filteredRecords} revenueConfig={revenueConfig} />
                    </div>
                  </div>
                </div>
              )}

              {/* WEATHER IMPACT */}
              {activeTab === 'weather' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                    <TemperatureCurveChart records={filteredRecords} revenueConfig={revenueConfig} />
                    <WeatherImpactChart records={filteredRecords} revenueConfig={revenueConfig} />
                  </div>
                  <CorrelationPanel kpis={kpis} />
                </div>
              )}

              {/* DATA EXPLORER */}
              {activeTab === 'explorer' && (
                <DataTable records={filteredRecords} revenueConfig={revenueConfig} />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
