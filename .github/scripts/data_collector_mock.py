from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
from datetime import datetime, timedelta, timezone
import json
import time
import sys

# Precios fijos para las pruebas E2E: sin red ni datos reales. Floats para que Jackson los lea como Double.
PRICES = {'AAPL': 150.0}
NAMES = {'AAPL': 'Apple Inc.'}


def asset(symbol):
    return {'symbol': symbol, 'name': NAMES[symbol], 'category': 'STOCKS', 'description': None,
            'website': None, 'logo': None, 'sector': None, 'industry': None}


def history(symbol, days):
    price = PRICES[symbol]
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    return [{'timestamp': (today - timedelta(days=i)).isoformat(), 'open': price, 'high': price,
             'low': price, 'close': price, 'volume': 1000.0} for i in range(max(days, 1) - 1, -1, -1)]


class HealthHandler(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def send_json(self, body, status=200):
        self.send_response(status)
        self.send_header('Content-type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(json.dumps(body).encode())

    def do_GET(self):
        print(f"[{time.strftime('%H:%M:%S')}] Request: {self.path}", flush=True)
        url = urlparse(self.path)
        query = parse_qs(url.query)
        symbol = url.path.rsplit('/', 1)[-1].upper()
        if url.path == '/health':
            self.send_json({'status': 'alive'})
        elif url.path.startswith('/asset/name/') and symbol in PRICES:
            self.send_json(asset(symbol))
        elif url.path.startswith('/price/history/') and symbol in PRICES:
            self.send_json(history(symbol, int(query.get('days', ['30'])[0])))
        elif url.path == '/prices/batch':
            symbols = query.get('symbols', [''])[0].upper().split(',')
            self.send_json({'prices': {s: PRICES[s] for s in symbols if s in PRICES}})
        else:
            self.send_json({'detail': 'Not found'}, 404)

    def log_message(self, format, *args):
        print(f"[{time.strftime('%H:%M:%S')}] {format % args}", flush=True)


if __name__ == '__main__':
    print("Starting data collector mock on port 8000...", flush=True)
    server = HTTPServer(('0.0.0.0', 8000), HealthHandler)
    print('Data collector mock running on port 8000', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down...", flush=True)
        server.server_close()
        sys.exit(0)
