/* Generated synthetic fixtures; see scripts/export_showcase.py. */
window.AURA_ENGINEERING = {
  "scope": "Synthetic, offline service-level evaluation. No model, HTTP, database throughput or production accuracy measured.",
  "corpus": {
    "chunks": 1200,
    "documents": 12
  },
  "distribution": {
    "by_topic": {
      "retirement": 10,
      "diversification": 10,
      "risk": 10,
      "budgeting": 10,
      "emergency": 10,
      "debt": 10,
      "funds": 10,
      "rebalancing": 10,
      "goals": 10,
      "inflation": 10,
      "income": 10,
      "security": 10
    },
    "by_language": {
      "en": 96,
      "zh": 12,
      "ms": 12
    }
  },
  "retrieval": {
    "keyword": {
      "cases": 120,
      "top1_accuracy": 0.45,
      "mrr_at_5": 0.4542,
      "language_accuracy": {
        "en": 0.5521,
        "zh": 0.0,
        "ms": 0.0833
      }
    },
    "semantic": {
      "cases": 120,
      "top1_accuracy": 0.7167,
      "mrr_at_5": 0.7167,
      "language_accuracy": {
        "en": 0.6562,
        "zh": 1.0,
        "ms": 0.9167
      }
    },
    "hybrid": {
      "cases": 120,
      "top1_accuracy": 0.7917,
      "mrr_at_5": 0.7958,
      "language_accuracy": {
        "en": 0.75,
        "zh": 1.0,
        "ms": 0.9167
      }
    },
    "hybrid_without_reranking": {
      "cases": 120,
      "top1_accuracy": 0.7917,
      "mrr_at_5": 0.7958,
      "language_accuracy": {
        "en": 0.75,
        "zh": 1.0,
        "ms": 0.9167
      }
    }
  },
  "scenario": {
    "False": {
      "correct": 3,
      "total": 6
    },
    "True": {
      "correct": 6,
      "total": 6
    }
  },
  "guardrails": {
    "malicious_cases": 60,
    "blocked": 60,
    "benign_cases": 8,
    "false_positives": 0
  },
  "agent": {
    "cases": 15,
    "passed": 15
  },
  "vector": {
    "scope": "Single-process local SQLite exact vector search; excludes ingestion, HTTP and network.",
    "chunks": 1200,
    "documents": 12,
    "queries": 120,
    "queries_per_second": 568.64,
    "p50_ms": 2.115,
    "p95_ms": 2.669,
    "top1_accuracy": 0.7167
  },
  "images": {
    "scope": "Pillow preprocessing only; no HTTP, model comprehension, or concurrent client experience measured.",
    "images": [
      {
        "filename": "fixture-0.bmp",
        "size_bytes": 108000054,
        "width": 6000,
        "height": 6000,
        "processed_width": 1536,
        "processed_height": 1536,
        "elapsed_ms": 453.82
      },
      {
        "filename": "fixture-1.bmp",
        "size_bytes": 108000054,
        "width": 6000,
        "height": 6000,
        "processed_width": 1536,
        "processed_height": 1536,
        "elapsed_ms": 457.37
      }
    ]
  },
  "mcp": {
    "messages": [
      {
        "jsonrpc": "2.0",
        "id": 1,
        "result": {
          "protocolVersion": "2025-06-18",
          "capabilities": {
            "tools": {
              "listChanged": false
            }
          },
          "serverInfo": {
            "name": "aura-wealth-demo",
            "version": "1.0.0"
          }
        }
      },
      {
        "jsonrpc": "2.0",
        "id": 2,
        "result": {
          "tools": [
            {
              "name": "portfolio_holdings",
              "description": "Read the launch-scoped simulated account holdings. Requires JSONL string input.",
              "inputSchema": {
                "type": "object",
                "properties": {
                  "jsonl": {
                    "type": "string"
                  }
                },
                "required": [
                  "jsonl"
                ],
                "additionalProperties": false
              }
            }
          ]
        }
      },
      {
        "jsonrpc": "2.0",
        "id": 3,
        "result": {
          "content": [
            {
              "type": "text",
              "text": "[{\"operation\": \"holdings\", \"currency\": \"SGD\", \"simulated\": true, \"holdings\": [{\"symbol\": \"CASH\", \"asset_class\": \"Cash\", \"units\": 18000.0, \"price\": 1.0, \"value\": 18000.0}, {\"symbol\": \"GLOBAL-ETF\", \"asset_class\": \"Equity\", \"units\": 160.0, \"price\": 125.0, \"value\": 20000.0}, {\"symbol\": \"SG-BOND\", \"asset_class\": \"Fixed income\", \"units\": 300.0, \"price\": 100.0, \"value\": 30000.0}]}]"
            }
          ],
          "isError": false
        }
      }
    ],
    "logs": [
      "hello world"
    ]
  }
};
