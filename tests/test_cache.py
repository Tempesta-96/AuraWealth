import unittest
from services.retrieval import cached_search, cache_metrics


class CacheTests(unittest.TestCase):
    def test_repeat_query_hits_cache(self):
        cached_search('retirement for caregiver')
        before = cache_metrics()['hits']
        cached_search('retirement for caregiver')
        self.assertEqual(cache_metrics()['hits'], before+1)

    def test_modes_and_metadata_remain_separate(self):
        result = cached_search('retirement debt', 'hybrid', 'debt')
        self.assertTrue(all(hit['topic']=='debt' for hit in result))
        result = cached_search('retirement debt', 'hybrid', 'retirement')
        self.assertTrue(all(hit['topic']=='retirement' for hit in result))

    def test_cached_data_cannot_be_mutated_by_caller(self):
        first = cached_search('diversification')
        first[0]['text'] = 'tampered'
        self.assertNotEqual(cached_search('diversification')[0]['text'], 'tampered')
