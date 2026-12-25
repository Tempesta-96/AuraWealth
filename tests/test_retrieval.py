import unittest
from services.retrieval import get_index, optimize_query


class RetrievalTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls): cls.index = get_index()

    def test_corpus_scale_and_unique_ids(self):
        chunks = self.index.chunks
        self.assertEqual(len(chunks), 1200)
        self.assertEqual(len({c['document'] for c in chunks}), 12)
        self.assertEqual(len({c['id'] for c in chunks}), 1200)

    def test_multilingual_semantic_retrieval(self):
        for query in ("退休", "persaraan", "pension"):
            with self.subTest(query=query):
                self.assertEqual(self.index.search(query, mode="semantic")[0]['topic'], 'retirement')

    def test_keyword_weighting_affects_rank(self):
        hits = self.index.search("retirement debt", mode="keyword", keyword_weights={"debt": 10})
        self.assertEqual(hits[0]['topic'], 'debt')
        self.assertGreater(hits[0]['keyword_score'], 0)

    def test_metadata_and_rerank_explanation(self):
        hits = self.index.search("retirement for a caregiver", topic="retirement")
        self.assertTrue(all(hit['topic']=='retirement' for hit in hits))
        self.assertEqual(hits[0]['scenario'], 'caregiver')
        self.assertGreater(hits[0]['score'], hits[0]['base_score'])

    def test_clustering_and_prompt_expansion(self):
        self.assertEqual(sum(group['count'] for group in self.index.clusters()), 1200)
        self.assertIn("Retirement planning", optimize_query("退休"))
        self.assertEqual(self.index.search("unrecognizedzzzz"), [])
