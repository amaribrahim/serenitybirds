import functools
import http.client
import importlib.util
import json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import tempfile
import threading
import unittest

TOOLS = Path(__file__).resolve().parents[1] / 'tools'
SCRIPT = TOOLS / 'serve.py'
COPY = '/assets/serenity/copy.json'

class CopySaveTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.file = Path(self.tmp.name) / COPY.lstrip('/')
        self.file.parent.mkdir(parents=True)
        (self.file.parent / 'versions.json').write_text(json.dumps({'a': 'copy.json', 'b': 'copy-b.json', 'c': 'copy-c.json'}))
        self.old = {'Hero': {'tagline': 'Old'}}
        self.file.write_text(json.dumps(self.old))
        spec = importlib.util.spec_from_file_location('preview', SCRIPT)
        module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
        class Quiet(module.Handler):
            def log_message(self, *args): pass
        self.server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=self.tmp.name))
        self.port = self.server.server_address[1]
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.server.server_close); self.addCleanup(self.server.shutdown)

    def request(self, method, path=COPY, body=None, **headers):
        conn = http.client.HTTPConnection('127.0.0.1', self.port, timeout=5)
        self.addCleanup(conn.close)
        if isinstance(body, dict): body = json.dumps(body)
        conn.request(method, path, body, {'Origin': f'http://127.0.0.1:{self.port}', **headers})
        return conn.getresponse()

    def test_save_writes_readable_json(self):
        new = {'Hero': {'tagline': 'Émigré “birds”\n*two*'}}
        self.assertEqual(self.request('PUT', body={'base': self.old, 'next': new}).status, 204)
        text = self.file.read_text(encoding='utf-8')
        self.assertEqual(json.loads(text), new)
        self.assertIn('Émigré “birds”', text)
        self.assertTrue(text.endswith('}\n'))

    def test_each_variant_saves_independently(self):
        for version in ('b', 'c'):
            file = self.file.with_name(f'copy-{version}.json')
            file.write_text(json.dumps(self.old))
            new = {'Hero': {'tagline': version}}
            self.assertEqual(self.request('PUT', COPY.replace('copy.json', file.name), {'base': self.old, 'next': new}).status, 204)
            self.assertEqual(json.loads(file.read_text()), new)
        self.assertEqual(json.loads(self.file.read_text()), self.old)

    def test_save_keeps_block_order(self):
        self.request('PUT', body={'base': self.old, 'next': {'Z': {'z': '1', 'a': '2'}, 'A': {}}})
        self.assertLess(self.file.read_text().index('"Z"'), self.file.read_text().index('"A"'))
        self.assertLess(self.file.read_text().index('"z"'), self.file.read_text().index('"a"'))

    def test_a_file_changed_on_disk_is_not_overwritten(self):
        self.assertEqual(self.request('PUT', body={'base': {'Hero': {}}, 'next': {'Hero': {'tagline': 'New'}}}).status, 409)
        self.assertEqual(json.loads(self.file.read_text()), self.old)

    def test_only_the_copy_file_can_be_written(self):
        other = Path(self.tmp.name) / 'index.html'; other.write_text('keep')
        self.assertEqual(self.request('PUT', '/index.html', {'base': {}, 'next': {}}).status, 404)
        self.assertEqual(other.read_text(), 'keep')

    def test_other_sites_cannot_write(self):
        for headers in ({'Origin': 'https://evil.example'}, {'Host': 'evil.example', 'Origin': 'http://evil.example'}):
            self.assertEqual(self.request('PUT', body={'base': self.old, 'next': {}}, **headers).status, 403)
        self.assertEqual(json.loads(self.file.read_text()), self.old)

    def test_malformed_copy_is_refused(self):
        for body in ('not json', '[]', json.dumps({'base': self.old}), json.dumps({'base': self.old, 'next': {'Hero': 'flat'}}),
                     json.dumps({'base': self.old, 'next': {'Hero': {'tagline': 1}}})):
            self.assertEqual(self.request('PUT', body=body).status, 400, body)
        self.assertEqual(json.loads(self.file.read_text()), self.old)

    def test_another_project_can_mix_in_saving_with_its_own_file(self):
        spec = importlib.util.spec_from_file_location('copy_save', TOOLS / 'copy-editor/copy_save.py')
        module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
        class Other(module.CopySave, SimpleHTTPRequestHandler):
            copy_path = '/words.json'
            def log_message(self, *args): pass
        server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Other, directory=self.tmp.name))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.server_close); self.addCleanup(server.shutdown)
        self.port = server.server_address[1]
        words = Path(self.tmp.name) / 'words.json'; words.write_text('{}')
        self.assertEqual(self.request('PUT', '/words.json', {'base': {}, 'next': {'A': {'a': 'hi'}}}).status, 204)
        self.assertEqual(json.loads(words.read_text()), {'A': {'a': 'hi'}})
        self.assertEqual(self.request('PUT', COPY, {'base': self.old, 'next': {}}).status, 404)

    def test_preview_is_never_cached(self):
        self.assertEqual(self.request('GET').getheader('Cache-Control'), 'no-store')

if __name__ == '__main__':
    unittest.main()
