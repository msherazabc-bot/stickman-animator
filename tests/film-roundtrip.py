"""Pass real film downloads between two independent Edge profiles."""
import functools
import http.server
import json
from pathlib import Path
import subprocess
import tempfile
import threading

from benchmark import EDGE, Handler, ROOT


class FilmServer(http.server.ThreadingHTTPServer):
    request_queue_size = 128


class FilmHandler(Handler):
    def do_GET(self):
        if self.path == '/film-phase':
            data = self.server.phase.encode()
        elif self.path in ('/original-film', '/stickman-film.json', '/stickman-sequence.webm'):
            path = self.server.original if self.path == '/original-film' else self.server.downloads / self.path[1:]
            if not path.is_file():
                return self.send_error(404)
            data = path.read_bytes()
        else:
            return super().do_GET()
        self.send_response(200)
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)


if __name__ == '__main__':
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as workspace:
        root = Path(workspace)
        with FilmServer(('127.0.0.1', 0), functools.partial(FilmHandler, directory=str(ROOT))) as server:
            server.review = False
            server.script = 'film-roundtrip.js'
            server.original = root / 'save-downloads' / 'stickman-film.json'
            threading.Thread(target=server.serve_forever, daemon=True).start()
            try:
                for phase in ('save', 'open'):
                    profile = root / phase
                    server.downloads = root / (phase+'-downloads')
                    server.downloads.mkdir()
                    default = profile / 'Default'
                    default.mkdir(parents=True)
                    prefs = {'download': {'default_directory': str(server.downloads), 'prompt_for_download': False},
                             'profile': {'default_content_setting_values': {'automatic_downloads': 1}}}
                    (default / 'Preferences').write_text(json.dumps(prefs), encoding='utf8')
                    server.phase = phase
                    server.done = threading.Event()
                    args = [str(EDGE), '--headless', '--disable-gpu', '--no-first-run', '--window-size=1440,900',
                            '--autoplay-policy=no-user-gesture-required', '--user-data-dir='+str(profile),
                            f'http://127.0.0.1:{server.server_port}/benchmark']
                    with subprocess.Popen(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) as browser:
                        try:
                            if not server.done.wait(240):
                                raise SystemExit('Film test timed out in the '+phase+' profile')
                            print(json.dumps(server.result), flush=True)
                            if not server.result['ok']:
                                raise SystemExit(1)
                        finally:
                            browser.terminate()
            finally:
                server.shutdown()
