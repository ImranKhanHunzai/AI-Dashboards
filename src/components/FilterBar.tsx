import { useState } from 'react';
import { Calendar, RotateCcw, SlidersHorizontal, ChevronDown, ChevronUp } from 'lucide-react';
import type {
  DatasetBounds,
  DayTypeFilter,
  FilterState,
  FunctioningFilter,
  Season,
  WeatherFilter,
} from '../types/bikeData';
import { countActiveFilters } from '../utils/parseBikeCsv';

interface FilterBarProps {
  filters: FilterState;
  bounds: DatasetBounds;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  filteredCount: number;
}

const SEASONS: Season[] = ['Winter', 'Spring', 'Summer', 'Autumn'];

const DATE_PRESETS = [
  { id: 'full', label: 'Full Year', start: '2017-12-01', end: '2018-11-30' },
  { id: 'winter', label: 'Winter', start: '2017-12-01', end: '2018-02-28' },
  { id: 'spring', label: 'Spring', start: '2018-03-01', end: '2018-05-31' },
  { id: 'summer', label: 'Summer', start: '2018-06-01', end: '2018-08-31' },
  { id: 'autumn', label: 'Autumn', start: '2018-09-01', end: '2018-11-30' },
  { id: 'jun', label: 'Peak Jun', start: '2018-06-01', end: '2018-06-30' },
];

const HOUR_PRESETS = [
  { label: 'All 24h', min: 0, max: 23 },
  { label: 'AM Rush (6–9)', min: 6, max: 9 },
  { label: 'Midday (10–15)', min: 10, max: 15 },
  { label: 'PM Rush (16–20)', min: 16, max: 20 },
  { label: 'Late (21–23)', min: 21, max: 23 },
];

export function FilterBar({ filters, bounds, onChange, onReset, filteredCount }: FilterBarProps) {
  const [expanded, setExpanded] = useState(false);
  const activeCount = countActiveFilters(filters, bounds);

  const toggleSeason = (season: Season) => {
    const exists = filters.seasons.includes(season);
    if (exists && filters.seasons.length === 1) return; // keep at least 1 season selected
    const next = exists
      ? filters.seasons.filter((s) => s !== season)
      : [...filters.seasons, season];
    onChange({ ...filters, seasons: next });
  };

  const applyPreset = (start: string, end: string) => {
    onChange({ ...filters, startDate: start, endDate: end, seasons: [...SEASONS] });
  };

  return (
    <section
      aria-label="Dashboard filters"
      className="bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3"
    >
      {/* Primary filter row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Date range */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-md px-2.5 h-8">
            <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <input
              type="date"
              aria-label="Start date"
              min={bounds.minDate}
              max={filters.endDate}
              value={filters.startDate}
              onChange={(e) => {
                if (e.target.value) onChange({ ...filters, startDate: e.target.value });
              }}
              className="bg-transparent text-xs font-mono tabular-nums text-slate-800 focus:outline-none w-[108px]"
            />
            <span className="text-slate-400 text-xs">–</span>
            <input
              type="date"
              aria-label="End date"
              min={filters.startDate}
              max={bounds.maxDate}
              value={filters.endDate}
              onChange={(e) => {
                if (e.target.value) onChange({ ...filters, endDate: e.target.value });
              }}
              className="bg-transparent text-xs font-mono tabular-nums text-slate-800 focus:outline-none w-[108px]"
            />
          </div>

          {/* Season segmented toggle */}
          <div
            role="group"
            aria-label="Season filter"
            className="flex items-center bg-slate-50 border border-slate-200 rounded-md p-0.5 h-8"
          >
            {SEASONS.map((season) => {
              const active = filters.seasons.includes(season);
              return (
                <button
                  key={season}
                  type="button"
                  onClick={() => toggleSeason(season)}
                  aria-pressed={active}
                  className={`px-2.5 h-full text-xs font-medium rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#0c1e35] text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                >
                  {season}
                </button>
              );
            })}
          </div>

          {/* Day type selector */}
          <select
            aria-label="Day type filter"
            value={filters.dayType}
            onChange={(e) => onChange({ ...filters, dayType: e.target.value as DayTypeFilter })}
            className="h-8 px-2.5 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-800 focus:outline-none focus:border-[#1d4ed8] cursor-pointer"
          >
            <option value="all">All Day Types</option>
            <option value="weekday">Weekdays (Mon–Fri)</option>
            <option value="weekend">Weekends (Sat–Sun)</option>
            <option value="holiday">Holidays Only</option>
            <option value="non-holiday">Non-Holidays Only</option>
          </select>

          {/* Functioning Day selector */}
          <select
            aria-label="Functioning day filter"
            value={filters.functioning}
            onChange={(e) => onChange({ ...filters, functioning: e.target.value as FunctioningFilter })}
            className="h-8 px-2.5 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-800 focus:outline-none focus:border-[#1d4ed8] cursor-pointer"
          >
            <option value="all">All Operational States</option>
            <option value="Yes">Functioning Hours Only</option>
            <option value="No">Non-Functioning (Offline)</option>
          </select>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
              expanded || activeCount > 0
                ? 'bg-slate-100 border-slate-300 text-[#0c1e35]'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>More Filters</span>
            {activeCount > 0 && (
              <span className="font-mono tabular-nums text-[11px] bg-[#132d4e] text-white px-1.5 py-0.2 rounded-sm">
                {activeCount}
              </span>
            )}
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md text-xs font-medium text-slate-600 hover:text-[#0c1e35] hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Expandable advanced filters row */}
      {expanded && (
        <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-end">
          {/* Quick Date Presets */}
          <div>
            <div className="text-xs font-medium text-slate-600 mb-1.5">Quick Period Presets</div>
            <div className="flex flex-wrap gap-1.5">
              {DATE_PRESETS.map((p) => {
                const isActive = filters.startDate === p.start && filters.endDate === p.end;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p.start, p.end)}
                    className={`px-2 py-1 text-xs rounded border transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[#132d4e] text-white border-[#132d4e]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Weather Condition */}
          <div>
            <label htmlFor="weather-select" className="block text-xs font-medium text-slate-600 mb-1.5">
              Weather Condition
            </label>
            <select
              id="weather-select"
              value={filters.weather}
              onChange={(e) => onChange({ ...filters, weather: e.target.value as WeatherFilter })}
              className="w-full h-8 px-2.5 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-800 focus:outline-none focus:border-[#1d4ed8] cursor-pointer"
            >
              <option value="all">All Weather Conditions</option>
              <option value="clear">Clear / Dry (No Precip.)</option>
              <option value="rain">Rainfall (&gt; 0 mm)</option>
              <option value="snow">Snowfall (&gt; 0 cm)</option>
              <option value="precip">Any Precipitation (Rain or Snow)</option>
            </select>
          </div>

          {/* Hour of Day Range */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-slate-600">Hour Window</span>
              <span className="text-xs font-mono tabular-nums text-[#0c1e35] font-medium">
                {String(filters.hourMin).padStart(2, '0')}:00 – {String(filters.hourMax).padStart(2, '0')}:00
              </span>
            </div>
            <div className="flex items-center gap-2 mb-1.5">
              <input
                type="range"
                aria-label="Minimum hour"
                min={0}
                max={23}
                value={filters.hourMin}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onChange({ ...filters, hourMin: Math.min(val, filters.hourMax) });
                }}
                className="analyst-range flex-1"
              />
              <input
                type="range"
                aria-label="Maximum hour"
                min={0}
                max={23}
                value={filters.hourMax}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onChange({ ...filters, hourMax: Math.max(val, filters.hourMin) });
                }}
                className="analyst-range flex-1"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {HOUR_PRESETS.map((hp) => {
                const isActive = filters.hourMin === hp.min && filters.hourMax === hp.max;
                return (
                  <button
                    key={hp.label}
                    type="button"
                    onClick={() => onChange({ ...filters, hourMin: hp.min, hourMax: hp.max })}
                    className={`px-1.5 py-0.5 text-[11px] rounded border transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[#e8eff8] text-[#0c1e35] border-[#1d4e89]/40 font-medium'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {hp.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Temperature Range */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-slate-600">Temperature Range</span>
              <span className="text-xs font-mono tabular-nums text-[#0c1e35] font-medium">
                {filters.tempMin}°C to {filters.tempMax}°C
              </span>
            </div>
            <div className="flex items-center gap-2 mb-1.5">
              <input
                type="range"
                aria-label="Minimum temperature"
                min={bounds.minTemp}
                max={bounds.maxTemp}
                value={filters.tempMin}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onChange({ ...filters, tempMin: Math.min(val, filters.tempMax) });
                }}
                className="analyst-range flex-1"
              />
              <input
                type="range"
                aria-label="Maximum temperature"
                min={bounds.minTemp}
                max={bounds.maxTemp}
                value={filters.tempMax}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onChange({ ...filters, tempMax: Math.max(val, filters.tempMin) });
                }}
                className="analyst-range flex-1"
              />
            </div>
            <div className="text-[11px] text-slate-500 font-mono tabular-nums">
              Matching {filteredCount.toLocaleString()} / {bounds.totalRecords.toLocaleString()} hourly records
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
