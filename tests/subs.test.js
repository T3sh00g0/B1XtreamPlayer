'use strict';
// A sprite subtitle is not text. The cue payload is the sprite's URL plus the #xywh= region to cut out of it, and
// parseVtt was handing that whole string to renderSubs, which printed the fragment on screen. The helpers are
// lifted out of the main.js IIFE and run against a WebVTT built to look like one fansub actually serves.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(root, 'public/main.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'public/styles.css'), 'utf8');

// brace counting breaks on /\{[^}]*\}/ inside parseVtt, so end a multi-line function on the line that closes it
function grab(name) {
  const i = js.indexOf('function ' + name + '(');
  assert.ok(i >= 0, name + ' is missing from main.js');
  const nl = js.indexOf('\n', i);
  if (js[nl - 1] === '}') return js.slice(i, nl);
  const end = js.indexOf('\n  }', i);
  assert.ok(end > 0, 'could not find the end of ' + name);
  return js.slice(i, end + 4);
}
const imgRe = js.slice(js.indexOf('var IMG_CUE ='), js.indexOf('\n', js.indexOf('var IMG_CUE =')) + 1);
const parseVtt = new Function(imgRe + grab('subAbs') + grab('parseVtt') + '\nreturn parseVtt;')();

const VTT = [
  'WEBVTT', '',
  '1', '00:00:01.000 --> 00:00:03.500', 'This is a normal text subtitle.', '',
  '2', '00:00:04.000 --> 00:00:07.000', 'thumbnails/sprite_0.webp#xywh=1120,90,160,90', '',
  '3', '00:00:08.000 --> 00:00:11.000', '<v Riven>Character name style</v>', '',
  'NOTE a comment block with no timing', '',
  '4', '00:00:12.000 --> 00:00:15.000', 'https://cdn.example.com/sprites/sheet.webp#xywh=0,0,640,48', ''
].join('\n');
const BASE = 'https://host.example/hls/show/episode1/en.vtt';
const cues = parseVtt(VTT, BASE);
const img = cues.filter(c => c.img);

test('a sprite cue becomes a region, not a line of text', () => {
  assert.strictEqual(img.length, 2);
  assert.strictEqual(img[0].text, undefined, 'the fragment would be drawn on screen');
  assert.deepStrictEqual([img[0].img.x, img[0].img.y, img[0].img.w, img[0].img.h], [1120, 90, 160, 90]);
  assert.ok(cues.filter(c => c.text).every(c => c.text.indexOf('#xywh') < 0), 'a fragment leaked through as text');
});

test('the sprite path is resolved against the vtt it came from', () => {
  assert.strictEqual(img[0].img.src, 'https://host.example/hls/show/episode1/thumbnails/sprite_0.webp');
  assert.strictEqual(img[1].img.src, 'https://cdn.example.com/sprites/sheet.webp', 'an absolute URL must survive untouched');
  assert.ok(js.includes('it.cues = parseVtt(t, it.url)'), 'the track URL has to reach the parser or relative paths break');
});

test('ordinary subtitles are untouched', () => {
  assert.strictEqual(cues.length, 4, 'the NOTE block must still be dropped');
  assert.strictEqual(cues[0].text, 'This is a normal text subtitle.');
  assert.strictEqual(cues[2].text, 'Character name style', 'voice-span tags are stripped as before');
});

test('a cue that is not a plain xywh region is still text', () => {
  // pixel: is a percentage form we do not crop; anything else with a hash is just text
  const odd = parseVtt('WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nsprites/s.png#xywh=pixel:0,0,1,1\n', BASE);
  assert.strictEqual(odd.length, 1);
  assert.strictEqual(odd[0].img, undefined);
});

test('the text path is unchanged and the image path clears the box', () => {
  // the two share one element: setting textContent on a box holding a sprite would wipe it, and vice versa
  assert.ok(js.includes('if (box.__img) { box.__img = \'\'; box.innerHTML = \'\'; }'), 'the image is never torn down for a text cue');
  assert.ok(js.includes("if (state.view !== 'player' || o.idx < 0 || !o.cues.length || (state.embed && !isCin())) { if (box.__img) {"),
    'leaving the player must clear a sprite: its box has no textContent to test');
  assert.ok(js.includes("if (box.textContent !== txt) box.textContent = txt;"), 'the text path must stay as it was');
});

test('a sprite window cannot be sized by CSS', () => {
  assert.ok(css.includes('#embedSubs .subimg'), 'the clipping window has no styles');
  assert.ok(css.includes('overflow:hidden') && css.includes('#embedSubs .subimg'), 'without clipping the whole sheet shows');
  assert.ok(js.includes("pic.naturalWidth || im.w"), 'the sheet must be scaled from its real width, not the region');
});