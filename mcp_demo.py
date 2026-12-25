"""Execute real newline-delimited MCP tool discovery and invocation in a subprocess."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from services.portfolio_sql import seed_demo_database


def call_mcp(path, user, arguments):
    messages = [{'jsonrpc':'2.0','id':1,'method':'initialize','params':{'protocolVersion':'2025-06-18','capabilities':{},'clientInfo':{'name':'aura-demo-client','version':'1.0'}}},
                {'jsonrpc':'2.0','method':'notifications/initialized'},
                {'jsonrpc':'2.0','id':2,'method':'tools/list'},
                {'jsonrpc':'2.0','id':3,'method':'tools/call','params':{'name':'portfolio_holdings','arguments':arguments}}]
    server = Path(__file__).resolve().with_name('mcp_server.py')
    completed = subprocess.run([sys.executable,str(server),'--db',str(path),'--user',user],input='\n'.join(json.dumps(m) for m in messages)+'\n',capture_output=True,text=True,encoding='utf-8',timeout=10,check=True)
    return {'messages':[json.loads(line) for line in completed.stdout.splitlines()], 'logs':completed.stderr.strip().splitlines()}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(); parser.add_argument('--user',choices=['alice','ben'],default='alice'); args=parser.parse_args()
    with TemporaryDirectory() as directory:
        path=Path(directory)/'demo.sqlite'; seed_demo_database(path)
        print(json.dumps(call_mcp(path,args.user,{'jsonl':'{"operation":"holdings"}\n'}),indent=2))
