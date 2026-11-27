"""Refresh the offline browser cache and the double-clickable standalone game."""
import base64
import hashlib
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / 'docs'


def data_url(mime, data):
    return f'data:{mime};base64,' + base64.b64encode(data).decode('ascii')


def build():
    files = sorted(p for p in DOCS.rglob('*') if p.is_file() and p.name not in {'.nojekyll', 'sw.js'})
    version = hashlib.sha256()
    for p in files:
        version.update(p.relative_to(DOCS).as_posix().encode())
        version.update(p.read_bytes())
    worker = DOCS / 'sw.js'
    worker.write_text(re.sub(r"const cacheName=prefix\+'[^']+';.*?;\nself.addEventListener",
        "const cacheName=prefix+'" + version.hexdigest()[:12] + "';\nconst assets=" +
        json.dumps(['./'] + ['./' + p.relative_to(DOCS).as_posix() for p in files], indent=2) +
        ";\nself.addEventListener", worker.read_text(), count=1, flags=re.S))

    # Import maps keep the exact shipping modules intact, including their private scopes.
    # Boot module URLs and painted landscapes are resolved in memory, even under file://.
    modules = {p.stem: p.read_text() for p in sorted((DOCS / 'js').glob('*.mjs'))}
    images = {p.relative_to(DOCS).as_posix(): data_url('image/webp', p.read_bytes()) for p in sorted((DOCS / 'assets').glob('*.webp'))}
    modules['chapters'] += '\nfor (const ch of CHAPTERS) ch.bg = globalThis.eggMamaPaintings[ch.bg];\n'
    modules['main'] = modules['main'].split("if('serviceWorker' in navigator")[0]
    imports = {}
    for name, source in modules.items():
        source = re.sub(r"from './([\w-]+)\.mjs'", r"from 'egg/\1'", source)
        imports['egg/' + name] = data_url('text/javascript', source.encode())
    html = (DOCS / 'index.html').read_text()
    html = html.replace('<link rel="manifest" href="./manifest.webmanifest">', '')
    html = html.replace('./icons/icon-192.png', data_url('image/png', (DOCS / 'icons/icon-192.png').read_bytes()))
    css = (DOCS / 'style.css').read_text().replace("url('assets/meadow.webp')", 'none')
    html = html.replace('<link rel="stylesheet" href="./style.css">', '<style>' + css + '</style>')
    boot = '<script>globalThis.eggMamaPaintings=' + json.dumps(images) + ';</script>\n'
    boot += '<script type="importmap">' + json.dumps({'imports': imports}) + '</script>\n'
    boot += '<script type="module">import "egg/main";</script>'
    html = html.replace('<script type="module" src="./js/main.mjs"></script>', boot)
    (ROOT / 'Egg Mama.html').write_text(html)


if __name__ == '__main__':
    build()
