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
  assert.ok(js.includes('if (!rich && !epAsked(a, range)) {'), 'the fetch is guarded by what was already asked');
  assert.ok(js.includes('state.epRange === range'), 'the redraw must not fight a range the viewer has already moved off');
});

test('a card without artwork still shows its episode number', () => {
  assert.ok(js.includes("inf.thumb ? '<img loading=\"lazy\" alt=\"\" src=\"' + esc(inf.thumb) + '\"><b>' + esc(label) + '</b>' : '<b>' + esc(label) + '</b>'"),
    'the label must not depend on a thumbnail');
  assert.ok(css.includes('.epc .thumb.none'), 'a card with no image needs its own shape');
  assert.ok(css.includes('#dEps.cards'), 'the card grid has to exist in CSS');
});