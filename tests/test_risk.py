import unittest
from services.portfolio_service import portfolio_snapshot
from services.risk_service import analyze_risk


class RiskTests(unittest.TestCase):
    def test_ranking_and_component_explanation(self):
        alice, ben = [analyze_risk(portfolio_snapshot(name)) for name in ("alice", "ben")]
        self.assertGreater(ben["score"], alice["score"])
        self.assertEqual(ben["score"], round(sum(ben["components"].values()), 1))
        self.assertTrue(any("exposure" in reason for reason in ben["reasons"]))

    def test_empty_portfolio_unrated(self):
        self.assertIsNone(analyze_risk(portfolio_snapshot("unknown"))["score"])

    def test_high_risk_extreme_inputs_bounded(self):
        risky = {"assets": 100, "liabilities": 200, "allocation": [{"asset_class": "Equity", "value": 100}]}
        result = analyze_risk(risky)
        self.assertEqual(result["score"], 100)
        self.assertEqual(result["level"], "High")
        self.assertEqual(len(result["reasons"]), 4)
