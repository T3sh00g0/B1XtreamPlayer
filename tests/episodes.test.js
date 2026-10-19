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
  assert.ok(js.includes('return tmdbEpisodes(a.title, a.season, a.premier, a.episodes)'), 'and the detail page uses them');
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

test('the TMDB key comes from the vault, and never hardcoded', () => {
  // A key pasted into the app stays on the device. One in the repository would be in the git history for good.
  // Measured 19/10/2026: the key exists in b1streaming_control.public_api_keys (name 'TMDB', 32 chars, works),
  // and asking the user to type it on every device is what kept new anime without episode artwork.
  assert.ok(js.includes("store.get('ea_tmdb', '')"), 'typing a key by hand still works as a fallback');
  assert.ok(js.includes("/^[0-9a-f]{32}$/i"), 'a key that is not 32 hex characters is rejected before it is stored');
  assert.ok(html.includes('id="setTmdbKey"'), 'Settings needs somewhere to type it');
  assert.ok(!/['"][0-9a-f]{32}['"]/.test(js), 'a TMDB key is hardcoded in main.js');

  // the vault read: only for a logged-in session, kept in memory, and NOT through the gateway.
  // Measured 19/10/2026: by PLATFORM_URL (/rest/v1/rpc/*) everything answers 401 of 12 bytes, including the
  // RPCs the app already used, while /rest/v1/avatar_catalog answers 200 — the gateway passes tables only.
  // The vault is a function, so it has to be asked at the project address.
  assert.ok(js.includes("platPostApi('/rest/v1/rpc/app_tmdb_key'"), 'the key is read from the vault');
  assert.ok(js.includes('function platPostApi('), 'the RPC needs its own caller');
  assert.ok(js.includes("function platBase() { return PLATFORM_URL.replace"),
    'platBase must keep pointing at the gateway — folding the project address in would break every other call');
  // A RPC do COFRE nao pode passar pelo gateway. As outras RPC do app (sync_pull_profiles e cia) continuam
// passando por ele — estao quebradas pelo mesmo motivo, mas sao de outra conversa e nao cabem aqui.
assert.ok(!/platPost\('\/rest\/v1\/rpc\/app_tmdb_key/.test(js),
  'a leitura da chave pelo gateway devolve 401: ela tem que ir pelo endereco do projeto');
  // A forma da constante, e nao o valor: o build TROCA o valor pela URL de producao, e um teste que exigisse o
  // placeholder quebraria exatamente depois de um build certo. O que nao pode mudar e' ser uma URL e ser
  // trocada pelo build — e o valor nunca entra no git.
  assert.ok(/const PLATFORM_API_URL = "https:\/\/[A-Za-z0-9_.-]+";/.test(js),
    'the project address is a build constant, like the key, or a test build would read the wrong project');
  assert.ok(js.includes('indexOf(\'YOUR_SUPABASE_PROJECT\') >= 0'), 'an unbuilt address fails loudly, not silently');
  assert.ok(/if \(!a\) \{ tmdbState\.erro = 'sem sessao'; return Promise\.resolve\('\'\); \}/.test(js),
    'no session, no vault read — and the line says WHY, instead of a blank');
  assert.ok(js.includes('if (tmdbState.key) return Promise.resolve(tmdbState.key);'), 'the key is kept in memory');
  assert.ok(js.includes('function tmdbKey() { return tmdbState.key ||'), 'the vault key wins over the typed one');

  // A armadilha que固化 a sessao inteira: UMA tentativa perdida deixava `asked` em 1 para sempre, a chave nunca
  // mais era pedida e a tela ficava sem imagem ate fechar o app — sem aviso e sem recuperacao. Medido 19/10/2026.
  assert.ok(js.includes('if (tmdbState.asked && Date.now() - tmdbState.ultimo < 20000)'),
    'a failed read has to be retried: latching it meant no key for the rest of the session');
  assert.ok(!js.includes('if (tmdbState.asked) return Promise.resolve(\'\');'),
    'the latch without a time limit is back — one hiccup and the key is dead until the app is closed');
  assert.ok(js.includes('if (a.access !== tmdbState.sessao) tmdbState.asked = 0;'),
    'logging in after the screen was built has to un-latch the old request');
  assert.ok(js.includes("tmdbState.erro = String((e && e.message) || e || 'erro')"),
    'a failed read has to record WHY — otherwise "no image" has no cause');
  assert.ok(js.includes('if (tmdbState.key) state.epInfo = {};'),
    'a key that arrives late has to invalidate what was painted without it');

  // E a tela tem que dizer qual build e' e de onde ele veio: "sem imagem" e "nao recarregou" pintam igual.
  const htmlCfg = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');
  assert.ok(htmlCfg.includes('id="setTmdbDiag"'), 'the settings row needs the diagnostic line');
  assert.ok(js.includes('function tmdbDiagTexto()'), 'the diagnostic text lives in one place');
  assert.ok(js.includes("'build ' + BUILD_ID + ' · ' + location.origin"),
    'the line shows the build and where it was served from');
  assert.ok(/var BUILD_ID = ['"][A-Za-z0-9 _:.-]*['"];/.test(js),
    'the build stamp is a var swapped by the build — an unbuilt copy shows "dev", so a screenshot never lies');

  // e o build precisa trocar as tres, senao o ambiente de teste manda a chave dele para o projeto errado
  const rebrand = fs.readFileSync(path.join(root, 'tools/rebrand.py'), 'utf8');
  assert.ok(rebrand.includes("_swap(_raw, 'PLATFORM_ANON_KEY'"), 'the build swaps the key');
  assert.ok(rebrand.includes("_swap(_raw, 'PLATFORM_API_URL'"), 'the build swaps the project address too');
  assert.ok(rebrand.includes("_swap(_raw, 'BUILD_ID'"), 'the build stamps itself, so a screenshot says which code is running');

  // the gate became async: asking before the key arrives used to mark the show as already tried (bag.tmdb),
  // and the artwork then never came back even once the key was there
  assert.ok(js.includes('return tmdbDaPlataforma().then(function () {'), 'the vault read is awaited before using the key');
  assert.ok(!js.includes('if (!titulo || !tmdbKey()) return Promise.resolve({});'),
    'the synchronous gate is back: it would skip the source before the key arrives and never retry');
});

test('Kitsu falls back to title search when MAL mapping is missing and reads canonicalTitle and airdate', () => {
  assert.ok(js.includes("'/anime?filter[text]='"), 'falls back to text search if MAL mapping is not present');
  assert.ok(js.includes('a.canonicalTitle'), 'reads canonicalTitle as primary episode title');
  assert.ok(js.includes('a.airdate ? epISO('), 'reads airdate from Kitsu');
});