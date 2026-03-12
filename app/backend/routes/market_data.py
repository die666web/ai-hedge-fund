from fastapi import APIRouter, HTTPException, Query
from typing import List, Optional
from datetime import datetime, timedelta

from app.backend.models.schemas import MarketDataRequest, MarketDataResponse, OHLCVData
from src.tools.api import get_prices

router = APIRouter(prefix="/market-data", tags=["market-data"])


@router.get(
    "/prices",
    response_model=MarketDataResponse,
)
async def get_market_prices(
    ticker: str = Query(..., min_length=1, max_length=10),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
):
    """Get OHLCV price data for a ticker"""
    try:
        if not end_date:
            end_date = datetime.now().strftime("%Y-%m-%d")
        if not start_date:
            start_date = (datetime.strptime(end_date, "%Y-%m-%d") - timedelta(days=365)).strftime("%Y-%m-%d")

        prices = get_prices(ticker, start_date, end_date)

        if not prices:
            return MarketDataResponse(ticker=ticker, data=[])

        ohlcv_data = [
            OHLCVData(
                time=p.time,
                open=p.open,
                high=p.high,
                low=p.low,
                close=p.close,
                volume=p.volume,
            )
            for p in prices
        ]

        return MarketDataResponse(ticker=ticker, data=ohlcv_data)

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch market data: {str(e)}")
