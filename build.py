"""Buduje grę.

  python3 build.py          -> index.html + slowa.txt (pojedyncza strona do podglądu, czcionki z Google Fonts)
  python3 build.py --web    -> dist/ (PWA na GitHub Pages: manifest, service worker, ikony, czcionki offline, slowa.bin)
"""
import base64, datetime, hashlib, json, pathlib, shutil, subprocess, sys

d = pathlib.Path(__file__).parent
page = (d / 'page.html').read_text(encoding='utf-8')
core = (d / 'core.js').read_text(encoding='utf-8')
fx = (d / 'fx.js').read_text(encoding='utf-8')
html = page.replace('/*CORE*/', core).replace('/*FX*/', fx)

def cut(s, a, b, new):
    i, j = s.index(a), s.index(b) + len(b)
    return s[:i] + new + s[j:]

if '--web' in sys.argv:
    out = d / 'dist'
    shutil.rmtree(out, ignore_errors=True); out.mkdir()
    shutil.copytree(d / 'web' / 'icons', out / 'icons')
    shutil.copytree(d / 'web' / 'fonts', out / 'fonts')
    shutil.copy(d / 'slowa.bin', out / 'slowa.bin')
    shutil.copy(d / 'web' / 'manifest.webmanifest', out / 'manifest.webmanifest')
    html = cut(html, '<!--FONTS-->', '<!--/FONTS-->', '<link rel="stylesheet" href="fonts/fonts.css">')
    sha = subprocess.run(['git', 'rev-parse', '--short', 'HEAD'], cwd=d, capture_output=True, text=True).stdout.strip()
    ver = ' · '.join(filter(None, [datetime.date.today().isoformat(), sha]))
    html = html.replace('<!--PWA-->', '\n'.join([
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
        '<meta name="theme-color" content="#16131d">',
        '<meta name="description" content="Roguelike z polskimi słowami: układaj wyrazy z liter, pokonuj wrogów, zbieraj talizmany.">',
        '<link rel="manifest" href="manifest.webmanifest">',
        '<link rel="icon" type="image/png" href="icons/favicon-64.png">',
        '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">',
        '<meta name="apple-mobile-web-app-capable" content="yes">',
        '<meta name="mobile-web-app-capable" content="yes">',
        '<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}html,body{margin:0;font-family:system-ui,sans-serif;font-size:14px}[hidden]{display:none!important}</style>',
        f"<script>window.LM_VER='{ver}';</script>",
        "<script>window.LM_DICT='slowa.bin';if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js'));</script>",
    ]))
    html = '<!doctype html>\n<html lang="pl">\n<head>\n<meta charset="utf-8">\n' + html.replace('<div id="app">', '</head>\n<body>\n<div id="app">', 1) + '\n</body>\n</html>\n'
    (out / 'index.html').write_text(html, encoding='utf-8')
    files = ['./', 'index.html'] + sorted(str(p.relative_to(out)) for p in out.rglob('*') if p.is_file() and p.name not in ('index.html', 'OFL.txt'))
    # Wersja pamięci offline zależy od treści gry, a nie od daty i commita (LM_VER): wdrożenie samej dokumentacji nie budzi aktualizacji.
    label = f"window.LM_VER='{ver}'".encode()
    data = {f: (out / ('index.html' if f == './' else f)).read_bytes() for f in files}
    ver = hashlib.sha1(b''.join(data[f].replace(label, b'') for f in files[1:])).hexdigest()[:10]
    files = [f'{f}?v={ver if f in ("./", "index.html") else hashlib.sha1(data[f]).hexdigest()[:10]}' for f in files]
    sw = (d / 'web' / 'sw.js').read_text(encoding='utf-8').replace('__VERSION__', ver).replace('__FILES__', json.dumps(files))
    (out / 'sw.js').write_text(sw, encoding='utf-8')
    shutil.copy(d / 'web' / 'fonts' / 'OFL.txt', out / 'fonts' / 'OFL.txt')
    print('dist/', len(files), 'plików w pamięci offline, wersja', ver)
else:
    html = html.replace('<!--FONTS-->', '').replace('<!--/FONTS-->', '').replace('<!--PWA-->', '')
    (d / 'index.html').write_text('<meta charset="utf-8">\n' + html, encoding='utf-8')
    (d / 'slowa.txt').write_text(base64.b64encode((d / 'slowa.bin').read_bytes()).decode('ascii'), encoding='ascii')
    print('index.html + slowa.txt')
