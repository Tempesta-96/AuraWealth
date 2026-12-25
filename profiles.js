/* Generated synthetic fixtures; see scripts/export_showcase.py. */
window.AURA_PROFILES = {
  "alice": {
    "name": "Alice Tan",
    "role": "Young professional",
    "description": "Building an emergency fund and saving for a home.",
    "portfolio": {
      "currency": "SGD",
      "simulated": true,
      "assets": 68000,
      "liabilities": 8000,
      "net_worth": 60000,
      "holdings": [
        {
          "symbol": "CASH",
          "asset_class": "Cash",
          "units": 18000,
          "price": 1,
          "value": 18000
        },
        {
          "symbol": "SG-BOND",
          "asset_class": "Fixed income",
          "units": 300,
          "price": 100,
          "value": 30000
        },
        {
          "symbol": "GLOBAL-ETF",
          "asset_class": "Equity",
          "units": 160,
          "price": 125,
          "value": 20000
        }
      ],
      "allocation": [
        {
          "asset_class": "Cash",
          "value": 18000,
          "weight_pct": 26.47
        },
        {
          "asset_class": "Fixed income",
          "value": 30000,
          "weight_pct": 44.12
        },
        {
          "asset_class": "Equity",
          "value": 20000,
          "weight_pct": 29.41
        }
      ],
      "goals": [
        {
          "name": "Emergency fund",
          "target": 24000,
          "saved": 18000,
          "progress_pct": 75.0
        },
        {
          "name": "Home deposit",
          "target": 80000,
          "saved": 32000,
          "progress_pct": 40.0
        }
      ]
    },
    "risk": {
      "level": "Low",
      "score": 25.1,
      "components": {
        "market_exposure": 11.76,
        "concentration": 11.03,
        "leverage": 2.35,
        "liquidity": 0
      },
      "reasons": [
        "No major threshold breaches in this demonstration rubric."
      ],
      "metrics": {
        "market_exposure_pct": 29.41,
        "largest_allocation_pct": 44.12,
        "liability_ratio_pct": 11.76,
        "cash_pct": 26.47
      },
      "method": "Weighted simulated portfolio rubric, not a prediction or suitability assessment."
    },
    "proposal": {
      "currency": "SGD",
      "simulated": true,
      "rows": [
        {
          "asset_class": "Cash",
          "current_value": 18000,
          "target_value": 20400.0,
          "difference": 2400.0,
          "target_pct": 30.0
        },
        {
          "asset_class": "Fixed income",
          "current_value": 30000,
          "target_value": 34000.0,
          "difference": 4000.0,
          "target_pct": 50.0
        },
        {
          "asset_class": "Equity",
          "current_value": 20000,
          "target_value": 13600.0,
          "difference": -6400.0,
          "target_pct": 20.0
        }
      ],
      "assets": 68000,
      "reason": "Compare simulated asset weights to illustrative targets. Human review required; no transactions execute."
    }
  },
  "ben": {
    "name": "Ben Lim",
    "role": "Long-term investor",
    "description": "Managing a larger portfolio and preparing for retirement.",
    "portfolio": {
      "currency": "SGD",
      "simulated": true,
      "assets": 170000,
      "liabilities": 35000,
      "net_worth": 135000,
      "holdings": [
        {
          "symbol": "GLOBAL-ETF",
          "asset_class": "Equity",
          "units": 800,
          "price": 125,
          "value": 100000
        },
        {
          "symbol": "SG-BOND",
          "asset_class": "Fixed income",
          "units": 400,
          "price": 100,
          "value": 40000
        },
        {
          "symbol": "REIT-BASKET",
          "asset_class": "Property",
          "units": 500,
          "price": 30,
          "value": 15000
        },
        {
          "symbol": "CASH",
          "asset_class": "Cash",
          "units": 15000,
          "price": 1,
          "value": 15000
        }
      ],
      "allocation": [
        {
          "asset_class": "Equity",
          "value": 100000,
          "weight_pct": 58.82
        },
        {
          "asset_class": "Fixed income",
          "value": 40000,
          "weight_pct": 23.53
        },
        {
          "asset_class": "Property",
          "value": 15000,
          "weight_pct": 8.82
        },
        {
          "asset_class": "Cash",
          "value": 15000,
          "weight_pct": 8.82
        }
      ],
      "goals": [
        {
          "name": "Retirement",
          "target": 750000,
          "saved": 135000,
          "progress_pct": 18.0
        },
        {
          "name": "Education",
          "target": 50000,
          "saved": 25000,
          "progress_pct": 50.0
        }
      ]
    },
    "risk": {
      "level": "Moderate",
      "score": 54.3,
      "components": {
        "market_exposure": 27.06,
        "concentration": 14.71,
        "leverage": 4.12,
        "liquidity": 8.38
      },
      "reasons": [
        "Equity and property exposure is at least 60%.",
        "One asset class accounts for at least half of assets.",
        "Cash is below 10% of assets."
      ],
      "metrics": {
        "market_exposure_pct": 67.65,
        "largest_allocation_pct": 58.82,
        "liability_ratio_pct": 20.59,
        "cash_pct": 8.82
      },
      "method": "Weighted simulated portfolio rubric, not a prediction or suitability assessment."
    },
    "proposal": {
      "currency": "SGD",
      "simulated": true,
      "rows": [
        {
          "asset_class": "Cash",
          "current_value": 15000,
          "target_value": 25500.0,
          "difference": 10500.0,
          "target_pct": 15.0
        },
        {
          "asset_class": "Fixed income",
          "current_value": 40000,
          "target_value": 42500.0,
          "difference": 2500.0,
          "target_pct": 25.0
        },
        {
          "asset_class": "Equity",
          "current_value": 100000,
          "target_value": 85000.0,
          "difference": -15000.0,
          "target_pct": 50.0
        },
        {
          "asset_class": "Property",
          "current_value": 15000,
          "target_value": 17000.0,
          "difference": 2000.0,
          "target_pct": 10.0
        }
      ],
      "assets": 170000,
      "reason": "Compare simulated asset weights to illustrative targets. Human review required; no transactions execute."
    }
  }
};
