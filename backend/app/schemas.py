from pydantic import BaseModel
from datetime import date, datetime

class PriceOut(BaseModel):
    market: str
    symbol: str
    trade_date: date
    close: float | None
    volume: float | None
    fetched_at: datetime
    model_config = {"from_attributes": True}
