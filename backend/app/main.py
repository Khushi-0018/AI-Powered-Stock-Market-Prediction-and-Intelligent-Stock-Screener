from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select, func
from .db import Base, SessionLocal, engine
from .models import DailyPrice
from .universe import UNIVERSE
from .services.market_data import sync_history, get_market_summary, get_recent_prices

Base.metadata.create_all(bind=engine)
app = FastAPI(title="StockMind AI API", version="0.1.0",
              description="Research-based stock screening and explainable AI platform")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
                   allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "StockMind AI API"}

@app.get("/api/universe")
def universe():
    return {"SP500": UNIVERSE["SP500"], "NSE": UNIVERSE["NSE"],
            "note": "Starter symbols only; not the complete point-in-time index constituents."}

@app.get("/api/summary")
def summary():
    with SessionLocal() as db:
        count = db.scalar(select(func.count()).select_from(DailyPrice)) or 0
    return {"total_price_records": count, "markets": get_market_summary()}

@app.get("/api/prices")
def prices(limit: int = 500, market: str | None = None):
    if limit < 1 or limit > 5000:
        raise HTTPException(400, "limit must be between 1 and 5000")
    data = get_recent_prices(limit)
    if market:
        data = [x for x in data if x["market"] == market]
    return data

@app.post("/api/market/sync")
def market_sync(market: str = "BOTH", period: str = "2y"):
    if market not in ("BOTH", "SP500", "NSE"):
        raise HTTPException(400, "market must be BOTH, SP500 or NSE")
    if period not in ("1y", "2y", "5y", "max"):
        raise HTTPException(400, "period must be 1y, 2y, 5y or max")
    try:
        return sync_history(market, period)
    except Exception as exc:
        raise HTTPException(502, f"Market data provider error: {exc}")
