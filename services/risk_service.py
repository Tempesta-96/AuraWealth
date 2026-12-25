"""Explainable demonstration risk rubric; not an estimate of future losses."""


def analyze_risk(snapshot: dict) -> dict:
    assets = snapshot["assets"]
    if assets <= 0:
        return {"level": "Unrated", "score": None, "reasons": ["No portfolio assets to assess."]}
    weights = {row["asset_class"]: row["value"] / assets for row in snapshot["allocation"]}
    risky = weights.get("Equity", 0) + weights.get("Property", 0)
    concentration = max(weights.values(), default=0)
    liabilities = max(0, snapshot["liabilities"] / assets)
    cash = weights.get("Cash", 0)
    # A transparent weighted rubric with bounded factors, not a fitted risk model.
    components = {"market_exposure": round(40 * risky, 2),
                  "concentration": round(25 * concentration, 2),
                  "leverage": round(20 * min(liabilities, 1), 2),
                  "liquidity": round(15 * max(0, 1 - cash / .2), 2)}
    score = round(sum(components.values()), 1)
    level = "High" if score >= 60 else "Moderate" if score >= 35 else "Low"
    reasons = []
    if risky >= .6: reasons.append("Equity and property exposure is at least 60%.")
    if concentration >= .5: reasons.append("One asset class accounts for at least half of assets.")
    if liabilities >= .25: reasons.append("Liabilities are at least 25% of assets.")
    if cash < .1: reasons.append("Cash is below 10% of assets.")
    if not reasons: reasons.append("No major threshold breaches in this demonstration rubric.")
    return {"level": level, "score": score, "components": components, "reasons": reasons,
            "metrics": {"market_exposure_pct": round(100*risky, 2), "largest_allocation_pct": round(100*concentration, 2),
                        "liability_ratio_pct": round(100*liabilities, 2), "cash_pct": round(100*cash, 2)},
            "method": "Weighted simulated portfolio rubric, not a prediction or suitability assessment."}
