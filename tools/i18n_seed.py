"""One-off migration: move the hand-written half of the dictionary into tools/i18n_strings.json.

The dictionary in public/i18n.js started as two things: entries written by hand, and entries written by
tools/i18n_sync.py from the JSON. Only the second kind is in the JSON, and the prune step in the sync deletes
any key the JSON does not know about - so the hand-written half has to move in before pruning can be safe.

Each migrated key is written as "@key": [english, portuguese, spanish], the explicit-key form, because the
English text is already the value and there is nothing left to derive it from.

Run:  python tools/i18n_seed.py          (safe to run again: it only adds what is missing)
"""
import io, json, os, re, sys

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')
except AttributeError: pass

jp = os.path.join(root, 'tools/i18n_strings.json')
strings = json.load(io.open(jp, encoding='utf-8'))
have = set(re.findall(r'"(@?[a-zA-Z0-9._]+)"\s*:', io.open(jp, encoding='utf-8').read()))

src = io.open(os.path.join(root, 'public/i18n.js'), encoding='utf-8').read()
# entries are found one by one across the whole block, NOT line by line: the dictionary puts several entries
# on one line ("'set.lang': ..., 'set.engine': ..."), and a line-anchored match silently skipped 123 of them
ENTRY = re.compile(r"'([a-zA-Z0-9.]+)':\s*'((?:\\.|[^'\\])*)'")

def block(var):
    start = src.index('var %s = {' % var) + len('var %s = {' % var)
    out = {}
    for m in ENTRY.finditer(src[start:src.index('\n  };', start)]):
        out[m.group(1)] = m.group(2)
    return out

en, pt, es = block('EN'), block('PT'), block('ES')
added, skipped = [], []
for k, v in en.items():
    if k in have or k in strings: continue
    if k not in pt or k not in es: skipped.append(k); continue
    strings['@' + k] = [v, pt[k], es[k]]
    added.append(k)

# keep the file readable: explicit keys first, derived ones after, both alphabetical
ordered = {}
for k in sorted(strings, key=lambda s: (not s.startswith('@'), s)):
    ordered[k] = strings[k]
with io.open(jp, 'w', encoding='utf-8') as fh:
    json.dump(ordered, fh, ensure_ascii=False, indent=2)
    fh.write('\n')

print('migrated %d hand-written keys into the JSON' % len(added))
print('total entries now: %d' % len(ordered))
if skipped: print('SKIPPED (no pt/es pair, likely already handled elsewhere): %s' % ', '.join(skipped))