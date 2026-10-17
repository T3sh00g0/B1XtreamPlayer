'use strict';
// The webOS app cannot be run in CI (no Simulator, no LG CLI, no Pillow), so these checks keep the packaging
// script, the platform hooks in the web app and the docs in step with each other.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('build_ipk.py writes an appinfo.json LG would accept', () => {
  const s = read('tools/build_ipk.py');
  assert.ok(s.includes("json.load(open(os.path.join(root, 'package.json')"), 'the version comes from package.json');
  // LG requires these in appinfo.json
  for (const field of ['id', 'title', 'main', 'icon', 'largeIcon', 'type', 'vendor', 'version', 'appDescription', 'resolution', 'requiredACG'])
    assert.match(s, new RegExp("'" + field + "':"), 'appinfo.json has ' + field);
  assert.match(s, /'type': 'web'/, 'a plain web app, not Enact and not a JS service');
  assert.match(s, /'main': 'index\.html'/, 'the entry point is the page we already ship');
  assert.match(s, /requiredACG.*\[\]/s, 'no Luna API is called, so no ACG is claimed yet');
  assert.ok(s.includes('must be 60 characters or fewer'), 'LG caps appDescription at 60 characters');
  // icons: ours is 117x117 and LG wants two exact sizes
  assert.match(s, /icon-80\.png/, 'small icon is 80x80');
  assert.match(s, /icon-130\.png/, 'large icon is 130x130');
  assert.match(s, /for size in \(80, 130\)/, 'both sizes are generated from public/icon.png');
  // the Samsung manifest must not travel inside the LG package
  assert.ok(s.includes("'config.xml'"), 'config.xml is excluded from the ipk');
});

test('build_ipk.py maps a beta onto the LG version scheme', () => {
  const s = read('tools/build_ipk.py');
  assert.match(s, /three dot-separated integers/, 'the reason for the mapping is written down');
  assert.ok(s.includes('-beta\\.'), 'a beta in package.json is recognised');
  assert.match(s, /re\.match/, 'the version string is validated before it is used');
  assert.match(s, /minor - 1, beta/, 'a beta becomes the line below the release, so it sorts before it');
  assert.ok(!/'version':\s*ver/.test(s), 'the raw package.json string is not passed to LG');
});

test('the staging folder and the packages stay out of git', () => {
  const g = read('.gitignore');
  assert.match(g, /^\*\.ipk$/m, 'the .ipk is a build artifact');
  assert.match(g, /^build\/$/m, 'the staging folder the Simulator loads is a build artifact');
});

test('package.json exposes the webOS build', () => {
  const p = JSON.parse(read('package.json'));
  assert.ok(p.scripts['build:ipk'], 'build:ipk');
  assert.ok(p.scripts['check:ipk'], 'check:ipk validates without packaging');
});

test('the web app has an LG exit path and hides the Samsung-only player engine', () => {
  const m = read('public/main.js');
  assert.match(m, /var IS_WEBOS = !!window\.webOS/, 'webOS is detected from the webOSTV.js global, not only the UA');
  assert.match(m, /IS_WEBOS && window\.webOS && webOS\.platformBack\)/, 'Back at the root guards platformBack on the LG global');
  assert.match(m, /\) webOS\.platformBack\(\);/, 'and calls it, the LG equivalent of exiting the app');
  assert.match(m, /IS_TIZEN\s*&&\s*window\.tizen\s*&&\s*tizen\.application/, 'the Tizen exit stays on Tizen');
  assert.match(m, /r\[0\] !== 'ea_engine' \|\| IS_TIZEN/, 'AVPlay is not offered where it does not exist');
  assert.match(m, /AniNative\.exit/, 'the Android TV / Fire TV exit is untouched');
  // webOSTV.js has no key-registration API at all, so nothing may pretend to register keys there
  assert.ok(!/webOS[.\w]*\.?registerKey/.test(m), 'webOS has no registerKey, so we do not call one');
});

test('webOS is not advertised as supported before it runs on a physical TV', () => {
  assert.ok(fs.existsSync(path.join(root, 'docs/WEBOS.md')), 'the page exists');
  const d = read('docs/WEBOS.md');
  assert.match(d, /runs on the webOS TV 26 Simulator/, 'it says what was actually verified');
  assert.match(d, /never run on a physical LG/, 'and it is honest about what was not');
  // a false support claim in the README would be the real damage here
  for (const f of ['README.md', 'llms.txt']) assert.match(read(f), /LG webOS/, f + ' still lists LG webOS as not included');
});

test('the measured webOS findings are recorded, not just claimed', () => {
  const d = read('docs/WEBOS.md');
  // the three answers that changed a decision, so they cannot quietly rot back into "unknown"
  assert.match(d, /localStorage` on `file:` \| \*\*works\*\*/, 'localStorage on file: is recorded as working');
  assert.match(d, /`webOSTV\.js` is loaded/, 'the missing platform bridge is recorded');
  assert.match(d, /blocked.*no bypass/, 'the CORS answer is recorded');
  // and the platform bridge must actually be injected into the webOS package
  const b = read('tools/build_ipk.py');
  assert.ok(b.includes('webostv.js'), 'build_ipk.py injects webOSTV.js');
  assert.ok(read('tools/build_wgt.py').includes('LG_ONLY'), 'the Samsung build excludes it');
});

test('webOS hands us the Back button instead of eating it', () => {
  // Found on the Simulator: webOS consumes the remote's Back through the DOM history stack. This app is a
  // single page that never calls pushState, so the stack is always empty and every Back read as "entry page",
  // which raised the exit popup instead of going back a screen. LG documents disableBackHistoryAPI for
  // exactly this case, after which keyCode 461 arrives as an ordinary keydown.
  const b = read('tools/build_ipk.py');
  assert.match(b, /'disableBackHistoryAPI': True/, 'the manifest asks webOS for the key press');
  // and the app already treats 461 as Back, which is what makes this a one-line fix
  assert.match(read('public/main.js'), /var BACKS = \[[^\]]*461/, 'main.js treats keyCode 461 as Back');
  assert.match(read('docs/WEBOS.md'), /disableBackHistoryAPI/, 'the reason is written down');
});