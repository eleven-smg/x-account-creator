import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'research'))
import json
import threading
import unittest
from unittest.mock import patch
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
from x_api import LookupError, lookup
import server

class LookupTests(unittest.TestCase):
    def test_two_calls_normalize_ordered_media_and_missing_metrics(self):
        calls = []
        def fetch(path, params, token):
            calls.append((path, params))
            if len(calls) == 1:
                return {'data': {'id': '123', 'username':'fixture', 'name':'Fixture', 'public_metrics':{'followers_count':15}}}
            return {'data': [{'id':'99','text':'Test post', 'created_at':'2026-01-01T00:00:00Z',
                'public_metrics':{'like_count':3,'repost_count':2}, 'attachments':{'media_keys':['b','a','missing']}}],
                'includes':{'media':[{'media_key':'a','type':'photo','width':1200,'height':1500},{'media_key':'b','type':'video','width':1920,'height':1080}]},
                'meta':{'next_token':'opaque'}, 'errors':[{'detail':'omitted'}]}
        result=lookup('@fixture', 'test-token', fetch)
        self.assertEqual(len(calls), 2)
        self.assertEqual(calls[1][1]['max_results'], '10')
        self.assertEqual(calls[1][1]['post.fields'], 'created_at,public_metrics,attachments')
        self.assertEqual([x['type'] for x in result['posts'][0]['media']], ['video','photo','unknown'])
        self.assertEqual(result['posts'][0]['reposts'], 2)
        self.assertIsNone(result['posts'][0]['replies'])
        self.assertIn('first page only', result['coverage']); self.assertIn('partial response', result['coverage'])
        self.assertNotIn('test-token', json.dumps(result))
    def test_input_missing_token_protected_and_missing_user(self):
        def should_not_call(*_): raise AssertionError('unexpected request')
        for username in ['bad/name','bad name','', 'a'*16]:
            with self.assertRaises(LookupError): lookup(username,'token',should_not_call)
        with self.assertRaises(LookupError) as missing: lookup('valid','',should_not_call)
        self.assertEqual(missing.exception.code,503)
        with self.assertRaises(LookupError) as protected: lookup('valid','token',lambda *_:{'data':{'id':'1','protected':True}})
        self.assertEqual(protected.exception.code,403)
        with self.assertRaises(LookupError): lookup('valid','token',lambda *_:{'errors':[{}]})
    def test_legacy_retweet_metric_supported(self):
        responses=iter([{'data':{'id':'1'}},{'data':[{'id':'2','public_metrics':{'retweet_count':7}}]}])
        self.assertEqual(lookup('valid','token',lambda *_:next(responses))['posts'][0]['reposts'],7)

class ServerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.http=ThreadingHTTPServer(('127.0.0.1',0),server.Handler)
        cls.thread=threading.Thread(target=cls.http.serve_forever,daemon=True); cls.thread.start()
    @classmethod
    def tearDownClass(cls):
        cls.http.shutdown();cls.http.server_close();cls.thread.join()
    def request(self, method, path, headers=None, body=None):
        conn=HTTPConnection('127.0.0.1',self.http.server_port,timeout=5)
        conn.request(method,path,headers=headers or {},body=body)
        response=conn.getresponse(); data=response.read();status=response.status;conn.close();return status,data
    def test_disallows_cross_origin_and_unlisted_files(self):
        host=f'127.0.0.1:{self.http.server_port}'
        self.assertEqual(self.request('POST','/api/lookup',{'Host':host,'Origin':'https://evil.example','Content-Type':'application/json'},'{"username":"a"}')[0],403)
        self.assertEqual(self.request('GET','/x_api.py')[0],404)
    def test_same_origin_passes_username_to_adapter_and_returns_data(self):
        host=f'127.0.0.1:{self.http.server_port}'
        with patch.object(server,'lookup',return_value={'id':'test'}) as mock:
            code,body=self.request('POST','/api/lookup',{'Host':host,'Origin':f'http://{host}','Content-Type':'application/json'},'{"username":"fixture"}')
        self.assertEqual(code,200);self.assertEqual(json.loads(body),{'account':{'id':'test'}});self.assertEqual(mock.call_args.args[0],'fixture')
    def test_end_to_end_handler_and_adapter_with_fake_x(self):
        host=f'127.0.0.1:{self.http.server_port}'
        responses=iter([{'data':{'id':'42','username':'fake'}},{'data':[{'id':'9','text':'fixture', 'created_at':'2026-01-01T00:00:00Z'}]}])
        def fake_lookup(username, _token):
            return lookup(username, 'dummy-token', lambda *_:next(responses))
        with patch.object(server,'lookup',side_effect=fake_lookup):
            code,body=self.request('POST','/api/lookup',{'Host':host,'Origin':f'http://{host}','Content-Type':'application/json'},'{"username":"fake"}')
        account=json.loads(body)['account']
        self.assertEqual(code,200);self.assertEqual(account['posts'][0]['text'],'fixture')
        self.assertNotIn(b'dummy-token',body)
    def test_invalid_payload_never_reaches_adapter(self):
        host=f'127.0.0.1:{self.http.server_port}'
        with patch.object(server,'lookup') as mock:
            code,_=self.request('POST','/api/lookup',{'Host':host,'Origin':f'http://{host}','Content-Type':'application/json'},'{"username":"a", "extra": true}')
        self.assertEqual(code,400);mock.assert_not_called()
if __name__ == '__main__': unittest.main()
