"""Lets a local preview server save the version files named in the copy manifest.

Mix CopySave into the server's request handler, first: class Handler(CopySave, SimpleHTTPRequestHandler)
"""
import json
import os
from threading import Lock
from pathlib import Path

MAX_COPY = 1_000_000

def is_copy(value):
    return isinstance(value, dict) and all(
        isinstance(blocks, dict) and all(isinstance(text, str) for text in blocks.values())
        for blocks in value.values())

class CopySave:
    copy_path = None  # A single-file project can set this instead of using a manifest.
    write_lock = Lock()

    def allowed_paths(self):
        if self.copy_path:
            return {self.copy_path}
        config = json.loads(Path(__file__).with_name('config.json').read_text(encoding='utf-8'))
        manifest_url = Path(config['versions'])
        manifest = Path(self.translate_path(str(manifest_url)))
        files = json.loads(manifest.read_text(encoding='utf-8'))
        return {str(manifest_url.parent / name) for name in files.values()}

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')   # a stale script or copy file breaks the editor
        super().end_headers()

    def do_PUT(self):
        """Body: {"base": the copy the editor loaded, "next": the copy to save}."""
        length = self.headers.get('Content-Length', '')
        raw = self.rfile.read(int(length)) if length.isdigit() and int(length) <= MAX_COPY else b''
        self.send_response(self.save_copy(raw))
        self.end_headers()

    def save_copy(self, raw):
        port = self.server.server_address[1]
        hosts = (f'127.0.0.1:{port}', f'localhost:{port}')
        host = self.headers.get('Host')
        if host not in hosts or self.headers.get('Origin') != f'http://{host}': return 403
        if self.path not in self.allowed_paths(): return 404
        try: body = json.loads(raw)
        except ValueError: return 400
        if not isinstance(body, dict) or not is_copy(body.get('next')): return 400
        path = Path(self.translate_path(self.path))
        with self.write_lock:
            if json.loads(path.read_text(encoding='utf-8')) != body.get('base'): return 409
            draft = path.with_name(path.name + '.tmp')
            draft.write_text(json.dumps(body['next'], indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
            os.replace(draft, path)
            return 204
