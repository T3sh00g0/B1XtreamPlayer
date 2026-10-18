"""Apply tools/i18n_strings.json: write the translations into public/i18n.js and replace the English literals
in the app with T('key'), so a string is translated in one place instead of at every call site.

    python tools/i18n_sync.py            -> merge the dictionary, then rewrite the call sites
    python tools/i18n_sync.py --check    -> report only: what is untranslated, missing or stale

The JSON maps the English text to [Portuguese, Spanish]; the dictionary key is derived from the English, so a
new string only has to be written once and can never drift between a key and its text.
"""
import hashlib, json, os, re, sys

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')
except AttributeError: pass

STRINGS = json.load(open(os.path.join(root, 'tools/i18n_strings.json'), encoding='utf-8'))
APP = ['public/main.js', 'public/live.js', 'public/iptv.js']
CHECK = '--check' in sys.argv

def slug(text):
    """A dictionary key derived from the English, so key and text cannot disagree.

    Long sentences slug into unreadable keys, so a JSON key may start with '@' to name the entry itself: the
    value is then [english, portuguese, spanish] instead of [portuguese, spanish]. Used by the welcome box,
    whose strings are whole sentences but need short stable ids like n.title."""
    if text.startswith('@'): return text[1:]
    s = text.lower()
    s = re.sub(r"['‘’]", '', s)                       # Add-on's / player’s -> addons
    s = re.sub(r'[^a-z0-9]+', '.', s).strip('.')
    return re.sub(r'\.{2,}', '.', s)[:70]

def js_str(s):
    return "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"

by_slug = {}
for en in STRINGS: by_slug.setdefault(slug(en), []).append(en)
# "Subtitle position" and "Subtitle position: " slug to the same key: break the tie with a hash of the text
# so the key stays derived from the English and the choice comes out the same on every run.
# PAIRS is the single answer to "which key does this JSON entry become", used for both the merge and the values,
# because resolving it twice gave the merge hashed keys and the values un-hashed ones.
PAIRS = []                                             # [(dictionary key, JSON entry name)]
for sl, ens in by_slug.items():
    if len(ens) == 1: PAIRS.append((sl, ens[0]))
    else:
        for en in ens: PAIRS.append((sl + '.' + hashlib.sha1(en.encode('utf-8')).hexdigest()[:4], en))
keys = dict(PAIRS)

# values[lang][key] -> text, resolved once so the merge loop stays readable
values = {'en': {}, 'pt': {}, 'es': {}}
for k, name in PAIRS:
    src = STRINGS[name]
    if name.startswith('@'): values['en'][k], values['pt'][k], values['es'][k] = src[0], src[1], src[2]
    else: values['en'][k], values['pt'][k], values['es'][k] = name, src[0], src[1]

# ---- 1. rebuild the dictionary in public/i18n.js ----------------------------------------------
# The block is REGENERATED from the JSON rather than edited in place. Diffing it meant parsing entry by
# entry, and the dictionary puts several entries on one line ('set.lang': ..., 'set.engine': ...), which a
# line-anchored match silently skipped. Regenerating makes the JSON the single source of truth: a key that
# leaves the JSON leaves the dictionary, and a stale entry cannot survive.
# tools/i18n_seed.py moved the hand-written half of the dictionary into the JSON, so nothing is lost here.
ip = os.path.join(root, 'public/i18n.js')
i18n = open(ip, encoding='utf-8').read()
missing = 0

# ABORT: a regeracao apagaria chave que existe hoje. Este bloco REGENERA o dicionario a partir do JSON, e o
# JSON e' a autoridade parcial: medir em 18/10/2026 mostrou 100 chaves por idioma (todas de login e session)
# que o JSON nao produzia, entao rodar este script deixava a tela de login crua — duas vezes no mesmo dia,
# sem erro nenhum. Uma ferramenta que apaga sem avisar e' pior do que nenhuma: agora ela fala.
_existem = set()
for _var in ('EN', 'PT', 'ES'):
    _h = 'var %s = {' % _var
    _s = i18n.index(_h) + len(_h)
    _e = i18n.index('\n  };', _s)
    _existem |= set(re.findall(r"'([A-Za-z0-9_.\-]+)'\s*:", i18n[_s:_e]))
_sumiriam = sorted(_existem - set(keys))
if _sumiriam:
    print('ABORT: a regeracao apagaria %d chaves que existem hoje em public/i18n.js:' % len(_sumiriam))
    for _k in _sumiriam[:40]:
        print('  %s' % _k)
    if len(_sumiriam) > 40:
        print('  ... e mais %d' % (len(_sumiriam) - 40))
    print()
    print("Cada uma precisa entrar em tools/i18n_strings.json no formato '@chave': [en, pt, es].")
    print('Nada foi escrito. Para gerar mesmo assim, apague o dicionario de proposito e rode de novo.')
    sys.exit(2)
for var, lang in (('EN', 'en'), ('PT', 'pt'), ('ES', 'es')):
    head = 'var %s = {' % var
    start = i18n.index(head) + len(head)
    end = i18n.index('\n  };', start)
    lines = []
    for k in sorted(keys):
        v = values[lang][k]
        if not str(v).strip(): missing += 1; continue
        lines.append('    %s: %s,' % (js_str(k), js_str(v)))
    i18n = i18n[:start] + '\n' + '\n'.join(lines) + i18n[end:]
# --check diz "report only" no proprio texto de ajuda. Sem esta guarda ele regravava o dicionario assim mesmo
# (medido em 18/10/2026: a linha nao era condicionada), e um "somente leitura" que reescreve o arquivo principal
# e' pior do que nao existir: a pessoa roda para ver o estado e recebe outra coisa.
if CHECK:
    print('dictionary: %d entries would be written to %s (nothing written: --check)' % (len(keys), 'i18n.js'))
    sys.exit(0)
open(ip, 'w', encoding='utf-8').write(i18n)

# ---- 2. replace the literals in the app -------------------------------------------------------
# a string we can safely swap: no markup and no concatenation artefacts. Apostrophes are fine as long as we look
# for the quoting the source actually used ("Use player's CC" is double-quoted in main.js).
def safe(en):
    return not re.search(r"[<>\\+]", en) and en.strip() != ''

def lits(en):
    """Every quoting the source might have used for this text."""
    out = []
    for q in ("'", '"'):
        v = en.replace('\\', '\\\\').replace(q, '\\' + q)
        out.append(q + v + q)
    return out

done, skipped = [], []
for rel in APP:
    p = os.path.join(root, rel)
    if not os.path.exists(p): continue
    src = open(p, encoding='utf-8').read()
    n = 0
    for k, en in sorted(keys.items(), key=lambda kv: -len(kv[1])):
        if not safe(en): continue
        for lit in lits(en):
            if lit not in src: continue
            n += src.count(lit)
            src = src.replace(lit, "T(%s)" % js_str(k))
    if n and not CHECK: open(p, 'w', encoding='utf-8').write(src)
    if n: done.append('%s: %d' % (rel, n))
    for en in keys.values():
        if not safe(en) and any(l in src for l in lits(en)): skipped.append('%s  %s' % (rel, en[:70]))

print('dictionary: %d entries in %s' % (len(keys), 'i18n.js'))
print('replaced:   %s' % (', '.join(done) or 'nothing (already done?)'))
if missing: print('WARNING: %d empty translations' % missing)
if skipped:
    print('\nnot replaced (markup or quotes inside the string - do these by hand):')
    for s in sorted(set(skipped)): print('  ' + s)
sys.exit(1 if CHECK and (skipped or not done) else 0)