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
  assert.strictEqual((block.match(/class="setcard"/g) || []).length, 8, 'every section is its own card, four per side');
});

test('the card titles are empty in HTML and painted from the dictionary', () => {
  // a hardcoded <h3>Interface & playback</h3> would stay English in a Portuguese session
  const ids = ['setCardUi', 'setCardPlay', 'setCardSrc', 'setCardServer', 'setCardSubs', 'setCardPerf', 'setCardTips', 'setCardLang'];
  for (const id of ids) {
    assert.ok(ids.includes(id), id + ' is missing from index.html');
    assert.ok(new RegExp('<h3 id="' + id + '"></h3>').test(block), id + ' must ship empty, not with baked-in English');
  }
  assert.ok(js.includes('setCardUi'), 'paintSetCards() must know about the new cards');
});

test('every setting row lands in the card paint actually renders', () => {
  for (const id of ['setAppUi', 'setApp', 'setAppSrc', 'setAppLang']) assert.ok(block.includes('id="' + id + '"'), id + ' container is missing');
  assert.ok(js.includes('function setBox(row) { return $(SET_BOX[row[5]] || SET_BOX.play); }'),
    'setBox() must route a row by its group, otherwise a whole card silently stays empty');
  assert.ok(js.includes('src.appendChild(ab)'), 'the add-on row belongs to the Sources card');
});

test('language settings are grouped together and nothing else is', () => {
  // rows end in , 'ui'], , 'play'], ...; ea_lang spans several lines because it reloads the app on change
  const rows = [...js.split('var APPSET = [')[1].split('].filter')[0].matchAll(/\['(\w+)',[^]*?,\s*'(ui|play|lang)'\s*\]/g)].map(m => [m[1], m[2]]);
  const of = g => rows.filter(r => r[1] === g).map(r => r[0]).sort();
  assert.deepStrictEqual(of('lang'), ['ea_audio', 'ea_lang', 'ea_sublang'], 'the language card holds exactly the three language settings');
  assert.deepStrictEqual(of('ui'), ['ea_accent', 'ea_hero', 'ea_start'], 'the interface card lost or gained a row');
  assert.ok(of('play').length >= 6, 'the playback card lost its rows');
  assert.strictEqual(rows.length, of('lang').length + of('ui').length + of('play').length, 'a setting row is missing its group and would not render at all');
});

test('rows are found by tag, never by child position', () => {
  // four cards means "the second to last child of setApp" is no longer the add-on row
  assert.ok(js.includes('function setRowByTag(tag)'), 'the tag lookup helper is gone');
  assert.ok(!/\$?\('setApp'\)\.children\[/.test(js) && !/\$?\('setApp'\)\.lastChild/.test(js), 'focus is still restored by child position');
});

test('the audio preference covers films and series, not just anime', () => {
  // it used to be anime-only, so the row said so and the player menu hid it for a film
  assert.ok(!/if \(!movie\) rows\.push\(\{ key: 'audio'/.test(js), 'the audio row is still hidden on films and series');
  assert.ok(js.includes("if (isVid(state.anime)) { toast(T('a.no.track')); return; }"),
    'a film has no other version to look up, so a missed track must not restart playback');
  assert.ok(js.includes("return kind === 'sub' ? 0 : -1;"),
    '"Original" must fall back to the manifest\'s first track, or it does nothing on a film');
  assert.ok(js.includes("var i = hlsAudio(state.audioPref)"), 'the preference is still applied when the track list arrives');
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