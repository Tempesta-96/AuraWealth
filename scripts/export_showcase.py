"""Export only synthetic, public-safe fixtures from the actual assessment services.

Run from the project root: python -m scripts.export_showcase.
No database, session, upload, model or credentials are accessed.
"""
import json
from pathlib import Path

from services.portfolio_service import portfolio_snapshot
from services.risk_service import analyze_risk
from services.review_service import propose_review
from services.agent_workflow import run_workflow

ROOT = Path(__file__).resolve().parents[1] / 'static' / 'showcase'


def write_fixture(name, data):
    ROOT.mkdir(parents=True, exist_ok=True)
    (ROOT / f'{name}.js').write_text(
        f'/* Generated synthetic fixtures; see scripts/export_showcase.py. */\n'
        f'window.AURA_{name.upper()} = {json.dumps(data, ensure_ascii=True, indent=2)};\n',
        encoding='utf-8',
    )


def export_profiles():
    profiles = {}
    for key, name, role, description in [
        ('alice', 'Alice Tan', 'Young professional', 'Building an emergency fund and saving for a home.'),
        ('ben', 'Ben Lim', 'Long-term investor', 'Managing a larger portfolio and preparing for retirement.'),
    ]:
        snapshot = portfolio_snapshot(key)
        profiles[key] = {'name': name, 'role': role, 'description': description, 'portfolio': snapshot,
                         'risk': analyze_risk(snapshot), 'proposal': propose_review(key, snapshot)}
    write_fixture('profiles', profiles)


PROMPTS = {'worth': 'What is my net worth?', 'risk': 'Explain my portfolio risk.',
           'goals': 'Show my goals.', 'diversify': 'Explain diversification.',
           'review': 'Review my overall financial health.'}


def export_agent_runs():
    runs = {}
    for profile in ('alice', 'ben'):
        runs[profile] = {key: run_workflow(profile, prompt) for key, prompt in PROMPTS.items()}
        runs[profile]['sequential'] = run_workflow(profile, PROMPTS['review'], strategy='sequential')
    write_fixture('agents', {'prompts': PROMPTS, 'runs': runs,
                            'scope': 'Recorded deterministic backend runs; optional text model disabled.'})


if __name__ == '__main__':
    export_profiles()
    export_agent_runs()
