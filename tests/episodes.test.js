'use strict';
// Episodes used to be a row of bare "EP n" buttons. They became cards with artwork, a title and a synopsis - but
// only where the catalog actually has that data, and the two catalogs do not agree on what exists:
//   series (Cinemeta): thumbnail, name and description, already in the episode listing we were fetching and dropping
//   anime  (AniList): Media.episodes is a plain Int now and AiringSchedule has no artwork, so streamingEpisodes
//                     (title + thumbnail) is all there is - no synopsis
// The helpers below are lifted out of the main.js IIFE and run against responses captured from AniList, because the
// failure that matters here is silent: a card grid that quietly renders empty.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(root, 'public/main.js'), 'utf8');
const movies = fs.readFileSync(path.join(root, 'lib/movies.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'public/styles.css'), 'utf8');

// pull a function body straight out of main.js so the test runs the shipping code, not a copy of it
function grab(name) {
  const i = js.indexOf('function ' + name + '(');
  assert.ok(i >= 0, name + ' is missing from main.js');
  let depth = 0, opened = false;
  for (let j = i; j < js.length; j++) {
    if (js[j] === '{') { depth++; opened = true; }
    else if (js[j] === '}') { depth--; if (opened && depth === 0) return js.slice(i, j + 1); }
  }
  throw new Error('unbalanced braces in ' + name);
}
const { epParse, epISO, epDate } = new Function(grab('epParse') + grab('epISO') + grab('epDate') +
  '\nreturn {epParse:epParse, epISO:epISO, epDate:epDate};')();

test('an AniList episode title is split into a number and a title', () => {
  // captured from AniList: streamingEpisodes titles are "Episode 1 - Tokyo Heave-Ho"
  assert.deepStrictEqual(epParse('Episode 1 - Tokyo Heave-Ho', 0), { n: 1, t: 'Tokyo Heave-Ho' });
  assert.deepStrictEqual(epParse('Episode 2 - Three Nocturnal Creatures', 1), { n: 2, t: 'Three Nocturnal Creatures' });
  assert.deepStrictEqual(epParse('Episode 130 - Scent of Danger! the Seventh Member Is Nico Robin!', 2),
    { n: 130, t: 'Scent of Danger! the Seventh Member Is Nico Robin!' });
});

test('a title with no number in it falls back to its position', () => {
  assert.deepStrictEqual(epParse('The Answer', 4), { n: 5, t: 'The Answer' });
  assert.deepStrictEqual(epParse('', 0), { n: 1, t: '' });
});

test('airingAt is seconds, not milliseconds', () => {
  // AniList returns airingAt as unix seconds; read as milliseconds it lands in January 1970
  assert.strictEqual(epISO(1712331000), '2024-04-05T15:30:00.000Z');
  assert.strictEqual(epDate(epISO(1712331000)), '2024-04-05');
  assert.strictEqual(epISO(0), '', 'an unaired episode has no stamp, not the epoch');
  assert.strictEqual(epDate(''), '');
});

test('the anime query asks for the two fields that still exist', () => {
  assert.ok(js.includes('streamingEpisodes{title thumbnail site}'), 'streamingEpisodes carries the only episode artwork AniList has');
  assert.ok(js.includes('airingSchedule(page:$p,perPage:'), 'airingSchedule carries the air date');
  assert.ok(!/Media\(id:\$id,type:ANIME\)\{[^}]*episodes\s*\{/.test(js), 'Media.episodes is an Int, not a connection');
});

test('Cinemeta artwork survives to the client', () => {
  assert.ok(/thumb: v\.thumbnail \|\| null/.test(movies), 'seriesMeta drops the episode thumbnail');
  assert.ok(/desc: \(v\.description \|\| v\.overview \|\| ''\)/.test(movies), 'seriesMeta drops the synopsis');
  assert.ok(/x\.eps\.push\(\{ e: v\.e, name: v\.name, thumb: v\.thumb, desc: v\.desc/.test(movies), 'the season map throws them away again');
});

test('a range with no artwork keeps the plain buttons', () => {
  // otherwise a show AniList says nothing about gets a grid of empty grey boxes
  assert.ok(js.includes("box.className = rich ? 'cards' : ''"), 'the grid must switch mode, not just append cards');
  assert.ok(js.includes('if (info[i] && (info[i].thumb || info[i].desc)) { rich = true; break; }'), 'rich is decided by data, not by content type');
  assert.ok(js.includes("e = rich ? epCard(i, 'EP ' + i, inf) : el('div', 'ep focusable', 'EP ' + i);"), 'both branches must exist');
});

test('each range is asked AniList once', () => {
  // epAsk runs before aniEpisodes creates the bag; a mark that went nowhere would re-ask and redraw forever
  assert.ok(js.includes('function epBag(a) {'), 'the bag helper is gone');
  assert.ok(js.includes('return (state.epInfo[a.id] = { map: {}, asked: {}, busy: {} });'), 'epAsk must create the bag, not look for one');
  assert.ok(js.includes('if (keys.length >= 16) for (var i = 0; i < 8; i++) delete state.epInfo[keys[i]];'),
    'state.epInfo is in memory and unbounded, unlike the store - it needs a ceiling');
  assert.ok(js.includes('if (!epAsked(a, range)) {'), 'the fetch is guarded by what was already asked');
  assert.ok(js.includes('state.epRange === range'), 'the redraw must not fight a range the viewer has already moved off');
});

test('a card without artwork still shows its episode number', () => {
  assert.ok(js.includes("inf.thumb ? '<img loading=\"lazy\" alt=\"\" src=\"' + esc(inf.thumb) + '\"><b>' + esc(label) + '</b>' : '<b>' + esc(label) + '</b>'"),
    'the label must not depend on a thumbnail');
  assert.ok(css.includes('.epc .thumb.none'), 'a card with no image needs its own shape');
  assert.ok(css.includes('#dEps.cards'), 'the card grid has to exist in CSS');
});

test('anime episode artwork comes from Kitsu, reached by the MAL id AniList already gave us', () => {
  // AniList cannot serve this: Media.episodes is an Int now and AiringSchedule carries no picture. Its
  // streamingEpisodes has artwork but never a synopsis (measured on Naruto: 26 entries, 0 descriptions).
  assert.ok(js.includes('/mappings?filter[externalSite]=myanimelist/anime&filter[externalId]='), 'MAL -> Kitsu lookup');
  assert.ok(js.includes('relationships.item'), 'the mapping points at the Kitsu item through a relationship');
  assert.ok(js.includes("desc: String(a.description || a.synopsis || '')"), 'Kitsu is the only source of a synopsis');
  assert.ok(js.includes("if (bag.kitsu || !a || !a.mal) return;"), 'no MAL id, nothing to look up');
  assert.ok(js.includes("Accept: 'application/vnd.api+json'"), 'Kitsu answers 406 to a plain application/json');
});

test('the Kitsu page size stays at 20 and it pages by offset', () => {
  // measured: page[limit]=20 is the maximum - 21 and 50 both answer HTTP 400 - and paging is done with
  // page[offset]. page[number] is silently ignored: pages 1, 2 and 3 all come back as episodes 1-20, which is what
  // left a 220-episode Naruto with artwork for 20 episodes and bare cards for the rest.
  assert.ok(js.includes("'/episodes?page[limit]=20&page[offset]='"), 'the Kitsu request must page by offset');
  assert.ok(js.includes('var ini = range * EP_PER, paginas = Math.ceil(EP_PER / 20)'), 'one range needs ceil(50/20) pages');
  assert.ok(!/page\[number\]=/.test(js), 'page[number]= is ignored by Kitsu and must not appear in a request');
});

test('Kitsu runs even when AniList already had artwork', () => {
  // Kitsu is the only one of the two with a synopsis. Asking it only when the grid looked empty left shows with
  // 50 pictures and no text at all, which is how this was missed the first time round.
  assert.ok(js.includes('if (!epAsked(a, range)) {'), 'the fetch must not be gated on the grid already having artwork');
  assert.ok(!/if \(!rich && !epAsked/.test(js), 'the "only when it looks bare" gate is back');
  assert.ok(js.includes('return anilist.then(passo, passo).then(texto, texto);'), 'Kitsu and TMDB must both run whether or not AniList answered');
});

test('Kitsu wins on picture, title and text; AniList keeps the air date', () => {
  // AniList is the only one of the two with an airing date, and skipping Kitsu whenever AniList already had a
  // thumbnail is what left Naruto with 26 pictures and no descriptions at all.
  assert.ok(js.includes('if (e.thumb) b.thumb = e.thumb;'), 'Kitsu fills the thumbnail');
  assert.ok(js.includes('if (e.desc) b.desc = e.desc;'), 'Kitsu fills the synopsis');
  assert.ok(js.includes('var e = m[k], b = bag.map[k] || {};'), 'the AniList entry is kept, not replaced');
  assert.ok(!js.includes('function hasThumb('), 'the early-out that skipped Kitsu is gone');
});

test('TMDB is asked for the Portuguese text, never for the picture', () => {
  // Kitsu covers 100% of episodes where TMDB covers 90%, and measured across the 20 most popular anime TMDB added
  // zero episodes Kitsu did not already have. It is worth asking for one thing only: it is the sole source that
  // writes episode titles and synopses in the reader's language.
  assert.ok(js.includes('if (!b.thumb && e.thumb) b.thumb = e.thumb;'), 'a TMDB still may only fill a gap Kitsu left');
  assert.ok(js.includes('if (e.title) b.title = e.title;'), 'the pt-BR episode title wins over the English one');
  assert.ok(js.includes("'?language=pt-BR'"), 'TMDB must be asked in pt-BR, not the default language');
  assert.ok(js.includes('return anilist.then(passo, passo).then(texto, texto);'), 'both sources run whatever AniList did');
});

test('the season number is read from the title, the only place it exists', () => {
  // AniList has no season number in its API at all, and its `season` is the calendar slot. A split season is named
  // after its number, which is why this works. TMDB files Attack on Titan as one show of five seasons, so asking it
  // for season 1 under an entry for season 2 would put the wrong episode title under the right number.
  const corpo = /function aniTemp\(titulo\) \{[\s\S]*?\n  \}/.exec(js);
  assert.ok(corpo, 'aniTemp has to exist');
  const aniTemp = new Function(corpo[0] + '\nreturn aniTemp;')();
  const casos = [
    ['Attack on Titan', null],
    ['Attack on Titan Season 2', 2],
    ['My Hero Academia Season 3', 3],
    ['Hunter x Hunter (2011)', null],
    ['Chainsaw Man', null],
    ['Sousou no Frieren', null],
    ['Attack on Titan Final Season', 4],
    ['Attack on Titan Final Season Part 2', 5]
  ];
  for (const [titulo, esperado] of casos) {
    assert.strictEqual(aniTemp(titulo), esperado, titulo + ' -> ' + esperado);
  }
  assert.ok(js.includes('var s = temporada > 0 ? temporada : 1;'), 'no number means season 1');
});

test('the record that reaches the detail page keeps what TMDB needs', () => {
  // slim() trims an item for storage and for the card, and the detail page is opened from that card. Losing the
  // season there is what made every request ask for season 1 - right for most shows, silently wrong for the split
  // ones, and invisible because the fetches still went out.
  const slim = /function slim\(a\) \{[\s\S]*?\n    \}/.exec(js)[0];
  assert.ok(slim.includes('season: a.season || null'), 'slim keeps the season');
  assert.ok(slim.includes('premier: a.premier || null'), 'slim keeps the first air date');
  assert.ok(js.includes('startDate{year month day}'), 'both AniList queries ask for the first air date');
  // O quinto argumento (keyOf) nao e' enfeite: e' a chave com que o app guarda QUAL serie o TMDB escolheu,
  // que e' o que depois traz a sinopse em portugues da ficha. Sem ela a chamada voltava a nao saber o id.
  assert.ok(js.includes('return tmdbEpisodes(a.title, a.season, a.premier, a.episodes, keyOf(a))'),
    'and the detail page uses them');
});

test('a swallowed failure cannot come back', () => {
  // tmdbEpisodes ends in a chain whose last link has to return its promise. When it did not, tmdbEpisodes resolved
  // to undefined, the merge died on a TypeError, and the empty rejection handler beside it hid the whole thing: the
  // fetches showed up in the network log while every card stayed in English. node --check does not catch a missing
  // return, so it is pinned here.
  const bloco = js.slice(js.indexOf('function tmdbEpisodes('), js.indexOf('function tmdbMonta('));
  assert.ok(bloco.includes('return (function passo() {'), 'the walk over candidates is returned, not merely run');
  assert.ok(bloco.includes('return tmdbEscolhe(cands)'), 'and what it found is handed on');
  const texto = js.slice(js.indexOf('var texto = function'), js.indexOf('return anilist.then(passo, passo)'));
  assert.ok(texto.includes('}, function () {});'), 'the rejection handler is empty, so only a test can catch this');
});

test('the show is told apart by the day it opened, not by name or count', () => {
  // Every name-based rule tried proved unreliable, because TMDB fills in original_name inconsistently and because
  // "Naruto" finds Naruto Shipuden first, the sequel being better known. The first air date is a fact both sides
  // hold: AniList dates Naruto to 3 October 2002 and TMDB dates it to the same day, while the sequel starts in 2007.
  const tmdb = js.slice(js.indexOf('function tmdbEpisodes('), js.indexOf('function tmdbMonta('));
  assert.ok(tmdb.includes('Math.abs(dia - premier) <= 1209600000'), 'a fortnight decides, not a year and not a count');
  assert.ok(tmdb.includes('tmdbBase(titulo)'), 'a split season falls back to the series entry and asks it for the season');
  assert.ok(!tmdb.includes('seasonYear'), 'no comparison on the year, which rejected Solo Leveling as 2022 against 2024');
  assert.ok(!tmdb.includes('Math.abs(lista.length - totalAniList)'), 'no veto on the count, which rejected it too');
});

test('no key of any kind in the app: the TMDB data comes from the backend', () => {
  // Dono do app, 19/10/2026, sem rodeio: a chave nao vai no aparelho. Entregar a chave do TMDB e'
  // entregar a conta da API a quem tenha o aparelho na mao, e nao ha como esconder de um cliente uma
  // chave que o proprio cliente precisa usar. O desenho final: a chave fica no cofre do Supabase, o
  // backend le e devolve SO OS DADOS, e o app nunca sabe que ela existe.
  assert.ok(!js.includes('PLATFORM_ANON_KEY'), 'a publishable do Supabase saiu: o gateway responde igual sem ela');
  assert.ok(!js.includes('PLATFORM_API_URL'), 'o app nao fala mais com o projeto do Supabase');
  assert.ok(!js.includes('platPostApi'), 'a chamada direta ao projeto foi embora');
  assert.ok(!js.includes('tmdbDaPlataforma'), 'a leitura do cofre foi embora');
  assert.ok(!js.includes('tmdbKey('), 'nao existe mais "a chave do TMDB" dentro do app');
  assert.ok(!js.includes("store.get('ea_tmdb'"), 'a digitacao manual da chave foi embora');
  assert.ok(!/['"][0-9a-f]{32}['"]/.test(js), 'a chave do TMDB esta hardcoded em main.js');
  assert.ok(!js.includes('app_tmdb_key'), 'o app nao pede a chave a ninguem');
  assert.ok(!js.includes('api.themoviedb.org'), 'o app nao fala com o TMDB: quem fala e' +
    ' o backend, com a chave do cofre');

  // E o que substitui: uma chamada de DADOS, com o token de sessao que o dono digitou.
  assert.ok(js.includes("platBase() + '/api/v1/tmdb' + p"), 'os dados vem do backend, no mesmo host do login');
  assert.ok(js.includes("headers: { Authorization: 'Bearer ' + a.access }"), 'com o token de sessao, e nada mais');
  assert.ok(/var a = platAuth\(\);\s*\n\s*if \(!a\) return Promise\.resolve\(null\);/.test(js),
    'sem sessao a fonte nao responde: quem manda na imagem continua sendo o Kitsu');
  assert.ok(js.includes("function platBase() { return PLATFORM_URL.replace"),
    'platBase continua apontando para o gateway, que e o unico host que o app conhece');

  // A tela de digitar a chave foi removida por inteiro: botao, caixa, salvar, cancelar e os atalhos.
  const htmlCfg = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');
  assert.ok(!htmlCfg.includes('setTmdbKey'), 'a caixa de digitar a chave sumiu');
  assert.ok(!htmlCfg.includes('id="setTmdb"'), 'a linha da chave sumiu');
  assert.ok(!js.includes('editTmdbKey'), 'o atalho de abrir a caixa sumiu');
  assert.ok(!js.includes('saveTmdbKey'), 'o atalho de salvar sumiu');

  // E a tela tem que dizer qual build e' e de onde ele veio: "sem imagem" e "nao recarregou" pintam igual.
  assert.ok(htmlCfg.includes('id="setTmdbDiag"'), 'a linha de diagnostico continua');
  assert.ok(js.includes('function tmdbDiagTexto()'), 'o texto do diagnostico vive num lugar so');
  assert.ok(js.includes("'build ' + BUILD_ID + ' · ' + location.origin"),
    'a linha mostra o build e de onde ele foi servido');
  assert.ok(js.includes("(platAuth() ? 'sim' : 'nao')"), 'e se ha sessao — o que decide se a fonte responde');
  assert.ok(/var BUILD_ID = ['"][A-Za-z0-9 _:.-]*['"];/.test(js),
    'o build e um var trocado pelo proprio build; sem trocar, mostra "dev", e uma tela nunca mente');

  // E o build nao injeta mais nada: nenhuma chave entra no bundle, entao nao ha o que trocar.
  const rebrand = fs.readFileSync(path.join(root, 'tools/rebrand.py'), 'utf8');
  assert.ok(rebrand.includes("_swap(_raw, 'BUILD_ID'"), 'o build carimba a si mesmo');
  assert.ok(!rebrand.includes('B1_PLATFORM_ANON_KEY'), 'o build nao injeta chave de plataforma');
  assert.ok(!rebrand.includes('B1_PLATFORM_API_URL'), 'o build nao injeta endereco de projeto');

  // Sem gate de chave nao ha o que esperar: o antes esperava a chave chegar e era um bug so.
  assert.ok(!js.includes('tmdbDaPlataforma().then('), 'o gate da chave voltou');
});

test('Kitsu falls back to title search when MAL mapping is missing and reads canonicalTitle and airdate', () => {
  assert.ok(js.includes("'/anime?filter[text]='"), 'falls back to text search if MAL mapping is not present');
  assert.ok(js.includes('a.canonicalTitle'), 'reads canonicalTitle as primary episode title');
  assert.ok(js.includes('a.airdate ? epISO('), 'reads airdate from Kitsu');
});
