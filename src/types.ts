export interface User {
  username: string;
  createdAt: string;
}

export interface UserProfile {
  pinned: string[];
  searches: string[];
}

export interface Quote {
  price: number;
  timestamp: string;
  change: number;
  change_pct: number;
  source: 'intraday' | 'daily';
}

export interface NewsItem {
  title: string;
  summary: string;
  publisher: string;
  pub_dt: string;
  url: string;
  sentiment: 'Positive' | 'Neutral' | 'Negative';
  pos_hits: number;
  neg_hits: number;
}

export interface ForecastLogEntry {
  id: number;
  ticker: string;
  forecast_made_on: string;
  target_date: string;
  projected_price: number;
  actual_price: number | null;
}

export interface BacktestPoint {
  date: string;
  actual: number;
  predicted: number;
}

export interface ForecastReport {
  ticker: string;
  companyName: string;
  history: { date: string; value: number }[];
  backtest: { date: string; value: number }[];
  forecast: { date: string; value: number }[];
  mae: number;
  horizonDays: number;
  upsideProb: number;
}

export interface Forecast24h {
  last_price: number;
  future_times: string[];
  mean: number[];
  p10: number[];
  p25: number[];
  p75: number[];
  p90: number[];
  hist_times: string[];
  hist_prices: number[];
  n_sims: number;
}

export interface OpportunityResult {
  ticker: string;
  price: number;
  sma20: number;
  rsi: number;
  ret_30d: number;
  slope_pct: number;
  upside_prob: number;
  score: number;
  signal: 'Strong Buy' | 'Buy' | 'Watch' | 'Neutral';
}
