export type Season = 'Winter' | 'Spring' | 'Summer' | 'Autumn';
export type HolidayType = 'No Holiday' | 'Holiday';
export type FunctioningType = 'Yes' | 'No';
export type WeatherCondition = 'Clear' | 'Rain' | 'Snow' | 'Rain & Snow';
export type ViewTab = 'overview' | 'demand' | 'weather' | 'explorer';
export type DayTypeFilter = 'all' | 'weekday' | 'weekend' | 'holiday' | 'non-holiday';
export type WeatherFilter = 'all' | 'clear' | 'rain' | 'snow' | 'precip';
export type FunctioningFilter = 'all' | 'Yes' | 'No';
export type MetricMode = 'rentals' | 'revenue';
export type CurrencyCode = 'KRW' | 'USD';
export type TrendGranularity = 'daily' | 'weekly' | 'monthly';

export interface BikeRecord {
  id: number;
  dateRaw: string; // DD/MM/YYYY
  isoDate: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  monthLabel: string; // e.g. Dec 2017
  weekKey: string; // ISO-like Monday start YYYY-MM-DD
  dayOfWeek: number; // 0 = Mon ... 6 = Sun
  dayName: string; // Mon, Tue, ...
  isWeekend: boolean;
  rentedCount: number;
  hour: number; // 0-23
  temperature: number; // °C
  humidity: number; // %
  windSpeed: number; // m/s
  visibility: number; // meters (raw is 10m units)
  dewPoint: number; // °C
  solarRadiation: number; // MJ/m2
  rainfall: number; // mm
  snowfall: number; // cm
  season: Season;
  holiday: HolidayType;
  functioningDay: FunctioningType;
  weatherCondition: WeatherCondition;
}

export interface DailyAggregate {
  isoDate: string;
  dateRaw: string;
  monthKey: string;
  season: Season;
  dayName: string;
  isWeekend: boolean;
  holiday: HolidayType;
  totalRentals: number;
  avgHourly: number;
  peakHour: number;
  peakRentals: number;
  avgTemp: number;
  minTemp: number;
  maxTemp: number;
  avgHumidity: number;
  avgWind: number;
  totalRainfall: number;
  totalSnowfall: number;
  functioningHours: number;
  recordCount: number;
}

export interface FilterState {
  startDate: string;
  endDate: string;
  seasons: Season[];
  dayType: DayTypeFilter;
  weather: WeatherFilter;
  functioning: FunctioningFilter;
  hourMin: number;
  hourMax: number;
  tempMin: number;
  tempMax: number;
}

export interface RevenueConfig {
  mode: MetricMode;
  currency: CurrencyCode;
  rateKrw: number;
  rateUsd: number;
}

export interface DatasetBounds {
  minDate: string;
  maxDate: string;
  minTemp: number;
  maxTemp: number;
  totalRecords: number;
  totalDays: number;
}

export interface KpiMetrics {
  totalRentals: number;
  avgHourlyAll: number;
  avgHourlyFunctioning: number;
  medianHourly: number;
  avgDailyRentals: number;
  peakRentals: number;
  peakDate: string;
  peakHour: number;
  uniqueDays: number;
  totalHours: number;
  functioningHours: number;
  nonFunctioningHours: number;
  uptimePct: number;
  rainHoursPct: number;
  shareOfFullYearPct: number;
  deltaAvgHourlyVsBaselinePct: number;
  deltaAvgDailyVsBaselinePct: number;
  tempCorrelation: number;
  humidityCorrelation: number;
  solarCorrelation: number;
  windCorrelation: number;
  rainCorrelation: number;
  snowCorrelation: number;
}

export interface AnalystInsight {
  id: string;
  label: string;
  headline: string;
  detail: string;
  tone: 'positive' | 'caution' | 'neutral';
}
