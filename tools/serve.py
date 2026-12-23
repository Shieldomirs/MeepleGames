"""Локальный просмотр: python tools/serve.py [порт]. Файлы всегда свежие, без старого кэша."""
import os
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Fresh(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".csv": "text/csv; charset=utf-8", ".otf": "font/otf", ".webmanifest": "application/manifest+json"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


class Server(ThreadingHTTPServer):
    request_queue_size = 128  # иначе Windows отказывает, когда страниц открыто много


port = int(os.environ.get("PORT") or (sys.argv[1] if len(sys.argv) > 1 else 5190))
print(f"http://localhost:{port}", flush=True)
Server(("127.0.0.1", port), partial(Fresh, directory=str(Path(__file__).resolve().parent.parent))).serve_forever()
