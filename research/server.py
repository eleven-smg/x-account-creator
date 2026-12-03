"""Loopback-only research demo server; token stays server-side in memory."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
import json
import os
from urllib.parse import urlsplit
from x_api import LookupError, lookup

ROOT = Path(__file__).resolve().parent

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)
    def log_message(self, *_args):
        pass  # Do not write user-provided handles or remote responses to logs.
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Security-Policy', "default-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
        self.send_header('X-Content-Type-Options', 'nosniff')
        super().end_headers()
    def reply(self, status, data):
        payload = json.dumps(data).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)
    def do_POST(self):
        if self.path != '/api/lookup':
            return self.reply(404, {'error': 'Not found.'})
        host = self.headers.get('Host', '')
        if host not in {f'127.0.0.1:{self.server.server_port}', f'localhost:{self.server.server_port}'}:
            return self.reply(403, {'error': 'Only local requests are allowed.'})
        if self.headers.get('Origin') != f'http://{host}' or self.headers.get('Sec-Fetch-Site', 'same-origin') != 'same-origin':
            return self.reply(403, {'error': 'Only same-origin requests are allowed.'})
        if self.headers.get('Content-Type', '').split(';')[0].strip() != 'application/json':
            return self.reply(415, {'error': 'JSON required.'})
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if length < 1 or length > 1024: raise ValueError()
            payload = json.loads(self.rfile.read(length))
            if not isinstance(payload, dict) or set(payload) != {'username'}: raise ValueError()
        except (ValueError, json.JSONDecodeError):
            return self.reply(400, {'error': 'Invalid request.'})
        try:
            account = lookup(payload['username'], os.environ.get('X_BEARER_TOKEN', ''))
        except LookupError as exc:
            return self.reply(exc.code, {'error': str(exc)})
        self.reply(200, {'account': account})
    def do_GET(self):
        # Avoid exposing Python source or accidental local files through the static server.
        path = urlsplit(self.path).path
        if path not in ('/', '/index.html', '/styles.css', '/app.mjs', '/data.mjs', '/analysis.mjs'):
            return self.send_error(404)
        return super().do_GET()

def main():
    parser = argparse.ArgumentParser(description='Run the local research dashboard')
    parser.add_argument('--port', type=int, default=8766)
    args = parser.parse_args()
    server = ThreadingHTTPServer(('127.0.0.1', args.port), Handler)
    print(f'Research Lab: http://127.0.0.1:{server.server_port}/ (Ctrl+C to stop)', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()

if __name__ == '__main__':
    main()
