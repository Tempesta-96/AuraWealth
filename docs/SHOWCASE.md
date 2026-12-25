# AuraWealth public showcase

## Explore it in five minutes

1. Visit `/explore` in the local Flask application, or open the standalone static site.
   In either client or advisor view, adjust the cash, equity, fixed-income, property (where held), and debt sliders to explore a hypothetical portfolio. Net worth, allocation and the illustrative risk rubric recalculate locally; each profile has independent slider values and a reset. Custom chat responses are calculated snapshots, not recorded backend traces. Reviews preserve their submission-time allocation, and goal savings stay fixed.
2. Choose **Alice Tan**, inspect net worth, asset allocation and goals, then select a suggested AI question. Expand the recorded specialist trajectory. Switch to **Ben Lim** and observe the different data and session-local chat history.
3. Request a portfolio review as Alice; visit the Advisor demo and approve or reject with a reason. Return to the client to inspect that decision. Reset the demo to restore the initial synthetic state.
4. In AI Playground, compare sequential and hierarchical traces, compare multilingual keyword/semantic/hybrid retrieval, extract the sample 40-cell CSV, generate a 30-point three-series chart and download 100 synthetic rows. Test the recorded guardrails. In Vision & Voice, inspect four fictional document images, apply live resolution, brightness, grayscale, threshold and edge filters, and download the resulting PNG. Play three generated (single-voice, 8 kHz mono) WAV clips, inspect decoded waveforms and level metrics, adjust playback speed and try English, Mandarin and Malay browser speech synthesis when installed. Local image and audio files are processed in the browser only (10 MB and 15 MB limits respectively). The known source fields and scripted transcripts are reference data, not OCR, ASR, diarization or model inference.
5. Open Engineering for the interactive system architecture, evidence scopes, retrieval metrics, vector benchmark and actual captured MCP tool call.

## Two experiences, separate security boundaries

| Experience | Runtime | Data | Access |
|---|---|---|---|
| Static showcase | HTML, CSS, JS only | Synthetic service-exported fixtures; ephemeral browser state | No login |
| Authenticated app | Flask, SQLAlchemy, Celery, Redis, model adapters | Owner-scoped SQLite records | Login and advisor role enforced server-side |

The static site is not an authenticated client. It never makes a Flask API call and does not grant advisor rights, process secrets, upload user files, persist visitor data or execute a trade. The captured agent and retrieval outputs come from actual deterministic Python services; the real model adapters remain part of the authenticated local app. The static site cannot answer arbitrary new model prompts. Recorded performance values are illustrative service measurements, not production benchmarks.

## Hosting

### Public static deployment (recommended)

1. Run `python -m scripts.package_showcase` or download the `aurawealth-showcase` ZIP artifact from the latest successful verification workflow. The packaging script uses an explicit allowlist; no database, uploads, virtual environments, assessment material, server code or credentials are in the ZIP.
2. Review the packaged files. Create a **new, clean public GitHub repository** for the portfolio website, e.g. `aurawealth-showcase`, and extract the ZIP's contents into its root. Do not copy the original repository or reuse its history.
3. In the new repository, go to Settings → Pages, select Deploy from a branch, choose `main` and `/ (root)`. The site should be available at `https://<username>.github.io/aurawealth-showcase/` after GitHub finishes publishing. Source files use relative paths, so project-site subdirectories work.
4. The built-in GitHub links point to the original AuraWealth project. Check permissions and choose whether to publish an audited source-only repository or link the clean showcase repository instead. Do not make the original repository public solely to enable a source link.

No public hosting or repository visibility change is done by the project build. Hosting requires the repository owner's choice and final publication review.

### Live backend deployment (later)

The Flask app needs a Python application host, not static hosting. Before exposing it, use strong managed secrets, HTTPS, production WSGI server, rate limits, storage/upload quotas, per-visitor accounts, reliable durable database/queue configuration, abuse monitoring and model resource limits. Disable shared local demo credentials and development registration, keep real financial information out of the public demonstration, and review dependencies and authentication. Use the static showcase as the public entry point while the real backend remains isolated.

## Rebuild and verify

The three original fictional WAV clips are checked in as public sample assets. To regenerate them on Windows with Microsoft Zira Desktop installed, run `powershell -File scripts/generate_voice_samples.ps1`; the static site does not require that voice to play the resulting clips.

```powershell
python -m scripts.export_showcase
python -m scripts.package_showcase
node --test tests/showcase.test.js
python -m unittest discover -s tests -v
```

The browser test is run in CI with Playwright Chromium. It exercises client identity switching, captured answers, a human rejection, multilingual search, chart/synthetic data results, prompt guardrails, architecture/evaluation/MCP views and a mobile viewport.

## Public-release checklist

- Confirm synthetic fixtures and fictional names are safe to publish, and that assessment materials can be shared.
- Keep the earlier repository private until a history and secret scan has been completed; removing files from the latest tree does not erase historical blobs.
- Publish only the generated static ZIP to a clean repository for the no-inference demo.
- Check all links and assets, review on mobile, and replace inaccessible source-code links if keeping backend code private.
- Clearly label offline replay and service-level measurements, never represent them as live model output or production financial advice.
