'use strict';
// Settings is a two-column card layout and the right column is reserved for language. These checks pin the parts
// that are easy to break while moving rows around: a setting silently rendering into the wrong card, a card title
// losing its translation, or the settings HTML drifting away from the ids main.js paints.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');
const js = fs.readFileSync(path.join(root, 'public/main.js'), 'utf8');

const ids = new Set([...html.matchAll(/\bid="([A-Za-z0-9_]+)"/g)].map(m => m[1]));
const block = html.split('<main id="viewSettings"')[1].split('</main>')[0];

test('settings renders as two columns with cards in both', () => {
  assert.ok(/id="setCols"/.test(block), 'the two-column wrapper is gone');
  assert.strictEqual((block.match(/class="setcol"/g) || []).length, 2, 'expected exactly two columns');
  assert.ok((block.match(/class="setcard"/g) || []).length >= 6, 'every section is its own card');
});

test('the card titles are empty in HTML and painted from the dictionary', () => {
  // a hardcoded <h3>Interface & playback</h3> would stay English in a Portuguese session
  for (const id of ['setCardPlay', 'setCardServer', 'setCardSubs', 'setCardPerf', 'setCardTips', 'setCardLang']) {
    assert.ok(ids.has(id), id + ' is missing from index.html');
    assert.ok(new RegExp('<h3 id="' + id + '"></h3>').test(block), id + ' must ship empty, not with baked-in English');
  }
});

test('every setting row lands in the card paint actually renders', () => {
  for (const id of ['setApp', 'setAppLang']) assert.ok(block.includes('id="' + id + '"'), id + ' container is missing');
  assert.ok(js.includes("$((row[5] === 'lang') ? 'setAppLang' : 'setApp')"),
    'setBox() must route a row by its group, otherwise the right column silently stays empty');
});

test('language settings are grouped together and nothing else is', () => {
  // rows end in , 'lang'] or , 'app']; ea_lang spans several lines because it reloads the app on change
  const rows = [...js.split('var APPSET = [')[1].split('].filter')[0].matchAll(/\['(\w+)',[^]*?,\s*'(lang|app)'\s*\]/g)].map(m => [m[1], m[2]]);
  const lang = rows.filter(r => r[1] === 'lang').map(r => r[0]);
  const app = rows.filter(r => r[1] === 'app').map(r => r[0]);
  assert.deepStrictEqual(lang.sort(), ['ea_audio', 'ea_lang', 'ea_sublang'], 'the language card holds exactly the three language settings');
  assert.ok(app.length > 5, 'the left column lost its rows');
  assert.strictEqual(rows.length, lang.length + app.length, 'a setting row is missing its group and would not render at all');
});

test('the subtitle language preference can be honoured, not just stored', () => {
  // itemsOf() matches one exact code, so an unhandled "auto" would look for a subtitle literally called auto
  assert.ok(js.includes("pref = store.get('ea_sublang', 'auto')"), 'auto should be the default');
  assert.ok(js.includes('st = auto ? anyOf(\'stream\') : itemsOf(pref, \'stream\')'),
    'subAuto() must read auto as "the stream\'s own track, any language"');
  assert.ok(js.includes("os = itemsOf(auto ? 'en' : pref, 'os')"), 'the OpenSubtitles fallback must stay English rather than pick any language');
  assert.ok(js.includes('if (pref === \'off\') pref = \'auto\''), 'the legacy "off" value has to keep working');
});

test('the settings row shows a language name, never a raw code', () => {
  // the player's subtitle menu can store any of the 24 codes, but the row only offers a short list
  assert.ok(js.includes('return o ? o[1] : (LANG_NAMES[cur] || String(cur));'), 'setLabel() would print "ml" for Malayalam');
});