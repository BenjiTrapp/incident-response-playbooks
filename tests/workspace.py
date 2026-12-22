"""Run workspace checks in a disposable Firefox profile on a loopback server."""
import subprocess
import tempfile
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
done = threading.Event()
reports = []


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        if self.path != '/report':
            self.send_error(404)
            return
        reports.append(self.rfile.read(int(self.headers['content-length'])).decode())
        self.send_response(204)
        self.end_headers()
        done.set()

    def do_GET(self):
        if self.path != '/test':
            return super().do_GET()
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.end_headers()
        self.wfile.write(b'<iframe width="1480" height="940" id="frame"></iframe>'
                         b'<script src="/tests/workspace.js"></script>')


if __name__ == '__main__':
    handler = partial(Handler, directory=str(ROOT))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, tempfile.TemporaryDirectory() as profile:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/test'
        browser = subprocess.Popen(['firefox', '--headless', '--no-remote', '--profile', profile, url])
        try:
            if not done.wait(30):
                raise SystemExit('Firefox test timed out')
        finally:
            browser.terminate()
            browser.wait(timeout=10)
            server.shutdown()
    print(reports[0])
    if 'FAIL' in reports[0]:
        raise SystemExit(1)
