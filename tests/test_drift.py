import unittest
from services.drift_monitor import DriftMonitor
from services.retrieval import TOPICS


class DriftTests(unittest.TestCase):
    def test_small_sample_not_flagged(self):
        monitor = DriftMonitor(); self.assertEqual(monitor.observe('risk')['status'],'warming_up')

    def test_balanced_distribution_stable(self):
        monitor = DriftMonitor()
        for _ in range(2):
            for topic in TOPICS: monitor.observe(topic)
        self.assertEqual(monitor.report()['status'],'stable')

    def test_shift_triggers_exception_and_window_recovers(self):
        monitor = DriftMonitor(window=24)
        for _ in range(24): monitor.observe('risk')
        self.assertEqual(monitor.report()['status'],'review_required')
        self.assertGreater(monitor.report()['total_variation_distance'],.35)
        for _ in range(2):
            for topic in TOPICS: monitor.observe(topic)
        self.assertEqual(monitor.report()['status'],'stable')
