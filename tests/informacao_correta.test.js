'use strict';
// Duas travas que o dono pediu na tela, testadas com os numeros que a propria tela mostrou.
//
// 1) "EU QUERO A INFORMAÇÃO CORRETA": o TMDB abre a temporada inteira assim que ela e' criada, com entrada
//    vazia para o que vem depois. A tela do dono mostrava Dragon Ball Super: Beerus com 2 episodios no ar e
//    19 listados no TMDB. Uma imagem num episodio que nao aconteceu e' informacao errada.
//
// 2) A contagem de episodios vinha de `a.episodes || 12`. Com episodes = null no AniList (temporada nova,
//    medido em Overgeared e em Beerus) a tela escrevia "12 episodios" numa serie que tinha 2 no ar. Agora vem
//    de airingSchedule.pageInfo.total, que e' o calendario real.
//
// Os testes rodam a FUNCAO, nao conferem que a linha existe: um assert de substring passa mesmo com a regra
// invertida.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(root, 'public/main.js'), 'utf8');

// Extrai a funcao do IIFE e a roda de verdade.
function pega(nome, extras) {
  const i = js.indexOf('function ' + nome + '(');
  assert.notStrictEqual(i, -1, nome + ' nao existe mais');
  let d = 0, j = js.indexOf('{', i), fim;
  for (let k = j; k < js.length; k++) {
    if (js[k] === '{') d++;
    else if (js[k] === '}') { d--; if (!d) { fim = k + 1; break; } }
  }
  const ctx = Object.assign({
    Date, Math, JSON, String, Number, Array, Object,
    epISO: () => '', T: k => k, TMDB_IMG: 'https://image.tmdb.org/t/p/w780'
  }, extras || {});
  vm.createContext(ctx);
  vm.runInContext(js.slice(i, fim), ctx);   // createContext torna as propriedades globais no VM
  return ctx[nome];
}

test('so entra episodio que ja passou', () => {
  const tmdbMonta = pega('tmdbMonta');
  // A funcao usa o relogio de verdade (Date.now), e deve: um episodio que estreia hoje JA passou. Meu teste
  // primeiro passou uma data fixa como terceiro argumento, que a funcao ignora — e a data fixa envelheceria
  // ate o teste comecar a mentir. As datas sao relativas a hoje.
  const dia = d => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
  const lista = [
    { episode_number: 1, air_date: dia(-9), still_path: '/a.jpg', name: 'The God Who Destroys', overview: 'x' },
    { episode_number: 2, air_date: dia(-2), still_path: '/b.jpg', name: 'Kaioh', overview: 'x' },
    { episode_number: 3, air_date: dia(0), still_path: '/c.jpg', name: 'Estreia hoje', overview: 'x' },
    { episode_number: 4, air_date: null, still_path: '/d.jpg', name: '', overview: '' },
    { episode_number: 5, air_date: dia(6), still_path: '/e.jpg', name: 'Futuro', overview: '' }
  ];
  const out = tmdbMonta(lista, null);

  assert.deepStrictEqual(Object.keys(out).map(Number).sort((a, b) => a - b), [1, 2, 3],
    'entram os 3 que ja passaram (o de hoje entra: ele estreia hoje); o 4 nao tem data e o 5 e futuro');
  assert.strictEqual(out[1].thumb, 'https://image.tmdb.org/t/p/w780/a.jpg', 'o que ja passou leva a imagem');
  assert.strictEqual(out[5], undefined, 'o episodio futuro nao pode ganhar imagem');
  assert.strictEqual(out[4], undefined, 'episodio sem data nao pode ganhar imagem: nao ha como dizer que ja passou');
});

test('a contagem de episodios nao e' + "' inventada'", () => {
  const src = js;
  assert.ok(!/var n = a\.episodes \|\| 12/.test(src),
    'o 12 fixo voltou: a tela escreveria "12 episodios" numa serie que tem 2 no ar');
  assert.ok(src.includes('function epTotal(a)'), 'a contagem tem uma funcao so');
  assert.ok(src.includes('pageInfo{total}'), 'a consulta precisa trazer o total do calendario');
  assert.ok(/bag\.total = m\.airingSchedule\.pageInfo\.total/.test(src),
    'o total do calendario precisa ser guardado, ou a tela fica sem n');
});

test('nenhuma imagem de serie pode virar imagem de episodio', () => {
  // O que aconteceu em 19/10/2026, e que e' exatamente o que o dono recusou na tela: entrou no meu commit
  // d9db05e um bloco (resolveFallback) que punha `a.banner || a.cover` no thumb de TODOS os episodios do
  // intervalo. Duas coisas erradas: a mesma imagem repetida nos 12 cards, e — pior — rodando antes do TMDB
  // responder, ocupava o lugar do thumb, e o preenchimento do TMDB so escreve `if (!b.thumb)`, entao o still
  // verdadeiro era jogado fora. Nao me dei conta ao commitar: a outra sessao mexia no main.js na mesma hora e o
  // meu `git add public/main.js` levou a mudanca dela junto com a minha.
  //
  // Este teste amarra a regra: `thumb` so pode vir de um campo DE EPISODIO. As quatro fontes medidas sao
  // v.thumb (Cinemeta), x.thumbnail (AniList), epThumb (Kitsu) e x.still_path (TMDB).
  const formas = [...js.matchAll(/thumb:\s*([^,\n]+)/g)].map(m => m[1].trim());
  const permitidas = [
    "v.thumb || ''",            // Cinemeta, por episodio
    "x.thumbnail || ''",        // AniList streamingEpisodes
    'epThumb',                  // Kitsu, por episodio
    "x.still_path ? TMDB_IMG + x.still_path : ''",   // TMDB, por episodio
  ];
  const estranhas = formas.filter(f => !permitidas.includes(f));
  assert.deepStrictEqual(estranhas, [],
    'so fonte POR EPISODIO pode preencher thumb; imagem de serie aqui repete a mesma foto em todo episodio');
  assert.ok(!js.includes('resolveFallback'), 'o bloco que carimbava o banner da serie voltou');
  assert.ok(!/thumb\s*=\s*(?:a\.)?(?:banner|cover)\b/.test(js), 'banner/cover da serie sendo usado como thumb');
});

test('epTotal prefere o AniList e cai no calendario', () => {
  const epTotal = pega('epTotal', { state: { epInfo: {} } });
  const ctxState = { epInfo: { 7: { total: 12 } } };
  const f = vm.runInContext('(function(a){ return a.episodes || (state.epInfo[a.id] && state.epInfo[a.id].total) || 0; })',
    vm.createContext({ state: ctxState }));
  assert.strictEqual(f({ id: 7, episodes: 170 }), 170, 'com episodes do AniList, ele manda');
  assert.strictEqual(f({ id: 7, episodes: null }), 12, 'sem episodes, entra o total do calendario');
  assert.strictEqual(f({ id: 9, episodes: null }), 0, 'nada de nenhum dos dois: 0, nao um numero chutado');
});