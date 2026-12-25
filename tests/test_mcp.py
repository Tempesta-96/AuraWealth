import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from mcp_demo import call_mcp
from services.portfolio_sql import seed_demo_database, read_holdings


class MCPTests(unittest.TestCase):
    def setUp(self):
        self.temp=TemporaryDirectory(); self.addCleanup(self.temp.cleanup)
        self.path=Path(self.temp.name)/'demo.sqlite'; seed_demo_database(self.path)

    def test_real_protocol_discovery_call_and_stderr_log(self):
        result=call_mcp(self.path,'alice',{'jsonl':'{"operation":"holdings"}\n'})
        self.assertEqual(result['messages'][0]['result']['protocolVersion'],'2025-06-18')
        self.assertEqual(result['messages'][1]['result']['tools'][0]['name'],'portfolio_holdings')
        tool=result['messages'][2]['result']; self.assertFalse(tool['isError']); self.assertIn('hello world',result['logs'])
        holdings=json.loads(tool['content'][0]['text'])[0]['holdings']; self.assertEqual(sum(h['value'] for h in holdings),68000)

    def test_jsonl_only_and_user_scope(self):
        for argument in ({'jsonl':{'operation':'holdings'}},{'jsonl':'{"operation":"holdings","username":"ben"}'},{'jsonl':'{"operation":"delete"}'}):
            result=call_mcp(self.path,'alice',argument)
            self.assertTrue(result['messages'][2]['result']['isError'])
            self.assertIn('hello world',result['logs'])

    def test_sql_and_mcp_return_equivalent_rows(self):
        result=call_mcp(self.path,'ben',{'jsonl':'{"operation":"holdings"}'})
        actual=json.loads(result['messages'][2]['result']['content'][0]['text'])[0]['holdings']
        self.assertEqual(actual,read_holdings(self.path,'ben'))
        self.assertEqual(sum(row['value'] for row in actual),170000)
