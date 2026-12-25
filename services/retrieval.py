"""Offline, explainable concept-vector retrieval and BM25 over synthetic documents.

The concept vectors are an explicit domain embedding, not a pretrained neural model.
They make supported translations/synonyms share coordinates. The corpus is synthetic
educational material and does not establish current regulation or actual client data.
"""
from collections import Counter, defaultdict
from copy import deepcopy
from functools import lru_cache
from math import log, sqrt
import re


TOPICS = {
    "retirement": ("retirement, pension, retire, CPF, 退休, 养老, persaraan", "Retirement planning", "Estimate future spending and inflation, account for dependable retirement income, and review the remaining funding gap."),
    "diversification": ("diversification, diversify, concentration, correlation, 分散, 多元化, kepelbagaian", "Diversification", "Spread exposure across assets and issuers; correlation can rise in a downturn, so diversification does not eliminate losses."),
    "risk": ("risk, volatility, drawdown, stress test, loss, 风险, 波动, risiko", "Investment risk", "Assess drawdown tolerance, time horizon and liquidity. Stress scenarios are illustrations rather than predictions."),
    "budgeting": ("budget, budgeting, expenses, spending, cash flow, 预算, 支出, belanjawan", "Budgeting", "Reconcile income and expenses, distinguish essentials from discretionary spending, and track the savings surplus."),
    "emergency": ("emergency, rainy day, reserve, cash buffer, 紧急, 应急, kecemasan", "Emergency reserves", "Keep accessible reserves for unexpected essential expenses, sizing the reserve to income stability and obligations."),
    "debt": ("debt, liabilities, loan, repayment, interest rate, 债务, 贷款, hutang", "Debt management", "Record the outstanding balance, interest terms and minimum repayments; compare repayment scenarios before making a decision."),
    "funds": ("ETF, exchange traded, fund, index tracking, fees, 基金, 指数, dana", "Fund fundamentals", "Compare the objective, fees, tracking difference, liquidity and underlying exposures of a pooled fund."),
    "rebalancing": ("rebalance, rebalancing, target allocation, drift, 调仓, 再平衡, imbangan", "Portfolio rebalancing", "Compare current and target weights, estimate trading costs and tax effects, and obtain advisor approval before a transaction."),
    "goals": ("goal, goals, target, milestone, education, home deposit, 目标, 教育, matlamat", "Goal planning", "Define a dated savings target, reconcile saved amounts and track progress; changes in cost or time horizon require review."),
    "inflation": ("inflation, purchasing power, real return, prices, 通胀, 购买力, inflasi", "Inflation", "Distinguish nominal and real returns. Rising prices reduce purchasing power and may increase future goal costs."),
    "income": ("dividend, coupon, distributions, income, yield, 股息, 收益, pendapatan", "Investment income", "Separate income distributions from capital gains; yields vary and historic distributions do not guarantee future payments."),
    "security": ("scam, fraud, phishing, privacy, security, 诈骗, 隐私, penipuan", "Financial security", "Verify the source of requests, avoid sharing credentials or one-time codes, and escalate suspicious instructions through a trusted channel."),
}
SCENARIOS = ("new investor", "variable income household", "near retirement", "long horizon saver", "first home buyer", "education saver", "caregiver", "self-employed worker", "conservative investor", "multi-goal household")
CHECKS = ("baseline review", "adverse scenario", "liquidity check", "cost comparison", "decision assumptions", "monthly follow-up", "annual review", "documentation", "uncertainty check", "advisor escalation")
SCENARIO_ALIASES = {"caregiver": ("looking after an elderly parent", "caring for a relative"),
                    "self-employed worker": ("working freelance", "self employed"),
                    "variable income household": ("paid irregularly", "fluctuating salary"),
                    "first home buyer": ("buying my first flat", "first property purchase"),
                    "education saver": ("saving for college", "university savings")}


def tokenize(text: str) -> list[str]:
    return re.findall(r"[a-z0-9]+|[\u4e00-\u9fff]+", text.lower())


def concepts(text: str) -> set[str]:
    lowered = text.lower()
    found = set()
    for topic, (aliases, _, _) in TOPICS.items():
        for alias in aliases.lower().split(", "):
            # Word boundaries for Latin text, substring matching for Chinese phrases.
            if (alias in lowered if not alias.isascii() else re.search(r"\b" + re.escape(alias) + r"\b", lowered)):
                found.add(topic)
                break
    return found


def embedding(text: str) -> tuple[float, ...]:
    active = concepts(text)
    norm = sqrt(len(active)) or 1
    return tuple((1 / norm) if topic in active else 0.0 for topic in TOPICS)


def document_embedding(text: str) -> tuple[float, ...]:
    # A title is stronger semantic evidence than incidental mentions in a case.
    title, _, body = text.partition(":")
    title_topics = concepts(title)
    body_topics = concepts(body.split(" Case:", 1)[0])
    values = tuple(3 * (t in title_topics) + (t in body_topics) for t in TOPICS)
    norm = sqrt(sum(value*value for value in values)) or 1
    return tuple(value/norm for value in values)


def cosine(left, right):
    return sum(a*b for a, b in zip(left, right))


def build_corpus() -> list[dict]:
    chunks = []
    for topic, (_, title, principle) in TOPICS.items():
        for i, scenario in enumerate(SCENARIOS):
            for j, check in enumerate(CHECKS):
                reference = f"{topic}-{i:02d}-{j:02d}"
                text = (f"{title}: {principle} Case: {scenario}. Review step: {check}. "
                        f"Record the assumptions, relevant amounts, timeframe, and limits of the illustration. "
                        f"Case reference {reference}.")
                chunks.append({"id": reference, "document": f"guide-{topic}", "topic": topic,
                               "scenario": scenario, "review_step": check, "source": "synthetic educational guide",
                               "text": text})
    return chunks


class RetrievalIndex:
    def __init__(self, chunks=None):
        self.chunks = build_corpus() if chunks is None else chunks
        self.tokens = [Counter(tokenize(chunk["text"])) for chunk in self.chunks]
        self.lengths = [sum(counter.values()) for counter in self.tokens]
        self.avg_length = sum(self.lengths) / max(len(self.lengths), 1)
        df = Counter(word for counter in self.tokens for word in counter)
        self.idf = {word: log(1 + (len(self.chunks) - count + 0.5)/(count + 0.5)) for word, count in df.items()}
        self.vectors = [document_embedding(chunk["text"]) for chunk in self.chunks]

    def _bm25(self, idx, words, weights):
        tf, length = self.tokens[idx], self.lengths[idx]
        score = 0.0
        for word in words:
            count = tf[word]
            if count:
                score += weights.get(word, 1) * self.idf.get(word, 0) * count * 2.2 / (count + 1.2 * (0.25 + .75*length/max(self.avg_length, 1)))
        return score

    def search(self, query, mode="hybrid", topic=None, keyword_weights=None, limit=5, rerank=True):
        if mode not in {"semantic", "keyword", "hybrid"}: raise ValueError("Unknown search mode")
        if topic and topic not in TOPICS: raise ValueError("Unknown metadata topic")
        if not isinstance(query, str) or not query.strip(): raise ValueError("A non-empty query is required")
        words, vector, requested = set(tokenize(query)), embedding(query), concepts(query)
        weights = {str(k).lower(): max(0, min(10, float(v))) for k, v in (keyword_weights or {}).items()}
        raw = []
        for idx, chunk in enumerate(self.chunks):
            if topic and chunk["topic"] != topic: continue
            sem = cosine(vector, self.vectors[idx])
            lex = self._bm25(idx, words, weights)
            if (mode == "semantic" and sem <= 0) or (mode == "keyword" and lex <= 0) or (mode == "hybrid" and sem <= 0 and lex <= 0): continue
            raw.append((chunk, sem, lex))
        max_lex = max((row[2] for row in raw), default=1) or 1
        ranked = []
        for chunk, sem, lex in raw:
            normalized = lex / max_lex
            base = sem if mode == "semantic" else normalized if mode == "keyword" else .6*sem + .4*normalized
            # Domain relevance and scenario match are separate, inspectable reranking criteria.
            domain_bonus = .15 if rerank and mode == "hybrid" and chunk["topic"] in requested else 0
            scenario_terms = (chunk["scenario"],) + SCENARIO_ALIASES.get(chunk["scenario"], ())
            scenario_bonus = .10 if rerank and mode == "hybrid" and any(term in query.lower() for term in scenario_terms) else 0
            ranked.append({**chunk, "semantic_score": round(sem, 5), "keyword_score": round(lex, 5),
                           "base_score": round(base, 5), "score": round(base+domain_bonus+scenario_bonus, 5),
                           "rerank": {"domain": domain_bonus, "scenario": scenario_bonus}})
        ranked.sort(key=lambda row: (-row["score"], row["id"]))
        return ranked[:max(1, min(int(limit), 50))]

    def clusters(self):
        # Assign to the strongest meaning coordinate, independent of document metadata.
        groups = defaultdict(list)
        for chunk, vector in zip(self.chunks, self.vectors):
            best = max(range(len(vector)), key=vector.__getitem__)
            groups[list(TOPICS)[best] if vector[best] else "unassigned"].append(chunk["id"])
        return [{"concept": concept, "count": len(ids), "examples": ids[:3]} for concept, ids in sorted(groups.items())]


@lru_cache(maxsize=1)
def get_index():
    return RetrievalIndex()


@lru_cache(maxsize=256)
def _cached_search(query, mode, topic):
    return get_index().search(query, mode=mode, topic=topic)


def cached_search(query, mode='hybrid', topic=None):
    """Cache synthetic corpus searches only; never cache private account snapshots."""
    return deepcopy(_cached_search(query.strip(), mode, topic))


def cache_metrics():
    return dict(_cached_search.cache_info()._asdict())


def optimize_query(query: str) -> str:
    """Expand identified domain meanings to canonical vocabulary for LLM grounding."""
    topics = sorted(concepts(query))
    return query + ("\nDomain context: " + "; ".join(TOPICS[t][1] for t in topics) if topics else "")
