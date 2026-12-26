"""Optional local preview server. No dependencies required."""
import argparse
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
parser = argparse.ArgumentParser()
parser.add_argument("--host", default="127.0.0.1")
parser.add_argument("--port", type=int, default=8000)
args, _ = parser.parse_known_args()
print(f"Serving at http://{args.host}:{args.port}", flush=True)
ThreadingHTTPServer((args.host, args.port), SimpleHTTPRequestHandler).serve_forever()
