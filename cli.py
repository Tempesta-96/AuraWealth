"""Terminal REPL. Run `python cli.py --user alice --llm` to use the Qwen adapter."""
import argparse
import json
from services.agent_workflow import run_workflow


def main():
    parser = argparse.ArgumentParser(description="AuraWealth terminal assistant (simulated accounts)")
    parser.add_argument("--user", choices=["alice", "ben"], default="alice")
    parser.add_argument("--llm", action="store_true", help="Enable actual local Qwen inference")
    parser.add_argument("--sequential", action="store_true")
    args = parser.parse_args()
    history = []
    def generate(messages):
        from app_factory import create_app
        from services.qwen_service import generate_response
        with create_app().app_context(): return generate_response(messages)
    while True:
        try: query = input(f"{args.user}> ").strip()
        except (EOFError, KeyboardInterrupt): break
        if query.lower() in {"quit", "exit"}: break
        if not query: continue
        result = run_workflow(args.user, query, history, generate if args.llm else None, "sequential" if args.sequential else "hierarchical")
        print(result['response'])
        print(json.dumps({"confidence": result['confidence'], "trace": result['trace']}, indent=2))
        history.extend([{"role": "user", "content": query}, {"role": "assistant", "content": result['response']}])


if __name__ == "__main__": main()
