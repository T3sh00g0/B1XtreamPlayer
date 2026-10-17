"""Build the LG webOS TV app (app.ipk) from public/.
Needs the webOS CLI:  npm install -g @webos-tools/cli
Usage:  python tools/build_ipk.py            -> app.ipk in the repository root
     python tools/build_ipk.py --check     -> validate appinfo.json and files, package nothing
     python tools/build_ipk.py --stage     -> only refresh build/webos/ (what the Simulator loads)
The same public/ files feed the Samsung .wgt and the Android .apk; webOS needs its own manifest
(appinfo.json instead of config.xml) and its own icon sizes (80x80 + 130x130; ours is 117x117).
appinfo.json is written from package.json here, so there is a single version number to bump.
build/webos/ is the staging folder and stays on disk:  ares-launch -s 26 build/webos
"""
import io, json, os, re, shutil, subprocess, sys, tempfile

try:
    from PIL import Image
except ImportError:
    sys.exit('Pillow is needed to write the webOS icon sizes:  python -m pip install pillow')

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
pub, stage = os.path.join(root, 'public'), os.path.join(root, 'build', 'webos')
# config.xml is the Samsung manifest; the others are website-only pages the TV app does not need
WEB_ONLY = {'robots.txt', 'sitemap.xml', 'llms.txt', 'og.png', 'link.html', 'about.html', 'add.html', 'config.xml', 'appinfo.json'}

ver = json.load(open(os.path.join(root, 'package.json')))['version']          # e.g. 1.7.0-beta.4
# LG only accepts three dot-separated integers in appinfo.json, so a beta has to become one of them.
# A beta sorts before the release it leads to, the way 1.6.x sorts before 1.7.0:  1.7.0-beta.4 -> 1.6.4.
m = re.match(r'^(\d+)\.(\d+)\.(\d+)(?:-beta\.(\d+))?$', ver)
if not m: sys.exit('package.json version must look like 1.7.0 or 1.7.0-beta.1, got ' + ver)
major, minor, patch, beta = int(m.group(1)), int(m.group(2)), int(m.group(3)), int(m.group(4) or 0)
if beta and minor: wver = '%d.%d.%d' % (major, minor - 1, beta)
elif beta: wver = '%d.%d.%d' % (major, minor, patch + beta)
else: wver = ver

app = {
    'id': 'com.advaithavinash.aniultimatium',      # reverse DNS, unique forever once published
    'title': 'Aniultimatium',
    'main': 'index.html',
    'icon': 'icon-80.png',
    'largeIcon': 'icon-130.png',
    'type': 'web',                                 # a plain web app: no Enact, no JS service
    'vendor': 'AdvaithAvinash',
    'version': wver,
    'appDescription': 'Free IPTV player (M3U and Xtream) and anime app',
    'resolution': '1920x1080',                     # webOS does not support UHD resolution for web apps
    'iconColor': '#000000',
    # ACG = the Luna Bus APIs this app may call. Empty for now because we call none; the Magic Remote
    # service (media and colour keys) will need its ACG here, or webOS TV 24+ rejects the call.
    'requiredACG': [],
    # webOS handles the remote's Back button itself, through the DOM history stack. Our app is a single page
    # that never calls pushState, so the stack is always empty and the platform reads every Back press as
    # "back at the entry page" and asks whether to exit. Disabling that hands us the press instead: keyCode 461,
    # which public/main.js already treats as Back, so goBack() runs and the app navigates normally.
    # https://webostv.developer.lge.com/develop/guides/back-button
    'disableBackHistoryAPI': True,
}
if len(app['appDescription']) > 60:
    sys.exit('appinfo.json appDescription must be 60 characters or fewer')

if os.path.isdir(stage): shutil.rmtree(stage)
os.makedirs(stage)
n = 0
for f in sorted(os.listdir(pub)):
    if f in WEB_ONLY or f.startswith('_t.') or not os.path.isfile(os.path.join(pub, f)): continue
    shutil.copy2(os.path.join(pub, f), os.path.join(stage, f)); n += 1
src = Image.open(os.path.join(pub, 'icon.png'))
for size in (80, 130):
    src.resize((size, size), Image.LANCZOS).save(os.path.join(stage, 'icon-%d.png' % size))
with open(os.path.join(stage, 'appinfo.json'), 'w', encoding='utf-8') as fh:
    json.dump(app, fh, indent=2)
# --probe injects the capability reporter into the STAGED copy only. The Simulator launches an app by its
# entry point, so there is no way to pass ?probe=1 to it the way a browser can. It sets a global rather than
# touching location.search: assigning to location.search navigates, which on file: reloads the page in a loop
# and leaves the app as a flickering shell with no JavaScript ever running.
# LG's platform bridge also goes in here, as a blocking tag before i18n.js, so window.webOS exists by the time
# the app decides which platform it is on.
p = os.path.join(stage, 'index.html')
html = io.open(p, encoding='utf-8').read()
inject = '<script src="webostv.js"></script>\n'
if '--probe' in sys.argv:
    inject = '<script>window.__PROBE__=1;</script>\n' + inject
    print('probe injected into build/webos/index.html')
html = html.replace('<script src="i18n.js"></script>', inject + '<script src="i18n.js"></script>', 1)
io.open(p, 'w', encoding='utf-8').write(html)
print('staged %d files + appinfo.json (version %s, from %s) in %s' % (n, wver, ver, os.path.relpath(stage, root)))

if '--stage' in sys.argv:
    sys.exit(0)


def ares(name):
    """npm installs ares-* as .cmd shims on Windows, which CreateProcess cannot run: call the JS with node."""
    exe = shutil.which(name)
    if exe and os.path.splitext(exe)[1].lower() in ('.cmd', '.bat'):
        script = os.path.join(os.path.dirname(exe), 'node_modules', '@webos-tools', 'cli', 'bin', name + '.js')
        if os.path.exists(script): return ['node', script]
    return [name]


try:
    # -c validates appinfo.json and the folder without building; the Simulator path needs no package
    cmd = ares('ares-package') + (['-c', stage] if '--check' in sys.argv else ['-o', root, stage])
    subprocess.check_call(cmd)
except FileNotFoundError:
    sys.exit('ares-package not found:  npm install -g @webos-tools/cli')