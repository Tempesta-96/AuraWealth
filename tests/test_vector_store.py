from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from services.vector_store import SQLiteVectorStore


class VectorStoreTests(unittest.TestCase):
    def setUp(self):
        temp=TemporaryDirectory(); self.addCleanup(temp.cleanup); self.path=Path(temp.name)/'vectors.sqlite'; self.store=SQLiteVectorStore(self.path)

    def test_persistence_and_scale(self):
        self.assertEqual(self.store.count(),(1200,12))
        self.assertEqual(SQLiteVectorStore(self.path).count(),(1200,12))

    def test_multilingual_sql_search(self):
        for query in ('pension','退休','persaraan'):
            self.assertEqual(self.store.search(query)[0]['topic'],'retirement')

    def test_metadata_filter_and_empty_query(self):
        self.assertTrue(all(row['topic']=='debt' for row in self.store.search('retirement debt','debt')))
        with self.assertRaises(ValueError): self.store.search('risk',"debt' OR 1=1 --")
        self.assertEqual(self.store.search('zzzzunrecognized'),[])
