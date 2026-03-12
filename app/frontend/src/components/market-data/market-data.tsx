import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { marketDataApi, OHLCVData } from '@/services/market-data-api';
import {
  createChart,
  CandlestickData,
  CandlestickSeries,
  HistogramData,
  HistogramSeries,
  IChartApi,
  ISeriesApi,
  Time,
  ColorType,
} from 'lightweight-charts';
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Loader2,
  Search,
  TrendingUp,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

interface MarketDataProps {
  className?: string;
}

type TimeRange = '1M' | '3M' | '6M' | '1Y' | '2Y';

function getStartDate(range: TimeRange): string {
  const now = new Date();
  switch (range) {
    case '1M':
      now.setMonth(now.getMonth() - 1);
      break;
    case '3M':
      now.setMonth(now.getMonth() - 3);
      break;
    case '6M':
      now.setMonth(now.getMonth() - 6);
      break;
    case '1Y':
      now.setFullYear(now.getFullYear() - 1);
      break;
    case '2Y':
      now.setFullYear(now.getFullYear() - 2);
      break;
  }
  return now.toISOString().split('T')[0];
}

function formatNumber(num: number): string {
  if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
  if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
  if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
  return num.toFixed(2);
}

export function MarketData({ className }: MarketDataProps) {
  const [ticker, setTicker] = useState('AAPL');
  const [inputValue, setInputValue] = useState('AAPL');
  const [timeRange, setTimeRange] = useState<TimeRange>('1Y');
  const [data, setData] = useState<OHLCVData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);

  const fetchData = useCallback(async () => {
    if (!ticker) return;
    setLoading(true);
    setError(null);
    try {
      const endDate = new Date().toISOString().split('T')[0];
      const startDate = getStartDate(timeRange);
      const response = await marketDataApi.getPrices(ticker, startDate, endDate);
      setData(response.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [ticker, timeRange]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Create/update chart
  useEffect(() => {
    if (!chartContainerRef.current || data.length === 0) return;

    // Clean up previous chart
    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
    }

    const isDark = document.documentElement.classList.contains('dark');

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: isDark ? '#d1d5db' : '#374151',
        fontSize: 12,
      },
      grid: {
        vertLines: { color: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' },
        horzLines: { color: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' },
      },
      crosshair: {
        vertLine: {
          color: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)',
          labelBackgroundColor: isDark ? '#374151' : '#e5e7eb',
        },
        horzLine: {
          color: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)',
          labelBackgroundColor: isDark ? '#374151' : '#e5e7eb',
        },
      },
      rightPriceScale: {
        borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
      },
      timeScale: {
        borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
        timeVisible: false,
      },
      handleScroll: { vertTouchDrag: false },
    });

    // Candlestick series
    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#22c55e',
      downColor: '#ef4444',
      borderUpColor: '#22c55e',
      borderDownColor: '#ef4444',
      wickUpColor: '#22c55e',
      wickDownColor: '#ef4444',
    });

    const candleData: CandlestickData<Time>[] = data.map((d) => ({
      time: d.time.split('T')[0] as Time,
      open: d.open,
      high: d.high,
      low: d.low,
      close: d.close,
    }));
    candleSeries.setData(candleData);

    // Volume series
    const volumeSeries = chart.addSeries(HistogramSeries, {
      color: '#6366f1',
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume',
    });

    chart.priceScale('volume').applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    });

    const volumeData: HistogramData<Time>[] = data.map((d) => ({
      time: d.time.split('T')[0] as Time,
      value: d.volume,
      color:
        d.close >= d.open
          ? 'rgba(34,197,94,0.3)'
          : 'rgba(239,68,68,0.3)',
    }));
    volumeSeries.setData(volumeData);

    chart.timeScale().fitContent();

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;
    volumeSeriesRef.current = volumeSeries;

    // Resize handler
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        chart.applyOptions({ width, height });
      }
    });
    resizeObserver.observe(chartContainerRef.current);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, [data]);

  const handleSearch = () => {
    const val = inputValue.trim().toUpperCase();
    if (val && val !== ticker) {
      setTicker(val);
    } else if (val === ticker) {
      fetchData();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  // Compute stats
  const latest = data.length > 0 ? data[data.length - 1] : null;
  const prev = data.length > 1 ? data[data.length - 2] : null;
  const priceChange = latest && prev ? latest.close - prev.close : 0;
  const priceChangePct = prev ? (priceChange / prev.close) * 100 : 0;
  const isPositive = priceChange >= 0;

  const high52 = data.length > 0 ? Math.max(...data.map((d) => d.high)) : 0;
  const low52 = data.length > 0 ? Math.min(...data.map((d) => d.low)) : 0;
  const avgVolume =
    data.length > 0
      ? data.reduce((sum, d) => sum + d.volume, 0) / data.length
      : 0;

  const timeRanges: TimeRange[] = ['1M', '3M', '6M', '1Y', '2Y'];

  return (
    <div className={cn('flex flex-col h-full bg-panel overflow-hidden', className)}>
      {/* Header */}
      <div className="flex-shrink-0 border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BarChart3 size={20} className="text-primary" />
            <h1 className="text-lg font-semibold text-primary">Market Data</h1>
          </div>

          {/* Search */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value.toUpperCase())}
                onKeyDown={handleKeyDown}
                placeholder="Ticker symbol..."
                className="w-40 h-8 text-sm pr-8 uppercase"
              />
              <Search
                size={14}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
            </div>
            <Button size="sm" onClick={handleSearch} className="h-8">
              Load
            </Button>
          </div>
        </div>

        {/* Ticker info + time range */}
        {latest && (
          <div className="flex items-center justify-between mt-3">
            <div className="flex items-center gap-4">
              <span className="text-2xl font-bold text-primary">{ticker}</span>
              <span className="text-2xl font-semibold text-primary">
                ${latest.close.toFixed(2)}
              </span>
              <div
                className={cn(
                  'flex items-center gap-1 text-sm font-medium',
                  isPositive ? 'text-green-500' : 'text-red-500'
                )}
              >
                {isPositive ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
                <span>
                  {isPositive ? '+' : ''}
                  {priceChange.toFixed(2)} ({isPositive ? '+' : ''}
                  {priceChangePct.toFixed(2)}%)
                </span>
              </div>
            </div>

            {/* Time range buttons */}
            <div className="flex items-center gap-1">
              {timeRanges.map((range) => (
                <Button
                  key={range}
                  variant={timeRange === range ? 'default' : 'ghost'}
                  size="sm"
                  className="h-7 px-3 text-xs"
                  onClick={() => setTimeRange(range)}
                >
                  {range}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Chart area */}
      <div className="flex-1 min-h-0 relative">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-panel/80 z-10">
            <Loader2 size={24} className="animate-spin text-muted-foreground" />
          </div>
        )}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center text-muted-foreground">
              <p className="text-sm">{error}</p>
              <Button variant="ghost" size="sm" className="mt-2" onClick={fetchData}>
                Retry
              </Button>
            </div>
          </div>
        )}
        {!loading && !error && data.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center text-muted-foreground">
              <TrendingUp size={40} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">No data available. Enter a ticker and search.</p>
            </div>
          </div>
        )}
        <div ref={chartContainerRef} className="w-full h-full" />
      </div>

      {/* Stats bar */}
      {latest && data.length > 0 && (
        <div className="flex-shrink-0 border-t px-6 py-3">
          <div className="grid grid-cols-6 gap-4 text-xs">
            <StatItem label="Open" value={`$${latest.open.toFixed(2)}`} />
            <StatItem label="High" value={`$${latest.high.toFixed(2)}`} />
            <StatItem label="Low" value={`$${latest.low.toFixed(2)}`} />
            <StatItem label="Close" value={`$${latest.close.toFixed(2)}`} />
            <StatItem
              label="Volume"
              value={formatNumber(latest.volume)}
            />
            <StatItem
              label="Avg Volume"
              value={formatNumber(avgVolume)}
            />
            <StatItem label="Period High" value={`$${high52.toFixed(2)}`} />
            <StatItem label="Period Low" value={`$${low52.toFixed(2)}`} />
            <StatItem label="Data Points" value={data.length.toString()} />
          </div>
        </div>
      )}
    </div>
  );
}

function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-muted-foreground mb-0.5">{label}</div>
      <div className="font-medium text-primary">{value}</div>
    </div>
  );
}
