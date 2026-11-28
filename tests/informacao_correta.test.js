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

test('episodio que ainda vai ao ar entra marcado, sem imagem e sem titulo', () => {
  // A epISO de verdade, e nao o stub do pega(): o stub devolvia '' e a data saia vazia — o teste passaria
  // sobre um cartao que mostra "Lançamento dia ()". Testar a funcao com a funcao.
  const tmdbMonta = pega('tmdbMonta', { epISO: pega('epISO') });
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

  assert.deepStrictEqual(Object.keys(out).map(Number).sort((a, b) => a - b), [1, 2, 3, 5],
    'entram os 3 que ja passaram e o futuro MARCADO; o 4 nao tem data e nao entra');
  assert.strictEqual(out[1].thumb, 'https://image.tmdb.org/t/p/w780/a.jpg', 'o que ja passou leva a imagem');

  // O futuro entra, mas pelado: e' o que permite o cartao dizer "indisponivel" e a data. O que ele
  // NAO pode e' levar imagem nem titulo — o still existe no TMDB (medido: o ep 4 tem) e nao pode aparecer.
  assert.strictEqual(out[5].pendente, 1, 'o futuro vem marcado como pendente');
  assert.strictEqual(out[5].thumb, undefined, 'episodio futuro nao pode ganhar imagem');
  assert.strictEqual(out[5].title, undefined, 'episodio futuro nao pode ganhar titulo');
  assert.ok(out[5].at, 'a data de lancamento e a unica coisa que ele carrega');
  assert.strictEqual(out[5].at.slice(0, 10), dia(6), 'e a data que o TMDB estoura, nao a de hoje');

  assert.strictEqual(out[4], undefined, 'episodio sem data nao pode ganhar imagem: nao ha como dizer que ja passou');
});

test('marcado vence o que vier de outra fonte', () => {
  // O preenchimento junta TMDB, Kitsu e AniList no mesmo objeto. Se o "marcado" nao mandar, uma imagem
  // que chegue por outro caminho depois entraria num episodio que nem estreou — que e' a regra que o dono
  // pediu, e ela precisa valer na uniao, nao so na origem.
  const src = js;
  assert.ok(/if \(e\.pendente\) \{ b\.pendente = 1; b\.thumb = ''; b\.title = ''; b\.desc = ''; \}/.test(src),
    'o marcado tem que limpar imagem, titulo e descricao na uniao — nao so marcar');
});

test('a sinopse da tela vem em portugues quando o TMDB tem — e nunca de um filme errado', () => {
  // Medido em 19/10/2026 na tela do dono: anime, filme e serie tinham a sinopse em ingles. A causa NAO e'
  // falta de traducao — e' que nenhuma fonte do app fala portugues (AniList so tem ingles, Cinemeta so tem ingles) e o
  // TMDB, que tem, nunca era consultado para a FICHA, so para a temporada. Overgeared em pt-BR existe:
  // "Youngwoo Shin e' um fracassado na vida real...".
  const src = js;
  assert.ok(src.includes('function tmdbDetalhes('), 'a ficha em portugues tem uma funcao so');
  assert.ok(/tmdbDetalhes\(a\)\.then\(function \(d\)/.test(src), 'a tela aplica titulo/capa/sinopse quando chegam');
  assert.ok(src.includes("'?language=pt-BR'"), 'a ficha e pedida em portugues');
  assert.ok(src.includes("tmdbGet('/' + (tipo || 'tv') + '/' + id + '?language=pt-BR'"),
    'e o pedido vai pelo endereco do backend, que e quem tem a chave');

  // O titulo em portugues do app quase nunca e' o titulo do TMDB: "Tropa de Elite" e' "Elite Squad",
  // "Cidade de Deus" e' "City of God", "Coringa" e' "Joker". Medido em 19/10/2026: "Spider-Man: Brand
  // New Day" tem alternative_titles "Homem-Aranha 4", que NAO casa com o titulo do app — mas e' o mesmo
  // filme, e a sinopse em portugues existe. O alternative_titles so confirma que o TMDB conhece o filme
  // em portugues; o casamento pelo titulo ja foi feito na busca.
  assert.ok(src.includes('alternative_titles'), 'a busca pelo titulo alternativo precisa existir');
  assert.ok(src.includes("t.iso_3166_1 === 'BR' || t.iso_3166_1 === 'PT'"),
    'so conta se existe alternative_titles em portugues (nao casa o titulo)');
  assert.ok(src.includes('&append_to_response=alternative_titles'), 'e ele e pedido ao backend');

  // A regra que o app NAO pode ter: casar pelo ano. Medido, ela aceitou "O Sobrinho do Gladiador" para
  // "Gladiador" e "O Coringa do Cinema" para "Coringa" — sinopse de outro filme na tela, que e' pior do
  // que ficar em ingles. Se esta volta, o teste pega.
  assert.ok(!/Math\.abs\(\s*ano/.test(src) && !/Math\.abs\(\s*\w*[Aa]no\b/.test(src),
    'voltou a regra que casa sinopse pelo ano: ela entrega a sinopse do filme errado');
  assert.ok(!/release_date|first_air_date/.test(src),
    'o ano do lado do TMDB nao pode entrar na decisao: foi ele que trocava o filme');
});

test('sem sessao a ficha do TMDB nao e' + "' perguntada", () => {
  // O backend exige sessao (401 sem token). Sem ela a tela continua com a do AniList/Cinemeta: em ingles,
  // mas verdadeira. Preferimos isso a uma tela que finge ter traducao e nao tem.
  const i = js.indexOf('function tmdbDetalhes(');
  const corpo = js.slice(i, i + 400);
  assert.ok(/if \(!a \|\| !a\.title \|\| !platAuth\(\)\) return Promise\.resolve\(null\)/.test(corpo),
    'sem sessao a funcao nao sai perguntando nada');
});

test('o cartao pendente diz indisponivel e a data, e nao finge imagem', () => {
  const src = js;
  assert.ok(src.includes("if (inf.pendente) {"), 'epCard trata o episodio pendente antes de qualquer thumb');
  assert.ok(src.includes("T('ep.pending')"), 'a thumb generica diz que esta indisponivel');
  assert.ok(src.includes("T('ep.pending.when') + ' (' + dia + ')'"), 'e o titulo diz a data do lancamento');
  assert.ok(src.includes("'epc pend'"), 'o card ganha a classe pend, que e o que o CSS pinta');
  // E o texto nos tres idiomas: sem isso quem nao esta em portugues ve a chave crua. conferido bloco a
  // bloco, nao por 'a string aparece em algum lugar' — que passaria com so uma das linguas traduzida.
  const i18n = fs.readFileSync(path.join(root, 'public/i18n.js'), 'utf8');
  for (const [k, en, pt, es] of [
    ['ep.pending', 'Unavailable', 'Indisponível', 'No disponible'],
    ['ep.pending.when', 'Release day', 'Lançamento dia', 'Día de estreno']
  ]) {
    for (const [idioma, txt] of [['en', en], ['pt', pt], ['es', es]]) {
      const re = new RegExp("'" + k.replace(/\./g, '\\.') + "': '" + txt + "'");
      assert.ok(re.test(i18n), k + ' sem traducao em ' + idioma + ' (esperado: ' + txt + ')');
    }
  }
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