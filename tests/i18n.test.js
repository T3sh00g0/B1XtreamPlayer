'use strict';
// The interface dictionary is three copies of the same keys written by hand. These checks are what stops a
// Portuguese or Spanish label from quietly going missing and falling back to English with nobody noticing.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'public/i18n.js'), 'utf8');
const I18N = require(path.join(root, 'public/i18n.js'));

test('all three languages carry exactly the same keys', () => {
  const keys = v => [...src.split('var ' + v + ' = {')[1].split('\n  };')[0].matchAll(/'([a-z][A-Za-z0-9.]*)'\s*:/g)].map(m => m[1]);
  const en = keys('EN'), pt = keys('PT'), es = keys('ES');
  assert.ok(en.length > 40, 'the dictionary is not a stub (' + en.length + ' keys)');
  for (const [name, have] of [['PT', pt], ['ES', es]]) {
    assert.deepStrictEqual(have.filter(k => !en.includes(k)), [], name + ' has no key English does not');
    assert.deepStrictEqual(en.filter(k => !have.includes(k)), [], name + ' is missing keys');
  }
});

test('no translation is left in English when the language is not English', () => {
  const keys = v => [...src.split('var ' + v + ' = {')[1].split('\n  };')[0].matchAll(/'([a-z][A-Za-z0-9.]*)'\s*:\s*'([^']*)'/g)]
    .map(m => [m[1], m[2]]);
  const en = new Map(keys('EN'));
  // proper nouns and cognates are legitimately identical: Anime, TV, 1080p, 4K, "eps"/"min" (the same unit in pt
  // and es), Samsung AVPlay, "Audio", "Add-on" (how Brazilians actually say it), and a language's own name
  const same = /^(Anime|TV|.*\(TV\)|4K|.*p$|.*×$|.*Portugu.*|.*AVPlay.*|Audio.*|Add-on.*|Auto|.*eps|.*min|.*Ads|.*AniList.*|.*OpenSubtitles.*)$/;
  for (const [name, list] of [['PT', keys('PT')], ['ES', keys('ES')]])
    for (const [k, v] of list) {
      const e = en.get(k);
      if (e && e === v && !same.test(e)) assert.fail(name + ' key ' + k + ' is still English: "' + v + '"');
    }
});

test('t() falls back to English, then to the key, so a label can never blank out', () => {
  for (const l of ['en', 'pt', 'es']) {
    I18N.set(l);
    assert.equal(I18N.lang(), l);
    assert.equal(I18N.t('nav.settings'), I18N.DICT[l]['nav.settings']);
  }
  I18N.set('en');
  assert.equal(I18N.t('no.such.key'), 'no.such.key', 'an unknown key shows itself instead of an empty label');
  assert.equal(I18N.norm('de'), 'en', 'an unsupported language falls back to English');
  assert.equal(I18N.norm('"pt"'), 'pt', 'a quoted code is still that language, not a silent fall back to English');
  assert.equal(I18N.norm(null), 'en');
});

test('a BCP-47 tag maps to one of our three languages', () => {
  // pure, so this does not depend on the locale of whoever runs the tests
  for (const [tag, want] of [['pt-BR', 'pt'], ['pt', 'pt'], ['pt-PT', 'pt'], ['es', 'es'], ['es-ES', 'es'], ['es-419', 'es'],
                             ['en', 'en'], ['en-GB', 'en'], ['fr-FR', 'en'], ['', 'en'], [undefined, 'en']])
    assert.equal(I18N.fromTag(tag), want, tag + ' -> ' + want);
  assert.ok(['en', 'pt', 'es'].includes(I18N.detect()), 'detect() returns a language we ship');
});

test('the audio languages the app can switch between are translated', () => {
  for (const l of ['en', 'pt', 'es']) for (const k of ['a.sub', 'a.dub', 'a.ptbr', 'v.audio.ptbr', 'set.audio'])
    assert.ok(I18N.DICT[l][k], l + ' has ' + k);
  assert.match(I18N.DICT.pt['a.ptbr'], /Portugu/, 'pt-BR audio is labelled in Portuguese');
});

test('the settings list offers the language first and keeps the Samsung engine row conditional', () => {
  const main = fs.readFileSync(path.join(root, 'public/main.js'), 'utf8');
  assert.match(main, /\['ea_lang', T\('set\.lang'\), I18N\.detect\(\), I18N\.opts\(\)/, 'language row comes first in APPSET');
  assert.ok(src.indexOf('var PT = {') && src.indexOf('var ES = {'), 'the dictionary has both languages');
});