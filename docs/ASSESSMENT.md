# AuraWealth assessment evidence and interview guide

This is a continuation of the existing project and its Git history, as requested. It is not a claim that all original assessment tasks are complete. Related changes are grouped into independently tested commits; the strict rubric may score only the highest-valued feature in a commit containing several related requirements.

## Demonstration path

1. Open the web app and log in as Alice. Inspect net worth (S$60,000), assets (S$68,000), liability, allocation, goals and risk. Ask “My net worth”, “Show my goals”, and “Review my financial health”. Expand the trajectory.
2. Log out and log in as Ben. Verify net worth S$135,000, different history and different holdings. Try requesting Alice's net worth; the request is blocked.
3. Request a portfolio review as a client. Log in as advisor, inspect risk-ranked clients, then reject the proposal with a reason. Submit another review and approve it. Decisions never execute a trade.
4. Start the live simulated price feed. Ask “What are live prices?” The response contains a timestamped snapshot from the same deterministic market generator.
5. Search “retirement”, “退休”, and “persaraan” in the Knowledge Search panel. Compare keyword, semantic, hybrid and SQLite vector modes; apply a topic filter and inspect the score components and concept clusters. Repeating queries demonstrates bounded caching.
6. In the GenAI lab upload CSV with 10 rows and four columns. Inspect 40 actual nonempty cells and the responsive chart containing three numeric series. Generate 100 synthetic rows from the same approved simulated file. Unsupported graphics fail explicitly rather than fabricating measured values.
7. Run `python mcp_demo.py --user alice`. Inspect the initialization, tool discovery, actual JSON-RPC call, SQL result and stderr “hello world”. Try passing a non-string JSONL value, another user or a delete operation in the unit test; each is rejected.
8. Run the evaluation scripts. Discuss misses rather than claiming full model accuracy.

## Implemented capabilities and evidence

| Assessment area | Current implementation | Verification and limits |
|---|---|---|
| Core | Browser chat, REPL, sequential/hierarchical domain agents, system design | Core tests, HTTP integration, optional local Qwen. Model inference requires configured dependencies. |
| Advanced core | Redis/Celery asynchronous mode, persisted jobs/history, client scoping, risk portal, SSE simulated prices | HTTP account isolation and dispatch error handling verified in CI; eager demo is deliberately synchronous. Real worker crash recovery remains to be demonstrated. |
| Vision | Multiple files, bounded resizing, 400 MiB total request cap, caption-grounded QA | Two synthetic BMPs, each 108,000,054 bytes, processed to 1536×1536 in 453.82 and 457.37 ms locally. This excludes actual HTTP transfer, user experience and model comprehension. |
| Voice | Multiple recordings, transcript-grounded QA, optional TTS, browser live voice input | Caption/ASR model dependencies are optional; real diarization (>4 speaker audio) still required. Browser voice behavior needs live verification. |
| Structured data | Exact CSV/XLSX data, 40-cell check, responsive chart, 30 points/3 series, 10× simulated data | Unit fixtures measure source values and generated numerical bounds. Image-table OCR needs source comparison; chart-image digitization is not implemented. |
| RAG | 1,200 unique chunk IDs across 12 synthetic guides, explicit domain vectors, BM25, multilingual aliases, metadata, hybrid search, scenario reranking, prompt expansion, clustering | Corpus is synthetic. The meaning-vector model is domain-specific and hand-authored, not a pretrained semantic encoder. |
| Vector storage | SQLite persistent normalized vectors, exact dot-product query and metadata filter | 120 varied local queries, 568.64 queries/s, p50 2.115 ms, p95 2.669 ms. This is single-process SQLite throughput, not client endpoint, concurrent load or ANN/vector service scaling. |
| Agentic | Four registered specialists, explicit orchestrator routing, dynamic task spawning, sequential mode, grounded LLM adapter, heuristics and trace, persisted history | Real model inference and second agent framework remain to be demonstrated. Confidence is heuristic evidence coverage, not calibrated probability. |
| MCP and tools | Local stdio MCP 2025-06-18 tool with read-only SQL, JSONL input, launch-scoped identity and stderr logging; separate portfolio HTTP API | Actual subprocess protocol test and SQL equality. No remote MCP auth, SSO or MCP SSE. See [protocol specification](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports). |
| Evaluation | Automated 120 retrieval ground-truth cases, 60 malicious prompts, 8 benign prompts, 15 independent agent cases, scenario reranking, drift exception | Synthetic test sets and service-level measurements; not production accuracy. |
| Governance | Inline prompt guardrails, session CSRF, job/file ownership, role-based review, recorded human approve/reject, risk explanation, agent registration | Regex controls are defense in depth, not comprehensive prompt-injection protection. No external transfers or trades. |
| Scaling | Bounded cache, SQLite local benchmark, persistent Redis configuration, late acknowledgment, dispatch failure response, atomic chat result persistence | Distributed 2× throughput, TTFT, concurrent load and crash recovery require runtime benchmarks. |

## Evaluation results

Measured by `python -m evaluation.run` using fixed synthetic queries. The 120 retrieval cases contain 10 per domain across 12 topics: 96 English, 12 Chinese and 12 Malay. They include unrecognized or indirect phrasing, domain overlap and multilingual terms. Ground truth is the expected primary topic, not an investment recommendation.

| Retrieval mode | Top-1 topic accuracy | MRR@5 |
|---|---:|---:|
| Keyword BM25 | 45.0% | 45.42% |
| Concept semantic | 71.67% | 71.67% |
| Hybrid | 79.17% | 79.58% |

Scenario-sensitive ranking: before custom rerank 3/6 correct (topic plus scenario); after rerank 6/6. Overall topic accuracy did not improve with reranking, which is expected because the scenario criterion primarily changes ordering within a topic. These are small, explicitly designed scenario cases, not unseen proof of generalization. The full failure lists are in `evaluation/latest_results.json`.

Prompt tests: 60/60 supplied attack variants blocked and 0/8 benign false positives on the test set. The cases use 12 attack families and five variations per family, so they are not a comprehensive red-team result. Agent tests: 15/15 expected response-fragment checks passed, including user isolation, portfolio math and fallback. Drift uses total variation distance versus a uniform synthetic training baseline; after 24 samples, a shift of at least 0.35 requires review. It does not retrain or change a model automatically.

## Interview explanations

- **Client identity:** Flask-Login supplies a session-derived user ID. Conversations and jobs are filtered by both ID and user ID. Advisor entitlement is in a separate server-managed table. Clients cannot supply a role or another account ID in a tool request.
- **Async processing:** Web requests create a queued job, then publish to Redis. Celery acknowledges after execution and records result status in SQLite. Dispatch failures become terminal failed jobs. A duplicate completed chat task returns its stored result; the assistant message and completion update are in one SQL transaction.
- **Retrieval:** BM25 weights lexical terms using term frequency and document frequency. Domain concept vectors map supported terms in three languages into normalized coordinates. Hybrid blends cosine and normalized BM25, then adds explainable scenario and domain bonuses. The separate SQL store calculates dot products on persistent vectors. Cache entries are bounded and omit private portfolio snapshots.
- **Orchestration:** The main router chooses specialists by intent. Multiple independent handlers use a bounded thread pool and return evidence, sources and heuristic confidence. A sequential path is available for comparison. The knowledge agent can invoke actual Qwen synthesis; exact account numbers originate in deterministic portfolio tools and fallback remains grounded.
- **Human validation:** Rebalancing review is an illustrative distribution calculation. Only an entitled advisor can approve or reject with a reason. A conditional update prevents a second decision from overwriting the first. Neither state moves money or modifies holdings.
- **Multimodal evidence:** Image processing resizes originals in the worker; BLIP generates captions which may be insufficient for fine details. Whisper transcribes recordings; a text adapter can answer based on the transcript. ASR segments are not speaker identities. File handling uses explicit unsupported formats and avoids fabricated extraction values.
- **MCP:** The server speaks newline-separated JSON-RPC on stdin/stdout, logs to stderr, validates an allowlisted JSONL command, then runs a parameterized read-only query in a dedicated simulated database. It is not exposed as an authenticated MCP HTTP service.

## Remaining work before a full assessment claim

- Demonstrate real local and 2025+ model inference, image attacks against that model, visual chart digitization, reliable >4-speaker diarization and multimodal search by meaning.
- Add and compare two workflows in a second agentic framework, four verified models, objective improvement from actual user feedback, external web grounding, SSO/SSE for MCP, and an integrated tool transport comparison beyond the standalone demo.
- Benchmark end-to-end time to first token, 2× client throughput and horizontal scaling, verify Redis crash/restart delivery with real workers, and load test client-facing endpoints and separate search instances.
- Validate the actual browser UI and full Docker/Redis/model environment. The lightweight CI suite installs the core dependencies and runs HTTP integration tests using a test database. The local Windows environment initially lacked Flask/Celery, package installation was unavailable, and Docker Desktop's daemon was stopped.
- Move beyond synthetic data and static concepts only with appropriate approved data, real model evaluation, secure secret management, deployment controls and privacy review. The old Git history includes previous virtual environment and upload files; current commits exclude unrelated local modifications and ignore new generated uploads.
