import json
import unittest
from services.market_stream import market_tick, sse_message, BASE_PRICES


class MarketTests(unittest.TestCase):
    def test_tick_is_consistent_within_window(self):
        self.assertEqual(market_tick(100), market_tick(101.99))

    def test_simulated_prices_change_and_remain_bounded(self):
        self.assertNotEqual(market_tick(100)['prices'], market_tick(102)['prices'])
        for symbol, price in market_tick(200)['prices'].items():
            self.assertTrue(.97*BASE_PRICES[symbol] < price < 1.03*BASE_PRICES[symbol])

    def test_standard_event_format(self):
        tick = market_tick(100)
        message = sse_message(tick)
        self.assertTrue(message.endswith('\n\n'))
        self.assertEqual(json.loads(message.splitlines()[1][6:]), tick)
