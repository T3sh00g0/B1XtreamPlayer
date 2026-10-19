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
# main.js inteiro, sao 2100 linhas com muito texto que ja e' da marca. Aqui
# sao duas constantes, trocadas por expressao regular, e nada mais.
#
# A PLATFORM_ANON_KEY e' a parte que doi quando falha: com a chave errada o
# login responde 200, o /auth/v1/user responde 200, e cada /rest/v1/rpc/*
# volta 401 de 12 bytes. O app entra e nao sincroniza nada, sem mensagem
# dizendo o porque. Por isso o build recebe a chave do MESMO projeto que a
# PLATFORM_URL aponta -- e o `git diff` deste arquivo mostra a troca.
#
# A PLATFORM_URL NAO e' variavel de build de proposito: nao existe separacao
# entre app publico e app white-label por cliente, entao ha um host so. Fica como
# constante em main.js, num lugar onde o grep acha. O que PRECISA vir do build e'
# a PLATFORM_ANON_KEY, porque a do ambiente de teste e' outra.
#
#   B1_PLATFORM_ANON_KEY=... python tools/rebrand.py
#
PLAT_KEY = os.environ.get('B1_PLATFORM_ANON_KEY')
if PLAT_KEY:
    _mp = os.path.join(root, 'public/main.js')
    _raw = open(_mp, encoding='utf-8').read()
    def _swap(src, const, value):
        if not value:
            return src, None
        # Aceita const/let/var e as duas aspas: as tres constantes trocadas nao sao declaradas do mesmo jeito
        # (PLATFORM_* sao const com aspas duplas, BUILD_ID e' var com aspas simples), e um padrao rigido
        # trocava duas e fingia que carimbava a terceira — que e' pior do que nao trocar.
        pat = re.compile(r'((?:const|let|var) %s = ["\'])[^"\']*(["\'])' % const)
        if not pat.search(src):
            return src, False
        return pat.sub(lambda m: m.group(1) + value + m.group(2), src, count=1), True
    _raw, _b = _swap(_raw, 'PLATFORM_ANON_KEY', PLAT_KEY)
    # A URL do PROJETO do Supabase tambem tem de vir do build, pela mesma razao da chave: o ambiente de teste
    # aponta para outro projeto, e deixar a URL de producoes hardcoded faria a chave de teste chegar no
    # servidor errado — silenciosamente, do mesmo jeito que a chave errada.
    PLAT_URL = os.environ.get('B1_PLATFORM_API_URL')
    _raw, _u = _swap(_raw, 'PLATFORM_API_URL', PLAT_URL)
    # A CARA DO BUILD, sempre trocada (nao depende de chave nenhuma). Medido em 19/10/2026: sem isto, uma tela
    # sem imagem de episodio e' indistinguivel de um aparelho que nunca recarregou o codigo novo — as duas
    # pintam a mesma coisa, e a diferenca so aparece na origem e na hora do build, que e' o que se mostra.
    stamp = time.strftime('%d-%m %H:%M')
    _raw, _s = _swap(_raw, 'BUILD_ID', stamp)
    if _b or _u or _s:
        open(_mp, 'w', encoding='utf-8', newline='\n').write(_raw)
    print('plataforma: PLATFORM_ANON_KEY %s | PLATFORM_API_URL %s | build %s | %d trocas de marca' % (
        'trocada' if _b else 'NAO ACHADA no main.js',
        'trocada' if _u else 'NAO TROCOU (passe B1_PLATFORM_API_URL)',
        stamp if _s else 'NAO CARIMBADO', total))
