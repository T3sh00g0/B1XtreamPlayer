"""Rebrand AniUltimatium -> B1XtreamPlayer, visible text only.

Deliberately does NOT touch the identifiers that look like the brand but are not:
  - https://aniultimatium.advaithavinash404.workers.dev   the deployed worker (main.js VERCEL_API_URL, meta, sitemap)
  - github.com/AdvaithAvinash/AniUltimatium               the repository name
  - AniUltimatiumTV                                       the user-agent token the Android shell appends and
                                                           public/main.js matches to know it runs in the TV app
  - com.aniultimatium.tv, aniultimatium.keystore          Android applicationId and signing key: renaming either
                                                           breaks updates for installed apps
Those are a separate migration with their own rollback, not part of a rename.
"""
import os, re, sys

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OLD, NEW = 'AniUltimatium', 'B1XtreamPlayer'
# the brand is spelled two ways in the codebase: AniUltimatium and Aniultimatium
SPELLINGS = ['AniUltimatium', 'Aniultimatium']

# protect the technical identifiers by parking them, then restore them after the swap
GUARDS = {
    'AdvaithAvinash/AniUltimatium': '\x00REPO\x00',
    'AniUltimatiumTV': '\x00UATOKEN\x00',
    'aniultimatium.advaithavinash404.workers.dev': '\x00DOMAIN\x00',
    'aniultimatium.keystore': '\x00KEYSTORE\x00',
    'com.aniultimatium.tv': '\x00APPID\x00',
}
# files where the brand is user-visible
TARGETS = [
    'public/index.html', 'public/about.html', 'public/add.html', 'public/link.html',
    'public/live.js', 'public/robots.txt', 'public/llms.txt', 'public/about.html',
    'public/config.xml', 'android/app/src/main/java/com/aniultimatium/tv/MainActivity.java',
]

# config.xml <name> is the launcher's label (change it); the widget id="..." is an identifier (keep it)
SKIP_LINES = {('public/config.xml', 4)}

total = 0
for rel in TARGETS:
    p = os.path.join(root, rel)
    if not os.path.exists(p): continue
    raw = open(p, encoding='utf-8').read()
    out = []
    for i, line in enumerate(raw.split('\n'), 1):
        if (rel, i) in SKIP_LINES:
            out.append(line); continue
        for k, v in GUARDS.items(): line = line.replace(k, v)
        n = sum(line.count(o) for o in SPELLINGS)
        if n: total += n; print('%s:%d  %s' % (rel, i, line.strip()[:110]))
        for o in SPELLINGS: line = line.replace(o, NEW)
        out.append(line)
    raw = '\n'.join(out)
    for k, v in GUARDS.items(): raw = raw.replace(v, k)
    open(p, 'w', encoding='utf-8').write(raw)
print('\n%s -> %s : %d occurrences' % (OLD, NEW, total))