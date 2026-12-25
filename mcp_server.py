"""Minimal MCP 2025-06-18 stdio demonstration exposing one read-only SQL tool.

The identity is fixed when the local subprocess launches. Tool arguments cannot
select another user, arbitrary SQL, paths, or write operations. No HTTP endpoint.
"""
import argparse
import json
import sys
import sqlite3
from services.portfolio_sql import read_holdings, seed_demo_database

PROTOCOL_VERSION = '2025-06-18'
TOOL = {'name':'portfolio_holdings','description':'Read the launch-scoped simulated account holdings. Requires JSONL string input.',
        'inputSchema':{'type':'object','properties':{'jsonl':{'type':'string'}},'required':['jsonl'],'additionalProperties':False}}


def call_tool(arguments, path, username):
    print('hello world',file=sys.stderr,flush=True)
    if not isinstance(arguments,dict) or set(arguments) != {'jsonl'} or not isinstance(arguments['jsonl'],str):
        raise ValueError('Only a JSONL string in the jsonl field is accepted.')
    text = arguments['jsonl']
    if len(text)>4096: raise ValueError('JSONL input is too long.')
    lines = [line for line in text.splitlines() if line.strip()]
    if not 1<=len(lines)<=10: raise ValueError('Provide one to ten JSONL objects.')
    results = []
    for line in lines:
        item = json.loads(line)
        if item != {'operation':'holdings'}: raise ValueError('Only operation=holdings is allowed; identity is fixed at launch.')
        results.append({'operation':'holdings','currency':'SGD','simulated':True,'holdings':read_holdings(path,username)})
    return results


def serve(path, username):
    initialized = False
    for line in sys.stdin:
        request_id = None
        try:
            request = json.loads(line)
            if not isinstance(request,dict) or request.get('jsonrpc')!='2.0': raise ValueError('Invalid JSON-RPC request')
            method, request_id = request.get('method'),request.get('id')
            if method == 'notifications/initialized': initialized=True; continue
            if request_id is None: continue
            if method == 'initialize':
                result = {'protocolVersion':PROTOCOL_VERSION,'capabilities':{'tools':{'listChanged':False}},'serverInfo':{'name':'aura-wealth-demo','version':'1.0.0'}}
            elif method == 'ping': result={}
            elif not initialized: raise ValueError('Initialize the connection first')
            elif method == 'tools/list': result={'tools':[TOOL]}
            elif method == 'tools/call':
                params = request.get('params') or {}
                try:
                    if params.get('name') != TOOL['name']: raise ValueError('Unknown tool')
                    data = call_tool(params.get('arguments'),path,username)
                    result = {'content':[{'type':'text','text':json.dumps(data)}],'isError':False}
                except (ValueError,TypeError,KeyError,sqlite3.Error,OSError):
                    result = {'content':[{'type':'text','text':'Invalid JSONL or disallowed operation.'}],'isError':True}
            else:
                print(json.dumps({'jsonrpc':'2.0','id':request_id,'error':{'code':-32601,'message':'Method not found'}}),flush=True); continue
            print(json.dumps({'jsonrpc':'2.0','id':request_id,'result':result}),flush=True)
        except (ValueError,TypeError,KeyError,AttributeError):
            print(json.dumps({'jsonrpc':'2.0','id':request_id,'error':{'code':-32600,'message':'Invalid request'}}),flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(); parser.add_argument('--db',required=True); parser.add_argument('--user',choices=['alice','ben'],required=True); parser.add_argument('--init-demo-db',action='store_true')
    args = parser.parse_args()
    if args.init_demo_db: seed_demo_database(args.db)
    serve(args.db,args.user)
