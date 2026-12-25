"""Persistent SQLite exact vector search for the synthetic knowledge corpus.

Normalized concept vectors are stored as numeric columns. SQL computes dot products
over all candidate rows. This is a relational vector store, not an ANN index.
"""
from contextlib import closing
from pathlib import Path
from functools import lru_cache
import sqlite3
from services.retrieval import TOPICS, build_corpus, document_embedding, embedding

DIMENSIONS = len(TOPICS)
VECTOR_COLUMNS = tuple(f'v{i}' for i in range(DIMENSIONS))
TABLE = 'demo_vectors_v1'


class SQLiteVectorStore:
    def __init__(self, path):
        self.path = Path(path).resolve()
        self.path.parent.mkdir(parents=True,exist_ok=True)
        with closing(sqlite3.connect(self.path,timeout=10)) as connection, connection:
            columns = ', '.join(f'{c} REAL NOT NULL' for c in VECTOR_COLUMNS)
            connection.execute(f'CREATE TABLE IF NOT EXISTS {TABLE} (id TEXT PRIMARY KEY, document TEXT NOT NULL, topic TEXT NOT NULL, scenario TEXT NOT NULL, text TEXT NOT NULL, {columns})')
            connection.execute(f'CREATE INDEX IF NOT EXISTS {TABLE}_topic ON {TABLE}(topic)')
            if connection.execute(f'SELECT COUNT(*) FROM {TABLE}').fetchone()[0] == 0:
                values = ','.join('?' for _ in range(5+DIMENSIONS))
                connection.executemany(f'INSERT OR IGNORE INTO {TABLE} VALUES({values})', [(c['id'],c['document'],c['topic'],c['scenario'],c['text'],*document_embedding(c['text'])) for c in build_corpus()])

    def count(self):
        with closing(sqlite3.connect(self.path.as_uri()+'?mode=ro',uri=True)) as connection:
            return connection.execute(f'SELECT COUNT(*), COUNT(DISTINCT document) FROM {TABLE}').fetchone()

    def search(self, query, topic=None, limit=5):
        if not isinstance(query,str) or not query.strip(): raise ValueError('A non-empty query is required')
        if topic and topic not in TOPICS: raise ValueError('Unknown metadata topic')
        vector = embedding(query)
        if not any(vector): return []
        expression = ' + '.join(f'{column} * ?' for column in VECTOR_COLUMNS)
        where = 'WHERE topic = ?' if topic else ''
        sql = f'SELECT * FROM (SELECT id,document,topic,scenario,text,({expression}) AS score FROM {TABLE} {where}) WHERE score>0 ORDER BY score DESC,id LIMIT ?'
        params = [*vector] + ([topic] if topic else []) + [max(1,min(50,int(limit)))]
        with closing(sqlite3.connect(self.path.as_uri()+'?mode=ro',uri=True)) as connection:
            connection.row_factory=sqlite3.Row
            return [{**dict(row),'semantic_score':round(row['score'],5),'keyword_score':0,'score':round(row['score'],5),'rerank':{'domain':0,'scenario':0}} for row in connection.execute(sql,params)]


@lru_cache(maxsize=4)
def get_vector_store(path):
    return SQLiteVectorStore(path)
