"""Build an offline, opt-in T3 Code frontend. Never write to the app or its profile."""
import argparse
import hashlib
import json
import os
import plistlib
import shutil
import struct
import subprocess
import tempfile
from pathlib import Path

from sidebar.patch import patch, patch_timeline

ROOT = Path(__file__).resolve().parent
UI = ROOT / 'sidebar'
VERSION = '0.1.17'
ENTRY = Path('assets/main-B7818G9c.js')
TIMELINE = Path('assets/ReadOnlyThreadTimeline-BCtL8Kp0.js')
TIMELINE_HASH = 'b77988dfcc9faba5bc286ca91d4725841e61bc66e4659e45c0906ebd6d0acd30'
EXPECTED = 'd4d47eaa38344f01371e371266cdda4de4ddefdb2318edd819f6d95f714582e8'


def extract(app, dest):
    resources = app / 'Contents/Resources'
    with (resources / 'app.asar').open('rb') as stream:
        _, offset, _, length = struct.unpack('<4I', stream.read(16))
        if not 0 < length <= offset <= 128 * 1024**2:
            raise ValueError('Invalid ASAR header')
        tree = json.loads(stream.read(length))
        client = Path('apps/server/dist/client')
        for part in client.parts:
            tree = tree['files'][part]

        def walk(node, folder):
            folder.mkdir()
            for name, item in node['files'].items():
                if name in ('', '.', '..') or '/' in name or 'link' in item:
                    raise ValueError('Unsupported ASAR path')
                path = folder / name
                if 'files' in item:
                    walk(item, path)
                    continue
                if item.get('unpacked'):
                    src = resources / 'app.asar.unpacked' / client / path.relative_to(dest)
                    data = src.read_bytes()
                else:
                    stream.seek(8 + offset + int(item['offset']))
                    data = stream.read(item['size'])
                expected = item.get('integrity', {}).get('hash')
                if len(data) != item['size'] or (expected and hashlib.sha256(data).hexdigest() != expected):
                    raise ValueError('Invalid asset: ' + name)
                with path.open('xb') as output:
                    output.write(data)

        walk(tree, dest)


def build_theme(palette=None):
    theme = json.loads((UI / 'theme/palette.json').read_text())
    if palette:
        source = json.loads(palette.read_text())
        for key in ('canvas', 'accent', 'colors', 'variants'):
            theme[key] = source[key]
    theme['css'] = '\n'.join((UI / 'theme' / name).read_text()
                             for name in ('clawd.css', 'surfaces.css', 'sidebar.css'))
    return json.dumps(theme, ensure_ascii=False, indent=2) + '\n'


def version_modules(frontend):
    # Electron caches the stock asset names across frontend rebuilds. Route
    # static and lazy imports to the exact bytes of each modified module.
    index = frontend / 'index.html'
    html = index.read_text()
    if html.count('<head>') != 1 or 'type="importmap"' in html:
        raise ValueError('Unexpected frontend module layout')
    imports = {}
    for path in (ENTRY, TIMELINE):
        digest = hashlib.sha256((frontend / path).read_bytes()).hexdigest()
        url = '/' + path.as_posix()
        imports[url] = url + '?shelf=' + digest[:12]
    mapping = '<script type="importmap">' + json.dumps({'imports': imports}) + '</script>'
    index.write_text(html.replace('<head>', '<head>\n    ' + mapping))


def test(node, stock, patched, timeline):
    env = dict(os.environ, ELECTRON_RUN_AS_NODE='1', STOCK_ENTRY=str(stock),
               PATCHED_ENTRY=str(patched), PATCHED_TIMELINE=str(timeline))
    def run(*args, **kwargs):
        subprocess.run([node, *args], cwd=UI, env=env, check=True, **kwargs)
    run('--input-type=module', '--check', input=patched.read_bytes())
    run('--input-type=module', '--check', input=timeline.read_bytes())
    for script in sorted((UI / 'tests').glob('test*.cjs')):
        run(script)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--app', type=Path, default=Path('/Applications/T3 Code.app'))
    parser.add_argument('--check', action='store_true', help='Build and test without installing')
    parser.add_argument('--output', type=Path, default=ROOT / 'dist', help='New directory only')
    parser.add_argument('--palette', type=Path, help='Use colors from a local dual-mode theme JSON')
    args = parser.parse_args()
    out = args.output.expanduser().absolute()
    app = args.app.expanduser().resolve()
    if not args.check:
        if out.exists() or out.is_symlink():
            parser.error('Output exists. Choose a new directory with --output.')
        if app in out.resolve().parents:
            parser.error('Choose an output outside the application.')
    info = plistlib.loads((app / 'Contents/Info.plist').read_bytes())
    if info['CFBundleShortVersionString'] != VERSION:
        parser.error('Only the verified T3 Code ' + VERSION + ' build is supported.')
    node = app / 'Contents/MacOS' / info['CFBundleExecutable']
    if not args.check:
        out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=None if args.check else out.parent) as tmp:
        work = Path(tmp)
        result = work / 'result'
        result.mkdir()
        frontend = result / 'frontend'
        extract(app, frontend)
        entry = frontend / ENTRY
        if not entry.is_file() or hashlib.sha256(entry.read_bytes()).hexdigest() != EXPECTED:
            parser.error('Unrecognized web bundle. No patch applied.')
        stock = work / 'stock.js'
        shutil.copyfile(entry, stock)
        entry.write_text(patch(stock.read_text(), (UI / 'shelf.js').read_text()))
        timeline = frontend / TIMELINE
        if hashlib.sha256(timeline.read_bytes()).hexdigest() != TIMELINE_HASH:
            parser.error('Unrecognized timeline bundle. No patch applied.')
        timeline.write_text(patch_timeline(timeline.read_text()))
        version_modules(frontend)
        (result / 'task-shelf.json').write_text(build_theme(args.palette))
        test(node, stock, entry, timeline)
        if not args.check:
            result.rename(out)
            print('Frontend folder:', out / 'frontend')
            print('Import theme:', out / 'task-shelf.json')


if __name__ == '__main__':
    try:
        main()
    except (ValueError, KeyError, OSError, struct.error, subprocess.CalledProcessError) as exc:
        raise SystemExit('Build stopped: ' + str(exc)) from exc
