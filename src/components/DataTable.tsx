import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download, Search } from 'lucide-react';
import type { BikeRecord, RevenueConfig } from '../types/bikeData';
import { aggregateDaily, exportFilteredCsv, formatMetricValue } from '../utils/parseBikeCsv';

interface DataTableProps {
  records: BikeRecord[];
  revenueConfig: RevenueConfig;
}

type TableView = 'daily' | 'hourly';
type SortDir = 'asc' | 'desc';

const PAGE_SIZE = 20;

export function DataTable({ records, revenueConfig }: DataTableProps) {
  const [tableView, setTableView] = useState<TableView>('daily');
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<string>('isoDate');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [page, setPage] = useState(1);

  const dailyRows = useMemo(() => aggregateDaily(records), [records]);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'isoDate' ? 'desc' : 'desc');
    }
    setPage(1);
  };

  const handleViewChange = (next: TableView) => {
    setTableView(next);
    setSortKey('isoDate');
    setSortDir('desc');
    setPage(1);
  };

  const sortedDaily = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? dailyRows.filter(
          (r) =>
            r.isoDate.includes(q) ||
            r.season.toLowerCase().includes(q) ||
            r.dayName.toLowerCase().includes(q) ||
            r.holiday.toLowerCase().includes(q)
        )
      : dailyRows;

    return [...filtered].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1;
      switch (sortKey) {
        case 'totalRentals':
          return (a.totalRentals - b.totalRentals) * mul;
        case 'avgHourly':
          return (a.avgHourly - b.avgHourly) * mul;
        case 'peakRentals':
          return (a.peakRentals - b.peakRentals) * mul;
        case 'avgTemp':
          return (a.avgTemp - b.avgTemp) * mul;
        case 'totalRainfall':
          return (a.totalRainfall - b.totalRainfall) * mul;
        case 'functioningHours':
          return (a.functioningHours - b.functioningHours) * mul;
        default:
          return a.isoDate.localeCompare(b.isoDate) * mul;
      }
    });
  }, [dailyRows, search, sortKey, sortDir]);

  const sortedHourly = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? records.filter(
          (r) =>
            r.isoDate.includes(q) ||
            r.season.toLowerCase().includes(q) ||
            r.dayName.toLowerCase().includes(q) ||
            r.weatherCondition.toLowerCase().includes(q) ||
            r.holiday.toLowerCase().includes(q)
        )
      : records;

    return [...filtered].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1;
      switch (sortKey) {
        case 'rentedCount':
          return (a.rentedCount - b.rentedCount) * mul;
        case 'temperature':
          return (a.temperature - b.temperature) * mul;
        case 'humidity':
          return (a.humidity - b.humidity) * mul;
        case 'windSpeed':
          return (a.windSpeed - b.windSpeed) * mul;
        case 'rainfall':
          return (a.rainfall - b.rainfall) * mul;
        case 'hour':
          return (a.hour - b.hour) * mul;
        default: {
          const cmp = a.isoDate.localeCompare(b.isoDate);
          return (cmp !== 0 ? cmp : a.hour - b.hour) * mul;
        }
      }
    });
  }, [records, search, sortKey, sortDir]);

  const totalItems = tableView === 'daily' ? sortedDaily.length : sortedHourly.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;

  const SortIcon = ({ col }: { col: string }) => {
    if (sortKey !== col) return null;
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 inline ml-1 text-[#1d4ed8]" />
    ) : (
      <ArrowDown className="w-3 h-3 inline ml-1 text-[#1d4ed8]" />
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      {/* Toolbar */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Table granularity"
            className="flex items-center bg-slate-50 border border-slate-200 rounded p-0.5 h-8"
          >
            <button
              type="button"
              onClick={() => handleViewChange('daily')}
              className={`px-3 h-full text-xs font-medium rounded-[3px] cursor-pointer whitespace-nowrap ${
                tableView === 'daily' ? 'bg-[#0c1e35] text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Daily Rollup ({dailyRows.length.toLocaleString()})
            </button>
            <button
              type="button"
              onClick={() => handleViewChange('hourly')}
              className={`px-3 h-full text-xs font-medium rounded-[3px] cursor-pointer whitespace-nowrap ${
                tableView === 'hourly' ? 'bg-[#0c1e35] text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hourly Records ({records.length.toLocaleString()})
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search date, season, day..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="h-8 pl-8 pr-3 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1d4ed8] w-56"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => exportFilteredCsv(records)}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Filtered ({records.length.toLocaleString()})</span>
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        {tableView === 'daily' ? (
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="py-2.5 px-4 text-left font-medium cursor-pointer hover:text-[#0c1e35]" onClick={() => toggleSort('isoDate')}>
                  Date <SortIcon col="isoDate" />
                </th>
                <th className="py-2.5 px-3 text-left font-medium">Season · Type</th>
                <th className="py-2.5 px-3 text-right font-medium cursor-pointer hover:text-[#0c1e35]" onClick={() => toggleSort('totalRentals')}>
                  {revenueConfig.mode === 'revenue' ? 'Est. Revenue' : 'Total Rentals'} <SortIcon col="totalRentals" />
                </th>
                <th className="py-2.5 px-3 text-right font-medium cursor-pointer hover:text-[#0c1e35]" onClick={() => toggleSort('avgHourly')}>
                  Avg / hr <SortIcon col="avgHourly" />
                </th>
                <th className="py-2.5 px-3 text-right font-medium cursor-pointer hover:text-[#0c1e35]" onClick={() => toggleSort('peakRentals')}>
                  Peak Hour <SortIcon col="peakRentals" />
                </th>
                <th className="py-2.5 px-3 text-right font-medium cursor-pointer hover:text-[#0c1e35]" onClick={() => toggleSort('avgTemp')}>
                  Avg Temp <SortIcon col="avgTemp" />
                </th>
                <th className="py-2.5 px-3 text-right font-medium cursor-pointer hover:text-[#0c1e35]" onClick={() => toggleSort('totalRainfall')}>
                  Rain / Snow <SortIcon col="totalRainfall" />
                </th>
                <th className="py-2.5 px-4 text-right font-medium cursor-pointer hover:text-[#0c1e35]" onClick={() => toggleSort('functioningHours')}>
                  Active Hrs <SortIcon col="functioningHours" />
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedDaily.slice(startIdx, startIdx + PAGE_SIZE).map((r) => (
                <tr key={r.isoDate} className="hover:bg-slate-50/90 transition-colors h-10">
                  <td className="px-4 font-mono tabular-nums font-medium text-[#0c1e35] whitespace-nowrap">
                    {r.isoDate} <span className="text-slate-400 font-sans font-normal">{r.dayName}</span>
                  </td>
                  <td className="px-3 text-slate-600 whitespace-nowrap">
                    {r.season}
                    {r.holiday === 'Holiday' && <span className="text-amber-700"> · Holiday</span>}
                    {r.isWeekend && r.holiday !== 'Holiday' && <span className="text-slate-400"> · Weekend</span>}
                  </td>
                  <td className="px-3 text-right font-mono tabular-nums font-semibold text-[#0c1e35]">
                    {formatMetricValue(r.totalRentals, revenueConfig)}
                  </td>
                  <td className="px-3 text-right font-mono tabular-nums text-slate-700">
                    {formatMetricValue(r.avgHourly, revenueConfig)}
                  </td>
                  <td className="px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {formatMetricValue(r.peakRentals, revenueConfig)}{' '}
                    <span className="text-slate-400">@{String(r.peakHour).padStart(2, '0')}h</span>
                  </td>
                  <td className="px-3 text-right font-mono tabular-nums text-slate-700">
                    {r.avgTemp.toFixed(1)}°C
                  </td>
                  <td className="px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {r.totalRainfall > 0 ? `${r.totalRainfall.toFixed(1)}mm` : '—'}
                    {r.totalSnowfall > 0 ? ` / ${r.totalSnowfall.toFixed(1)}cm` : ''}
                  </td>
                  <td
                    className={`px-4 text-right font-mono tabular-nums ${
                      r.functioningHours < r.recordCount ? 'text-amber-700 font-medium' : 'text-slate-600'
                    }`}
                  >
                    {r.functioningHours}/{r.recordCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="py-2.5 px-4 text-left font-medium cursor-pointer hover:text-[#0c1e35]" onClick={() => toggleSort('isoDate')}>
                  Date <SortIcon col="isoDate" />
                </th>
                <th className="py-2.5 px-3 text-right font-medium cursor-pointer hover:text-[#0c1e35]" onClick={() => toggleSort('hour')}>
                  Hour <SortIcon col="hour" />
                </th>
                <th className="py-2.5 px-3 text-right font-medium cursor-pointer hover:text-[#0c1e35]" onClick={() => toggleSort('rentedCount')}>
                  {revenueConfig.mode === 'revenue' ? 'Est. Revenue' : 'Rentals'} <SortIcon col="rentedCount" />
                </th>
                <th className="py-2.5 px-3 text-right font-medium cursor-pointer hover:text-[#0c1e35]" onClick={() => toggleSort('temperature')}>
                  Temp <SortIcon col="temperature" />
                </th>
                <th className="py-2.5 px-3 text-right font-medium cursor-pointer hover:text-[#0c1e35]" onClick={() => toggleSort('humidity')}>
                  Humidity <SortIcon col="humidity" />
                </th>
                <th className="py-2.5 px-3 text-right font-medium cursor-pointer hover:text-[#0c1e35]" onClick={() => toggleSort('windSpeed')}>
                  Wind <SortIcon col="windSpeed" />
                </th>
                <th className="py-2.5 px-3 text-right font-medium cursor-pointer hover:text-[#0c1e35]" onClick={() => toggleSort('rainfall')}>
                  Rain / Snow <SortIcon col="rainfall" />
                </th>
                <th className="py-2.5 px-4 text-left font-medium">Season · Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedHourly.slice(startIdx, startIdx + PAGE_SIZE).map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/90 transition-colors h-9">
                  <td className="px-4 font-mono tabular-nums text-[#0c1e35] whitespace-nowrap">
                    {r.isoDate} <span className="text-slate-400 font-sans">{r.dayName}</span>
                  </td>
                  <td className="px-3 text-right font-mono tabular-nums text-slate-700">
                    {String(r.hour).padStart(2, '0')}:00
                  </td>
                  <td className="px-3 text-right font-mono tabular-nums font-semibold text-[#0c1e35]">
                    {formatMetricValue(r.rentedCount, revenueConfig)}
                  </td>
                  <td className="px-3 text-right font-mono tabular-nums text-slate-700">
                    {r.temperature.toFixed(1)}°C
                  </td>
                  <td className="px-3 text-right font-mono tabular-nums text-slate-600">
                    {r.humidity}%
                  </td>
                  <td className="px-3 text-right font-mono tabular-nums text-slate-600">
                    {r.windSpeed.toFixed(1)} m/s
                  </td>
                  <td className="px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {r.rainfall > 0 ? `${r.rainfall}mm` : '—'}
                    {r.snowfall > 0 ? ` / ${r.snowfall}cm` : ''}
                  </td>
                  <td className="px-4 text-slate-600 whitespace-nowrap">
                    {r.season}
                    {r.holiday === 'Holiday' && <span className="text-amber-700"> · Holiday</span>}
                    {r.functioningDay === 'No' && <span className="text-rose-700 font-medium"> · Offline</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      <div className="px-5 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
        <div className="font-mono tabular-nums">
          {totalItems === 0
            ? 'No matching rows'
            : `Showing ${startIdx + 1}–${Math.min(startIdx + PAGE_SIZE, totalItems)} of ${totalItems.toLocaleString()}`}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 h-7 px-2.5 rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Prev</span>
          </button>
          <span className="px-2 font-mono tabular-nums text-slate-700">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 h-7 px-2.5 rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
