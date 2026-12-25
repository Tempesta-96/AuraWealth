# AuraWealth

**[Open the live AuraWealth demo](https://tempesta-96.github.io/AuraWealth/)**

An assessment application for simulated client wealth management, advisor portfolio reviews, asynchronous AI workflows and financial education. The existing Flask/Celery/Redis architecture is preserved.

## Explore the portfolio showcase

The `static/showcase/` site provides a professional landing page, no-login client and advisor demos, a guided AI advisor, AI Playground, system design, recorded MCP trace and evaluation results. It requires only a browser and uses **synthetic, exported backend results**. It does not submit anything to the Flask API or invoke a live model. Review decisions and chat history exist only in memory in the current browser tab.

After starting Flask, open [http://localhost:5000/explore](http://localhost:5000/explore). Anonymous visitors to `/` are redirected to the showcase; signed-in users still see the authenticated application. For a static-only preview:

```powershell
python -m http.server 8765 --directory static/showcase
```

Open [http://localhost:8765](http://localhost:8765). To reproduce exported evidence and create the public-only deployment ZIP:

```powershell
python -m scripts.export_showcase
python -m scripts.package_showcase
node --test tests/showcase.test.js
```

The ZIP is generated at `dist/aurawealth-showcase.zip`. CI also tests the website in Chromium and produces the ZIP as a workflow artifact. See [docs/SHOWCASE.md](docs/SHOWCASE.md) for the visitor journey, deployment and public-release checklist. The existing repository has historical development assets and should remain private until reviewed.

## Run the application

### Lightweight, offline demonstration (PowerShell)

Install the core dependencies in a **new** virtual environment instead of using the previously committed `Temus` virtual environment:

```powershell
python -m venv .venv
& .\.venv\Scripts\python.exe -m pip install -r requirements-core.txt
$env:AURA_EAGER_MODE = '1'
$env:AURA_ENABLE_LLM = '0'
& .\.venv\Scripts\python.exe app.py
```

Open http://localhost:5000. Eager mode executes Celery tasks in the web process, so it is useful for the offline dashboard, structured data, retrieval, queue API and agent demonstration. It does **not** demonstrate asynchronous Redis delivery or actual LLM inference.

### Full model and asynchronous queue demo

Start Docker Desktop, then:

```powershell
docker compose up --build
```

Alternatively install `requirements.txt`, start Redis, run `python app.py` and in another terminal run `celery -A celery_worker.app worker --loglevel=info --pool=solo`. Ensure eager mode is disabled and the model adapter enabled. The first model request may download weights if not cached; enable and provision actual model dependencies before the interview. Use `AURA_ENABLE_LLM=0` to deliberately disable text synthesis when only the offline workflows are needed.

Demo accounts: `alice/password`, `ben/password`, `advisor/password`. Alice and Ben have separate simulated holdings, goals and conversations; the advisor can review their simulated portfolios and decide on review proposals. New registered users have no seeded financial data or advisor privileges. The existing SQLite database has the required chat-job columns; new tables are created on startup. Back up the database before a broader migration; do not delete existing user data just to start the app.

`AURA_DEMO_MODE=0` disables demo seeding, public registration and the default demo passwords. Set a strong deployment `SECRET_KEY` of at least 32 characters and HTTPS in non-demo use. This remains an assessment prototype; actual client data, regulated advice and trade execution are out of scope.

## Demonstration commands

```powershell
python cli.py --user alice
python cli.py --user ben --sequential
python cli.py --user alice --llm
python mcp_demo.py --user alice
python -m unittest discover -s tests -v
python -m evaluation.run --output evaluation/latest_results.json
python -m evaluation.vector_benchmark
python -m evaluation.large_images
```

The REPL uses simulated account data. `--llm` enables Qwen for grounded knowledge questions. The MCP demo starts a real stdio subprocess against a temporary simulated SQLite database; its input is a JSONL string and its `hello world` log is written to stderr.

## System design

```mermaid
flowchart TD
    U[Client / advisor browser] --> F[Flask + session authorization]
    F --> D[(SQLite: users, chat, jobs, reviews)]
    F --> P[Portfolio, review, market SSE and knowledge APIs]
    P --> V[(SQLite concept vectors)]
    F --> Q[(Redis message broker)]
    Q --> W[Celery worker]
    W --> O[Domain orchestrator]
    O --> A[Portfolio and goals agents]
    O --> B[Risk and knowledge agents]
    B --> R[Hybrid retrieval]
    O --> M[Qwen optional synthesis]
    W --> X[BLIP, Whisper, TTS and table extraction]
    W --> D
    CLI[Terminal REPL] --> O
    MC[MCP stdio client] --> MS[Read-only JSONL tool]
    MS --> S[(Separate demo SQLite holdings)]
```

The native Python orchestrator supports sequential and hierarchical execution and bounded concurrent specialists. Client identity and portfolio data are obtained server-side; retrieved documents, uploaded transcripts and image captions are untrusted evidence. Risk is an explainable demonstration rubric, not an estimate of actual investment losses. The query cache stores synthetic knowledge results only. A separate concept-vector store runs exact SQL dot products over persistent vectors.

See [docs/ASSESSMENT.md](docs/ASSESSMENT.md) for evidence, test coverage, demo steps, interview explanations and the remaining assessment gaps. Automated tests run in [GitHub Actions](https://github.com/Tempesta-96/AuraWealth/actions).
