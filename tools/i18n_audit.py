"""List the user-facing strings left to translate, so the dictionary is built from the code and not from memory.
Run:  python tools/i18n_audit.py [main.js live.js iptv.js]     -> prints the literals that are not T('...') yet."""
import re, sys, os

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')          # the audit prints ✕ and accented text
except AttributeError: pass
# a literal is UI text when it is wrapped like one: toast(...), textContent/innerHTML, a label/value/placeholder,
# or any literal sitting next to those in a concatenation (innerHTML = ic(..) + 'Sync now')
UI = re.compile(
    r"""(?:toast\(|textContent\s*=\s*|innerHTML\s*=\s*|label\s*:\s*|value\s*:\s*|placeholder\s*=\s*|title\s*=\s*"""
    r"""|name\s*:\s*'|\[\s*'[^']*'\s*,\s*'|\+\s*)"""
    r"""((?:'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")+)""",
    re.S)
LIT = re.compile(r"'(?:\\.|[^'\\\n])*'|\"(?:\\.|[^\"\\\n])*\"")

skip_files = {'hls.min.js', 'qr.js'}

for rel in sys.argv[1:] or ['public/main.js', 'public/live.js', 'public/iptv.js']:
    p = os.path.join(root, rel)
    if not os.path.exists(p): continue
    src = open(p, encoding='utf-8').read()
    src = re.sub(r'/\*.*?\*/', '', src, flags=re.S)                     # comments out
    seen, out = set(), []
    for m in UI.finditer(src):
        for lit in LIT.findall(m.group(1)):
            v = lit[1:-1]
            if len(v) < 2 or v in seen: continue
            if re.fullmatch(r'[A-Za-z0-9_.\-/:@#%&=?]+', v): continue   # an id, a path, a token, not a sentence
            if v.startswith('http') or '<' in v[:2]: continue
            if re.fullmatch(r'[A-Z][A-Z0-9_]*', v): continue             # a constant
            seen.add(v)
            line = src[:m.start()].count('\n') + 1
            out.append((line, v))
    if not out: continue
    print('\n===== %s : %d strings =====' % (rel, len(out)))
    for line, v in sorted(out, key=lambda x: x[1].lower()):
        print('%5d  %s' % (line, v))