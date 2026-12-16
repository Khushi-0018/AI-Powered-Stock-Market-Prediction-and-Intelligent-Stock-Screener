from datetime import datetime, timezone
import pandas as pd
import yfinance as yf
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy import select, func
from ..models import DailyPrice
from ..universe import UNIVERSE
from ..db import engine

def sync_history(market: str = "BOTH", period: str = "2y"):
    markets = list(UNIVERSE) if market == "BOTH" else [market]
    total = 0
    details = {}
    fetched_at = datetime.now(timezone.utc)
    for market_name in markets:
        symbols = UNIVERSE[market_name]
        raw = yf.download(symbols, period=period, interval="1d", group_by="ticker",
                          auto_adjust=False, progress=False, threads=True)
        frames = []
        if raw.empty:
            details[market_name] = {"symbols": len(symbols), "records": 0, "status": "no data returned"}
            continue
        for symbol in symbols:
            try:
                part = raw[symbol].copy() if isinstance(raw.columns, pd.MultiIndex) else raw.copy()
                if part.empty: continue
                part = part.reset_index()
                date_col = "Date" if "Date" in part.columns else part.columns[0]
                adj = part["Adj Close"] if "Adj Close" in part.columns else part["Close"]
                frame = pd.DataFrame({
                    "market": market_name, "symbol": symbol,
                    "trade_date": pd.to_datetime(part[date_col]).dt.date,
                    "open": part["Open"], "high": part["High"], "low": part["Low"],
                    "close": part["Close"], "adj_close": adj, "volume": part["Volume"],
                    "fetched_at": fetched_at
                }).dropna(subset=["trade_date", "close"])
                frames.append(frame)
            except (KeyError, TypeError):
                continue
        if not frames:
            details[market_name] = {"symbols": len(symbols), "records": 0, "status": "no valid rows"}
            continue
        data = pd.concat(frames, ignore_index=True)
     
        records = data.to_dict("records")
        dialect = engine.dialect.name
        table = DailyPrice.__table__

        batch_size = 80 if dialect == "sqlite" else 500

        with engine.begin() as conn:
            for i in range(0, len(records), batch_size):
                batch = records[i:i + batch_size]

                if dialect == "postgresql":
                    stmt = pg_insert(table).values(batch)
                else:
                    stmt = sqlite_insert(table).values(batch)

                stmt = stmt.on_conflict_do_update(
                    index_elements=["market", "symbol", "trade_date"],
                    set_={
                        c: getattr(stmt.excluded, c)
                        for c in [
                            "open", "high", "low", "close",
                            "adj_close", "volume", "fetched_at"
                        ]
                    }
                )

                conn.execute(stmt)

        total += len(records)
        details[market_name] = {
            "symbols": len(symbols),
            "records": len(records),
            "status": "saved"
        }
        
    return {"saved_or_updated": total, "markets": details, "fetched_at": fetched_at.isoformat()}

def get_market_summary():
    with engine.connect() as conn:
        rows = conn.execute(
            select(DailyPrice.market, func.count(DailyPrice.id), func.max(DailyPrice.trade_date))
            .group_by(DailyPrice.market)
        ).all()
    return [{"market": r[0], "records": r[1], "latest_date": str(r[2]) if r[2] else None} for r in rows]

def get_recent_prices(limit=500):
    with engine.connect() as conn:
        rows = conn.execute(
            select(DailyPrice.market, DailyPrice.symbol, DailyPrice.trade_date,
                   DailyPrice.open, DailyPrice.high, DailyPrice.low,
                   DailyPrice.close, DailyPrice.volume, DailyPrice.fetched_at)
            .order_by(DailyPrice.trade_date.desc()).limit(limit)
        ).mappings().all()
    return [dict(x) for x in rows]
