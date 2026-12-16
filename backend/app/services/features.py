import numpy as np
import pandas as pd

def add_features(frame: pd.DataFrame) -> pd.DataFrame:
    """Calculate paper-aligned momentum, risk, volume, technical and market features.
    Input requires date, close, volume. One stock at a time; no future values are used.
    """
    x = frame.sort_values("date").copy()
    close = x["close"].astype(float)
    volume = x["volume"].astype(float)
    x["return_1d"] = close.pct_change()
    for n in (5, 21, 63):
        x[f"momentum_{n}d"] = close.pct_change(n)
    x["volatility_21d"] = x["return_1d"].rolling(21).std() * np.sqrt(252)
    rolling_peak = close.rolling(63, min_periods=1).max()
    x["drawdown_63d"] = close / rolling_peak - 1
    x["volume_change"] = volume.pct_change()
    delta = close.diff()
    gain = delta.clip(lower=0).rolling(14).mean()
    loss = (-delta.clip(upper=0)).rolling(14).mean()
    rs = gain / loss.replace(0, np.nan)
    x["rsi_14"] = 100 - (100 / (1 + rs))
    ema12, ema26 = close.ewm(span=12, adjust=False).mean(), close.ewm(span=26, adjust=False).mean()
    x["macd"] = ema12 - ema26
    x["macd_signal"] = x["macd"].ewm(span=9, adjust=False).mean()
    return x.replace([np.inf, -np.inf], np.nan)

def relative_21d_target(panel: pd.DataFrame) -> pd.DataFrame:
    """Paper target: stock's next-21-trading-day simple return minus same-date universe median."""
    x = panel.sort_values(["symbol", "date"]).copy()
    x["future_21d_return"] = x.groupby("symbol")["close"].shift(-21) / x["close"] - 1
    med = x.groupby("date")["future_21d_return"].transform("median")
    x["target_relative_21d"] = x["future_21d_return"] - med
    return x
