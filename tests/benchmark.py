"""Run the editor benchmark in a fresh headless Edge profile (Windows, Python 3)."""
import functools
import hashlib
import io
import base64
import http.server
import json
import os
import shutil
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
import wave
import zipfile

ROOT = Path(__file__).resolve().parents[1]
REVIEW_FILES = {'bus.json': 'Right on Time - Yep edit.json', 'phone.json': 'The Call - Caller hello.json',
                'stickman-9x16.webm': 'stickman-9x16.webm'}
EDGE = Path(os.environ['ProgramFiles(x86)']) / 'Microsoft/Edge/Application/msedge.exe'

class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.server.review and self.path.startswith('/review-file/'):
            name = self.path.split('/')[-1]
            if name not in REVIEW_FILES:
                return self.send_error(404)
            file = self.server.downloads / REVIEW_FILES[name]
            if not file.exists():
                return self.send_error(404)
            data = file.read_bytes()
            self.send_response(200)
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        if self.path != '/benchmark':
            return super().do_GET()
        html = (ROOT / 'index.html').read_text(encoding='utf8')
        if self.server.script == 'capture.js' and '--pose-photo' in sys.argv:
            photo = Path(sys.argv[sys.argv.index('--pose-photo') + 1]).read_bytes()
            uri = 'data:image/jpeg;base64,' + base64.b64encode(photo).decode()
            html = html.replace('</body>', f'<img hidden id="posePhoto" src="{uri}"></body>')
        if '--story-mp4' in sys.argv:
            html = html.replace('<body>', '<body data-mp4="true">')
        if '--story-stills' in sys.argv:
            html = html.replace('<body>', '<body data-stills="true">')
        if '--check-print-styles' in sys.argv:
            html = html.replace('<body>', '<body data-print-styles="true">')
        if '--check-bus-idea' in sys.argv:
            html = html.replace('<body>', '<body data-bus-idea="true">')
        if '--check-add-shot' in sys.argv:
            html = html.replace('<body>', '<body data-car-cutaway="true" data-timeline-shot="true">')
        elif '--check-car-cutaway' in sys.argv:
            html = html.replace('<body>', '<body data-car-cutaway="true">')
        if self.server.script == 'release.js':
            guard = """<script>window.releaseErrors=[];window.addEventListener('error',e=>window.releaseErrors.push(e.message))</script>"""
            html = html.replace('<head>', '<head>'+guard)
        if self.server.script != 'release.js':
            html = html.replace('</body>', '<script>document.getElementById("welcome").close()</script></body>')
        html = html.replace('</body>', f'<script src="tests/{self.server.script}"></script></body>')
        self.send_response(200)
        self.end_headers()
        self.wfile.write(html.encode())

    def do_POST(self):
        if self.path == '/inspect-package' and self.server.script == 'stage-tools.js':
            try:
                payload = self.rfile.read(int(self.headers['Content-Length']))
                with zipfile.ZipFile(io.BytesIO(payload)) as archive:
                    assert archive.testzip() is None
                    frames = [n for n in archive.namelist() if n.endswith('.png')]
                    assert frames == [f'frames/frame-{i:0{len(str(len(frames)))}d}.png'
                                      for i in range(1, len(frames) + 1)]
                    with wave.open(io.BytesIO(archive.read('mix.wav'))) as wav:
                        assert (wav.getnchannels(), wav.getsampwidth(), wav.getframerate()) == (2, 2, 48000)
                        samples = wav.readframes(wav.getnframes())
                    report = dict(count=len(frames), samples=len(samples) // 4,
                                  pickup=hashlib.sha256(archive.read(frames[24])).hexdigest(),
                                  pcm=hashlib.sha256(samples).hexdigest())
            except Exception as exc:
                report = dict(error=repr(exc))
            self.send_response(200)
            self.end_headers()
            self.wfile.write(json.dumps(report).encode())
            return
        if self.path != '/report':
            return self.send_error(404)
        self.server.result = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        self.send_response(200)
        self.end_headers()
        self.server.done.set()

    def log_message(self, *args):
        pass

# Chromium can request the local script files in a burst on a cold profile.
class EditorServer(http.server.ThreadingHTTPServer):
    request_queue_size = 64

if __name__ == '__main__':
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
        with EditorServer(('127.0.0.1', 0), functools.partial(Handler,directory=str(ROOT))) as server:
            server.review = '--check-export' in sys.argv
            if server.review:
                server.script = 'export-review.js'
                server.downloads = Path(profile) / 'downloads'
                server.downloads.mkdir()
                default = Path(profile) / 'Default'
                default.mkdir()
                prefs = {'download': {'default_directory': str(server.downloads), 'prompt_for_download': False},
                         'profile': {'default_content_setting_values': {'automatic_downloads': 1}}}
                (default / 'Preferences').write_text(json.dumps(prefs), encoding='utf8')
            elif any(arg in sys.argv for arg in ('--check-story','--story-stills','--story-mp4')):
                server.script = 'story.js'
            elif '--check-backgrounds' in sys.argv:
                server.script = 'backgrounds.js'
            elif '--check-scene-styles' in sys.argv or '--check-print-styles' in sys.argv:
                server.script = 'scene-styles.js'
            elif '--check-idea' in sys.argv:
                server.script = 'script-idea.js'
            elif '--check-reaction-beat' in sys.argv:
                server.script = 'reaction-beat.js'
            elif '--check-bikes' in sys.argv:
                server.script = 'bikes.js'
            elif '--check-podcast-voices' in sys.argv:
                server.script = 'podcast-voices.js'
            elif '--check-podcast' in sys.argv:
                server.script = 'podcast.js'
            elif '--check-classroom' in sys.argv:
                server.script = 'classroom.js'
            elif '--check-evening' in sys.argv:
                server.script = 'evening.js'
            elif '--check-forest' in sys.argv:
                server.script = 'forest.js'
            elif any(arg in sys.argv for arg in ('--check-bus-cutaway','--check-bus-idea','--check-car-cutaway','--check-add-shot')):
                server.script = 'bus-cutaway.js'
            elif '--check-dictation' in sys.argv:
                server.script = 'dictation.js'
            elif '--check-recorded-script' in sys.argv:
                server.script = 'recorded-script.js'
            elif '--check-script-voices' in sys.argv:
                server.script = 'script-voices.js'
            elif '--check-script' in sys.argv:
                server.script = 'script-plan.js'
            elif '--check-wardrobe' in sys.argv:
                server.script = 'wardrobe.js'
            elif '--check-costumes' in sys.argv:
                server.script = 'costumes.js'
            elif '--check-acting' in sys.argv:
                server.script = 'acting.js'
            elif '--check-laughs' in sys.argv:
                server.script = 'laughs.js'
            elif '--check-languages' in sys.argv:
                server.script = 'languages.js'
            elif '--check-speech' in sys.argv:
                server.script = 'speech.js'
            elif '--check-faces' in sys.argv:
                server.script = 'faces.js'
            elif '--check-release' in sys.argv:
                server.script = 'release.js'
            elif '--check-workspace' in sys.argv:
                server.script = 'workspace.js'
            elif '--check-layout' in sys.argv:
                server.script = 'layout.js'
            elif '--check-workflows' in sys.argv:
                server.script = 'dialogue-actions.js'
            elif '--check-storytelling' in sys.argv:
                server.script = 'storytelling.js'
            elif '--check-interview' in sys.argv:
                server.script = 'interview.js'
            elif '--check-planner' in sys.argv:
                server.script = 'planner.js'
            elif '--check-studio8' in sys.argv:
                server.script = 'studio8.js'
            elif '--check-film-director' in sys.argv:
                server.script = 'film-director.js'
            elif '--check-phase9' in sys.argv:
                server.script = 'phase9.js'
            elif '--check-director' in sys.argv:
                server.script = 'director.js'
            elif '--check-custom-export' in sys.argv:
                server.script = 'custom-export.js'
            elif '--check-audio-studio' in sys.argv:
                server.script = 'audio-studio.js'
            elif '--check-hd' in sys.argv:
                server.script = 'hd.js'
            elif '--check-text-motion' in sys.argv:
                server.script = 'text-motion.js'
            elif '--check-capture' in sys.argv:
                server.script = 'capture.js'
            elif '--check-auto-keys' in sys.argv:
                server.script = 'auto-keys.js'
            elif '--check-smooth' in sys.argv:
                server.script = 'smooth.js'
            elif '--check-smart-camera' in sys.argv:
                server.script = 'smart-camera.js'
            elif '--check-cameras' in sys.argv:
                server.script = 'camera-presets.js'
            elif '--check-stage' in sys.argv:
                server.script = 'stage-tools.js'
            elif '--check-interactions' in sys.argv:
                server.script = 'interactions.js'
            elif '--check-public' in sys.argv:
                server.script = 'public-library.js'
            elif '--check-direction' in sys.argv:
                server.script = 'direction.js'
            elif '--check-bench' in sys.argv:
                server.script = 'bench.js'
            elif '--check-seating' in sys.argv:
                server.script = 'seating.js'
            elif '--check-furniture' in sys.argv:
                server.script = 'furniture.js'
            elif '--check-smart-props' in sys.argv:
                server.script = 'smart-props.js'
            elif '--check-pickup' in sys.argv:
                server.script = 'pickup.js'
            elif '--check-grip' in sys.argv:
                server.script = 'prop-grip.js'
            elif '--check-templates' in sys.argv:
                server.script = 'templates.js'
            elif '--check-sequence' in sys.argv:
                server.script = 'sequence.js'
            elif '--check-timing' in sys.argv:
                server.script = 'pose-timing.js'
            elif '--check-actions' in sys.argv:
                server.script = 'repeat-actions.js'
            elif '--check-playback' in sys.argv:
                server.script = 'playback.js'
            elif '--check-cache' in sys.argv:
                server.script = 'thumbnail-cache.js'
            else:
                server.script = 'benchmark.js'
            server.done = threading.Event()
            threading.Thread(target=server.serve_forever, daemon=True).start()
            args = [str(EDGE), '--headless', '--disable-gpu', '--no-first-run', '--window-size=1440,900',
                    '--autoplay-policy=no-user-gesture-required', '--user-data-dir='+profile,
                    f'http://127.0.0.1:{server.server_port}/benchmark']
            if '--chrome' in sys.argv:
                args[0] = str(Path(os.environ['ProgramFiles(x86)'])/'Google/Chrome/Application/chrome.exe')
            if '--firefox' in sys.argv:
                firefox = Path(os.environ['ProgramFiles(x86)'])/'Mozilla Firefox/firefox.exe'
                Path(profile, 'user.js').write_text('user_pref("media.autoplay.default", 0);')
                args = [str(firefox), '-no-remote', '-headless', '-profile', profile, args[-1]]
            with subprocess.Popen(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) as browser:
                try:
                    timeout = 420 if server.review or server.script in ('story.js','release.js','audio-studio.js','podcast-voices.js','interactions.js') else 150
                    if not server.done.wait(900 if server.script == 'languages.js' else timeout):
                        sys.exit('Browser benchmark timed out')
                    movie = server.result.pop('movie', None)
                    scene = server.result.pop('editableScene', None)
                    if scene and '--inspect-scene' in sys.argv:
                        Path(sys.argv[sys.argv.index('--inspect-scene') + 1]).write_text(scene, encoding='utf8')
                    if movie and '--inspect-movie' in sys.argv:
                        Path(sys.argv[sys.argv.index('--inspect-movie') + 1]).write_bytes(base64.b64decode(movie))
                    inspection = server.result.pop('inspection', None)
                    if inspection and '--inspect-frames' in sys.argv:
                        Path(sys.argv[sys.argv.index('--inspect-frames') + 1]).write_bytes(base64.b64decode(inspection))
                    print(json.dumps(server.result))
                    if server.review and server.result['ok'] and '--review-dir' in sys.argv:
                        out = Path(sys.argv[sys.argv.index('--review-dir') + 1])
                        out.mkdir(parents=True, exist_ok=True)
                        for src, dest in [('bus.json','Right on Time - Yep edit.json'),
                                          ('phone.json','The Call - Caller hello.json'),
                                          ('stickman-9x16.webm','The Call - Caller hello.webm')]:
                            shutil.copyfile(server.downloads / REVIEW_FILES[src], out / dest)
                    sys.exit(0 if server.result['ok'] else 1)
                finally:
                    browser.terminate()
                    server.shutdown()
