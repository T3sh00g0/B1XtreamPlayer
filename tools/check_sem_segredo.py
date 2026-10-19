#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Impede que uma chave de verdade entre no git pelo `git add` de um arquivo JA CONSTRUIDO.

O `rebrand.py` escreve a chave de producao DENTRO de `public/main.js` — e e' assim que o aparelho a
recebe. O perigo e' o oposto do obvio: um `git add -A` ou um `git add public/main.js` depois do build leva
a chave viva para o commit, e ai ela esta no historico para sempre.

Medido em 19/10/2026: a chave de 169 caracteres (JWT legado de `anon`) entrou assim e ficou em 14
commits locais. Pior, ela ja estava MORTA — o projeto de producao responde `Invalid API key` a ela
(medido), e nada denunciava, porque toda chamada do app passa pelo gateway, que injeta a chave dele.
A sessao seguinte falhou em silencio e a imagem de episodio nunca mais veio.

Este roda no que SERIA commitado (`git diff --cached`), e so nas linhas ADICIONADAS: remover a chave
velha aparece no diff como linha `-`, e isso nao e'oise.

    python tools/check_sem_segredo.py            # so o que esta em staged
    python tools/check_sem_segredo.py --staged=0 # o diff inteiro contra HEAD (ainda mais amplo)
"""
import re
import subprocess
import sys

PLACEHOLDERS = ('YOUR_PLATFORM', 'YOUR_SUPABASE_PROJECT', 'YOUR_KEY', 'XXX')

# chave de publishable nova (sb_publishable_...), de servico (sb_secret_...) e o JWT legado de anon,
# que tem tres segmentos separados por ponto e um payload base64 com "role".
PADRAOES = (
    (re.compile(r'\bsb_(?:publishable|secret)_[A-Za-z0-9_\-]{10,}'), 'chave de publishable/secret do Supabase'),
    (re.compile(r'\beyJ[A-Za-z0-9_\-]{20,}\.[A-Za-z0-9_\-]{40,}\.[A-Za-z0-9_\-]{10,}'), 'JWT (anon/service_role)'),
)


def diff(staged=True):
    args = ['git', 'diff', '--cached', '-U0'] if staged else ['git', 'diff', 'HEAD', '-U0']
    return subprocess.run(args, capture_output=True, text=True, encoding='utf-8', errors='replace').stdout


def main():
    staged = '--staged=0' not in sys.argv
    texto = diff(staged)
    achados = []
    arquivo = ''
    for linha in texto.splitlines():
        if linha.startswith('+++ b/'):
            arquivo = linha[6:]
            continue
        # so o que ENTRA: uma chave removida aparece com '-' e nao e' o problema que este guarda caça
        if not linha.startswith('+') or linha.startswith('+++'):
            continue
        corpo = linha[1:]
        if any(p in corpo for p in PLACEHOLDERS):
            continue
        for rx, nome in PADRAOES:
            for m in rx.finditer(corpo):
                achados.append((arquivo, nome, m.group(0)[:14] + '...' + m.group(0)[-6:]))
    if achados:
        print('SEGREDO NO QUE SERIA COMMITADO (%d):' % len(achados))
        for arq, nome, amostra in achados:
            print('  %s  %s  %s' % (arq or '?', nome, amostra))
        print('')
        print('  O rebrand.py escreve a chave DENTRO de public/main.js. Antes de commitar:')
        print('    B1_PLATFORM_ANON_KEY=YOUR_PLATFORM_... B1_PLATFORM_API_URL=https://YOUR_SUPABASE_PROJECT.supabase.co \\')
        print('      python tools/rebrand.py')
        print('  commita assim, e so DEPOIS injeta a chave de verdade e deixa o arquivo fora do commit.')
        return 1
    print('sem segredo no que seria commitado (%s)' % ('staged' if staged else 'diff contra HEAD'))
    return 0


if __name__ == '__main__':
    sys.exit(main())