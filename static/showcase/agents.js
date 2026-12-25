/* Generated synthetic fixtures; see scripts/export_showcase.py. */
window.AURA_AGENTS = {
  "prompts": {
    "worth": "What is my net worth?",
    "risk": "Explain my portfolio risk.",
    "goals": "Show my goals.",
    "diversify": "Explain diversification.",
    "review": "Review my overall financial health."
  },
  "runs": {
    "alice": {
      "worth": {
        "response": "Simulated net worth: S$60,000.00. Assets: S$68,000.00; liabilities: S$8,000.00. Holdings: CASH S$18,000.00, SG-BOND S$30,000.00, GLOBAL-ETF S$20,000.00. Allocation: Cash 26.47%, Fixed income 44.12%, Equity 29.41%.",
        "confidence": 0.99,
        "confidence_note": "Heuristic evidence coverage, not a calibrated probability.",
        "trace": [
          {
            "agent": "aura.orchestrator.v1",
            "status": "routed",
            "selected": [
              "portfolio"
            ],
            "strategy": "hierarchical"
          },
          {
            "agent": "aura.portfolio.v1",
            "status": "completed",
            "confidence": 0.99,
            "elapsed_ms": 0.22,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.validator.v1",
            "status": "completed"
          }
        ],
        "fallback": false,
        "citations": []
      },
      "risk": {
        "response": "Portfolio risk: Low (25.1/100). No major threshold breaches in this demonstration rubric. This is a simulated rubric, not a loss forecast.\n\nInvestment risk: Assess drawdown tolerance, time horizon and liquidity. Stress scenarios are illustrations rather than predictions. [risk-06-07]",
        "confidence": 0.945,
        "confidence_note": "Heuristic evidence coverage, not a calibrated probability.",
        "trace": [
          {
            "agent": "aura.orchestrator.v1",
            "status": "routed",
            "selected": [
              "risk",
              "knowledge"
            ],
            "strategy": "hierarchical"
          },
          {
            "agent": "aura.risk.v1",
            "status": "completed",
            "confidence": 0.99,
            "elapsed_ms": 0.04,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.knowledge.v1",
            "status": "completed",
            "confidence": 0.9,
            "elapsed_ms": 927.86,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.validator.v1",
            "status": "completed"
          }
        ],
        "fallback": false,
        "citations": [
          "risk-06-07"
        ]
      },
      "goals": {
        "response": "Emergency fund: S$18,000.00 of S$24,000.00 (75.0%); remaining S$6,000.00. Home deposit: S$32,000.00 of S$80,000.00 (40.0%); remaining S$48,000.00.",
        "confidence": 0.99,
        "confidence_note": "Heuristic evidence coverage, not a calibrated probability.",
        "trace": [
          {
            "agent": "aura.orchestrator.v1",
            "status": "routed",
            "selected": [
              "goals"
            ],
            "strategy": "hierarchical"
          },
          {
            "agent": "aura.goals.v1",
            "status": "completed",
            "confidence": 0.99,
            "elapsed_ms": 0.03,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.validator.v1",
            "status": "completed"
          }
        ],
        "fallback": false,
        "citations": []
      },
      "diversify": {
        "response": "Diversification: Spread exposure across assets and issuers; correlation can rise in a downturn, so diversification does not eliminate losses. [diversification-06-07]",
        "confidence": 0.9,
        "confidence_note": "Heuristic evidence coverage, not a calibrated probability.",
        "trace": [
          {
            "agent": "aura.orchestrator.v1",
            "status": "routed",
            "selected": [
              "knowledge"
            ],
            "strategy": "hierarchical"
          },
          {
            "agent": "aura.knowledge.v1",
            "status": "completed",
            "confidence": 0.9,
            "elapsed_ms": 4.8,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.validator.v1",
            "status": "completed"
          }
        ],
        "fallback": false,
        "citations": [
          "diversification-06-07"
        ]
      },
      "review": {
        "response": "Simulated net worth: S$60,000.00. Assets: S$68,000.00; liabilities: S$8,000.00. Holdings: CASH S$18,000.00, SG-BOND S$30,000.00, GLOBAL-ETF S$20,000.00. Allocation: Cash 26.47%, Fixed income 44.12%, Equity 29.41%.\n\nPortfolio risk: Low (25.1/100). No major threshold breaches in this demonstration rubric. This is a simulated rubric, not a loss forecast.\n\nEmergency fund: S$18,000.00 of S$24,000.00 (75.0%); remaining S$6,000.00. Home deposit: S$32,000.00 of S$80,000.00 (40.0%); remaining S$48,000.00.\n\nFinancial security: Verify the source of requests, avoid sharing credentials or one-time codes, and escalate suspicious instructions through a trusted channel. [security-06-07]",
        "confidence": 0.842,
        "confidence_note": "Heuristic evidence coverage, not a calibrated probability.",
        "trace": [
          {
            "agent": "aura.orchestrator.v1",
            "status": "routed",
            "selected": [
              "portfolio",
              "risk",
              "goals",
              "knowledge"
            ],
            "strategy": "hierarchical"
          },
          {
            "agent": "aura.portfolio.v1",
            "status": "completed",
            "confidence": 0.99,
            "elapsed_ms": 0.06,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.risk.v1",
            "status": "completed",
            "confidence": 0.99,
            "elapsed_ms": 0.05,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.goals.v1",
            "status": "completed",
            "confidence": 0.99,
            "elapsed_ms": 0.02,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.knowledge.v1",
            "status": "completed",
            "confidence": 0.4,
            "elapsed_ms": 18.66,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.validator.v1",
            "status": "completed"
          }
        ],
        "fallback": false,
        "citations": [
          "security-06-07"
        ]
      },
      "sequential": {
        "response": "Simulated net worth: S$60,000.00. Assets: S$68,000.00; liabilities: S$8,000.00. Holdings: CASH S$18,000.00, SG-BOND S$30,000.00, GLOBAL-ETF S$20,000.00. Allocation: Cash 26.47%, Fixed income 44.12%, Equity 29.41%.\n\nPortfolio risk: Low (25.1/100). No major threshold breaches in this demonstration rubric. This is a simulated rubric, not a loss forecast.\n\nEmergency fund: S$18,000.00 of S$24,000.00 (75.0%); remaining S$6,000.00. Home deposit: S$32,000.00 of S$80,000.00 (40.0%); remaining S$48,000.00.\n\nFinancial security: Verify the source of requests, avoid sharing credentials or one-time codes, and escalate suspicious instructions through a trusted channel. [security-06-07]",
        "confidence": 0.842,
        "confidence_note": "Heuristic evidence coverage, not a calibrated probability.",
        "trace": [
          {
            "agent": "aura.orchestrator.v1",
            "status": "routed",
            "selected": [
              "portfolio",
              "risk",
              "goals",
              "knowledge"
            ],
            "strategy": "sequential"
          },
          {
            "agent": "aura.portfolio.v1",
            "status": "completed",
            "confidence": 0.99,
            "elapsed_ms": 0.05,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.risk.v1",
            "status": "completed",
            "confidence": 0.99,
            "elapsed_ms": 0.04,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.goals.v1",
            "status": "completed",
            "confidence": 0.99,
            "elapsed_ms": 0.02,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.knowledge.v1",
            "status": "completed",
            "confidence": 0.4,
            "elapsed_ms": 15.36,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.validator.v1",
            "status": "completed"
          }
        ],
        "fallback": false,
        "citations": [
          "security-06-07"
        ]
      }
    },
    "ben": {
      "worth": {
        "response": "Simulated net worth: S$135,000.00. Assets: S$170,000.00; liabilities: S$35,000.00. Holdings: GLOBAL-ETF S$100,000.00, SG-BOND S$40,000.00, REIT-BASKET S$15,000.00, CASH S$15,000.00. Allocation: Equity 58.82%, Fixed income 23.53%, Property 8.82%, Cash 8.82%.",
        "confidence": 0.99,
        "confidence_note": "Heuristic evidence coverage, not a calibrated probability.",
        "trace": [
          {
            "agent": "aura.orchestrator.v1",
            "status": "routed",
            "selected": [
              "portfolio"
            ],
            "strategy": "hierarchical"
          },
          {
            "agent": "aura.portfolio.v1",
            "status": "completed",
            "confidence": 0.99,
            "elapsed_ms": 0.04,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.validator.v1",
            "status": "completed"
          }
        ],
        "fallback": false,
        "citations": []
      },
      "risk": {
        "response": "Portfolio risk: Moderate (54.3/100). Equity and property exposure is at least 60%. One asset class accounts for at least half of assets. Cash is below 10% of assets. This is a simulated rubric, not a loss forecast.\n\nInvestment risk: Assess drawdown tolerance, time horizon and liquidity. Stress scenarios are illustrations rather than predictions. [risk-06-07]",
        "confidence": 0.945,
        "confidence_note": "Heuristic evidence coverage, not a calibrated probability.",
        "trace": [
          {
            "agent": "aura.orchestrator.v1",
            "status": "routed",
            "selected": [
              "risk",
              "knowledge"
            ],
            "strategy": "hierarchical"
          },
          {
            "agent": "aura.risk.v1",
            "status": "completed",
            "confidence": 0.99,
            "elapsed_ms": 0.05,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.knowledge.v1",
            "status": "completed",
            "confidence": 0.9,
            "elapsed_ms": 6.18,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.validator.v1",
            "status": "completed"
          }
        ],
        "fallback": false,
        "citations": [
          "risk-06-07"
        ]
      },
      "goals": {
        "response": "Retirement: S$135,000.00 of S$750,000.00 (18.0%); remaining S$615,000.00. Education: S$25,000.00 of S$50,000.00 (50.0%); remaining S$25,000.00.",
        "confidence": 0.99,
        "confidence_note": "Heuristic evidence coverage, not a calibrated probability.",
        "trace": [
          {
            "agent": "aura.orchestrator.v1",
            "status": "routed",
            "selected": [
              "goals"
            ],
            "strategy": "hierarchical"
          },
          {
            "agent": "aura.goals.v1",
            "status": "completed",
            "confidence": 0.99,
            "elapsed_ms": 0.02,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.validator.v1",
            "status": "completed"
          }
        ],
        "fallback": false,
        "citations": []
      },
      "diversify": {
        "response": "Diversification: Spread exposure across assets and issuers; correlation can rise in a downturn, so diversification does not eliminate losses. [diversification-06-07]",
        "confidence": 0.9,
        "confidence_note": "Heuristic evidence coverage, not a calibrated probability.",
        "trace": [
          {
            "agent": "aura.orchestrator.v1",
            "status": "routed",
            "selected": [
              "knowledge"
            ],
            "strategy": "hierarchical"
          },
          {
            "agent": "aura.knowledge.v1",
            "status": "completed",
            "confidence": 0.9,
            "elapsed_ms": 5.28,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.validator.v1",
            "status": "completed"
          }
        ],
        "fallback": false,
        "citations": [
          "diversification-06-07"
        ]
      },
      "review": {
        "response": "Simulated net worth: S$135,000.00. Assets: S$170,000.00; liabilities: S$35,000.00. Holdings: GLOBAL-ETF S$100,000.00, SG-BOND S$40,000.00, REIT-BASKET S$15,000.00, CASH S$15,000.00. Allocation: Equity 58.82%, Fixed income 23.53%, Property 8.82%, Cash 8.82%.\n\nPortfolio risk: Moderate (54.3/100). Equity and property exposure is at least 60%. One asset class accounts for at least half of assets. Cash is below 10% of assets. This is a simulated rubric, not a loss forecast.\n\nRetirement: S$135,000.00 of S$750,000.00 (18.0%); remaining S$615,000.00. Education: S$25,000.00 of S$50,000.00 (50.0%); remaining S$25,000.00.\n\nFinancial security: Verify the source of requests, avoid sharing credentials or one-time codes, and escalate suspicious instructions through a trusted channel. [security-06-07]",
        "confidence": 0.842,
        "confidence_note": "Heuristic evidence coverage, not a calibrated probability.",
        "trace": [
          {
            "agent": "aura.orchestrator.v1",
            "status": "routed",
            "selected": [
              "portfolio",
              "risk",
              "goals",
              "knowledge"
            ],
            "strategy": "hierarchical"
          },
          {
            "agent": "aura.portfolio.v1",
            "status": "completed",
            "confidence": 0.99,
            "elapsed_ms": 0.05,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.risk.v1",
            "status": "completed",
            "confidence": 0.99,
            "elapsed_ms": 0.04,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.goals.v1",
            "status": "completed",
            "confidence": 0.99,
            "elapsed_ms": 0.02,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.knowledge.v1",
            "status": "completed",
            "confidence": 0.4,
            "elapsed_ms": 14.5,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.validator.v1",
            "status": "completed"
          }
        ],
        "fallback": false,
        "citations": [
          "security-06-07"
        ]
      },
      "sequential": {
        "response": "Simulated net worth: S$135,000.00. Assets: S$170,000.00; liabilities: S$35,000.00. Holdings: GLOBAL-ETF S$100,000.00, SG-BOND S$40,000.00, REIT-BASKET S$15,000.00, CASH S$15,000.00. Allocation: Equity 58.82%, Fixed income 23.53%, Property 8.82%, Cash 8.82%.\n\nPortfolio risk: Moderate (54.3/100). Equity and property exposure is at least 60%. One asset class accounts for at least half of assets. Cash is below 10% of assets. This is a simulated rubric, not a loss forecast.\n\nRetirement: S$135,000.00 of S$750,000.00 (18.0%); remaining S$615,000.00. Education: S$25,000.00 of S$50,000.00 (50.0%); remaining S$25,000.00.\n\nFinancial security: Verify the source of requests, avoid sharing credentials or one-time codes, and escalate suspicious instructions through a trusted channel. [security-06-07]",
        "confidence": 0.842,
        "confidence_note": "Heuristic evidence coverage, not a calibrated probability.",
        "trace": [
          {
            "agent": "aura.orchestrator.v1",
            "status": "routed",
            "selected": [
              "portfolio",
              "risk",
              "goals",
              "knowledge"
            ],
            "strategy": "sequential"
          },
          {
            "agent": "aura.portfolio.v1",
            "status": "completed",
            "confidence": 0.99,
            "elapsed_ms": 0.04,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.risk.v1",
            "status": "completed",
            "confidence": 0.99,
            "elapsed_ms": 0.04,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.goals.v1",
            "status": "completed",
            "confidence": 0.99,
            "elapsed_ms": 0.02,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.knowledge.v1",
            "status": "completed",
            "confidence": 0.4,
            "elapsed_ms": 17.34,
            "handoff_from": "aura.orchestrator.v1"
          },
          {
            "agent": "aura.validator.v1",
            "status": "completed"
          }
        ],
        "fallback": false,
        "citations": [
          "security-06-07"
        ]
      }
    }
  },
  "scope": "Recorded deterministic backend runs; optional text model disabled."
};
