from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from base64 import b64decode
import json
import os
import sqlite3
from threading import Lock

from engine import Engine
from reference import LANGUAGES

engine_lock = Lock()
ROOT = Path(__file__).resolve().parents[1]
PORT = int(os.getenv('LAB_PORT', '3001'))
HOST = f'127.0.0.1:{PORT}'
FILES = {'/': ('index.html','text/html'), '/lab.js': ('lab.js','text/javascript'),
         '/lab.css': ('lab.css','text/css')}


def cards():
    database = ROOT / os.getenv('CARDS_DIR','data') / 'cards.sqlite'
    if not database.exists():
        return []
    db = sqlite3.connect(database.as_uri()+'?mode=ro', uri=True)
    try:
        return [dict(text=card['word'], audio=card.get('audio')) for (raw,) in
                db.execute('SELECT content FROM cards WHERE content IS NOT NULL ORDER BY rowid')
                for card in [json.loads(raw)]]
    finally:
        db.close()


class Lab(BaseHTTPRequestHandler):
    def send(self, body, mime='application/json', status=200):
        if not isinstance(body, bytes):
            body = json.dumps(body).encode()
        self.send_response(status)
        self.send_header('Content-Type', mime+'; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Security-Policy', "default-src 'self'; media-src blob: data:; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.headers.get('Host') != HOST:
            return self.send_error(403)
        if self.path == '/settings':
            return self.send(dict(languages=LANGUAGES, cards=cards()))
        if self.path not in FILES:
            return self.send_error(404)
        name, mime = FILES[self.path]
        self.send((ROOT/'speech'/name).read_bytes(), mime)

    def do_POST(self):
        if self.headers.get('Host') != HOST or self.headers.get('Origin') != 'http://'+HOST:
            return self.send_error(403)
        if self.path not in ['/phones','/reference','/assess'] or self.headers.get_content_type() != 'application/json':
            return self.send_error(400)
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= 700000:
                raise ValueError('Please use a shorter recording.')
            data = json.loads(self.rfile.read(length))
            text, locale = data['text'], data['locale']
            with engine_lock:
                if self.path == '/reference':
                    result = engine.reference.synthesize(text, locale)
                elif self.path == '/phones':
                    result = dict(phones=engine.reference.expected(text, locale))
                else:
                    result = engine.assess(text, locale, b64decode(data['pcm'], validate=True))
        except (ValueError, KeyError, TypeError) as error:
            return self.send(dict(error=str(error)), status=400)
        self.send(result, 'audio/wav' if self.path == '/reference' else 'application/json')


if __name__ == '__main__':
    engine = Engine()
    server = ThreadingHTTPServer(('127.0.0.1', PORT), Lab)
    print('http://'+HOST, flush=True)
    server.serve_forever()
