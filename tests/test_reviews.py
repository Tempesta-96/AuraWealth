import unittest
from services.review_service import propose_review, decide_review
from services.portfolio_service import portfolio_snapshot


class ReviewTests(unittest.TestCase):
    def test_proposal_preserves_assets_and_balances_differences(self):
        result = propose_review('alice', portfolio_snapshot('alice'))
        self.assertEqual(sum(row['target_value'] for row in result['rows']), result['assets'])
        self.assertAlmostEqual(sum(row['difference'] for row in result['rows']), 0)
        self.assertTrue(result['simulated'])

    def test_approval_and_rejection_are_distinct_and_nonexecuting(self):
        approval = decide_review('pending','approved','Review completed')
        rejection = decide_review('pending','rejected','Insufficient evidence')
        self.assertNotEqual(approval['outcome'], rejection['outcome'])
        self.assertIn('no trades', approval['outcome'])
        self.assertIn('no changes', rejection['outcome'])

    def test_missing_reason_and_final_status_fail(self):
        with self.assertRaises(ValueError): decide_review('pending','approved',' ')
        with self.assertRaises(ValueError): decide_review('rejected','approved','Change decision')
        with self.assertRaises(ValueError): propose_review('unknown', portfolio_snapshot('unknown'))
