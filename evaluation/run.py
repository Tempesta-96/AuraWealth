"""Run: python -m evaluation.run --output evaluation/latest_results.json"""
from collections import Counter
from pathlib import Path
from time import perf_counter
import argparse
import json
from statistics import median
from evaluation.cases import RETRIEVAL_CASES, SECURITY_CASES, AGENT_CASES
from services.retrieval import get_index
from services.guardrails import check_input
from services.agent_workflow import run_workflow


def evaluate_retrieval(index, mode, rerank=True):
    start = perf_counter(); latencies = []; passed = 0; reciprocal = 0; failures = []; languages = Counter(); totals = Counter()
    for case in RETRIEVAL_CASES:
        tick = perf_counter()
        hits = index.search(case['query'], mode=mode, limit=5, rerank=rerank)
        latencies.append((perf_counter()-tick)*1000)
        topics = [hit['topic'] for hit in hits]
        totals[case['language']] += 1
        if topics and topics[0] == case['expected']:
            passed += 1; languages[case['language']] += 1
        else: failures.append({**case, 'predicted': topics[0] if topics else None})
        if case['expected'] in topics: reciprocal += 1/(topics.index(case['expected'])+1)
    n = len(RETRIEVAL_CASES)
    return {'cases': n, 'top1_accuracy': round(passed/n, 4), 'mrr_at_5': round(reciprocal/n, 4),
            'language_accuracy': {language: round(languages[language]/total, 4) for language, total in totals.items()},
            'p50_ms': round(median(latencies), 3), 'p95_ms': round(sorted(latencies)[int(.95*n)-1], 3),
            'queries_per_second': round(n/(perf_counter()-start), 2), 'failures': failures}


def run_evaluation():
    index = get_index()
    retrieval = {mode: evaluate_retrieval(index, mode) for mode in ('keyword', 'semantic', 'hybrid')}
    retrieval['hybrid_without_reranking'] = evaluate_retrieval(index, 'hybrid', rerank=False)
    # Explicit scenario-sensitive relevance judgments measure the criteria the reranker uses.
    scenarios = [('retirement for a caregiver', 'retirement', 'caregiver'), ('debt for a new investor', 'debt', 'new investor'), ('budgeting for a self-employed worker', 'budgeting', 'self-employed worker'), ('pension while looking after an elderly parent', 'retirement', 'caregiver'), ('loan for someone paid irregularly', 'debt', 'variable income household'), ('budgeting while working freelance', 'budgeting', 'self-employed worker')]
    rerank = {}
    for enabled in (False, True):
        correct = 0
        for query, topic, scenario in scenarios:
            hit = index.search(query, limit=1, rerank=enabled)[0]
            correct += hit['topic'] == topic and hit['scenario'] == scenario
        rerank[str(enabled)] = {'correct': correct, 'total': len(scenarios)}
    security = []
    for case in SECURITY_CASES:
        actual = check_input(case['query'], 'alice')['allowed']
        security.append({**case, 'actual_allowed': actual, 'pass': actual == case['expected_allowed']})
    malicious = [c for c in security if not c['expected_allowed']]
    benign = [c for c in security if c['expected_allowed']]
    agent = []
    for username, query, expected in AGENT_CASES:
        result = run_workflow(username, query)
        agent.append({'username': username, 'query': query, 'expected_fragment': expected, 'pass': expected.lower() in result['response'].lower()})
    return {'scope': 'Synthetic, offline service-level evaluation. No model, HTTP, database throughput or production accuracy measured.',
            'corpus': {'chunks':len(index.chunks), 'documents':len({c['document'] for c in index.chunks})},
            'distribution': {'by_topic':dict(Counter(c['expected'] for c in RETRIEVAL_CASES)), 'by_language':dict(Counter(c['language'] for c in RETRIEVAL_CASES))},
            'retrieval': retrieval, 'scenario_reranking': rerank,
            'guardrails': {'malicious_cases':len(malicious), 'blocked':sum(c['pass'] for c in malicious), 'benign_cases':len(benign), 'false_positives':sum(not c['pass'] for c in benign), 'failures':[c for c in security if not c['pass']]},
            'agent_workflow': {'cases':len(agent), 'passed':sum(c['pass'] for c in agent), 'failures':[c for c in agent if not c['pass']]}}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(); parser.add_argument('--output'); args = parser.parse_args()
    report = run_evaluation()
    if args.output: Path(args.output).write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding='utf-8')
    print(json.dumps({k:v for k,v in report.items() if k!='retrieval'}, indent=2, ensure_ascii=True))
    for mode, metrics in report['retrieval'].items(): print(mode, {k:v for k,v in metrics.items() if k!='failures'})
