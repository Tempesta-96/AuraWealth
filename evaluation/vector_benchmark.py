"""Measure exact SQLite vector queries, excluding one-time ingestion."""
from pathlib import Path
from tempfile import TemporaryDirectory
from time import perf_counter
from statistics import median
import json
from evaluation.cases import RETRIEVAL_CASES
from services.vector_store import SQLiteVectorStore


def benchmark():
    with TemporaryDirectory() as directory:
        store = SQLiteVectorStore(Path(directory)/'index.sqlite')
        latencies=[]; start=perf_counter(); correct=0
        for case in RETRIEVAL_CASES:
            tick=perf_counter(); result=store.search(case['query']); latencies.append((perf_counter()-tick)*1000)
            correct += bool(result) and result[0]['topic']==case['expected']
        elapsed=perf_counter()-start; chunks,documents=store.count()
        return {'scope':'Single-process local SQLite exact vector search; excludes ingestion, HTTP and network.','chunks':chunks,'documents':documents,'queries':len(latencies),
                'queries_per_second':round(len(latencies)/elapsed,2),'p50_ms':round(median(latencies),3),'p95_ms':round(sorted(latencies)[int(len(latencies)*.95)-1],3),'top1_accuracy':round(correct/len(latencies),4)}


if __name__=='__main__':
    result=benchmark(); print(json.dumps(result,indent=2)); Path('evaluation/vector_benchmark_results.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
