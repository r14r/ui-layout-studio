"""Dependency-free local HTTP server for UI Layout Studio starter."""
from __future__ import annotations

import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FRONTEND = ROOT / "frontend"
EXAMPLE = ROOT / "examples/mediastudio/mediastudio-download.uils.json"

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(FRONTEND), **kwargs)

    def do_GET(self):
        if self.path == "/": self.path = "/legacy.html"
        if self.path.split("?", 1)[0] == "/example.json":
            raw = EXAMPLE.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)
            return
        return super().do_GET()

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    opts = parser.parse_args()
    with ThreadingHTTPServer((opts.host, opts.port), Handler) as server:
        print(f"UI Layout Studio: http://{opts.host}:{opts.port}", flush=True)
        server.serve_forever()

if __name__ == "__main__":
    main()
