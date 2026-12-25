"""Deterministic, simulated portfolios for the AuraWealth demonstration.

All monetary values are SGD. Never infer actual holdings from a user's persona.
"""
from copy import deepcopy


DEMO_PORTFOLIOS = {
    "alice": {
        "holdings": [
            {"symbol": "CASH", "asset_class": "Cash", "units": 18000, "price": 1},
            {"symbol": "SG-BOND", "asset_class": "Fixed income", "units": 300, "price": 100},
            {"symbol": "GLOBAL-ETF", "asset_class": "Equity", "units": 160, "price": 125},
        ],
        "liabilities": 8000,
        "goals": [{"name": "Emergency fund", "target": 24000, "saved": 18000},
                  {"name": "Home deposit", "target": 80000, "saved": 32000}],
    },
    "ben": {
        "holdings": [
            {"symbol": "GLOBAL-ETF", "asset_class": "Equity", "units": 800, "price": 125},
            {"symbol": "SG-BOND", "asset_class": "Fixed income", "units": 400, "price": 100},
            {"symbol": "REIT-BASKET", "asset_class": "Property", "units": 500, "price": 30},
            {"symbol": "CASH", "asset_class": "Cash", "units": 15000, "price": 1},
        ],
        "liabilities": 35000,
        "goals": [{"name": "Retirement", "target": 750000, "saved": 135000},
                  {"name": "Education", "target": 50000, "saved": 25000}],
    },
}


def portfolio_snapshot(username: str, prices: dict | None = None) -> dict:
    """Return only the requested user's data; unknown users get an empty account."""
    account = deepcopy(DEMO_PORTFOLIOS.get(username, {"holdings": [], "liabilities": 0, "goals": []}))
    totals = {}
    for holding in account["holdings"]:
        if prices and holding["symbol"] in prices:
            holding["price"] = float(prices[holding["symbol"]])
        holding["value"] = round(holding["units"] * holding["price"], 2)
        totals[holding["asset_class"]] = totals.get(holding["asset_class"], 0) + holding["value"]
    assets = round(sum(totals.values()), 2)
    goals = [{**goal, "progress_pct": round(100 * goal["saved"] / goal["target"], 1)
              if goal["target"] > 0 else None} for goal in account["goals"]]
    return {"currency": "SGD", "simulated": True, "assets": assets,
            "liabilities": account["liabilities"], "net_worth": round(assets - account["liabilities"], 2),
            "holdings": account["holdings"], "allocation": [
                {"asset_class": key, "value": value, "weight_pct": round(100 * value / assets, 2)}
                for key, value in totals.items() if assets > 0], "goals": goals}
