import unittest
from services.portfolio_service import portfolio_snapshot


class PortfolioTests(unittest.TestCase):
    def test_net_worth_reconciles_holdings_and_liabilities(self):
        account = portfolio_snapshot("alice")
        self.assertEqual(account["assets"], 68000)
        self.assertEqual(account["net_worth"], 60000)
        self.assertAlmostEqual(sum(a["weight_pct"] for a in account["allocation"]), 100, places=1)

    def test_isolation_and_unknown_account(self):
        self.assertNotEqual(portfolio_snapshot("alice")["net_worth"], portfolio_snapshot("ben")["net_worth"])
        self.assertEqual(portfolio_snapshot("unknown")["holdings"], [])
        result = portfolio_snapshot("alice")
        result["holdings"].clear()
        self.assertEqual(len(portfolio_snapshot("alice")["holdings"]), 3)

    def test_price_updates_and_goal_math(self):
        account = portfolio_snapshot("alice", {"GLOBAL-ETF": 100})
        self.assertEqual(account["net_worth"], 56000)
        self.assertEqual(account["goals"][0]["progress_pct"], 75.0)
        self.assertEqual(portfolio_snapshot("alice")["net_worth"], 60000)


if __name__ == "__main__":
    unittest.main()
