"""Deterministic, time-indexed simulated market ticks shared across processes."""
from datetime import datetime, timezone
from math import sin
import json
import time

BASE_PRICES = {"GLOBAL-ETF": 125.0, "SG-BOND": 100.0, "REIT-BASKET": 30.0}
TICK_SECONDS = 2


def market_tick(now=None):
    tick = int((time.time() if now is None else now) // TICK_SECONDS)
    prices = {symbol: round(base * (1 + .018*sin(tick/11 + i) + .005*sin(tick/3 + i*2)), 2)
              for i, (symbol, base) in enumerate(BASE_PRICES.items())}
    return {"tick": tick, "as_of": datetime.fromtimestamp(tick*TICK_SECONDS, timezone.utc).isoformat(),
            "currency": "SGD", "simulated": True, "prices": prices}


def sse_message(tick):
    return f"id: {tick['tick']}\ndata: {json.dumps(tick, separators=(',', ':'))}\n\n"
