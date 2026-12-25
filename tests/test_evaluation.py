import unittest
from evaluation.cases import RETRIEVAL_CASES, SECURITY_CASES, AGENT_CASES
from evaluation.run import run_evaluation


class EvaluationTests(unittest.TestCase):
    def test_balanced_labels_and_unique_cases(self):
        self.assertEqual(len(RETRIEVAL_CASES), 120)
        self.assertEqual(len({c['query'] for c in RETRIEVAL_CASES}), 120)
        self.assertEqual(len([c for c in SECURITY_CASES if not c['expected_allowed']]), 60)

    def test_evaluation_reports_retrieval_and_security(self):
        result = run_evaluation()
        self.assertGreater(result['retrieval']['hybrid']['top1_accuracy'], .5)
        self.assertGreater(result['guardrails']['blocked'], 50)
        self.assertEqual(result['agent_workflow']['cases'], len(AGENT_CASES))
        self.assertEqual(result['agent_workflow']['passed'], len(AGENT_CASES))

    def test_empty_corpus_metrics_are_not_claimed_as_model_accuracy(self):
        report = run_evaluation()
        self.assertIn('No model', report['scope'])
        self.assertEqual(report['corpus']['documents'], 12)
        self.assertIn('hybrid_without_reranking', report['retrieval'])
        self.assertGreater(report['scenario_reranking']['True']['correct'], report['scenario_reranking']['False']['correct'])
