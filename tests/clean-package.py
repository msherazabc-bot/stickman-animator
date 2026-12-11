"""Rehearse the Pages package locally with fresh Edge profiles and a virtual microphone."""
import base64
import argparse
import functools
import http.server
import io
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import threading
import wave

ROOT = Path(__file__).resolve().parents[1]


def package(site):
    files = subprocess.check_output(['git', 'ls-files', '-coz', '--exclude-standard'], cwd=ROOT)
    count = 0
    for raw in files.decode().split('\0'):
        if not raw:
            continue
        rel = Path(raw)
        if rel.parts[0] in ('tests', 'AGENTS.md', '.gitignore', '.github') or not (ROOT / rel).is_file():
            continue
        dest = site / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / rel, dest)
        count += 1
    print(f'Packaged {count} files. Only release files are served.', flush=True)


def microphone(site, path):
    # Loop a known spoken question followed by silence so the recognizer can end a phrase.
    js = (site / 'interview-voices.js').read_text(encoding='utf8')
    line = json.JSONDecoder().raw_decode(js.split('const interviewVoices=', 1)[1])[0][0]
    with wave.open(io.BytesIO(base64.b64decode(line['data'].split(',')[1]))) as src:
        with wave.open(str(path), 'wb') as out:
            out.setparams(src.getparams())
            out.writeframes(src.readframes(src.getnframes()))
            out.writeframes(bytes(src.getframerate()*src.getsampwidth()*src.getnchannels()*2))


class Site(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        if args and len(args) > 1 and str(args[1]).startswith(('4','5')):
            super().log_message(fmt, *args)


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 96


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--live', action='store_true', help='Test the deployed GitHub Pages site in fresh profiles.')
    parser.add_argument('check', nargs='?', choices=['desktop','dictation','mobile','forest'])
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix='animator-package-', ignore_cleanup_errors=True) as temp:
        work = Path(temp)
        edge = Path(os.environ['ProgramFiles(x86)']) / 'Microsoft/Edge/Application/msedge.exe'
        def verify(url):
            return subprocess.call(['node', str(ROOT/'tests/clean-package.mjs'), str(work), str(edge),
                                    url, *([args.check] if args.check else [])], cwd=ROOT)
        if args.live:
            microphone(ROOT, work / 'question.wav')
            sys.exit(verify('https://msherazabc-bot.github.io/stickman-animator/'))
        public = work / 'www'
        site = public / 'stickman-animator'
        package(site)
        microphone(site, work / 'question.wav')
        with Server(('127.0.0.1', 0), functools.partial(Site, directory=str(public))) as server:
            threading.Thread(target=server.serve_forever, daemon=True).start()
            # A localhost subdomain is a secure origin and takes the same voice-download path as Pages.
            url = f'http://release.localhost:{server.server_port}/stickman-animator/'
            try:
                sys.exit(verify(url))
            finally:
                server.shutdown()
