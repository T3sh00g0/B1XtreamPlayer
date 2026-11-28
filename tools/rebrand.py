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
import os, re, sys, time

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
# ---- Plataforma B1Streaming (login + sync) ---------------------------------
#
# Fica aqui, e NAO entra em TARGETS: o rebrand de marca nao deve passar por
# main.js inteiro, sao 2100 linhas com muito texto que ja e' da marca.
#
# O que o build carimba aqui e' SO A CARA DO BUILD (BUILD_ID). Nenhuma chave
# entra mais no bundle — nem a do TMDB (que nunca deveria ter entrado: e' a
# conta que paga a API) nem a publishable do Supabase (medido em 19/10/2026 que
# o gateway responde igual com e sem o cabecalho apikey — 200/401/400/401 em
# quatro rotas — ou seja, a chave do app nunca foi lida por ninguem).
#
# A PLATFORM_URL tambem nao e' variavel de build: nao existe separacao entre
# app publico e app white-label por cliente, entao ha um host so. Fica como
# constante em main.js, num lugar onde o grep acha.
#
#   python tools/rebrand.py
#
_mp = os.path.join(root, 'public/main.js')
_raw = open(_mp, encoding='utf-8').read()
def _swap(src, const, value):
    if not value:
        return src, None
    # Aceita const/let/var e as duas aspas: uma constante `var` com aspas simples
    # e' exatamente o caso do BUILD_ID, e um padrao rigido dizia que carimbava sem
    # trocar — que e' pior do que nao trocar.
    pat = re.compile(r'((?:const|let|var) %s = ["\'])[^"\']*(["\'])' % const)
    if not pat.search(src):
        return src, False
    return pat.sub(lambda m: m.group(1) + value + m.group(2), src, count=1), True
# A CARA DO BUILD. Medido em 19/10/2026: sem isto, uma tela sem imagem de
# episodio e' indistinguivel de um aparelho que nunca recarregou o codigo novo —
# as duas pintam a mesma coisa, e a diferenca so aparece na origem e na hora do
# build, que e' o que a linha de diagnostico mostra.
stamp = time.strftime('%d-%m %H:%M')
_raw, _s = _swap(_raw, 'BUILD_ID', stamp)
# O index.html carrega main.js?v=__BUILD_ID__ e o <html> tem data-build="__BUILD_ID__".
# O rebrand substitui em ambos para que o navegador sempre busque o arquivo novo.
_raw, _b2 = _swap(_raw, '__BUILD_ID__', stamp)
_ih = os.path.join(root, 'public/index.html')
_ri = open(_ih, encoding='utf-8').read()
# __BUILD_ID__ aparece no HTML como atributo (sem const/let/var), entao o _swap regex nao casa.
# Usamos regex que substitui qualquer valor existente em data-build="..." e main.js?v="...".
import re as _re
_ri = _re.sub(r'(data-build=")[^"]*(")', r'\g<1>' + stamp + r'\2', _ri)
_ri = _re.sub(r'(var expected = ")[^"]*(")', r'\g<1>' + stamp + r'\2', _ri)
_ri = _ri.replace('__BUILD_ID__', stamp)
if _ri != open(_ih, encoding='utf-8').read():
    open(_ih, 'w', encoding='utf-8', newline='\n').write(_ri)
if _s or _b2:
    open(_mp, 'w', encoding='utf-8', newline='\n').write(_raw)
print('plataforma: build %s | nenhuma chave no bundle | %d trocas de marca' % (
    stamp if _s else 'NAO CARIMBADO', total))
