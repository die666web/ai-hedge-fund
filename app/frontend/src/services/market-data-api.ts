const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export interface OHLCVData {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface MarketDataResponse {
  ticker: string;
  data: OHLCVData[];
}

export const marketDataApi = {
  getPrices: async (
    ticker: string,
    startDate?: string,
    endDate?: string
  ): Promise<MarketDataResponse> => {
    const params = new URLSearchParams({ ticker });
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);

    const response = await fetch(`${API_BASE_URL}/market-data/prices?${params}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
  },
};
