// Local server: runs the SAME scrapers as the Vercel function, but from your own (residential) IP,
// which the streaming sites don't block. Also serves the web app, so a laptop just opens the URL.
//   npm install && npm start        ->  http://localhost:3000
// On the TV: Settings tab -> Stream server -> http://<this-computer-LAN-IP>:3000
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const handler = require('../api/index.js');

const PORT = parseInt(process.env.PORT, 10) || 3000;
const PUBLIC = path.join(__dirname, '..', 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.xml': 'text/xml', '.json': 'application/json' };

// ?tv=<preset> makes this browser look like a TV. The app reads navigator.userAgent once while loading, so this
// is the only way to exercise the Samsung, LG and Android TV branches from a laptop - and the branches are where
// the platform-specific code lives (AVPlay, tvinputdevice, platformBack, the engine setting).
// This is a browser pretending, not a TV: tizen.*, webapis.avplay and window.webOS stay absent, which is the
// point - the app has to fall back cleanly. The real engines still need Tizen Studio or the webOS Simulator.
// webOS 26 UA string is the one LG publishes.
const TV_UA = {
  tizen4:  'Mozilla/5.0 (SMART-TV; Linux; Tizen 4.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/56.0.2924.0 Safari/537.36',
  tizen7:  'Mozilla/5.0 (SMART-TV; Linux; Tizen 7.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/94.0.4606.128 Safari/537.36',
  webos26: 'Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36 WebAppManager',
  webos6:  'Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/79.0.3945.79 Safari/537.36 WebAppManager',
  androidtv: 'Mozilla/5.0 (Linux; Android 9; BRAVIA 4K GB ATV3) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/94.0.4606.71 Safari/537.36 AniUltimatiumTV/1.7.0-beta.4 (AndroidTV)',
  firetv:  'Mozilla/5.0 (Linux; Android 7.1.2; AFTMM Build/NS6212; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/94.0.4606.71 Safari/537.36 AniUltimatiumTV/1.7.0-beta.4 (AndroidTV)'
};
function spoof(ua) {
  return '<script>(function(){var ua=' + JSON.stringify(ua) + ';'
    + 'try{Object.defineProperty(navigator,"userAgent",{get:function(){return ua},configurable:true})}catch(e){}'
    + 'try{Object.defineProperty(navigator,"userAgentData",{get:function(){return undefined},configurable:true})}catch(e){}'
    + '})();<\/script>';
}

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  if (u.pathname === '/probe') {
    // the app runs this when loaded with ?probe=1 on a real TV or Simulator: it cannot be read from outside,
    // because neither exposes a debug port we can attach to, so it reports back over the network instead
    if (req.method !== 'POST') { res.statusCode = 405; return res.end('POST only'); }
    let body = '';
    for await (const c of req) body += c;
    let r; try { r = JSON.parse(body); } catch (e) { r = { error: 'bad json: ' + e.message }; }
    console.log('\n=== PROBE (' + (r.ua || '?').slice(0, 60) + ') ===');
    console.log(JSON.stringify(r, null, 1));
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.end('ok');
  }
  if (u.pathname === '/api') {
    // Vercel-style shims so the serverless handler runs unchanged
    req.query = Object.fromEntries(u.searchParams);
    if (req.method === 'POST') {                       // parse JSON bodies like Vercel does
      const chunks = []; for await (const c of req) chunks.push(c);
      try { req.body = JSON.parse(Buffer.concat(chunks).toString() || '{}'); } catch (e) { req.body = {}; }
    }
    res.status = c => { res.statusCode = c; return res; };
    res.json = b => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(b)); return res; };
    res.send = b => { res.end(b); return res; };
    const ac = new AbortController(); req.signal = ac.signal;          // client left (app closed the player / changed episode): cancel the scraping work
    res.on('close', () => { if (!res.writableEnded) ac.abort(); });
    try { await handler(req, res); } catch (e) { res.statusCode = 500; res.end(JSON.stringify({ error: e.message })); }
    return;
  }
  const file = path.join(PUBLIC, u.pathname === '/' ? 'index.html' : path.normalize(u.pathname).replace(/^(\.\.[/\\])+/, ''));
  if (!file.startsWith(PUBLIC)) { res.statusCode = 403; return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.statusCode = 404; return res.end('Not found'); }
    const preset = u.searchParams.get('tv');
    if (preset && TV_UA[preset] && path.extname(file) === '.html') {
      // before the first app script: i18n.js and main.js read the user agent while they load
      const html = data.toString('utf8').replace(/<script src="/, spoof(TV_UA[preset]) + '<script src="');
      data = Buffer.from(html, 'utf8');
    }
    // charset no tipo: o HTML ja mandava `text/html; charset=utf-8`, mas o CSS e
      // o JS saiam crus. O navegador costuma herdar a codificacao do documento,
      // mas nao e' garantido em script externo — e sem isso um acento vira lixo
      // na tela sem nenhum erro no console. Explicito resolve.
      var mime = MIME[path.extname(file)] || 'application/octet-stream';
      // nao duplica: o index.html ja traz charset no proprio tipo
      res.setHeader('Content-Type',
        (mime.indexOf('charset=') < 0 && /text\/|javascript|json|css/.test(mime))
          ? mime + '; charset=utf-8'
          : mime);
    res.setHeader('Accept-Ranges', 'bytes');
    // no-store: this is the dev server for the build you just edited, and Chromium will otherwise cache
    // index.html/main.js heuristically and quietly show you the previous version
    res.setHeader('Cache-Control', 'no-store');
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (m) {                                            // Range support (video seeking)
      const start = m[1] ? parseInt(m[1], 10) : 0, end = m[2] ? Math.min(parseInt(m[2], 10), data.length - 1) : data.length - 1;
      res.statusCode = 206;
      res.setHeader('Content-Range', `bytes ${start}-${end}/${data.length}`);
      res.setHeader('Content-Length', end - start + 1);
      return res.end(data.subarray(start, end + 1));
    }
    res.end(data);
  });
}).listen(PORT, '0.0.0.0', () => {
  console.log('\nB1XtreamPlayer local server running\n');
  console.log('  Laptop : http://localhost:' + PORT);
  console.log('  TV mode: http://localhost:' + PORT + '/?tv=tizen4   (also tizen7, webos26, webos6, androidtv, firetv)');
  console.log('           spoofs the user agent only; tizen.* and window.webOS stay absent on purpose');
  Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal)
    .forEach(i => console.log('  TV     : http://' + i.address + ':' + PORT + '   <- enter this in the TV app: Settings > Stream server'));
  console.log('');
});
