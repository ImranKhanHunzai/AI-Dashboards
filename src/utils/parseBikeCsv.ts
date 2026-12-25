import type {
  AnalystInsight,
  BikeRecord,
  DailyAggregate,
  DatasetBounds,
  FilterState,
  FunctioningType,
  HolidayType,
  KpiMetrics,
  RevenueConfig,
  Season,
  TrendGranularity,
  WeatherCondition,
} from '../types/bikeData';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_NAMES_MON_FIRST = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SEASON_ORDER: Season[] = ['Winter', 'Spring', 'Summer', 'Autumn'];

function parseDdMmYyyy(raw: string): { isoDate: string; monthKey: string; monthLabel: string; dayOfWeek: number; dayName: string; isWeekend: boolean; weekKey: string } {
  const parts = raw.trim().split('/');
  const day = Number(parts[0]);
  const month = Number(parts[1]);
  const year = Number(parts[2]);

  const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const monthKey = `${year}-${String(month).padStart(2, '0')}`;
  const monthLabel = `${MONTH_NAMES[month - 1]} ${year}`;

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const jsDay = utcDate.getUTCDay(); // 0=Sun..6=Sat
  const dayOfWeek = (jsDay + 6) % 7; // 0=Mon..6=Sun
  const dayName = DAY_NAMES_MON_FIRST[dayOfWeek];
  const isWeekend = dayOfWeek >= 5;

  const weekStart = new Date(utcDate);
  weekStart.setUTCDate(weekStart.getUTCDate() - dayOfWeek);
  const weekKey = `${weekStart.getUTCFullYear()}-${String(weekStart.getUTCMonth() + 1).padStart(2, '0')}-${String(weekStart.getUTCDate()).padStart(2, '0')}`;

  return { isoDate, monthKey, monthLabel, dayOfWeek, dayName, isWeekend, weekKey };
}

function classifyWeather(rainfall: number, snowfall: number): WeatherCondition {
  if (rainfall > 0 && snowfall > 0) return 'Rain & Snow';
  if (rainfall > 0) return 'Rain';
  if (snowfall > 0) return 'Snow';
  return 'Clear';
}

export function parseBikeCsv(csvText: string): { records: BikeRecord[]; bounds: DatasetBounds } {
  const lines = csvText.split(/\r?\n/);
  const records: BikeRecord[] = [];
  const uniqueDates = new Set<string>();
  const dateMetaCache = new Map<string, ReturnType<typeof parseDdMmYyyy>>();

  let minDate = '9999-12-31';
  let maxDate = '0000-01-01';
  let minTemp = Infinity;
  let maxTemp = -Infinity;

  // Skip header row (index 0) and parse strictly by column index to avoid mojibake degree symbols
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const cols = line.split(',');
    if (cols.length < 14) continue;

    const dateRaw = cols[0].trim();
    let dateMeta = dateMetaCache.get(dateRaw);
    if (!dateMeta) {
      dateMeta = parseDdMmYyyy(dateRaw);
      dateMetaCache.set(dateRaw, dateMeta);
    }

    const rentedCount = Number(cols[1]) || 0;
    const hour = Number(cols[2]) || 0;
    const temperature = Number(cols[3]) || 0;
    const humidity = Number(cols[4]) || 0;
    const windSpeed = Number(cols[5]) || 0;
    const visibility = (Number(cols[6]) || 0) * 10; // convert 10m units to meters
    const dewPoint = Number(cols[7]) || 0;
    const solarRadiation = Number(cols[8]) || 0;
    const rainfall = Number(cols[9]) || 0;
    const snowfall = Number(cols[10]) || 0;
    const season = cols[11].trim() as Season;
    const holiday = cols[12].trim() as HolidayType;
    const functioningDay = cols[13].trim() as FunctioningType;

    if (dateMeta.isoDate < minDate) minDate = dateMeta.isoDate;
    if (dateMeta.isoDate > maxDate) maxDate = dateMeta.isoDate;
    if (temperature < minTemp) minTemp = temperature;
    if (temperature > maxTemp) maxTemp = temperature;
    uniqueDates.add(dateMeta.isoDate);

    records.push({
      id: i,
      dateRaw,
      ...dateMeta,
      rentedCount,
      hour,
      temperature,
      humidity,
      windSpeed,
      visibility,
      dewPoint,
      solarRadiation,
      rainfall,
      snowfall,
      season,
      holiday,
      functioningDay,
      weatherCondition: classifyWeather(rainfall, snowfall),
    });
  }

  return {
    records,
    bounds: {
      minDate,
      maxDate,
      minTemp: Math.floor(minTemp),
      maxTemp: Math.ceil(maxTemp),
      totalRecords: records.length,
      totalDays: uniqueDates.size,
    },
  };
}

export function createDefaultFilters(bounds: DatasetBounds): FilterState {
  return {
    startDate: bounds.minDate,
    endDate: bounds.maxDate,
    seasons: [...SEASON_ORDER],
    dayType: 'all',
    weather: 'all',
    functioning: 'all',
    hourMin: 0,
    hourMax: 23,
    tempMin: bounds.minTemp,
    tempMax: bounds.maxTemp,
  };
}

export function countActiveFilters(filters: FilterState, bounds: DatasetBounds): number {
  let count = 0;
  if (filters.startDate !== bounds.minDate || filters.endDate !== bounds.maxDate) count++;
  if (filters.seasons.length < 4) count++;
  if (filters.dayType !== 'all') count++;
  if (filters.weather !== 'all') count++;
  if (filters.functioning !== 'all') count++;
  if (filters.hourMin > 0 || filters.hourMax < 23) count++;
  if (filters.tempMin > bounds.minTemp || filters.tempMax < bounds.maxTemp) count++;
  return count;
}

export function filterRecords(records: BikeRecord[], filters: FilterState): BikeRecord[] {
  const seasonSet = new Set(filters.seasons);
  return records.filter((r) => {
    if (r.isoDate < filters.startDate || r.isoDate > filters.endDate) return false;
    if (!seasonSet.has(r.season)) return false;

    if (filters.dayType === 'weekday' && r.isWeekend) return false;
    if (filters.dayType === 'weekend' && !r.isWeekend) return false;
    if (filters.dayType === 'holiday' && r.holiday !== 'Holiday') return false;
    if (filters.dayType === 'non-holiday' && r.holiday !== 'No Holiday') return false;

    if (filters.weather === 'clear' && r.weatherCondition !== 'Clear') return false;
    if (filters.weather === 'rain' && r.rainfall <= 0) return false;
    if (filters.weather === 'snow' && r.snowfall <= 0) return false;
    if (filters.weather === 'precip' && r.rainfall <= 0 && r.snowfall <= 0) return false;

    if (filters.functioning !== 'all' && r.functioningDay !== filters.functioning) return false;
    if (r.hour < filters.hourMin || r.hour > filters.hourMax) return false;
    if (r.temperature < filters.tempMin || r.temperature > filters.tempMax) return false;

    return true;
  });
}

function pearsonCorrelation(records: BikeRecord[], getValue: (r: BikeRecord) => number): number {
  const n = records.length;
  if (n < 2) return 0;

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;
  let sumY2 = 0;

  for (let i = 0; i < n; i++) {
    const x = getValue(records[i]);
    const y = records[i].rentedCount;
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumX2 += x * x;
    sumY2 += y * y;
  }

  const num = n * sumXY - sumX * sumY;
  const den = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
  if (den === 0) return 0;
  return num / den;
}

export function computeKpis(filtered: BikeRecord[], baseline: BikeRecord[]): KpiMetrics {
  const n = filtered.length;
  if (n === 0) {
    return {
      totalRentals: 0,
      avgHourlyAll: 0,
      avgHourlyFunctioning: 0,
      medianHourly: 0,
      avgDailyRentals: 0,
      peakRentals: 0,
      peakDate: '—',
      peakHour: 0,
      uniqueDays: 0,
      totalHours: 0,
      functioningHours: 0,
      nonFunctioningHours: 0,
      uptimePct: 0,
      rainHoursPct: 0,
      shareOfFullYearPct: 0,
      deltaAvgHourlyVsBaselinePct: 0,
      deltaAvgDailyVsBaselinePct: 0,
      tempCorrelation: 0,
      humidityCorrelation: 0,
      solarCorrelation: 0,
      windCorrelation: 0,
      rainCorrelation: 0,
      snowCorrelation: 0,
    };
  }

  let totalRentals = 0;
  let funcHours = 0;
  let funcRentals = 0;
  let rainHours = 0;
  let peakRentals = -1;
  let peakDate = '';
  let peakHour = 0;
  const days = new Set<string>();
  const sortedCounts = new Array<number>(n);

  for (let i = 0; i < n; i++) {
    const r = filtered[i];
    totalRentals += r.rentedCount;
    sortedCounts[i] = r.rentedCount;
    days.add(r.isoDate);
    if (r.functioningDay === 'Yes') {
      funcHours++;
      funcRentals += r.rentedCount;
    }
    if (r.rainfall > 0 || r.snowfall > 0) rainHours++;
    if (r.rentedCount > peakRentals) {
      peakRentals = r.rentedCount;
      peakDate = r.isoDate;
      peakHour = r.hour;
    }
  }

  sortedCounts.sort((a, b) => a - b);
  const mid = Math.floor(n / 2);
  const medianHourly = n % 2 === 0 ? (sortedCounts[mid - 1] + sortedCounts[mid]) / 2 : sortedCounts[mid];

  const uniqueDays = days.size;
  const avgHourlyAll = totalRentals / n;
  const avgHourlyFunctioning = funcHours > 0 ? funcRentals / funcHours : 0;
  const avgDailyRentals = uniqueDays > 0 ? totalRentals / uniqueDays : 0;

  let baseTotal = 0;
  const baseDays = new Set<string>();
  for (let i = 0; i < baseline.length; i++) {
    baseTotal += baseline[i].rentedCount;
    baseDays.add(baseline[i].isoDate);
  }
  const baseAvgHourly = baseline.length > 0 ? baseTotal / baseline.length : 0;
  const baseAvgDaily = baseDays.size > 0 ? baseTotal / baseDays.size : 0;

  const funcRecords = filtered.filter((r) => r.functioningDay === 'Yes');
  const corrSource = funcRecords.length > 10 ? funcRecords : filtered;

  return {
    totalRentals,
    avgHourlyAll,
    avgHourlyFunctioning,
    medianHourly,
    avgDailyRentals,
    peakRentals,
    peakDate,
    peakHour,
    uniqueDays,
    totalHours: n,
    functioningHours: funcHours,
    nonFunctioningHours: n - funcHours,
    uptimePct: (funcHours / n) * 100,
    rainHoursPct: (rainHours / n) * 100,
    shareOfFullYearPct: baseTotal > 0 ? (totalRentals / baseTotal) * 100 : 0,
    deltaAvgHourlyVsBaselinePct: baseAvgHourly > 0 ? ((avgHourlyAll - baseAvgHourly) / baseAvgHourly) * 100 : 0,
    deltaAvgDailyVsBaselinePct: baseAvgDaily > 0 ? ((avgDailyRentals - baseAvgDaily) / baseAvgDaily) * 100 : 0,
    tempCorrelation: pearsonCorrelation(corrSource, (r) => r.temperature),
    humidityCorrelation: pearsonCorrelation(corrSource, (r) => r.humidity),
    solarCorrelation: pearsonCorrelation(corrSource, (r) => r.solarRadiation),
    windCorrelation: pearsonCorrelation(corrSource, (r) => r.windSpeed),
    rainCorrelation: pearsonCorrelation(corrSource, (r) => r.rainfall),
    snowCorrelation: pearsonCorrelation(corrSource, (r) => r.snowfall),
  };
}

export function aggregateDaily(records: BikeRecord[]): DailyAggregate[] {
  const map = new Map<string, DailyAggregate & { tempSum: number; humSum: number; windSum: number }>();

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    let agg = map.get(r.isoDate);
    if (!agg) {
      agg = {
        isoDate: r.isoDate,
        dateRaw: r.dateRaw,
        monthKey: r.monthKey,
        season: r.season,
        dayName: r.dayName,
        isWeekend: r.isWeekend,
        holiday: r.holiday,
        totalRentals: 0,
        avgHourly: 0,
        peakHour: r.hour,
        peakRentals: r.rentedCount,
        avgTemp: 0,
        minTemp: r.temperature,
        maxTemp: r.temperature,
        avgHumidity: 0,
        avgWind: 0,
        totalRainfall: 0,
        totalSnowfall: 0,
        functioningHours: 0,
        recordCount: 0,
        tempSum: 0,
        humSum: 0,
        windSum: 0,
      };
      map.set(r.isoDate, agg);
    }

    agg.totalRentals += r.rentedCount;
    if (r.rentedCount > agg.peakRentals) {
      agg.peakRentals = r.rentedCount;
      agg.peakHour = r.hour;
    }
    agg.tempSum += r.temperature;
    agg.humSum += r.humidity;
    agg.windSum += r.windSpeed;
    if (r.temperature < agg.minTemp) agg.minTemp = r.temperature;
    if (r.temperature > agg.maxTemp) agg.maxTemp = r.temperature;
    agg.totalRainfall += r.rainfall;
    agg.totalSnowfall += r.snowfall;
    if (r.functioningDay === 'Yes') agg.functioningHours++;
    agg.recordCount++;
  }

  return Array.from(map.values())
    .sort((a, b) => a.isoDate.localeCompare(b.isoDate))
    .map(({ tempSum, humSum, windSum, ...rest }) => ({
      ...rest,
      avgHourly: rest.recordCount > 0 ? rest.totalRentals / rest.recordCount : 0,
      avgTemp: rest.recordCount > 0 ? tempSum / rest.recordCount : 0,
      avgHumidity: rest.recordCount > 0 ? humSum / rest.recordCount : 0,
      avgWind: rest.recordCount > 0 ? windSum / rest.recordCount : 0,
    }));
}

export interface TrendPoint {
  key: string;
  label: string;
  fullLabel: string;
  rentals: number;
  avgTemp: number;
  rainfall: number;
  days: number;
}

export function buildTrendSeries(records: BikeRecord[], granularity: TrendGranularity): TrendPoint[] {
  const map = new Map<string, { label: string; fullLabel: string; rentals: number; tempSum: number; rainfall: number; count: number; days: Set<string> }>();

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    let key = r.isoDate;
    let label = r.isoDate.slice(5); // MM-DD
    let fullLabel = `${r.isoDate} (${r.dayName})`;

    if (granularity === 'weekly') {
      key = r.weekKey;
      label = r.weekKey.slice(5);
      fullLabel = `Week of ${r.weekKey}`;
    } else if (granularity === 'monthly') {
      key = r.monthKey;
      label = r.monthLabel.replace(' 20', " '");
      fullLabel = r.monthLabel;
    }

    let bucket = map.get(key);
    if (!bucket) {
      bucket = { label, fullLabel, rentals: 0, tempSum: 0, rainfall: 0, count: 0, days: new Set() };
      map.set(key, bucket);
    }

    bucket.rentals += r.rentedCount;
    bucket.tempSum += r.temperature;
    bucket.rainfall += r.rainfall;
    bucket.count++;
    bucket.days.add(r.isoDate);
  }

  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, b]) => ({
      key,
      label: b.label,
      fullLabel: b.fullLabel,
      rentals: b.rentals,
      avgTemp: b.count > 0 ? Number((b.tempSum / b.count).toFixed(1)) : 0,
      rainfall: Number(b.rainfall.toFixed(1)),
      days: b.days.size,
    }));
}

export interface HourlyPoint {
  hour: number;
  label: string;
  filteredAvg: number;
  baselineAvg: number;
  weekdayAvg: number;
  weekendAvg: number;
  holidayAvg: number;
  total: number;
}

export function buildHourlySeries(filtered: BikeRecord[], baseline: BikeRecord[]): HourlyPoint[] {
  const fSum = new Float64Array(24);
  const fCnt = new Float64Array(24);
  const wdSum = new Float64Array(24);
  const wdCnt = new Float64Array(24);
  const weSum = new Float64Array(24);
  const weCnt = new Float64Array(24);
  const holSum = new Float64Array(24);
  const holCnt = new Float64Array(24);
  const bSum = new Float64Array(24);
  const bCnt = new Float64Array(24);

  for (let i = 0; i < filtered.length; i++) {
    const r = filtered[i];
    fSum[r.hour] += r.rentedCount;
    fCnt[r.hour]++;
    if (r.holiday === 'Holiday') {
      holSum[r.hour] += r.rentedCount;
      holCnt[r.hour]++;
    } else if (r.isWeekend) {
      weSum[r.hour] += r.rentedCount;
      weCnt[r.hour]++;
    } else {
      wdSum[r.hour] += r.rentedCount;
      wdCnt[r.hour]++;
    }
  }

  for (let i = 0; i < baseline.length; i++) {
    const r = baseline[i];
    bSum[r.hour] += r.rentedCount;
    bCnt[r.hour]++;
  }

  return Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: `${String(hour).padStart(2, '0')}:00`,
    filteredAvg: fCnt[hour] > 0 ? Math.round(fSum[hour] / fCnt[hour]) : 0,
    baselineAvg: bCnt[hour] > 0 ? Math.round(bSum[hour] / bCnt[hour]) : 0,
    weekdayAvg: wdCnt[hour] > 0 ? Math.round(wdSum[hour] / wdCnt[hour]) : 0,
    weekendAvg: weCnt[hour] > 0 ? Math.round(weSum[hour] / weCnt[hour]) : 0,
    holidayAvg: holCnt[hour] > 0 ? Math.round(holSum[hour] / holCnt[hour]) : 0,
    total: Math.round(fSum[hour]),
  }));
}

export interface SeasonStat {
  season: Season;
  totalRentals: number;
  avgHourly: number;
  avgTemp: number;
  sharePct: number;
  hours: number;
}

export function buildSeasonSeries(records: BikeRecord[]): SeasonStat[] {
  const totals = new Map<Season, { sum: number; count: number; tempSum: number }>();
  for (const s of SEASON_ORDER) totals.set(s, { sum: 0, count: 0, tempSum: 0 });

  let grandTotal = 0;
  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    const b = totals.get(r.season)!;
    b.sum += r.rentedCount;
    b.count++;
    b.tempSum += r.temperature;
    grandTotal += r.rentedCount;
  }

  return SEASON_ORDER.map((season) => {
    const b = totals.get(season)!;
    return {
      season,
      totalRentals: b.sum,
      avgHourly: b.count > 0 ? Math.round(b.sum / b.count) : 0,
      avgTemp: b.count > 0 ? Number((b.tempSum / b.count).toFixed(1)) : 0,
      sharePct: grandTotal > 0 ? Number(((b.sum / grandTotal) * 100).toFixed(1)) : 0,
      hours: b.count,
    };
  });
}

export interface TempBin {
  label: string;
  min: number;
  max: number;
  avgRentals: number;
  hours: number;
  totalRentals: number;
}

export function buildTemperatureBins(records: BikeRecord[]): TempBin[] {
  const step = 4;
  const start = -20;
  const end = 40;
  const bins: TempBin[] = [];
  for (let min = start; min < end; min += step) {
    bins.push({
      label: `${min}° to ${min + step}°`,
      min,
      max: min + step,
      avgRentals: 0,
      hours: 0,
      totalRentals: 0,
    });
  }

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    const idx = Math.min(bins.length - 1, Math.max(0, Math.floor((r.temperature - start) / step)));
    bins[idx].hours++;
    bins[idx].totalRentals += r.rentedCount;
  }

  return bins
    .filter((b) => b.hours > 0)
    .map((b) => ({
      ...b,
      avgRentals: Math.round(b.totalRentals / b.hours),
    }));
}

export interface WeatherBandStat {
  band: string;
  avgRentals: number;
  hours: number;
  totalRentals: number;
  vsClearPct: number;
}

export function buildWeatherBandSeries(records: BikeRecord[]): WeatherBandStat[] {
  const defs = [
    { band: 'Clear / Dry', test: (r: BikeRecord) => r.rainfall === 0 && r.snowfall === 0 },
    { band: 'Light Rain (≤1mm)', test: (r: BikeRecord) => r.rainfall > 0 && r.rainfall <= 1 },
    { band: 'Mod. Rain (1–5mm)', test: (r: BikeRecord) => r.rainfall > 1 && r.rainfall <= 5 },
    { band: 'Heavy Rain (>5mm)', test: (r: BikeRecord) => r.rainfall > 5 },
    { band: 'Snowfall (>0cm)', test: (r: BikeRecord) => r.snowfall > 0 },
  ];

  const raw = defs.map((d) => {
    let sum = 0;
    let hours = 0;
    for (let i = 0; i < records.length; i++) {
      if (d.test(records[i])) {
        sum += records[i].rentedCount;
        hours++;
      }
    }
    return {
      band: d.band,
      avgRentals: hours > 0 ? Math.round(sum / hours) : 0,
      hours,
      totalRentals: sum,
    };
  });

  const clearAvg = raw[0].avgRentals;
  return raw.map((item) => ({
    ...item,
    vsClearPct: clearAvg > 0 && item.hours > 0 ? Number((((item.avgRentals - clearAvg) / clearAvg) * 100).toFixed(1)) : 0,
  }));
}

export interface HeatmapMatrix {
  days: string[];
  cells: { dayIdx: number; hour: number; avg: number; total: number; count: number }[][];
  maxAvg: number;
}

export function buildHeatmapMatrix(records: BikeRecord[]): HeatmapMatrix {
  const sums = Array.from({ length: 7 }, () => new Float64Array(24));
  const counts = Array.from({ length: 7 }, () => new Float64Array(24));

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    sums[r.dayOfWeek][r.hour] += r.rentedCount;
    counts[r.dayOfWeek][r.hour]++;
  }

  let maxAvg = 0;
  const cells = sums.map((row, dayIdx) =>
    Array.from(row, (total, hour) => {
      const count = counts[dayIdx][hour];
      const avg = count > 0 ? Math.round(total / count) : 0;
      if (avg > maxAvg) maxAvg = avg;
      return { dayIdx, hour, avg, total: Math.round(total), count };
    })
  );

  return { days: DAY_NAMES_MON_FIRST, cells, maxAvg };
}

export function buildDynamicInsights(filtered: BikeRecord[], kpis: KpiMetrics): AnalystInsight[] {
  if (filtered.length === 0) return [];

  const insights: AnalystInsight[] = [];

  // 1. Peak Demand Window
  const hourlyTotals = new Float64Array(24);
  const hourlyCounts = new Float64Array(24);
  let wdSum = 0, wdCnt = 0, weSum = 0, weCnt = 0;
  let clearSum = 0, clearCnt = 0, rainSum = 0, rainCnt = 0;

  for (let i = 0; i < filtered.length; i++) {
    const r = filtered[i];
    hourlyTotals[r.hour] += r.rentedCount;
    hourlyCounts[r.hour]++;
    if (r.isWeekend || r.holiday === 'Holiday') {
      weSum += r.rentedCount;
      weCnt++;
    } else {
      wdSum += r.rentedCount;
      wdCnt++;
    }
    if (r.rainfall === 0 && r.snowfall === 0) {
      clearSum += r.rentedCount;
      clearCnt++;
    } else if (r.rainfall > 0) {
      rainSum += r.rentedCount;
      rainCnt++;
    }
  }

  let topHour = 0;
  let topHourAvg = -1;
  for (let h = 0; h < 24; h++) {
    if (hourlyCounts[h] > 0) {
      const avg = hourlyTotals[h] / hourlyCounts[h];
      if (avg > topHourAvg) {
        topHourAvg = avg;
        topHour = h;
      }
    }
  }

  insights.push({
    id: 'peak-hour',
    label: 'Peak Window',
    headline: `${String(topHour).padStart(2, '0')}:00 averages ${Math.round(topHourAvg).toLocaleString()} rentals/hr`,
    detail: `Single-hour high of ${kpis.peakRentals.toLocaleString()} rentals on ${kpis.peakDate} at ${String(kpis.peakHour).padStart(2, '0')}:00.`,
    tone: 'positive',
  });

  // 2. Temperature Relationship
  const tempBins = buildTemperatureBins(filtered);
  const bestBin = tempBins.reduce<TempBin | null>((best, cur) => (!best || cur.avgRentals > best.avgRentals ? cur : best), null);
  insights.push({
    id: 'temp-corr',
    label: 'Thermal Demand',
    headline: `Temperature correlation r = ${kpis.tempCorrelation >= 0 ? '+' : ''}${kpis.tempCorrelation.toFixed(2)}`,
    detail: bestBin
      ? `Optimal band sits at ${bestBin.label}C, averaging ${bestBin.avgRentals.toLocaleString()} rentals/hr across ${bestBin.hours.toLocaleString()} hrs.`
      : 'Not enough temperature spread in current selection.',
    tone: 'neutral',
  });

  // 3. Precipitation Impact or Non-Functioning Impact
  if (rainCnt > 0 && clearCnt > 0) {
    const rainAvg = rainSum / rainCnt;
    const clearAvg = clearSum / clearCnt;
    const dropPct = clearAvg > 0 ? ((rainAvg - clearAvg) / clearAvg) * 100 : 0;
    insights.push({
      id: 'rain-impact',
      label: 'Weather Sensitivity',
      headline: `Rainfall cuts demand by ${Math.abs(dropPct).toFixed(0)}%`,
      detail: `${Math.round(rainAvg).toLocaleString()} avg/hr in rain (${rainCnt.toLocaleString()} hrs) vs ${Math.round(clearAvg).toLocaleString()} avg/hr in clear conditions.`,
      tone: 'caution',
    });
  } else if (wdCnt > 0 && weCnt > 0) {
    const wdAvg = wdSum / wdCnt;
    const weAvg = weSum / weCnt;
    const diffPct = weAvg > 0 ? ((wdAvg - weAvg) / weAvg) * 100 : 0;
    insights.push({
      id: 'commute-split',
      label: 'Workday Split',
      headline: `Weekdays ${diffPct >= 0 ? 'lead' : 'trail'} by ${Math.abs(diffPct).toFixed(0)}%`,
      detail: `Workdays average ${Math.round(wdAvg).toLocaleString()}/hr versus ${Math.round(weAvg).toLocaleString()}/hr on weekends & holidays.`,
      tone: diffPct >= 0 ? 'positive' : 'neutral',
    });
  }

  // 4. Operational Uptime
  if (kpis.nonFunctioningHours > 0) {
    insights.push({
      id: 'uptime',
      label: 'Service Availability',
      headline: `${kpis.uptimePct.toFixed(1)}% operational (${kpis.nonFunctioningHours.toLocaleString()} offline hrs)`,
      detail: 'Non-functioning hours record zero rentals; toggle "Functioning Only" to isolate true demand.',
      tone: 'caution',
    });
  } else {
    insights.push({
      id: 'uptime',
      label: 'Service Availability',
      headline: '100.0% operational in selection',
      detail: `All ${kpis.totalHours.toLocaleString()} filtered hours show active station availability.`,
      tone: 'positive',
    });
  }

  return insights;
}

export function getRate(config: RevenueConfig): number {
  return config.currency === 'KRW' ? config.rateKrw : config.rateUsd;
}

export function formatMetricValue(rentals: number, config: RevenueConfig, compact = false): string {
  if (config.mode === 'rentals') {
    if (compact) {
      if (Math.abs(rentals) >= 1_000_000) return `${(rentals / 1_000_000).toFixed(2)}M`;
      if (Math.abs(rentals) >= 10_000) return `${(rentals / 1_000).toFixed(1)}k`;
    }
    return Math.round(rentals).toLocaleString();
  }

  const value = rentals * getRate(config);
  const symbol = config.currency === 'KRW' ? '₩' : '$';
  if (compact) {
    if (Math.abs(value) >= 1_000_000_000) return `${symbol}${(value / 1_000_000_000).toFixed(2)}B`;
    if (Math.abs(value) >= 1_000_000) return `${symbol}${(value / 1_000_000).toFixed(2)}M`;
    if (Math.abs(value) >= 10_000) return `${symbol}${(value / 1_000).toFixed(1)}k`;
  }
  return `${symbol}${Math.round(value).toLocaleString()}`;
}

export function formatDateShort(isoDate: string): string {
  if (!isoDate || isoDate === '—') return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  return `${MONTH_NAMES[(m || 1) - 1]} ${d}, ${y}`;
}

export function exportFilteredCsv(records: BikeRecord[], filename = 'seoul_bike_filtered.csv'): void {
  const header = [
    'Date',
    'Hour',
    'Rented Bike Count',
    'Temperature (C)',
    'Humidity (%)',
    'Wind Speed (m/s)',
    'Visibility (m)',
    'Dew Point (C)',
    'Solar Radiation (MJ/m2)',
    'Rainfall (mm)',
    'Snowfall (cm)',
    'Season',
    'Holiday',
    'Functioning Day',
  ].join(',');

  const lines = records.map((r) =>
    [
      r.isoDate,
      r.hour,
      r.rentedCount,
      r.temperature,
      r.humidity,
      r.windSpeed,
      r.visibility,
      r.dewPoint,
      r.solarRadiation,
      r.rainfall,
      r.snowfall,
      r.season,
      r.holiday,
      r.functioningDay,
    ].join(',')
  );

  const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
