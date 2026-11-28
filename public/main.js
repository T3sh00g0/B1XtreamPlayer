const VERCEL_API_URL = "https://aniultimatium.advaithavinash404.workers.dev";
// Se o navegador esta com main.js em cache antigo, recarrega. O servidor envia no-store,
// entao um reload pega o novo. O data-build no <html> e injetado pelo rebrand.py.
(function(){
  var buildAttr = document.documentElement.getAttribute('data-build');
  if (buildAttr && buildAttr !== '__BUILD_ID__') {
    location.reload(true);
  }
})();
// A plataforma B1Streaming: onde a credencial e' conferida e onde o sync
// acontece. O login NAO e' deste app — e' o mesmo do B1Streaming, validado
// no backend contra quem o dono cadastrou no painel. Sem cadastro no app.
const PLATFORM_URL = "https://streaming.b1nar.app";

  // NENHUMA CHAVE NESTE ARQUIVO. Nem a do TMDB, nem a do Supabase.
  //
  // A do TMDB e' o que paga a conta da API: um aparelho e' um aparelho, e nao ha como esconder de quem
  // tem o aparelho na mao uma chave que o proprio cliente precisa usar. Ela fica em
  // b1streaming_control.public_api_keys e e' usada pelo backend (tmdb_dados.go), que devolve os DADOS.
  //
  // A publica do Supabase saiu por medicao, nao por opiniao (19/10/2026): o gateway responde igual
  // com e sem o cabecalho apikey — 200/401/400/401 em quatro rotas. O gateway põe a chave dele; a do
  // app nunca foi lida por ninguem.
  //
  // O que sobra de "identidade" aqui e' o token de sessao, que o dono digita e que vale so para a
  // conta dele.

(function () {
  'use strict';

  // ======================= Constants & helpers =======================
  var BACKS = [10009, 27, 8, 166, 461, 10182];                       // Tizen Return, Esc, Backspace, browser/webOS back, Exit
  function isBackKey(k) { return BACKS.indexOf(k) > -1; }
  var KEY = { UP: 38, DOWN: 40, LEFT: 37, RIGHT: 39, ENTER: 13, BACK: 10009, ESC: 27, BKSP: 8, SPACE: 32,
              PLAY: 415, PAUSE: 19, PLAYPAUSE: 10252, STOP: 413, FF: 417, RW: 412 };
  var GENRES = ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Mystery', 'Romance', 'Sci-Fi', 'Slice of Life', 'Sports', 'Supernatural'];
  var IS_TV = /Tizen|SMART-?TV|Web0S|NetCast|AniUltimatiumTV|AFT[A-Z]/i.test(navigator.userAgent);      // AniUltimatiumTV = the Android TV / Fire TV app
  var IS_TIZEN = /Tizen/i.test(navigator.userAgent);      // AVPlay, tizen.tvinputdevice and tizen.application are Samsung-only
  var IS_WEBOS = !!window.webOS || /Web0?S/i.test(navigator.userAgent);      // LG: window.webOS comes from webOSTV.js; the UA says Web0S
  var ICONS = {
    play: 'M8 5v14l11-7z', pause: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z',
    back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
    info: 'M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z',
    plus: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z', check: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
    next: 'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z', prev: 'M6 6h2v12H6zm3.5 6l8.5 6V6z',
    cc: 'M19 4H5c-1.11 0-2 .9-2 2v12c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-8 7H9.5v-.5h-2v3h2V13H11v1c0 .55-.45 1-1 1H7c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1zm7 0h-1.5v-.5h-2v3h2V13H18v1c0 .55-.45 1-1 1h-3c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1z',
    fs: 'M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z',
    search: 'M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
    home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z', list: 'M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z',
    gear: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z',
    film: 'M18 4l2 4h-3l-2-4h-2l2 4h-3l-2-4H8l2 4H7L5 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4h-4z',
    history: 'M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z',
    person: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
    tv: 'M21 3H3c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h5v2h8v-2h5c1.1 0 1.99-.9 1.99-2L23 5c0-1.1-.9-2-2-2zm0 14H3V5h18v12z',
    live: 'M7.76 16.24C6.67 15.16 6 13.66 6 12s.67-3.16 1.76-4.24l1.42 1.42C8.45 9.9 8 10.9 8 12c0 1.1.45 2.1 1.17 2.83l-1.41 1.41zm8.48 0C17.33 15.16 18 13.66 18 12s-.67-3.16-1.76-4.24l-1.42 1.42C15.55 9.9 16 10.9 16 12c0 1.1-.45 2.1-1.17 2.83l1.41 1.41zM12 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm8 2c0 2.21-.9 4.21-2.35 5.65l1.42 1.42C20.88 17.26 22 14.76 22 12s-1.12-5.26-2.93-7.07l-1.42 1.42C19.1 7.79 20 9.79 20 12zM6.35 6.35L4.93 4.93C3.12 6.74 2 9.24 2 12s1.12 5.26 2.93 7.07l1.42-1.42C4.9 16.21 4 14.21 4 12s.9-4.21 2.35-5.65z',
    heart: 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z',
    star: 'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z'
  };
  function ic(n) { return '<svg class="ic" viewBox="0 0 24 24"><path d="' + ICONS[n] + '"/></svg>'; }
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var T = function (k) { return window.I18N.t(k); };                                        // interface language: i18n.js loads before this file
  function ext(a, b) { Object.keys(b || {}).forEach(function (k) { a[k] = b[k]; }); return a; }
  function hasCls(e, c) { return (' ' + e.className + ' ').indexOf(' ' + c + ' ') > -1; }
  function up(e, cls) { while (e && e !== document) { if (e.nodeType === 1 && hasCls(e, cls)) return e; e = e.parentNode; } return null; }
  function fmt(t) {
    if (!isFinite(t)) t = 0; t = Math.floor(t);
    var h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  // Kinds: 'anime' (AniList), 'movie' and 'tv' (Cinemeta + hosted players). TV episodes are numbered season*1000+episode (S2 E5 = 2005).
  function isVid(a) { return !!a && (a.kind === 'movie' || a.kind === 'tv'); }
  function isTv(a) { return !!a && a.kind === 'tv'; }
  function modeOf(a) { return a.kind === 'movie' ? 'movies' : a.kind === 'tv' ? 'tv' : 'anime'; }
  function isHomeTab(t) { return t === 'home' || t === 'movies' || t === 'tv'; }
  function tvS(ep) { return Math.floor(ep / 1000) || 1; }
  function tvE(ep) { return ep % 1000 || 1; }
  function epLabel(a, ep) { return isTv(a) ? 'S' + tvS(ep) + ' E' + tvE(ep) : 'EP ' + ep; }
  // Catalogues hand the viewer-facing words over in English: AniList sends format and status as enum codes (TV_SHORT,
  // RELEASING) and Cinemeta bakes "TV Show" into meta.format and "49 min" into meta.runtime. The numbers, the year and
  // the genre tags are data and stay as they came; only these words are ours to say in the reader's language.
  function epFormat(v) {
    var s = String(v == null ? '' : v).toUpperCase().replace(/[\s-]+/g, '_');
    return s && I18N.DICT[I18N.lang()]['d.fmt.' + s] ? T('d.fmt.' + s) : (v || '');
  }
  function epStatus(v) { var s = String(v == null ? '' : v).toUpperCase().replace(/[\s-]+/g, '_'); return s && T('d.st.' + s) !== 'd.st.' + s ? T('d.st.' + s) : (v || '').replace(/_/g, ' '); }
  function epRuntime(v) {                                     // "49 min" -> 49 + the reader's word for minutes
    var m = /(\d+)\s*min/i.exec(String(v == null ? '' : v));
    return m ? m[1] + ' ' + T('d.min') : (v || '');
  }
  function epCount(n) { return n ? n + ' ' + T('d.episodes.n') : ''; }
  // Old TV browsers (Tizen 4 = Chromium 56, Tizen 5 = 63, 5.5 = 69, 6 = 76) cannot even parse the hosted movie players' code (ES2018/ES2020 syntax: object spread, optional chaining, nullish operator)
  var OLD_ENGINE = (function () { try { new Function('var o={a:1},b={.' + '..o};return o?' + '.a?' + '?b.a'); return false; } catch (e) { return true; } })();
  var CHROME_V = (function () { var m = navigator.userAgent.match(/Chrome\/(\d+)/); return m ? +m[1] : 0; })();
  // Lite mode: no animations / banner rotation, smaller pictures. Default on for the oldest engines (Chromium < 63: Tizen 4)
  var LITE = store.get('ea_lite', null); if (LITE === null) LITE = OLD_ENGINE && CHROME_V > 0 && CHROME_V < 63;

  document.body.className = (IS_TV ? 'tv' : 'desktop') + (LITE ? ' lite' : '');
  // One layout, scaled to any window: 1080p TV -> 20px root, 1366x768 laptop -> ~14px root
  function applyScale() {
    var w = window.innerWidth, h = window.innerHeight;
    document.documentElement.style.fontSize = Math.max(12, Math.min(w / 96, h / 54)) + 'px';
  }
  window.addEventListener('resize', applyScale);
  applyScale();

  var state = {
    view: 'home', tab: 'home', focusEl: null, anime: null, ep: 1, hls: null, token: 0,
    hero: [], heroIdx: 0, heroTimer: null, hudTimer: null, lastSave: 0, returnFocus: null,
    genre: '', epRange: 0, searchTimer: null, trackUrls: [],
    mode: 'anime', smode: 'anime', speed: 1, audioPref: (function () { var v = store.get('ea_audio', 'sub'); return /^(sub|dub|ptbr)$/.test(v) ? v : 'sub'; })(), srcAudio: 'sub', cache: {}, skip: null, mvia: (function () { var v = store.get('ea_msrc', 'auto'); return /^(auto|vidcore|vidfast|videasy|cinesrc|archive|custom)$/.test(v) ? v : 'auto'; })(), mq: store.get('ea_mq', 'auto')
  };

  // ======================= Persistence =======================
  function keyOf(a) { return (a.kind === 'movie' ? 'm:' : a.kind === 'tv' ? 't:' : 'a:') + a.id; }
  function slim(a) {
    return { id: a.id, kind: isVid(a) ? a.kind : 'anime', mal: a.mal || null, title: a.title, titleRomaji: a.titleRomaji, cover: a.cover, coverSm: a.coverSm || null, banner: a.banner, color: a.color,
             description: (a.description || '').slice(0, 500), episodes: a.episodes, format: a.format, year: a.year, runtime: a.runtime || null, cast: a.cast || [],
             // season and premier are what tell TMDB which season to ask for and which entry is the right
             // one, so a record trimmed down for storage and carried through to the detail page keeps them
             season: a.season || null, premier: a.premier || null,
             status: a.status, genres: a.genres || [], synonyms: a.synonyms || [], score: a.score };
  }
  function nowTs() { return Date.now(); }
  function getDel() { return store.get('ea_del', {}); }
  function addDel(k) { var d = getDel(); d[k] = nowTs(); store.set('ea_del', d); }
  function getProg() { return store.get('ea_progress', {}); }
  function progOf(a) { return getProg()[keyOf(a)]; }
  function setProg(a, ep, time, dur) {
    var p = getProg();
    p[keyOf(a)] = { anime: slim(a), ep: ep, time: time, dur: dur, ts: nowTs() };
    store.set('ea_progress', p); scheduleSync();
  }
  function removeProg(key) {
    var p = getProg(); delete p[key]; store.set('ea_progress', p); addDel('p:' + key); scheduleSync();
  }
  function inList(a) { var k = keyOf(a); return store.get('ea_list', []).some(function (x) { return (x.key || keyOf(x)) === k; }); }
  function toggleList(a) {
    var k = keyOf(a), l = store.get('ea_list', []), had = false;
    l = l.filter(function (x) { if ((x.key || keyOf(x)) === k) { had = true; return false; } return true; });
    if (had) addDel('l:' + k); else { var it = slim(a); it.key = k; it.ts = nowTs(); l.unshift(it); }
    store.set('ea_list', l); scheduleSync();
    toast(had ? 'Removed from My List' : 'Added to My List');
    return !had;
  }
  function getHist() { return store.get('ea_hist', []); }
  function addHist(a, ep) {
    var k = keyOf(a), h = getHist().filter(function (x) { return !(x.key === k && x.ep === ep); });
    h.unshift({ key: k, anime: slim(a), ep: ep, ts: nowTs() });
    store.set('ea_hist', h.slice(0, 200)); scheduleSync();
  }
  function removeHist(key, ep) {
    store.set('ea_hist', getHist().filter(function (x) { return !(x.key === key && x.ep === ep); }));
    addDel('h:' + key + ':' + ep); scheduleSync();
  }
  function clearHist() { store.set('ea_hist', []); addDel('h:all'); scheduleSync(); }
  function continueItems() {
    var p = getProg(), out = [];
    // Um item puxado da plataforma chega sem `anime`: a tabela watch_progress
    // guarda a POSICAO e o id, nao o titulo nem a capa. Passar isso direto para
    // modeOf() estoura a tela inteira em branco. Pular e melhor que quebrar — e
    // o item volta assim que a resolucao do id terminar (resolverProgressoPuxado).
    Object.keys(p).forEach(function (k) {
      var it = p[k];
      if (!it || !it.anime) return;
      if (modeOf(it.anime) === state.mode) out.push(it);
    });
    out.sort(function (a, b) { return b.ts - a.ts; });
    return out.slice(0, 20);
  }
  // one-time migration from the older id-keyed progress
  (function migrate() {
    var p = getProg(), changed = false;
    Object.keys(p).forEach(function (k) { if (!/^[amt]:/.test(k)) { p['a:' + k] = p[k]; delete p[k]; changed = true; } });
    if (changed) store.set('ea_progress', p);
  })();

  // ---- accounts & cloud sync ----
  // A sessao e' a da PLATAFORMA. Antes era a conta propria deste app
    // (lib/accounts.js), que so servia para o sync opcional. O formato e'
    // preservado em {token, username} porque oito call sites ja leem
    // `au.username` e `au.token` — mudar isso em bloco seria risco sem ganho.
    function auth() {
    var a = platAuth();
    if (!a) return null;
    // `email` e' o nome antigo, gravado por versoes anteriores.
    return { token: a.access, username: a.usuario || a.email || '' };
  }
  function localData() { return { progress: getProg(), list: store.get('ea_list', []), history: getHist(), deleted: getDel() }; }
  function mergeData(L, R) {
    L = L || {}; R = R || {};
    var del = {};
    [L.deleted || {}, R.deleted || {}].forEach(function (d) { Object.keys(d).forEach(function (k) { del[k] = Math.max(del[k] || 0, d[k]); }); });
    var prog = {};
    [L.progress || {}, R.progress || {}].forEach(function (pp) { Object.keys(pp).forEach(function (k) { if (!prog[k] || pp[k].ts > prog[k].ts) prog[k] = pp[k]; }); });
    Object.keys(prog).forEach(function (k) { if ((del['p:' + k] || 0) >= prog[k].ts) delete prog[k]; });
    var lm = {};
    (L.list || []).concat(R.list || []).forEach(function (x) { var k = x.key || keyOf(x); x.key = k; x.ts = x.ts || 0; if (!lm[k] || x.ts > lm[k].ts) lm[k] = x; });
    var list = Object.keys(lm).map(function (k) { return lm[k]; }).filter(function (x) { return (del['l:' + x.key] || 0) < x.ts || !del['l:' + x.key]; })
      .sort(function (a, b) { return b.ts - a.ts; });
    var hm = {};
    (L.history || []).concat(R.history || []).forEach(function (x) { var k = x.key + ':' + x.ep; if (!hm[k] || x.ts > hm[k].ts) hm[k] = x; });
    var hist = Object.keys(hm).map(function (k) { return hm[k]; }).filter(function (x) {
      return x.ts > (del['h:all'] || 0) && x.ts > (del['h:' + x.key + ':' + x.ep] || 0);
    }).sort(function (a, b) { return b.ts - a.ts; }).slice(0, 200);
    return { progress: prog, list: list, history: hist, deleted: del };
  }
  var syncTimer = null;
  function scheduleSync() { if (!auth()) return; clearTimeout(syncTimer); syncTimer = setTimeout(function () { syncNow(false); }, 2500); }

    // O content_type da plataforma e' movie | series | anime | tv. Nao existe
    // 'live' nem T(T('channel')) no projeto: o token de IPTV ao vivo e' 'tv'.
    // O app ja sabe qual e' cada um — `isVid()` le `kind`, e o progresso guarda
    // o `anime` enxuto ao lado do episodio.
    function contentTypeDe(a) {
      if (!a) return 'movie';
      var k = a.kind || '';
      if (k === 'movie') return 'movie';
      if (k === 'tv') return 'tv';                 // canal de IPTV
      return 'series';                              // serie/anime: tem episodio
    }

    // O perfil da plataforma. O app nao tem perfis: e' um app publico, um
    // assinante = um perfil. O id 1 e' o perfil primario do usuario, criado pelo
    // proprio Supabase quando a conta e' criada.
    var PLAT_PROFILE = 1;

    // progress local {key: {pos, dur, ts}}  <->  watch_progress
    // content_id e' a progress_key. `last_watched` e' epoch em SEGUNDOS, que e'
    // como o app ja guarda `ts` — por isso nao ha conversao aqui, e qualquer
    // mudanca de unidade apareceria como progresso indo para o infinito.
    // progress local {key: {anime, ep, time, dur, ts}} -> watch_progress
    //
    // `time`, e nao `pos`: foi assim que setProg gravou desde sempre. A primeira
    // versao deste mapeador escrevia `p.pos`, que nao existe, e por isso mandava
    // position 0 para tudo — o progresso subia e a plataforma recebia zero.
    //
    // `season` vai nulo: o app nao modela temporada, so o numero do episodio.
    // A funcao so deriva progress_key quando season E episode vem preenchidos,
    // entao com season nulo a chave cai no content_id, que e' o que este app
    // usa de identificador. Envia season sem episode seria pior: a plataforma
    // aceitaria e a chave sairia diferente da local, duplicando o progresso.
    function progParaPlataforma(prog) {
      return Object.keys(prog || {}).map(function (k) {
        var p = prog[k] || {};
        var tipo = contentTypeDe(p.anime);
        var e = { content_id: k, content_type: tipo, position: p.time || 0, duration: p.dur || 0, last_watched: p.ts || 0 };
        if (tipo !== 'movie' && p.ep) e.episode = p.ep;
        return e;
      });
    }
    // O que veio da plataforma nao tem `anime`. A chave carrega o tipo:
    // `a:1535` anime, `m:550` filme, `t:8891` canal. O prefixo ja vem da
    // keyOf() deste app e a migracao de `migrate()` reforca a convencao.
    // Anime se resolve por aniFull(); filme e canal vem do catalogo deste app,
    // que e' outra chamada e fica para depois — enquanto isso o item nao entra
    // na linha, em vez de entrar quebrado.
    function resolverProgressoPuxado() {
      var p = getProg(), chaves = Object.keys(p).filter(function (k) { return !p[k].anime && /^a:\d+$/.test(k); });
      if (!chaves.length) return Promise.resolve(0);
      return Promise.all(chaves.map(function (k) {
        return aniFull(k.slice(2)).then(function (a) {
          if (!a || !a.id) return;
          p[k].anime = slim(a);
          return 1;
        }).catch(function () { return 0; });
      })).then(function (r) {
        store.set('ea_progress', p);
        var n = r.filter(Boolean).length;
        if (n) { renderContinue(); if (state.tab === 'history') renderHistory(); }
        return n;
      });
    }


    function plataformaParaProg(rows) {
      var out = {};
      (rows || []).forEach(function (r) {
        var k = r.progress_key || r.progressKey || r.content_id || r.contentId;
        if (!k) return;
        // Volta no MESMO formato que setProg grava, senao o app le um
        // progresso que ele proprio nao sabe ler.
        out[k] = { anime: null, ep: r.episode || 0, time: r.position || 0, dur: r.duration || 0, ts: r.last_watched || r.lastWatched || 0 };
      });
      return out;
    }
    // list e history sao arrays; a plataforma quer content_id/content_type.
    // A lista e o historico vai para tabelas diferentes, com nomes de campo
    // diferentes: library_items tem `name`, watched_items tem `title`. Enviar
    // `name` para o historico e' aceito e silenciosamente descartado — o item
    // entrava na plataforma sem titulo e sem erro em lugar nenhum.
    function listaParaPlataforma(arr) {
      return (arr || []).map(function (x) {
        var a = x.anime || x;
        return {
          content_id: x.key || keyOf(x),
          content_type: contentTypeDe(a),
          name: a.title || a.name || x.key,
          poster: a.poster || a.img || '',
          added_at: x.ts || 0
        };
      });
    }
    function historicoParaPlataforma(arr) {
      return (arr || []).map(function (x) {
        var a = x.anime || x;
        return {
          content_id: x.key || keyOf(x),
          content_type: contentTypeDe(a),
          title: a.title || a.name || x.key,       // `title`, e nao `name`
          season: null,                             // o app nao modela temporada
          episode: x.ep || 0,
          watched_at: x.ts || 0
        };
      });
    }

    // Sincroniza com a plataforma. Tres chamadas de leitura e ate tres de
    // escrita, em paralelo: cada tabela e' independente e uma falha em uma nao
    // deve impedir as outras — era o que acontecia com o blob unico, onde uma
    // unica chamada levava tudo junto.
    function syncPlataforma() {
      var p = PLAT_PROFILE;
      return Promise.all([
        platPost('/rest/v1/rpc/sync_pull_watch_progress', { p_profile_id: p, p_since_last_watched: 0, p_limit: 100 }).catch(function () { return []; }),
        platPost('/rest/v1/rpc/sync_pull_library', { p_profile_id: p, p_limit: 200, p_offset: 0 }).catch(function () { return []; }),
        platPost('/rest/v1/rpc/sync_pull_watched_items', { p_profile_id: p, p_page: 0, p_page_size: 100 }).catch(function () { return []; })
      ]).then(function (r) {
        var progRemoto = plataformaParaProg(r[0]);
        var local = localData();
        // O merge continua decidindo: o `ts` local manda. A plataforma entra
        // como mais uma fonte, do mesmo jeito que o outro dispositivo entrava.
        var m = mergeData(local, { progress: progRemoto });
        store.set('ea_progress', m.progress);
        var itens = listaParaPlataforma(m.list);
        var hist = historicoParaPlataforma(m.history);
        return Promise.all([
          platPost('/rest/v1/rpc/sync_push_watch_progress', { p_entries: progParaPlataforma(m.progress), p_profile_id: p }),
          itens.length ? platPost('/rest/v1/rpc/sync_push_library_items', { p_items: itens, p_profile_id: p }) : Promise.resolve(),
          hist.length ? platPost('/rest/v1/rpc/sync_push_watched_items', { p_items: hist, p_profile_id: p }) : Promise.resolve()
        ]);
      });
    }

    function syncNow(manual) {
      if (!auth()) return Promise.resolve();
      return syncPlataforma().then(function () {
        // O que veio da plataforma nao tem titulo nem capa. Resolver antes de
        // desenhar: sem isso a linha "Continue Watching" sai com cards vazios.
        return resolverProgressoPuxado();
      }).then(function () {
        if (manual) toast('Synced');
        if (isHomeTab(state.tab)) renderContinue();
        if (state.tab === 'list') renderList();
        if (state.tab === 'history') renderHistory();
      }).catch(function (e) {
        // Token recusado pela plataforma: derruba a sessao, que devolve a pessoa
        // para a tela de login em vez de deixar um app que parece logado e nao
        // sincroniza nada.
        if (e && (e.status === 401 || /token|sign in|expired/i.test(e.message || ''))) {
          platLogout();
          if (state.tab !== 'login') showLogin(T('session.expired'));
        }
        if (manual) toast(T('sync.failed') + (e.message || ''));
      });
    }

  // ======================= SourceIQ: ranks sources from real outcomes on this device (see iq.js) =======================
  var SRC_KEYS = ['animex', 'anikoto', 'animeyubi', 'aniwaves'];
  var iq = window.SourceIQ ? SourceIQ.create({ get: function () { return store.get('ea_iq', null); }, set: function (v) { store.set('ea_iq', v); } })
    : { order: function (k) { return k; }, recordTrace: function () {}, recordPlay: function () {}, status: function () { return { short: '' }; }, rank: function (k) { return k; } };
  function iqOrder() { return iq.order(SRC_KEYS).join(','); }
  function playFailed() {                       // the stream of this source did not (or stopped) play: remember it once per attempt
    var p = state.pPlay;
    if (p && !p.failed && p.key) { p.failed = true; iq.recordPlay(p.key, false); }
  }
  function streamDead() {                       // route switch did not help: refresh a possibly stale prefetched link once, else try the next source
    var d = state.src;
    if (d && d.pre && !state.preRetried && state.anime && !isVid(state.anime)) {
      state.preRetried = true; toast(T('refreshing.the.link'));
      play(state.anime, state.ep, video.currentTime > 5 ? video.currentTime : state.startAt, true, state.srcSkip);
      return true;
    }
    playFailed();
    return nextSource();
  }

  // ======================= API =======================
  // Which backend to use: user-set server (Settings) > the local server that served this page > cloud (Vercel)
  function apiBase() {
    var custom = (store.get('ea_server', '') || '').trim();
    if (custom) return (/^https?:\/\//i.test(custom) ? custom : 'http://' + custom).replace(/\/+$/, '');
    if (/^https?:$/.test(location.protocol) && /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname)) return location.origin;
    return VERCEL_API_URL.replace(/\/+$/, '');
  }
  // ---- Plataforma B1Streaming: login e sync. Nao e' a API deste app. ----
  function platBase() { return PLATFORM_URL.replace(/\/+$/, ''); }
  function platAuth() {
    var a = store.get('ea_plat', null);
    if (a && a.exp && a.exp < Date.now()) {
      // So descarta a sessao quando NAO ha refresh token a perder. Sem esta
      // guarda o proprio boot chamava platAuth() primeiro, o token vencia, e a
      // sessao inteira — refresh token junto — era apagada ANTES da tentativa
      // de renovar. Medido: o aviso nunca aparecia e a tela de login abria sem
      // pedir senha nova.
      if (!a.refresh) store.set('ea_plat', null);
      return null;
    }
    return a && a.access ? a : null;
  }
  function platPost(path, body, opts) {
    opts = opts || {};
    var a = platAuth();
    var h = { 'Content-Type': 'application/json' };
    if (a) h.Authorization = 'Bearer ' + a.access;
    // TEMPO LIMITE. Sem isto, um fetch que nao responde nunca resolve a
    // promessa e o 'Entrando...' fica na tela para sempre — que foi o defeito
    // reportado. AbortController nao existe no Chromium 56 (Tizen 4), entao o
    // cancelamento e' por Promise.race: o fetch perde a corrida, a promessa
    // resolve e a tela sai do loading. Nao e' cancelamento de verdade, a
    // requisicao continua voando, mas evita o travamento.
    var lento = opts.timeout || (path.indexOf('/auth/v1/token') >= 0 ? 20000 : 15000);
    var corrida = new Promise(function (resolve, reject) {
      setTimeout(function () { reject(new Error(T('login.timeout'))); }, lento);
    });
    return Promise.race([
      fetch(platBase() + path, { method: 'POST', headers: h, body: JSON.stringify(body || {}) }),
      corrida
    ])
      .then(function (r) {
        return r.text().then(function (t) {
          var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { j = null; }
          if (!r.ok) {
            var d = (j && (j.error_description || j.msg || j.message || j.error)) || ('HTTP ' + r.status);
            if (r.status === 400 || r.status === 401) d = platHumaniza(r.status, j);
            var e = new Error(d); e.status = r.status; throw e;
          }
          return j;
        });
      });
  }
  // O GoTrue responde `user_not_found` / `invalid_credentials`. Traduzir para a
  // tela evita mostrar json para quem so queria entrar na TV.
  function platHumaniza(status, j) {
    var e = (j && (j.error_description || j.msg)) || '';
    if (/user_not_found|invalid_grant|Invalid login/i.test(e)) return T('login.wrong.credenciais');
    if (/not confirmed|Email not confirmed/i.test(e)) return T('login.not.confirmed');
    if (status === 401) return T('session.expired');
    return e || ('HTTP ' + status);
  }
  function platLogin(usuario, senha) {
    // `username` e' o nome do campo. O backend tambem aceita `email`, que e' o
    // nome antigo do mesmo campo — brands.go mantem os dois de proposito, e o
    // valor dos dois e' o USUARIO, nunca um endereco de e-mail
    // (validSubscriberIdentifier recusa '@').
    return platPost('/auth/v1/token', { username: usuario, password: senha }).then(function (r) {
      if (!r || !r.access_token) throw new Error('Login returned no token.');
      var exp = Date.now() + (r.expires_in ? r.expires_in * 1000 : 30 * 86400 * 1000) - 60000;
      store.set('ea_plat', { access: r.access_token, refresh: r.refresh_token || '', usuario: usuario, exp: exp });
      store.set('ea_auth', null);          // a conta antiga deste app deixa de valer
      // O avatar do catalogo: busca e redesenha o menu quando chega.
      platLimparAvatar();
      platBuscarAvatar().then(function () { paintTabs(); });
      return r;
    });
  }
  // Renova o token em silencio. O access token dura 7 dias (expiresIn=604800 no
  // handleToken) e o refresh token 30. Numa TV nao da' para pedir usuario e
  // senha toda semana, e o backend aceita grant_type=refresh_token devolvendo
  // os tres campos de novo.
  function platRefresh(sessao) {
    // Recebe a sessao em vez de reler o store: quando o token venceu, quem
    // limpou o store pode ser o proprio platAuth() antes desta chamada.
    var a = sessao || store.get('ea_plat', null);
    if (!a || !a.refresh) return Promise.resolve(null);
    return platPost('/auth/v1/token', { grant_type: 'refresh_token', refresh_token: a.refresh }).then(function (r) {
      // Mensagem interna de proposito: este erro sobe para o boot, cujo catch
      // limpa a sessao e mostra a tela de login. Mostrar texto de
      // programador na tela seria pior do que o login sem explicacao.
      if (!r || !r.access_token) throw new Error('refresh sem token');
      var exp = Date.now() + (r.expires_in ? r.expires_in * 1000 : 7 * 86400 * 1000) - 60000;
      store.set('ea_plat', { access: r.access_token, refresh: r.refresh_token || a.refresh,
                            usuario: a.usuario || a.email || '', exp: exp });
      return r;
    });
  }
  // Avatar do menu. Medido antes de escrever:
  //   sync_pull_profiles   -> perfis de quem esta logado, sem argumento, ja com
  //                          avatar_id/avatar_url/avatar_color_hex (testei com
  //                          token de assinante: HTTP 200)
  //   /rest/v1/avatar_catalog -> 41 avatares, e ABRE SEM NENHUMA CHAVE
  //   imagem               -> PLATFORM_URL + image_url = HTTP 200 image/png
  //
  // O host nao e' escolha: a imagem so responde no host do APP (o painel ja
  // errou esse host duas vezes ate acertar), e aqui a PLATFORM_URL ja e' ele.
  //
  // O usuario tem varios perfis com avatares diferentes. O app nao tem o
  // conceito de perfil, entao fica o de menor profile_index — o primario.
  var AVATAR_MENU = { url: '', tentou: false };
  function platBuscarAvatar() {
    if (AVATAR_MENU.tentou) return Promise.resolve(AVATAR_MENU.url);
    AVATAR_MENU.tentou = true;
    var a = platAuth();
    if (!a) return Promise.resolve('');
    var base = platBase();
    var h = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a.access };
    return fetch(base + '/rest/v1/rpc/sync_pull_profiles', { method: 'POST', headers: h, body: '{}' })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (perfis) {
        if (!perfis || !perfis.length) return;
        // o primario: menor profile_index
        perfis.sort(function (x, y) { return (x.profile_index || 0) - (y.profile_index || 0); });
        var escolhido = perfis[0];
        if (!escolhido) return;
        // foto enviada pelo proprio usuario tem prioridade sobre o catalogo
        if (escolhido.avatar_url) { AVATAR_MENU.url = escolhido.avatar_url; return; }
        if (!escolhido.avatar_id) return;
        return fetch(base + '/rest/v1/avatar_catalog', { method: 'GET' })
          .then(function (r) { return r.ok ? r.json() : []; })
          .then(function (lista) {
            for (var i = 0; i < lista.length; i++) {
              if (lista[i] && lista[i].id === escolhido.avatar_id && lista[i].image_url) {
                AVATAR_MENU.url = base + lista[i].image_url;
                return;
              }
            }
          });
      })
      .catch(function () { AVATAR_MENU.url = ''; });
  }
  function platLimparAvatar() { AVATAR_MENU.url = ''; AVATAR_MENU.tentou = false; }
  function platLogout() {
    platLimparAvatar();
    var a = platAuth();
    store.set('ea_plat', null);
    if (a && a.refresh) {
      // revogar o refresh e' melhor-esforco: se a rede falhar, o token curto
      // morre sozinho e o logout local ja aconteceu.
      platPost('/auth/v1/logout', {}).catch(function () {});
    }
  }

  function api(params, opts) {
    opts = opts || {};
    var amId = (params.action === 'sources' && params.id) || (params.action === 'subs' && params.anilist) || '';
    if (amId && !opts.hasAm) {
      return aniFull(amId).then(function (am) {
        var p2 = {}; Object.keys(params).forEach(function (k) { p2[k] = params[k]; });
        if (am) p2.am = am;
        return api(p2, { body: opts.body, hasAm: true, signal: opts.signal });
      });
    }
    var qs = Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
    var headers = {}, au = auth(), init = { headers: headers };
    if (opts.signal) init.signal = opts.signal;
    // Sync nao passa mais por aqui: foi para a plataforma (syncPlataforma).
      // Sobra `me`, que a API deste app ainda usa. O token da plataforma nao
      // e' enviado para esta API — e' de outro projeto e nao significa nada aqui.
    if (opts.body) { init.method = 'POST'; headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opts.body); }
    var aniAct = /^(home|trending|search)$/.test(params.action);
    var ckey = /^(search|trending|movies_search)$/.test(params.action) && !opts.body ? qs : null;
    if (ckey && apiCache[ckey] && Date.now() - apiCache[ckey].t < 120000) return Promise.resolve(apiCache[ckey].d);       // same search again within 2 min
    // A server that AniList blocks (Cloudflare Workers) is skipped for 10 minutes: ask AniList from the device straight away (saves a failing round trip)
    if (aniAct && Date.now() < (store.get('ea_aldirect', 0) || 0)) return aniDirect(params).catch(function () { return remote(); });
    return remote();
    function remote() {
      return fetch(apiBase() + '/api?' + qs, init).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) { var er = new Error(j.error || 'HTTP ' + r.status); er.data = j; er.status = r.status; er.nojson = !Object.keys(j).length; throw er; }
          return j;
        });
      }).then(function (j) {
        if (ckey) { apiCache[ckey] = { t: Date.now(), d: j }; var ks = Object.keys(apiCache); if (ks.length > 12) delete apiCache[ks[0]]; }
        return j;
      }).catch(function (e) {
        // Some hosts (e.g. Cloudflare Workers) get blocked by AniList: ask AniList straight from the device instead
        if (aniAct && !(e && e.name === 'AbortError')) {
          if (/403/.test(e.message || '')) store.set('ea_aldirect', Date.now() + 10 * 60 * 1000);
          return aniDirect(params).catch(function () { throw e; });
        }
        throw e;
      });
    }
  }
  var apiCache = {};
  // Full AniList record, handed to the backend so it never has to reach AniList itself (Cloudflare Workers get blocked there)
  // Kept on the device (12 h; 2 h while a show is airing) so opening a show again costs no AniList request at all
  var AM_FIELDS = 'id idMal title{english romaji native} status format episodes seasonYear startDate{year month day} genres synonyms nextAiringEpisode{episode airingAt timeUntilAiring}';
  var amCache = {}, amInflight = {};
  function amGet(id) {
    if (amCache[id] !== undefined) return amCache[id];
    var all = store.get('ea_am', {}), e = all[id];
    if (e && Date.now() < e.x) return (amCache[id] = e.v);
    return undefined;
  }
  function amPut(id, media) {
    var v = JSON.stringify(media); amCache[id] = v;
    var all = store.get('ea_am', {}), now = Date.now(), keys = Object.keys(all);
    all[id] = { v: v, x: now + (media && media.status === 'RELEASING' ? 2 : 12) * 3600000 };
    if (keys.length > 80) keys.sort(function (a, b) { return all[a].x - all[b].x; }).slice(0, keys.length - 80).forEach(function (k) { delete all[k]; });
    store.set('ea_am', all); return v;
  }
  function aniFull(id) {
    if (!id || isNaN(id)) return Promise.resolve('');
    var c = amGet(id); if (c !== undefined) return Promise.resolve(c);
    if (amInflight[id]) return amInflight[id];
    return (amInflight[id] = aniQuery('query($id:Int){Media(id:$id,type:ANIME){' + AM_FIELDS + '}}', { id: Number(id) })
      .then(function (d) { delete amInflight[id]; return amPut(id, d.Media); }, function () { delete amInflight[id]; return ''; }));
  }
  var AL_F = 'id title{romaji english} coverImage{extraLarge large color} bannerImage description(asHtml:false) idMal episodes nextAiringEpisode{episode} format seasonYear startDate{year month day} averageScore status genres synonyms popularity isAdult';
  // Episodes aired in the last 7 days -> "Popular This Week" (most popular shows with a new episode) and "New Releases" (newest first)
  function weekRows(d) {
    var sched = [].concat((d.week && d.week.airingSchedules) || [], (d.week2 && d.week2.airingSchedules) || []), seen = {}, latest = [];
    sched.forEach(function (x) { var m = x.media; if (!m || m.isAdult || seen[m.id]) return; seen[m.id] = 1; latest.push({ m: m, at: x.airingAt, pop: m.popularity || 0 }); });
    return { pop: latest.slice().sort(function (a, b) { return b.pop - a.pop; }).slice(0, 20).map(function (x) { return aniMap(x.m); }),
             fresh: latest.filter(function (x) { return x.pop >= 2000; }).sort(function (a, b) { return b.at - a.at; }).slice(0, 20).map(function (x) { return aniMap(x.m); }) };
  }
  // AniList's `season` is SPRING, SUMMER, FALL or WINTER - the calendar slot, not which season of the show this is -
  // so it cannot say that Attack on Titan Season 2 is the second one. It is not in the API at all. The number is in
  // the title, because that is how a split season is named: "Attack on Titan Season 2", "My Hero Academia Season 3",
  // "Attack on Titan Final Season Part 2". A final season with no number is the fourth, which is where TMDB files it.
  function aniTemp(titulo) {
    var t = String(titulo || ''), m;
    if ((m = t.match(/final\s+season\s+part\s*(\d+)/i))) return Number(m[1]) + 3;
    if (/final\s+season/i.test(t)) return 4;
    if ((m = t.match(/(?:season|cour)\s*(\d+)/i))) return Number(m[1]);
    return null;
  }
  function aniMap(m) {
    return { id: m.id, mal: m.idMal || null, kind: 'anime', title: m.title.english || m.title.romaji, titleRomaji: m.title.romaji,
      cover: m.coverImage.extraLarge || m.coverImage.large, coverSm: m.coverImage.large || null, banner: m.bannerImage || null, color: m.coverImage.color || null,
      description: (m.description || '').replace(/<[^>]+>/g, '').trim(),
      episodes: m.episodes || (m.nextAiringEpisode ? m.nextAiringEpisode.episode - 1 : null), format: m.format, year: m.seasonYear,
        season: aniTemp(m.title.english || m.title.romaji || ''),
        premier: m.startDate ? Date.UTC(m.startDate.year || 1970, (m.startDate.month || 1) - 1, m.startDate.day || 1) : null,
      status: m.status, genres: m.genres || [], synonyms: (m.synonyms || []).filter(function (x) { return /^[\x20-\x7e]+$/.test(x); }).slice(0, 4),
      score: m.averageScore ? (m.averageScore / 10).toFixed(1) : null };
  }
  // ---- AniList from the device: ONE queue for every request (AniList allows 30 requests a minute per IP and answers 429 above that) ----
  // Requests run one at a time, spaced out when AniList says few are left (X-RateLimit-Remaining), and a 429 waits Retry-After seconds and tries again (twice).
  var alQ = { busy: false, list: [], until: 0, last: 0 };
  function alSend(body, token) {
    return new Promise(function (resolve, reject) { alQ.list.push({ body: body, token: token, resolve: resolve, reject: reject, tries: 0 }); alPump(); });
  }
  function alPump() {
    if (alQ.busy || !alQ.list.length) return;
    var job = alQ.list[0], now = Date.now(), wait = Math.max(alQ.until - now, alQ.last + 120 - now, 0);
    if (wait > 0) { alQ.busy = true; setTimeout(function () { alQ.busy = false; alPump(); }, wait); return; }
    alQ.busy = true; alQ.last = now;
    var h = { 'Content-Type': 'application/json', Accept: 'application/json' }; if (job.token) h.Authorization = 'Bearer ' + job.token;
    fetch('https://graphql.anilist.co', { method: 'POST', headers: h, body: job.body }).then(function (r) {
      var rem = parseInt(r.headers.get('X-RateLimit-Remaining'), 10), reset = parseInt(r.headers.get('X-RateLimit-Reset'), 10);
      if (r.status === 429) {
        var ra = parseInt(r.headers.get('Retry-After'), 10); if (!(ra > 0)) ra = reset > 0 ? Math.max(1, reset - Math.floor(Date.now() / 1000)) : 30;
        alQ.until = Date.now() + Math.min(ra, 65) * 1000;
        if (job.tries++ < 2) { if (ra > 3) toast(T('anilist.is.busy.retrying.in') + ra + 's'); return 'retry'; }
        var e = new Error('AniList is busy (too many requests) — try again in a minute'); e.status = 429; throw e;
      }
      if (rem >= 0 && rem <= 3) alQ.until = Date.now() + (rem <= 1 ? 8000 : 2500);       // nearly out: slow down instead of hitting the wall
      return r.json().catch(function () { return {}; }).then(function (j) { j.__status = r.status; return j; });
    }).then(function (j) {
      alQ.busy = false;
      if (j === 'retry') { alPump(); return; }
      alQ.list.shift(); job.resolve(j); alPump();
    }, function (err) { alQ.busy = false; alQ.list.shift(); job.reject(err); alPump(); });
  }
  function aniQuery(query, vars) {
    return alSend(JSON.stringify({ query: query, variables: vars || {} })).then(function (j) {
      if (!j.data) throw new Error(j.errors && j.errors[0] && j.errors[0].message ? 'AniList: ' + j.errors[0].message : 'AniList unavailable'); return j.data; });
  }
  function aniDirect(p) {
    var shelf = function (a, args) { return a + ':Page(perPage:20){media(type:ANIME,isAdult:false,' + args + '){...F}}'; };
    if (p.action === 'home') {
      var hc = store.get('ea_homec', null);
      if (hc && Date.now() - hc.t < 15 * 60000 && hc.d && hc.d.rows) return Promise.resolve(hc.d);       // one home request per 15 min at most
      var mo = new Date().getUTCMonth(), season = ['WINTER', 'SPRING', 'SUMMER', 'FALL'][Math.floor(mo / 3)];
      var now = Math.floor(Date.now() / 1000), sch = function (a, pg) { return a + ':Page(page:' + pg + ',perPage:50){airingSchedules(airingAt_greater:$a,airingAt_lesser:$b,sort:TIME_DESC){airingAt media{...F}}}'; };
      var q = 'query($season:MediaSeason,$year:Int,$a:Int,$b:Int){' + [sch('week', 1), sch('week2', 2), shelf('trending', 'sort:TRENDING_DESC'), shelf('season', 'season:$season,seasonYear:$year,sort:POPULARITY_DESC'),
        shelf('top', 'sort:SCORE_DESC'), shelf('action', 'genre:"Action",sort:POPULARITY_DESC'), shelf('romance', 'genre:"Romance",sort:POPULARITY_DESC'),
        shelf('comedy', 'genre:"Comedy",sort:POPULARITY_DESC'), shelf('fantasy', 'genre:"Fantasy",sort:POPULARITY_DESC')].join(' ') + '} fragment F on Media{' + AL_F + '}';
      return aniQuery(q, { season: season, year: new Date().getUTCFullYear(), a: now - 7 * 86400, b: Math.floor(now / 600) * 600 }).then(function (d) {
        var names = [['trending', 'Trending Now'], ['season', 'Popular This Season'], ['top', 'Top Rated'], ['action', 'Action'], ['romance', 'Romance'], ['comedy', 'Comedy'], ['fantasy', 'Fantasy']];
        var rows = names.map(function (n) { return { title: n[1], items: ((d[n[0]] && d[n[0]].media) || []).map(aniMap) }; });
        var w = weekRows(d); rows.splice(1, 0, { title: 'Popular This Week', items: w.pop }, { title: 'New Releases', items: w.fresh });
        var out = { rows: rows.filter(function (r) { return r.items.length; }) };
        store.set('ea_homec', { t: Date.now(), d: out });
        return out;
      }, function (e) { if (hc && hc.d && hc.d.rows) return hc.d; throw e; });          // AniList busy: last home page is better than an error
    }
    var term = p.action === 'search' ? p.q : '', genre = p.action === 'search' ? p.genre : '';
    return aniQuery('query($s:String,$g:String,$sort:[MediaSort]){Page(perPage:30){media(type:ANIME,search:$s,genre:$g,sort:$sort,isAdult:false){' + AL_F + '}}}',
      { s: term || undefined, g: genre || undefined, sort: [term ? 'SEARCH_MATCH' : (p.action === 'trending' ? 'TRENDING_DESC' : 'POPULARITY_DESC')] }).then(function (d) {
      return { results: d.Page.media.map(aniMap) };
    });
  }
  function toast(t) {
    var e = $('toast'); e.textContent = t; e.className = 'on';
    clearTimeout(toast.t); toast.t = setTimeout(function () { e.className = ''; }, 2400);
  }

  // ======================= Cards & rows =======================
  function card(a, extra) {
    var c = el('div', 'card focusable');
    var p = el('div', 'poster');
    var img = el('img'); img.alt = '';
    img.onload = function () { img.className = 'ld'; };
    img.onerror = function () { if (img.__alt) { var u = img.__alt; img.__alt = null; img.src = u; } else img.style.display = 'none'; };
    lazyImg(img, (a.coverSm && a.coverSm !== a.cover) ? a.coverSm : a.cover, a.cover);
    p.appendChild(img);
    var movie = a.kind === 'movie';
    if (extra && extra.cont) {
      p.appendChild(el('div', 'badge ep', movie ? 'RESUME' : epLabel(a, extra.ep)));
      if (extra.dur) p.appendChild(el('div', 'pbar', '<i style="width:' + Math.min(100, extra.time / extra.dur * 100) + '%"></i>'));
    } else if (extra && extra.al) {
      p.appendChild(el('div', 'badge ep al', 'EP ' + extra.ep));
    } else if (extra && extra.hist) {
      p.appendChild(el('div', 'badge ep', movie ? T('d.movie.badge') : epLabel(a, extra.ep)));
    } else if (a.score) p.appendChild(el('div', 'badge', '★ ' + esc(a.score)));
    if (extra && (extra.cont || extra.hist)) p.appendChild(el('button', 'cx', '✕'));
    c.appendChild(p);
    c.appendChild(el('div', 'ct', esc(a.title)));
    c.__anime = a;
    if (extra && extra.cont) { c.__cont = extra; }
    if (extra && extra.hist) { c.__hist = extra; }
    return c;
  }
  // Pictures load only when their card is near the screen (IntersectionObserver: Chromium 51+, so Tizen 4 too); everything else waits.
  // A remote moves one card at a time, so the next few cards in a row are loaded when a card gets focus (see setFocus).
  var lazyIO = window.IntersectionObserver ? new IntersectionObserver(function (ents) {
    ents.forEach(function (en) { if (en.isIntersecting || en.intersectionRatio > 0) { lazyIO.unobserve(en.target); loadImg(en.target); } });
  }, { rootMargin: '400px 0px 400px 0px' }) : null;
  function loadImg(img) { if (img.__src) { var u = img.__src; img.__src = null; img.src = u; } }
  function lazyImg(img, url, alt) {
    img.__alt = alt && alt !== url ? alt : null;
    if (!url) return;
    if (!lazyIO) { img.src = url; return; }
    img.__src = url; lazyIO.observe(img);
  }
  function warmNear(e) {                                             // focused card: load it and its next 5 neighbours in the row
    var n = e, i = 0;
    while (n && i < 6) { var im = n.querySelector && n.querySelector('img'); if (im && im.__src) { if (lazyIO) lazyIO.unobserve(im); loadImg(im); } n = n.nextSibling; i++; }
  }
  function skeletonRows() {
    var rows = $('rows'); rows.innerHTML = '';
    for (var r = 0; r < 2; r++) {
      var row = el('div', 'row skel', '<div class="rowhead"><h3>&nbsp;</h3></div>');
      var t = el('div', 'track');
      for (var i = 0; i < 9; i++) t.appendChild(el('div', 'card', '<div class="poster"></div><div class="ct">.</div>'));
      row.appendChild(t); rows.appendChild(row);
    }
  }
  function addRow(title, items, contMode) {
    var row = el('div', 'row');
    var head = el('div', 'rowhead', '<h3>' + esc(title) + '</h3><div class="rowbtns"><button class="rowbtn" data-dir="-1">&#8249;</button><button class="rowbtn" data-dir="1">&#8250;</button></div>');
    var track = el('div', 'track');
    items.forEach(function (it) {
      track.appendChild(contMode ? card(it.anime, { cont: true, ep: it.ep, time: it.time, dur: it.dur }) : card(it));
    });
    row.appendChild(head); row.appendChild(track);
    $('rows').appendChild(row);
  }

  // ======================= Home =======================
  function loadHome(force) {
    var m = state.mode;
    $('homeMsg').innerHTML = '';
    if (!force && state.cache[m]) return renderHome(state.cache[m]);
    state.hero = []; clearInterval(state.heroTimer);
    skeletonRows();
    api(m === 'anime' ? { action: 'home' } : m === 'tv' ? { action: 'movies_home', type: 'series' } : { action: 'movies_home' }).then(function (d) {
      if (d.rows && d.rows.length > 1) state.cache[m] = d;
      if (m === state.mode) renderHome(d);
    }).catch(function (e) {
      if (m !== state.mode) return;
      $('rows').innerHTML = '';
      var unset = VERCEL_API_URL.indexOf('YOUR_VERCEL') === 0;
      $('homeMsg').innerHTML = esc(unset ? 'Set VERCEL_API_URL in main.js' : 'Could not load ' + (m === 'movies' ? 'movies' : m === 'tv' ? 'TV shows' : 'anime') + ': ' + e.message) +
        '<button class="retry focusable" id="retryHome">Retry</button>';
      if (isHomeTab(state.tab)) setFocus($('retryHome'));
    });
  }
  function renderHome(d) {
    $('rows').innerHTML = ''; $('homeMsg').innerHTML = '';
    var rows = d.rows || [];
    renderContinue();
    rows.forEach(function (r) { addRow(r.title, r.items); });
    var feat = [];
    (rows[0] ? rows[0].items : []).forEach(function (a) { if (a.banner && feat.length < 6) feat.push(a); });
    if (!feat.length && rows[0]) feat = rows[0].items.slice(0, 5);
    setHeroList(feat);
    if (isHomeTab(state.tab) && state.view === state.tab) setFocus($('heroPlay'));
  }
  function renderContinue() {
    var old = $('rows').querySelector('.row.cont');
    if (old) old.parentNode.removeChild(old);
    var c = continueItems();
    if (!c.length) return;
    addRow(T('d.continue.watching'), c, true);
    var rows = $('rows'), last = rows.lastChild;
    last.className += ' cont';
    rows.insertBefore(last, rows.firstChild);
  }
  var renderContinue0 = renderContinue;
  renderContinue = function () { renderContinue0(); renderAlRow(); };

  function setHeroList(list) {
    state.hero = list; state.heroIdx = 0;
    var dots = $('heroDots'); dots.innerHTML = '';
    list.forEach(function () { dots.appendChild(el('i')); });
    showHero(0, true);
    clearInterval(state.heroTimer);
    if (list.length > 1 && !LITE && store.get('ea_hero', true) !== false) state.heroTimer = setInterval(function () {
      if (isHomeTab(state.view) && state.view === state.tab) showHero((state.heroIdx + 1) % state.hero.length);
    }, 9000);
  }
  function showHero(i, instant) {
    var a = state.hero[i]; if (!a) return;
    var body = $('heroBody'), bg = $('heroBg');
    function paint() {
      state.heroIdx = i;
      bg.style.backgroundImage = 'url("' + (a.banner || a.cover) + '")';
      if (!a.banner) bg.style.backgroundPosition = 'center 20%';
      var movie = isVid(a);
      $('heroTags').innerHTML = '<span class="tag hot">#' + (i + 1) + (movie ? ' Popular' : ' Trending') + '</span>' +
        (a.genres || []).slice(0, 3).map(function (g) { return '<span class="tag">' + esc(g) + '</span>'; }).join('');
      $('heroTitle').textContent = a.title;
      $('heroMeta').innerHTML = (a.score ? '<span class="score">★ ' + esc(a.score) + '</span>' : '') +
        [a.format, a.year, movie ? a.runtime : (a.episodes ? a.episodes + T('eps') : '')].filter(Boolean).map(esc).map(function (x) { return '<span>' + x + '</span>'; }).join('') +
        (movie ? '' : '<span class="tag">ENG SUB</span>');
      $('heroDesc').textContent = a.description;
      var p = progOf(a);
      $('heroPlay').innerHTML = ic('play') + (isTv(a) ? (p ? T('d.continue') + ' ' + epLabel(a, p.ep) : T('d.play') + ' ' + epLabel(a, 1001)) : movie ? (p ? T('d.resume') : T('d.playmovie')) : (p ? T('d.continue') + ' ' + epLabel(a, p.ep) : T('d.play') + ' ' + epLabel(a, 1)));
      $('heroInfo').innerHTML = ic('info') + T('more.info');
      var dots = $('heroDots').children;
      for (var k = 0; k < dots.length; k++) dots[k].className = k === i ? 'on' : '';
      body.className = ''; bg.className = '';
    }
    if (instant || LITE) return paint();
    body.className = 'swap'; bg.className = 'swap';
    setTimeout(paint, 380);
  }

  // ======================= Tabs =======================
  var VIEW_OF = { home: 'viewHome', movies: 'viewHome', tv: 'viewHome', live: 'viewLive', search: 'viewSearch', list: 'viewList', history: 'viewHistory', account: 'viewAccount', settings: 'viewSettings' };
  var TAB_ICON = { home: 'home', movies: 'film', tv: 'tv', live: 'live', search: 'search', list: 'list', history: 'history', account: 'person', settings: 'gear' };
  // Avatar do menu de perfil. A plataforma NAO tem imagem: avatar_url esta
  // vazio em 100% dos perfis e nao existe endpoint que o devolva (medido).
  // O que existe e' avatar_color_hex e um avatar_id symbolic. Entao isto e'
  // um avatar GERADO do usuario: a mesma pessoa recebe sempre a mesma cor,
  // porque a matematica nao depende de nada externo.
  function avatarDoUsuario(nome) {
    var n = String(nome || '').trim() || '?';
    var h = 0, i;
    for (i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) % 360;
    return '<span class="avatar" style="background:hsl(' + h + ',62%,42%)">' + esc(n.charAt(0).toUpperCase()) + '</span>';
  }
  function paintTabs() {
    var tabs = document.querySelectorAll('.tab'), names = { home: T('nav.anime'), movies: T('nav.movies'), tv: T('nav.tv'), live: T('nav.live'), search: T('nav.search'), list: T('nav.list'), history: T('nav.history'), account: auth() ? auth().username : T('nav.account'), settings: T('nav.settings') };
    for (var i = 0; i < tabs.length; i++) {
      var t = tabs[i].getAttribute('data-tab');
      // Na conta, o boneco vira avatar. Nas outras, o icone segue como esta.
      var marca;
      if (t === 'account' && AVATAR_MENU.url) marca = '<img class="avatar" src="' + esc(AVATAR_MENU.url) + '" alt="">';
      else if (t === 'account') marca = avatarDoUsuario(auth() && auth().username);
      else marca = ic(TAB_ICON[t]);
      tabs[i].innerHTML = marca + '<span class="tl">' + esc(names[t]) + '</span>';
      tabs[i].className = 'tab focusable' + (t === state.tab ? ' active' : '') + (tabs[i] === state.focusEl ? ' focused' : '');
      tabs[i].__tab = t;
    }
  }  function showLogin(msg, bad) {
    // Depois de entrar a tela de login deixa de ser uma tela. Sem esta guarda,
    // qualquer caminho que passasse por aqui — voltar, um 401, um erro — trazia
    // o login de volta para quem ja estava logado.
    if (platAuth()) { showTab('home', true); return; }
    ['viewHome', 'viewSearch', 'viewList', 'viewHistory', 'viewAccount', 'viewSettings', 'viewLive'].forEach(function (id) {
      if ($(id)) $(id).className = 'view hidden';
    });
    var v = $('viewLogin'); if (!v) return;
    v.className = 'view';
    state.view = 'login';

    // Sem menu: a tela de login e' a primeira coisa que a pessoa ve, e o

    // menu sugere que ela ja entrou. hidden usa display:none!important, que e'

    // o que a Tizen 4 (Chromium 56) entende sem sorte.

    var nav = $('nav'); if (nav) nav.className = 'hidden';
    // O texto desta tela tambem vem do dicionario. Hardcodar no HTML era o
  // caminho rapido e errado: o resto do app traduz tudo por T(), e uma tela de
  // login em ingles num app com pt/es nao passa.
  if ($('loginTitle')) $('loginTitle').textContent = T('login.title');
  if ($('loginHint')) $('loginHint').textContent = T('login.hint');
  if ($('accUser')) $('accUser').placeholder = T('login.user');
  if ($('accPass')) $('accPass').placeholder = T('login.password');
  $('accLogin').innerHTML = ic('check') + T('sign.in');
    if (msg !== undefined) accMsg(msg, bad);
    setFocus($('accUser'));
    if (!IS_TV) $('accUser').focus();
  }
  // A viewHome nasce oculta no HTML (para nao piscar a home antes do JS), entao
  // quem tem de mostrar e' quem escondeu: o gate da propria tela de login.
  // O gate em showTab continua la para a navegacao — os dois sao necessarios,
  // um para a primeira pintura e o outro para cada troca de aba.
  function hideLogin() {
    var nav = $('nav'); if (nav && nav.className === 'hidden') nav.className = '';
    var v = $('viewLogin'); if (v) v.className = 'view hidden';
    // NAO chama showTab aqui. showTab chama hideLogin, entao um showTab aqui
    // fecha o ciclo: na primeira vez que alguem entrava na home a pilha
    // estourava em "Maximum call stack size exceeded" e a tela ficava em branco
    // — login escondido E home escondida, sem nenhum erro na tela. Quem mostra
    // a home depois do login e' o doAuth, que ja chama showTab.
  }


  function showTab(t, focusContent) {
    // O gate. Sem credencial da plataforma NAO entra em nenhuma tela: e' aqui
    // que o app abria direto na home. Fica em showTab, e nao no boot, para nao
    // depender de qual chamada initialize a tela — qualquer caminho que tente
    // abrir uma aba passa por esta linha.
    // Sem credencial, so o proprio login aparece. Com credencial, 'login' deixa
        // de ser destino: quem pede vai pra home em vez de ver o formulario.
        if (!platAuth()) { if (t !== 'login') { showLogin(); return; } }
        else if (t === 'login') { showTab('home', true); return; }
    hideLogin();
    var prev = state.tab;
    state.tab = t; state.view = t;
    if (t === 'home') state.mode = 'anime';
    if (t === 'movies') state.mode = 'movies';
    if (t === 'tv') state.mode = 'tv';
    var shown = VIEW_OF[t];
    ['viewHome', 'viewSearch', 'viewList', 'viewHistory', 'viewAccount', 'viewSettings', 'viewLive'].forEach(function (id) {
      $(id).className = 'view' + (id === shown ? '' : ' hidden');
    });
    $('nav').className = t === 'live' || activeView().scrollTop > 40 ? 'solid' : '';
    paintTabs();
    if (isHomeTab(t)) {
      if (state.hero.length && state.cache[state.mode] && prev === state.tab) { renderContinue(); showHero(state.heroIdx, true); }
      else loadHome();
    }
    if (t === 'search') {
      state.smode = state.smode || state.mode; paintTypeChips();
      if (!$('searchGrid').children.length && !$('searchMsg').textContent) runSearch();
      if (focusContent !== false) { setFocus($('searchInput')); if (!IS_TV) $('searchInput').focus(); }
    }
    if (t === 'live' && EA.live) EA.live.show(focusContent);
    if (t === 'list') renderList();
    if (t === 'history') renderHistory();
    if (t === 'account') renderAccount();
    if (t === 'settings') { paintTipsBtn(); paintSetCards(); paintTmdb(); paintSetSubs(); paintSettingsApp(); $('serverInput').value = store.get('ea_server', ''); $('setUsing').textContent = T('currently.using') + apiBase(); $('setSave').innerHTML = ic('check') + 'Save'; $('setTest').innerHTML = ic('play') + T('test.streams'); $('setReset').innerHTML = 'Reset'; if (focusContent !== false) setFocus($('setAppUi').firstChild); }
    if (focusContent && isHomeTab(t)) setFocus($('heroPlay'));
    if (focusContent && t === 'list') { var f = $('listGrid').firstChild; if (f) setFocus(f); }
    if (focusContent && t === 'history') { var hb = $('clearHist'); setFocus($('histGrid').firstChild || hb); }
    if (focusContent && t === 'account') setFocus($(auth() ? 'accSync' : 'accUser'));
  }
  function renderList() {
    var l = store.get('ea_list', []), g = $('listGrid'); g.innerHTML = '';
    $('listMsg').textContent = l.length ? '' : 'Your list is empty. Open a title and choose “My List” to save it here.';
    l.forEach(function (a) { g.appendChild(card(a)); });
  }
  function renderHistory() {
    var h = getHist(), g = $('histGrid'); g.innerHTML = '';
    $('histMsg').textContent = h.length ? '' : T('nothing.watched.yet');
    $('clearHist').innerHTML = T('clear.all.history');
    h.forEach(function (it) { g.appendChild(card(it.anime, { hist: true, ep: it.ep, key: it.key })); });
  }
  function renderAccount() {
    var au = auth();
    $('accOut').className = au ? 'hidden' : '';
    $('accIn').className = au ? '' : 'hidden';
    $('accLogin').innerHTML = ic('check') + T('sign.in');    $('accSync').innerHTML = ic('history') + T('sync.now'); $('accLogout').innerHTML = T('sign.out');
    $('accWho').textContent = au ? 'Signed in as ' + au.username : '';
    renderAniList();
  }
  function accMsg(t, bad) { $('accMsg').textContent = t || ''; $('accMsg').className = 'accmsg' + (bad ? ' bad' : ''); }
  function doAuth() {
    var usuario = $('accUser').value.trim(), pw = $('accPass').value;
    if (!usuario || !pw) { accMsg(T('login.need.fields'), true); return; }
    accMsg(T('login.signing.in'));
    platLogin(usuario, pw).then(function () {
      $('accPass').value = '';
      accMsg('');
      toast(T('welcome') + ', ' + usuario);   // t() nao interpola: chave sem {placeholder} + concatena
      syncNow(true);
      // Sempre a home depois de entrar. Antes era
      // `state.tab === 'login' ? 'home' : state.tab`, e 'login' nunca e' uma aba —
      // quem vinha de 'account' voltava para 'account' em vez de cair na home.
      showTab('home', true);
    }).catch(function (e) { accMsg(e.message, true); });
  }
  function logout() { store.set('ea_auth', null); paintTabs(); renderAccount(); accMsg(''); toast(T('signed.out')); setFocus($('accUser')); }

  // ======================= AniList (optional link to the user's AniList account) =======================
  // The TV shows a code; the user signs in on a phone/laptop at <server>/link.html. AniList calls go straight to graphql.anilist.co.
  var AL_GQL = 'https://graphql.anilist.co';
  state.alProg = {};                                     // AniList progress by media id (from the user's list)
  function alAuth() {
    var a = store.get('ea_anilist', null);
    if (a && a.exp && a.exp < Date.now()) { store.set('ea_anilist', null); return null; }
    return a && a.token ? a : null;
  }
  function alAutoOn() { return store.get('ea_al_auto', true) !== false; }
  function alGql(query, vars) {
    var a = alAuth(); if (!a) return Promise.reject(new Error('AniList is not linked'));
    return alSend(JSON.stringify({ query: query, variables: vars || {} }), a.token).then(function (j) {
      if (j.__status === 401 || (j.errors && /invalid token|unauthorized/i.test(j.errors[0].message || ''))) { store.set('ea_anilist', null); renderAniList(); throw new Error('AniList sign-in expired — link it again in Account'); }
      if (j.errors && j.errors.length) throw new Error(j.errors[0].message);
      if (!j.data) throw new Error('AniList HTTP ' + j.__status);
      return j.data;
    });
  }
  function alLoadViewer() {
    return alGql('query{Viewer{id name avatar{medium}}}').then(function (d) {
      var a = alAuth(); if (!a) return;
      a.id = d.Viewer.id; a.name = d.Viewer.name; store.set('ea_anilist', a);
      renderAniList(); return a;
    });
  }
  function renderAniList() {
    var a = alAuth();
    $('alWho').textContent = a ? T('linked.to.anilist.as') + (a.name || '…') + T('episodes.you.finish.here.update.your.anilist.progress')
      : 'Link your AniList account to update your watch progress automatically and see your AniList “Watching” list on the home page.';
    $('alLink').innerHTML = a ? ic('history') + T('refresh.56e3') : ic('plus') + T('link.anilist');
    $('alAuto').innerHTML = T('auto.update') + (alAutoOn() ? 'On' : 'Off');
    $('alAuto').style.display = a ? '' : 'none';
    $('alUnlink').innerHTML = 'Unlink';
    $('alUnlink').style.display = a ? '' : 'none';
  }
  function alStopPoll() { clearInterval(state.alPoll); state.alPoll = null; $('alLinkBox').className = 'hidden'; }
  function alStartLink() {
    if (alAuth()) { alLoadViewer().then(function () { toast(T('anilist.refreshed')); state.alRowAt = 0; }).catch(function (e) { toast(e.message); }); return; }
    // a laptop browser on the app's own site can sign in right here
    if (!IS_TV && /^https?:$/.test(location.protocol) && location.origin === apiBase()) { location.href = '/link.html?local=1'; return; }
    accMsg('');
    api({ action: 'al_start' }).then(function (r) {
      $('alUrl').textContent = r.url.replace(/^https?:\/\//, ''); $('alCode').textContent = r.code;
      if (EA.qr) EA.qr($('alQr'), r.url + '?code=' + r.code);                       // phone: scan instead of typing the address
      $('alWait').textContent = r.persistent ? 'Waiting for you to sign in…' : 'Waiting… (tip: add a KV namespace named STORE to the Worker if linking never completes)';
      $('alLinkBox').className = '';
      clearInterval(state.alPoll);
      var until = Date.now() + r.expiresIn * 1000;
      state.alPoll = setInterval(function () {
        if (Date.now() > until) { alStopPoll(); toast(T('the.code.expired.try.again')); return; }
        api({ action: 'al_poll', code: r.code }).then(function (p) {
          if (p.status === 'ok') {
            alStopPoll();
            store.set('ea_anilist', { token: p.token, exp: p.expiresIn ? Date.now() + p.expiresIn * 1000 : 0 });
            alLoadViewer().then(function (a) { toast(T('anilist.linked') + (a && a.name ? ' — hi ' + a.name : '')); state.alRowAt = 0; }).catch(function (e) { toast(e.message); });
          } else if (p.status === 'expired') { alStopPoll(); toast(T('the.code.expired.try.again')); }
        }).catch(function () {});
      }, 4000);
    }).catch(function (e) { toast(e.message); $('alWho').textContent = e.message; });
  }
  function alUnlink() { alStopPoll(); store.set('ea_anilist', null); state.alProg = {}; state.alRowAt = 0; renderAniList(); toast(T('anilist.unlinked')); }
  // Home: the user's AniList "Watching" list
  var AL_LIST_Q = 'query($u:Int){MediaListCollection(userId:$u,type:ANIME,status_in:[CURRENT,REPEATING],sort:UPDATED_TIME_DESC){lists{entries{progress media{' + AL_F + '}}}}}';
  function renderAlRow() {
    var a = alAuth();
    var old = $('rows').querySelector('.row.alrow'); if (old) old.parentNode.removeChild(old);
    if (!a || !a.id || state.mode !== 'anime') return;
    function draw(items) {
      if (!items.length || state.mode !== 'anime') return;
      var o2 = $('rows').querySelector('.row.alrow'); if (o2) o2.parentNode.removeChild(o2);
      var rows = $('rows'), row = el('div', 'row alrow');
      row.appendChild(el('div', 'rowhead', '<h3>AniList · Watching</h3><div class="rowbtns"><button class="rowbtn" data-dir="-1">&#8249;</button><button class="rowbtn" data-dir="1">&#8250;</button></div>'));
      var track = el('div', 'track');
      items.forEach(function (it) { var c = card(it.anime, { al: true, ep: it.next }); track.appendChild(c); });
      row.appendChild(track);
      var cont = rows.querySelector('.row.cont');
      rows.insertBefore(row, cont ? cont.nextSibling : rows.firstChild);
    }
    if (state.alRow && Date.now() - (state.alRowAt || 0) < 300000) return draw(state.alRow);
    if (state.alRowBusy) return; state.alRowBusy = true;
    alGql(AL_LIST_Q, { u: a.id }).then(function (d) {
      var items = [];
      ((d.MediaListCollection && d.MediaListCollection.lists) || []).forEach(function (l) { (l.entries || []).forEach(function (e) {
        var m = aniMap(e.media); state.alProg[m.id] = e.progress || 0;
        if (!m.episodes || e.progress < m.episodes) items.push({ anime: m, next: (e.progress || 0) + 1 });
      }); });
      state.alRow = items.slice(0, 30); state.alRowAt = Date.now(); state.alRowBusy = false; draw(state.alRow);
    }).catch(function () { state.alRowBusy = false; if (state.alRow) draw(state.alRow); });
  }
  // Detail page: status button (cycles Planning > Watching > Completed > Paused > Dropped > not on list)
  var AL_STATUS = ['PLANNING', 'CURRENT', 'COMPLETED', 'PAUSED', 'DROPPED'];
  var AL_NAMES = { PLANNING: 'Plan to watch', CURRENT: 'Watching', COMPLETED: 'Completed', PAUSED: 'Paused', DROPPED: 'Dropped', REPEATING: 'Rewatching' };
  function paintAlButton(entry) {
    var a = state.anime, b = $('dAL');
    if (!alAuth() || !a || isVid(a)) { b.className = 'btn focusable hidden'; return; }
    b.className = 'btn focusable';
    state.alEntry = entry === undefined ? state.alEntry : entry;
    var e = state.alEntry;
    b.innerHTML = e ? 'AniList: ' + (AL_NAMES[e.status] || e.status) + (e.progress ? ' · EP ' + e.progress : '') : '+ AniList';
  }
  function alLoadEntry(a) {
    state.alEntry = null; paintAlButton(null);
    if (!alAuth() || isVid(a)) return;
    alGql('query($id:Int){Media(id:$id,type:ANIME){' + AM_FIELDS + ' mediaListEntry{id status progress}}}', { id: a.id }).then(function (d) {
      var e = d.Media && d.Media.mediaListEntry;
      if (d.Media && amGet(a.id) === undefined) { var m2 = {}; Object.keys(d.Media).forEach(function (k) { if (k !== 'mediaListEntry') m2[k] = d.Media[k]; }); amPut(a.id, m2); }
      if (state.anime !== a) return;
      if (e) state.alProg[a.id] = e.progress || 0;
      paintAlButton(e || null); paintDetailButtons();
    }).catch(function () {});
  }
  function alCycle() {
    var a = state.anime, e = state.alEntry;
    var i = e ? AL_STATUS.indexOf(e.status) : -1, next = AL_STATUS[i + 1];
    var p = next ? alGql('mutation($m:Int,$s:MediaListStatus){SaveMediaListEntry(mediaId:$m,status:$s){id status progress}}', { m: a.id, s: next })
                   .then(function (d) { return d.SaveMediaListEntry; })
                 : alGql('mutation($id:Int){DeleteMediaListEntry(id:$id){deleted}}', { id: e.id }).then(function () { return null; });
    p.then(function (ne) { if (state.anime === a) paintAlButton(ne); state.alRowAt = 0; toast(ne ? 'AniList: ' + AL_NAMES[ne.status] : 'Removed from your AniList'); })
     .catch(function (er) { toast(er.message); });
  }
  // Player: mark the episode watched on AniList once 85% of it has played
  function alMaybeUpdate(a, ep, t, d) {
    if (!alAuth() || !alAutoOn() || !a || isVid(a) || !d || t < d * 0.85) return;
    var key = a.id + ':' + ep; if (state.alDone === key) return; state.alDone = key;
    if ((state.alProg[a.id] || 0) >= ep) return;
    var done = a.episodes && ep >= a.episodes;
    alGql('mutation($m:Int,$p:Int,$s:MediaListStatus){SaveMediaListEntry(mediaId:$m,progress:$p,status:$s){id status progress}}',
      { m: a.id, p: ep, s: done ? 'COMPLETED' : 'CURRENT' }).then(function (r) {
      state.alProg[a.id] = ep; state.alRowAt = 0; toast(T('anilist.updated.ep') + ep + (done ? ' · Completed' : ''));
    }).catch(function (e) { state.alDone = null; });
  }

  // ======================= Search =======================
  function paintTypeChips() {
    var cs = $('typeChips').children;
    for (var i = 0; i < cs.length; i++) cs[i].className = 'chip focusable' + (cs[i].__stype === state.smode ? ' on' : '') + (cs[i] === state.focusEl ? ' focused' : '');
    $('chips').style.display = state.smode !== 'anime' ? 'none' : '';
    $('searchInput').placeholder = state.smode === 'movies' ? 'Search movies…' : state.smode === 'tv' ? 'Search TV shows…' : 'Search anime (English titles)…';
  }
  function buildChips() {
    var tc = $('typeChips'); tc.innerHTML = '';
    [['anime', 'Anime'], ['movies', 'Movies'], ['tv', 'TV Shows']].forEach(function (t) { var b = el('button', 'chip focusable', t[1]); b.__stype = t[0]; tc.appendChild(b); });
    var c = $('chips'); c.innerHTML = '';
    GENRES.forEach(function (g) {
      var b = el('button', 'chip focusable', esc(g)); b.__genre = g; c.appendChild(b);
    });
    paintChips();
  }
  function paintChips() {
    var cs = $('chips').children;
    for (var i = 0; i < cs.length; i++) {
      cs[i].className = 'chip focusable' + (cs[i].__genre === state.genre ? ' on' : '') + (cs[i] === state.focusEl ? ' focused' : '');
    }
  }
  function runSearch() {
    var q = $('searchInput').value.trim(), g = state.genre, movies = state.smode !== 'anime', mt = state.smode === 'tv' ? { type: 'series' } : {};
    var grid = $('searchGrid'), msg = $('searchMsg'), tk = ++state.token;
    grid.innerHTML = '';
    msg.textContent = T('searching');
    var p = movies
      ? (q ? api(ext({ action: 'movies_search', q: q }, mt)) : api(ext({ action: 'movies_home' }, mt)).then(function (d) { return { results: d.rows[0] ? d.rows[0].items : [] }; }))
      : api(q || g ? { action: 'search', q: q, genre: g } : { action: 'trending' });
    p.then(function (d) {
      if (tk !== state.token) return;
      var list = d.results || [];
      msg.textContent = list.length ? (q || (!movies && g) ? '' : 'Popular right now') : 'No results found.';
      list.forEach(function (a) { grid.appendChild(card(a)); });
    }).catch(function (e) { if (tk === state.token) msg.textContent = T('search.failed') + e.message; });
  }

  // ======================= Detail =======================
  function openDetail(a) {
    if (!a.season) a.season = aniTemp(a.title || a.titleRomaji || '');
    state.anime = a; state.view = 'detail'; state.epRange = 0;
    state.returnFocus = state.focusEl;
    var movie = isVid(a);
    $('detail').className = '';
    $('dBg').style.backgroundImage = 'url("' + (a.banner || a.cover) + '")';
    $('dCover').src = a.cover || '';
    $('dTitle').textContent = a.title;
    $('dMeta').innerHTML = (a.score ? '<span class="score">★ ' + esc(a.score) + '</span>' : '') +
      (movie ? [isTv(a) ? T('d.fmt.TV') : T('d.fmt.MOVIE'), a.year, epRuntime(a.runtime)] : [epFormat(a.format), a.year, epStatus(a.status), epCount(a.episodes)]).filter(Boolean)
        .map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + (movie ? '' : '<span class="tag">' + esc(T('d.engsub')) + '</span>');
    $('dGenres').innerHTML = (a.genres || []).map(function (g) { return '<span class="tag">' + esc(g) + '</span>'; }).join('') +
      (movie && a.cast && a.cast.length ? '<span class="tag cast">' + esc(a.cast.slice(0, 4).join(' · ')) + '</span>' : '');
    $('dDesc').textContent = a.description || T('d.nodesc');
      // Tudo em portugues vem do TMDB: titulo, capa, backdrop, sinopse. Sem sessao fica o que o
      // Cinemeta/AniList deram, que e' em ingles mas e' verdadeiro.
      tmdbDetalhes(a).then(function (d) {
        if (!d || state.anime !== a || state.view !== 'detail') return;
        if (d.title) $('dTitle').textContent = d.title;
        if (d.poster) $('dCover').src = TMDB_IMG + d.poster;
        if (d.backdrop) $('dBg').style.backgroundImage = 'url("' + TMDB_IMG + d.backdrop + '")';
        if (d.overview) $('dDesc').textContent = d.overview;
      });
    $('dBack').innerHTML = ic('back') + T('d.back');
    $('detail').setAttribute('data-kind', movie ? a.kind : 'anime');
    $('detail').querySelector('.sec').textContent = isTv(a) ? T('seasons.episodes') : T('episodes');
    closeDrops(false); if (movie) renderDrops();
    if (isTv(a)) { state.tvSeason = 0; var pr0 = progOf(a); loadTvMeta(a).then(function (m) {
      if (state.anime !== a || state.view !== 'detail') return;
      if (pr0) m.seasons.forEach(function (x, i) { if (x.s === tvS(pr0.ep)) state.tvSeason = i; });
      renderEpisodes(); paintDetailButtons();
    }).catch(function (e) { if (state.anime === a) $('dEps').textContent = T('could.not.load.the.episode.list') + e.message; }); }
    paintDetailButtons();
    alLoadEntry(a);
    if (!movie && !alAuth()) aniFull(a.id);                                        // warm the AniList record the backend needs, so Play does not wait for it (linked: alLoadEntry fetches both in one request)
    renderEpisodes();
    $('dScroll').scrollTop = 0;
    setFocus($('dPlay'));
  }
  // ----- movie dropdowns: Source and desired Quality (picked on the movie page, before Play) -----
  // ---- Ads: a source gets an "Ads" tag when it is known to open popups. Built-in findings are in ADS_KNOWN (docs/SOURCE_ADS.md explains what was tested);
  // on the Android app every popup the shell blocks is counted for the source on screen, so the tag also appears from your own experience.
  var ADS_KNOWN = { cinesrc: 'popups', vidfast: 'popups' };       // from reading the players' own scripts (tools/probe_ads.js static): see docs/SOURCE_ADS.md
  function adsSeen() { return store.get('ea_adseen', {}) || {}; }
  function hasAds(key) { return ADS_KNOWN[key] === 'popups' || (adsSeen()[key] || 0) >= 1; }
  function adWarnOn() { return store.get('ea_adwarn', true) !== false; }
  function embedKey(name) { return String(name || '').toLowerCase(); }
  window.EA_popup = function (kind) {                                            // called by the Android shell: a popup or an ad redirect was blocked
    if (!state.embed) return;
    var k = state.embedName === (customSrc() || {}).name ? 'custom' : embedKey(state.embedName), seen = adsSeen();
    seen[k] = (seen[k] || 0) + 1; store.set('ea_adseen', seen);
    var now = Date.now(); if (now - (state.popToast || 0) > 8000) { state.popToast = now; toast(T('blocked.a.popup.ad.from') + state.embedName + (adWarnOn() ? ' — it is now tagged “Ads”' : '')); }
  };
  window.EA_key = function (code) {                                              // Android shell: remote keys that WebView does not deliver (media, colour, channel) arrive as the codes this app already knows
    var ev = document.createEvent('Event'); ev.initEvent('keydown', true, true); ev.keyCode = code; document.dispatchEvent(ev);
  };
  function addonUrl() { var u = store.get('ea_addon', ''); return typeof u === 'string' && /^(https?|stremio):\/\/\S+$/i.test(u) ? u : ''; }
  function addonName() { try { return addonUrl().replace(/^\w+:\/\//, '').split('/')[0]; } catch (e) { return ''; } }
  function customSrc() { var c = store.get('ea_custom_src', null); return c && /^https?:\/\//i.test(c.url || '') ? c : null; }
  function customUrl(d, a, ep) {                                                 // {imdb} {tmdb} {s} {e}: the address template of a player the user chose
    var c = customSrc(); if (!c) return null;
    if (/\{tmdb\}/.test(c.url) && !d.tmdb) return null;
    return c.url.replace(/\{imdb\}|\{id\}/g, encodeURIComponent(a.id)).replace(/\{tmdb\}/g, encodeURIComponent(d.tmdb || '')).replace(/\{s\}/g, isTv(a) ? tvS(ep) : 1).replace(/\{e\}/g, isTv(a) ? tvE(ep) : 1);
  }
  function embedOrder(list) {                                                    // with "Prefer sources without ads", sources seen opening popups go last
    if (store.get('ea_noads', false) !== true || state.mvia !== 'auto') return list;
    return list.filter(function (x) { return !hasAds(x.key); }).concat(list.filter(function (x) { return hasAds(x.key); }));
  }
  var MOVIE_SOURCES = [['auto', 'Auto (best)', 'public domain, else CineSrc'], ['cinesrc', 'CineSrc', 'remote control · subtitles · quality'],
                       ['vidfast', 'VidFast', 'remote control · auto quality'], ['vidcore', 'VidCore', 'auto quality up to 4K'],
                       ['videasy', 'Videasy', 'auto quality'], ['archive', 'Public domain', 'our own player']];
  var MOVIE_QUALITIES = [['auto', 'Auto (default)', 'best available'], ['2160', '4K (2160p)', ''], ['1440', '1440p', ''], ['1080', '1080p', ''], ['720', '720p', ''], ['480', '480p', '']];
  function srcOpts() {
    var base = isTv(state.anime) ? MOVIE_SOURCES.filter(function (o) { return o[0] !== 'archive'; }).map(function (o) { return o[0] === 'auto' ? ['auto', 'Auto (best)', 'CineSrc first'] : o; }) : MOVIE_SOURCES.slice();
    var c = customSrc(); if (c) base.push(['custom', 'Custom: ' + c.name, 'your own player address']);
    if (addonUrl()) base.unshift(['addon', 'Stream add-on', addonName() + ' · plays in our own player · works on every TV']);
    return base.map(function (o) { return hasAds(o[0]) && adWarnOn() ? [o[0], o[1] + '  ⚠ Ads', 'may open popup ads' + (o[2] ? ' · ' + o[2] : '')] : o; });
  }
  var DROPS = {
    src: { btn: 'dSrcBtn', list: 'dSrcList', label: 'Source', opts: MOVIE_SOURCES, get: function () { return state.mvia; }, set: function (v) { state.mvia = v; store.set('ea_msrc', v); } },
    q: { btn: 'dQBtn', list: 'dQList', label: 'Quality', opts: MOVIE_QUALITIES, get: function () { return String(state.mq); }, set: function (v) { state.mq = v; store.set('ea_mq', v); } }
  };
  function optName(opts, v) { for (var i = 0; i < opts.length; i++) if (opts[i][0] === v) return opts[i][1]; return opts[0][1]; }
  function movieSrcName(v) { return optName(MOVIE_SOURCES, v); }
  function renderDrops() { DROPS.src.opts = srcOpts(); Object.keys(DROPS).forEach(function (k) { var d = DROPS[k]; $(d.btn).innerHTML = '<span>' + d.label + ': ' + esc(optName(d.opts, d.get())) + '</span><span>▾</span>'; }); }
  function openDropKey() { var f = null; Object.keys(DROPS).forEach(function (k) { if ($(DROPS[k].list).className !== 'hidden') f = k; }); return f; }
  function anyDropOpen() { return openDropKey() !== null; }
  function closeDrops(refocus) {
    var k = openDropKey();
    Object.keys(DROPS).forEach(function (x) { $(DROPS[x].list).className = 'hidden'; });
    if (refocus && k) setFocus($(DROPS[k].btn));
  }
  function openDrop(k) {
    closeDrops(false);
    var d = DROPS[k], box = $(d.list), sel = null; box.innerHTML = '';
    d.opts.forEach(function (o) {
      var on = o[0] === d.get();
      var it = el('div', 'dsopt focusable' + (on ? ' on' : ''), '<span>' + esc(o[1]) + (on ? ' ✓' : '') + '</span><span class="hint2">' + esc(o[2]) + '</span>');
      it.__drop = k; it.__dropval = o[0]; if (on) sel = it; box.appendChild(it);
    });
    box.className = ''; setFocus(sel || box.firstChild);
  }
  function pickDrop(k, v) { DROPS[k].set(v); renderDrops(); closeDrops(false); setFocus($('dPlay')); toast(DROPS[k].label + ': ' + optName(DROPS[k].opts, v)); }
  function paintDetailButtons() {
    var a = state.anime, p = progOf(a), movie = isVid(a);
    $('dPlay').innerHTML = ic('play') + (isTv(a) ? (p ? T('d.continue') + ' ' + epLabel(a, p.ep) + (p.time > 10 ? ' · ' + fmt(p.time) : '') : T('d.play') + ' ' + epLabel(a, tvFirst(a)))
      : movie ? (p ? T('d.resume') + (p.time > 10 ? ' · ' + fmt(p.time) : '') : T('d.playmovie'))
      : (p ? T('d.continue') + ' ' + epLabel(a, p.ep) + (p.time > 10 ? ' · ' + fmt(p.time) : '') : alNextEp(a) > 1 ? T('d.continue') + ' ' + epLabel(a, alNextEp(a)) + ' ' + T('d.playanlist') : T('d.play') + ' ' + epLabel(a, 1)));
    $('dList').innerHTML = ic(inList(a) ? 'check' : 'plus') + (inList(a) ? T('d.inmylist') : T('d.mylist'));
    $('dRemove').innerHTML = T('remove.from.continue.watching');
    $('dRemove').style.display = p ? '' : 'none';
  }
  // n vem do AniList; quando ele nao diz quantos episodios tem (acontece com temporada nova: Overgeared e
  // Dragon Ball Super: Beerus vieram com episodes = null), a tela usava um 12 fixo e mostrava "12 episodios"
//  numa serie que tinha 2 no ar. Agora a contagem real vem do calendario (airingSchedule), que e' o que o AniList
  // tem mesmo antes de a temporada fechar. Antes de chegar, a tela mostra 'carregando' em vez de um numero inventado.
function epTotal(a) {
    if (a.episodes) return a.episodes;
    var bag = state.epInfo[a.id];
    return (bag && bag.total) || 0;
}
function renderEpisodes() {
    var a = state.anime, ranges = $('dRanges'), box = $('dEps');
    ranges.innerHTML = ''; box.innerHTML = ''; box.className = '';
    if (a.kind === 'movie') return;
    if (isTv(a)) { renderTvEpisodes(a, ranges, box); return; }
    var n = epTotal(a), per = 50;
  if (!n) { box.appendChild(el('div', 'ep focusable', T('loading.episodes'))); return; }
    if (n > per) {
      for (var r = 0; r * per < n; r++) {
        var b = el('button', 'chip focusable' + (r === state.epRange ? ' on' : ''), (r * per + 1) + '–' + Math.min(n, (r + 1) * per));
        b.__range = r; ranges.appendChild(b);
      }
    }
    var p = progOf(a), from = state.epRange * per + 1, to = Math.min(n, (state.epRange + 1) * per), range = state.epRange;
    var info = epInfoOf(a), rich = false, i, e, inf;
    for (i = from; i <= to; i++) if (info[i] && (info[i].thumb || info[i].desc)) { rich = true; break; }
    box.className = rich ? 'cards' : '';
    var mark = function (x, num) {
      if (p && num === p.ep) { x.className += ' cur'; if (p.dur) x.appendChild(el('div', 'pbar', '<i style="width:' + Math.min(100, p.time / p.dur * 100) + '%"></i>')); }
      else if (p && num < p.ep) x.className += ' seen';
      return x;
    };
    for (i = from; i <= to; i++) {
      inf = info[i] || {};
      e = rich ? epCard(i, 'EP ' + i, inf) : el('div', 'ep focusable', 'EP ' + i);
      if (rich) e.className += ' focusable';
      mark(e, i); e.__ep = i; box.appendChild(e);
    }
    // Asked once per range whatever the range already looks like. Gating this on "no artwork yet" was wrong: when
    // AniList did have thumbnails, Kitsu was never consulted, and Kitsu is the only one of the two with a synopsis.
    if (!epAsked(a, range)) {
      epAsk(a, range);
      aniEpisodes(a.id, range, a).then(function () {
        if (state.anime === a && state.view === 'detail' && state.epRange === range) renderEpisodes();
      });
    }
  }
  // ----- episode artwork: a card per episode instead of a bare "EP n" button -----
  // AniList used to expose Media.episodes as a connection with artwork and text; it is a plain Int now, and
  // AiringSchedule carries only episode and air date. What is left is streamingEpisodes - the official streaming
  // listing, with a title and a thumbnail - so an anime gets a title and a picture but never a synopsis.
  // Films and series come from Cinemeta, which hands over thumb, name and synopsis with the episode list itself.
  // A range with nothing to show keeps the plain buttons rather than drawing empty cards.
  var EP_PER = 50;
  function epInfoOf(a) {
    if (isTv(a)) {
      var ss = tvSeasons(a), m = {};
      if (ss) ss.forEach(function (x) { x.eps.forEach(function (v) { m[x.s * 1000 + v.e] = { thumb: v.thumb || '', title: v.name || '', desc: v.desc || '', at: v.aired || '' }; }); });
      return m;
    }
    var bag = state.epInfo[a.id];
    return bag ? bag.map : {};
  }
  // epAsk creates the bag: it is called before aniEpisodes does, and a mark that went nowhere would re-ask forever.
  // state is in memory and unbounded, unlike the store, so a long browsing session is trimmed as it goes: the cache
  // is a nicety, never worth holding on to a title nobody will open again.
  function epBag(a) {
    var bag = state.epInfo[a.id];
    if (bag) return bag;
    var keys = Object.keys(state.epInfo);
    if (keys.length >= 16) for (var i = 0; i < 8; i++) delete state.epInfo[keys[i]];
    return (state.epInfo[a.id] = { map: {}, asked: {}, busy: {} });
  }
  function epAsked(a, r) { return !!epBag(a).asked[r]; }
  function epAsk(a, r) { epBag(a).asked[r] = 1; }
  function epISO(sec) {                                         // AniList counts airingAt in seconds; new Date() would read that as 1970
    if (!sec) return '';
    var d = new Date(sec * 1000);
    return isNaN(d.getTime()) ? '' : d.toISOString();
  }
  function epDate(ts) {                                        // every source stores an ISO string here, never a unix stamp
    if (!ts) return '';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2);
  }
  function epCard(num, label, inf, extra) {
    // Episodio que ainda vai ao ar. Sem isto o card sai vazio, com so o "EP 4" no topo: parece falha.
    // Aqui ele diz as tres coisas que quem assiste tem direito de saber — que existe, que ainda nao pode
    // ser visto, e a data. E NAO ganha imagem de serie nem de episodio futuro para preencher espaco.
    if (inf.pendente) {
      var pend = el('div', 'epc pend' + (extra || ''));
      pend.appendChild(el('div', 'thumb none', '<b>' + esc(label) + '</b><em>' + esc(T('ep.pending')) + '</em>'));
      var pb = el('div', 'body');
      var dia = epDate(inf.at);
      pb.appendChild(el('div', 'tt', esc(dia ? T('ep.pending.when') + ' (' + dia + ')' : T('ep.pending'))));
      pend.appendChild(pb);
      pend.__ep = num;
      return pend;
    }
    var e = el('div', 'epc' + (extra || ''));
    e.appendChild(el('div', 'thumb' + (inf.thumb ? '' : ' none'), inf.thumb ? '<img loading="lazy" alt="" src="' + esc(inf.thumb) + '"><b>' + esc(label) + '</b>' : '<b>' + esc(label) + '</b>'));
    var body = el('div', 'body');
    if (inf.title) body.appendChild(el('div', 'tt', esc(inf.title)));
    var when = epDate(inf.at);
    if (when) body.appendChild(el('div', 'dt', esc(when)));
    if (inf.desc) body.appendChild(el('div', 'ds', esc(inf.desc)));
    e.appendChild(body);
    e.__ep = num;
    return e;
  }
  // "Episode 12 - Tokyo Heave-Ho" -> number 12, title "Tokyo Heave-Ho". A title with no number in it is taken by
  // position, which is right for the listings that only carry a bare episode name.
  function epParse(title, at) {
    var m = /^(?:episode|ep\.?)\s*(\d+)\s*[-–—:]?\s*(.*)$/i.exec(title || '');
    if (m) return { n: parseInt(m[1], 10), t: m[2] || '' };
    return { n: at + 1, t: title || '' };
  }
  function aniEpisodes(id, range, a) {
    var bag = epBag({ id: id });
    if (bag.busy[range]) return bag.busy[range];
    var q = 'query($id:Int,$p:Int){Media(id:$id,type:ANIME){streamingEpisodes{title thumbnail site} airingSchedule(page:$p,perPage:' + EP_PER + '){pageInfo{total} nodes{episode airingAt}}}}';
    bag.busy[range] = aniQuery(q, { id: Number(id), p: range + 1 }).then(function (d) {
      delete bag.busy[range];
      var m = d && d.Media;
      if (!m) return;
      var sched = {};
      // pageInfo.total e' a contagem real quando o AniList nao tem episodes (temporada nova): sem ela a tela
      // chutava 12 e escrevia "12 episodios" numa serie com 2 no ar.
      if (m.airingSchedule && m.airingSchedule.pageInfo && m.airingSchedule.pageInfo.total) bag.total = m.airingSchedule.pageInfo.total;
      ((m.airingSchedule && m.airingSchedule.nodes) || []).forEach(function (x) { if (x.episode) sched[x.episode] = epISO(x.airingAt); });
      (m.streamingEpisodes || []).forEach(function (x, i) {
        var p = epParse(x.title, range * EP_PER + i);
        if (!p.n) return;
        bag.map[p.n] = { thumb: x.thumbnail || '', title: p.t, desc: '', at: sched[p.n] || '' };
      });
    }, function () { delete bag.busy[range]; });
    // Kitsu runs whether AniList answered or not, and whether or not AniList had artwork: Kitsu is the only one of
    // the two that carries a synopsis, so gating it on "no thumbnail yet" left shows with pictures and no text.
    var anilist = bag.busy[range];
    var passo = function () {
      if (bag.kitsu || !a || !a.mal) return;
      bag.kitsu = 1;
      return kitsuEpisodes(a.mal, range, a.title, a.titleRomaji).then(function (m) {
        // Kitsu wins on picture, title and text; AniList keeps the air date, which Kitsu does not carry.
        for (var k in m) {
          var e = m[k], b = bag.map[k] || {};
          if (e.thumb) b.thumb = e.thumb;
          if (e.title) b.title = e.title;
          if (e.desc) b.desc = e.desc;
          if (e.at && !b.at) b.at = e.at;
          bag.map[k] = b;
        }
      }, function () {});
    };
    // TMDB is the only source that answers in the reader's language: Kitsu has the picture but its episode
    // titles and synopses are English, and AniList has neither. Measured on the 20 most popular anime, TMDB
    // carries a pt-BR title and a pt-BR synopsis on 397 of 443 episodes. It is asked for the text, never for
    // the picture: its stills cover 90% where Kitsu covers 100%, and add not one episode Kitsu does not have.
    var texto = function () {
      // SEM CARIMBAR O BANNER DA SERIE NO EPISODIO. Este bloco existiu no meu commit d9db05e — entrou sem eu
      // ver, porque a outra sessao editava o main.js ao mesmo tempo e o meu `git add public/main.js` levou a
      // mudanca dela junto. Ele fazia duas coisas erradas ao mesmo tempo: pintava a MESMA imagem de fundo nos 12
      // episodios (arte da serie onde o dono esperava arte do episodio), e, por rodar ANTES do TMDB responder,
      // ocupava o lugar do thumb — o preenchimento do TMDB so escreve `if (!b.thumb)`, entao o still verdadeiro
      // era descartado e a tela ficava com a imagem errada mesmo com a chave certa no lugar.
      if (bag.tmdb || !a || !a.title) return;
      bag.tmdb = 1;
      return tmdbEpisodes(a.title, a.season, a.premier, a.episodes, keyOf(a)).then(function (m) {
        var preenche = function (mapa) {
          for (var k in mapa) {
            var e = mapa[k], b = bag.map[k] || {};
            if (!b.thumb && e.thumb) b.thumb = e.thumb;
            if (e.title) b.title = e.title;
            if (e.desc) b.desc = e.desc;
            if (e.at && !b.at) b.at = e.at;
            // Marcado vence o que vier de outra fonte: um episodio que ainda nao estreou nao pode
            // ganhar imagem por ser a TENTACAO de preencher o cartao, foi a regra que o dono pediu.
            if (e.pendente) { b.pendente = 1; b.thumb = ''; b.title = ''; b.desc = ''; }
            bag.map[k] = b;
          }
        };
        if ((!m || !Object.keys(m).length) && a.titleRomaji && a.titleRomaji !== a.title) {
          return tmdbEpisodes(a.titleRomaji, a.season, a.premier, a.episodes, keyOf(a)).then(function (m2) {
            preenche(m2);
          });
        }
        preenche(m);
      }, function () {});
    };
    return anilist.then(passo, passo).then(texto, texto);
  }
  var KITS_U = 'https://kitsu.io/api/edge';
  function kitsuGet(url) {
    return fetch(url, { headers: { Accept: 'application/vnd.api+json' } }).then(function (r) {
      if (!r.ok) throw new Error('Kitsu ' + r.status);
      return r.json();
    });
  }
  function kitsuEpisodes(mal, range, titulo, tituloRomaji) {
    if (!mal && !titulo && !tituloRomaji) return Promise.resolve({});
    var achaPorMal = function () {
      if (!mal) return Promise.resolve(null);
      var u = KITS_U + '/mappings?filter[externalSite]=myanimelist/anime&filter[externalId]=' + encodeURIComponent(mal);
      return kitsuGet(u).then(function (j) {
        var rel = j.data && j.data[0] && j.data[0].relationships && j.data[0].relationships.item;
        if (!rel) return null;                                   // Kitsu has not listed this title yet
        return kitsuGet(rel.links.related).then(function (j2) { return j2.data && j2.data.id; });
      }).catch(function () { return null; });
    };
    var achaPorTitulo = function () {
      var nomes = [titulo, tituloRomaji].filter(Boolean);
      return (function tenta(idx) {
        if (idx >= nomes.length) return Promise.resolve(null);
        var u = KITS_U + '/anime?filter[text]=' + encodeURIComponent(nomes[idx]);
        return kitsuGet(u).then(function (j) {
          if (j.data && j.data[0] && j.data[0].id) return j.data[0].id;
          return tenta(idx + 1);
        }).catch(function () { return tenta(idx + 1); });
      })(0);
    };
    return achaPorMal().then(function (id) {
      if (id) return id;
      return achaPorTitulo();
    }).then(function (id) {
      if (!id) return {};
      // page[limit] tops out at 20 - 21 already answers 400 - so a long series needs paging, and the paging parameter
      // is page[offset]: page[number] is silently ignored and every page comes back as episodes 1-20, which is what
      // left a 220-episode Naruto with artwork for 20 episodes and bare cards for the rest of it.
      var ini = range * EP_PER, paginas = Math.ceil(EP_PER / 20), out = {}, chain = Promise.resolve();
      for (var k = 0; k < paginas; k++) {                     // sequential on purpose: Kitsu throttles bursts
        (function (off) {
          chain = chain.then(function () {
            return kitsuGet(KITS_U + '/anime/' + id + '/episodes?page[limit]=20&page[offset]=' + off).then(function (r) {
              (r.data || []).forEach(function (e) {
                var n = e.attributes && e.attributes.number, a = e.attributes || {};
                var epTitulo = a.canonicalTitle || (a.titles && (a.titles.en_us || a.titles.en || a.titles.en_jp)) || a.title || '';
                var epData = a.airdate ? epISO(new Date(a.airdate + 'T00:00:00Z').getTime() / 1000) : '';
                var epThumb = (a.thumbnail && (a.thumbnail.original || a.thumbnail.large || a.thumbnail.medium || a.thumbnail.small || a.thumbnail.tiny)) || '';
                if (n) out[n] = { thumb: epThumb, title: epTitulo, desc: String(a.description || a.synopsis || '').trim(), at: epData };
              });
            }, function () {});
          });
        })(ini + k * 20);
      }
      return chain.then(function () { return out; });
    });
  }
  // TMDB is the only source that answers in the reader's language: Kitsu has the picture but its episode titles and
  // synopses are English, and AniList has neither. Measured on the 20 most popular anime, TMDB carries a pt-BR title
  // and a pt-BR synopsis on 397 of 443 episodes. It is asked for the text, never for the picture - its stills cover
  // 90% where Kitsu covers 100%, and add not one episode Kitsu does not already have.
  var TMDB_IMG = 'https://image.tmdb.org/t/p/w780';
  // A CARA DO BUILD, trocada pelo rebrand.py a cada build. Sem isto nao da para dizer, de uma tela, qual codigo
  // esta rodando: "a imagem nao veio" e "o aparelho nem recarregou" produzem a MESMA tela, e essa confusao ja
  // custou rodadas de adivinhacao. Aparece com a origem servida na linha de diagnostico das Configurações.
  var BUILD_ID = '19-10 12:59';
  // ----- A SINOPSE EM PORTUGUES -----
  //
  // Medido em 19/10/2026, e a resposta a pergunta do dono sobre a tela do Overgeared: a sinopse vinha em
  // ingles porque NINGUMA fonte do app fala portugues. AniList e' so ingles, o Cinemeta e' so ingles, e o
  // TMDB — que tem a traducao — nunca era consultado para a FICHA, so para a temporada. O proprio TMDB
  // tem: Overgeared em pt-BR e' "Youngwoo Shin e' um fracassado na vida real..." (medido).
  //
  // Regra que segura a troca: a sinopse de portugues so entra com o TITULO batendo E o ano perto (1 ano).
  // Titulo sozinho pega o remake errado — "Carrie, a Estranha" tem 4 entradas no TMDB — e uma sinopse
  // errada no lugar da certa e' pior do que uma sinopse em ingles. Na duvida fica o texto original.
  var tmdbFicha = {}, tmdbFichaPedido = {};
  function tmdbSaber(chave, id, tipo) {
    if (!chave || !id) return;
    tmdbFicha[chave] = { id: id, tipo: tipo || 'tv' };
  }
  function tmdbNomeIgual(a, b) {
    var x = String(a || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    var y = String(b || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    return !!x && x === y;
  }
  // O titulo em portugues do app quase nunca e' o titulo do TMDB: "Tropa de Elite" e' "Elite Squad",
  // "Cidade de Deus" e' "City of God", "Coringa" e' "Joker". Medido em 19/10/2026: "Spider-Man: Brand
  // New Day" tem alternative_titles "Homem-Aranha 4", que NAO casa com o titulo do app — mas e' o mesmo
  // filme, e a sinopse em portugues existe. O alternative_titles so confirma que o TMDB conhece o filme
  // em portugues; o casamento pelo titulo ja foi feito na busca (nao existe casamento sem encontrar).
  // Casar pelo ano e' perigoso (medido: aceitou "O Sobrinho do Gladiador" para "Gladiador"), entao nao
  // usamos ano.
  function tmdbCasouAlternativo(a, ficha) {
    var alts = (ficha && ficha.alternative_titles && ficha.alternative_titles.titles) || [];
    return alts.some(function (t) { return t.iso_3166_1 === 'BR' || t.iso_3166_1 === 'PT'; });
  }
  // Busca a FICHA completa do TMDB em portugues: titulo, poster_path, backdrop_path, overview.
  // Retorna tudo de uma vez, para a tela nao ficar com titulo/capa em ingles e sinopse em portugues.
  function tmdbDetalhes(a) {
    if (!a || !a.title || !platAuth()) return Promise.resolve(null);
    var chave = keyOf(a);
    if (tmdbFichaPedido[chave]) return tmdbFichaPedido[chave];
    var saber = tmdbFicha[chave];
    var p;
    if (saber) {
      p = tmdbFichaDe(saber.id, saber.tipo).then(function (f) {
        return f ? { title: f.title || '', poster: f.poster_path || '', backdrop: f.backdrop_path || '', overview: (f.overview || '').trim() } : null;
      });
    } else {
      // Filme e serie chegam do Cinemeta, sem id do TMDB. `tipo` decide se a busca e' por filme ou por
      // serie, porque "O Clone" existe nos dois.
      var tipo = isVid(a) && a.kind === 'movie' ? 'movie' : 'tv';
      p = tmdbGet('/search/' + tipo + '?language=en&query=' + encodeURIComponent(a.title)).then(function (j) {
        var rs = (j && j.results) || [];
        if (!rs.length) return null;
        // 1) titulo batendo na busca: e' o caso das series, e resolve na hora, sem mais chamada
        for (var i = 0; i < rs.length && i < 6; i++) {
          if (tmdbNomeIgual(rs[i].title || rs[i].name, a.title)) return tmdbFichaDe(rs[i].id, tipo).then(function (f) {
            return f ? { title: f.title || '', poster: f.poster_path || '', backdrop: f.backdrop_path || '', overview: (f.overview || '').trim() } : null;
          });
        }
        // 2) senao, os tres primeiros, conferindo o titulo alternativo de cada um. Paralelo porque sao
        //    tres idade e a tela esta esperando; o backend guarda em cache por 30 minutos.
        var alvos = rs.slice(0, 3).map(function (r) { return tmdbFichaDe(r.id, tipo, true); });
        return Promise.all(alvos).then(function (fichas) {
          for (var k = 0; k < fichas.length; k++) {
            if (fichas[k] && tmdbCasouAlternativo(a, fichas[k])) return {
              title: fichas[k].title || '', poster: fichas[k].poster_path || '', backdrop: fichas[k].backdrop_path || '', overview: (fichas[k].overview || '').trim()
            };
          }
          return null;
        });
      });
    }
    p = p.then(function (det) { tmdbFichaPedido[chave] = Promise.resolve(det || null); return det || null; },
              function () { return null; });
    tmdbFichaPedido[chave] = p;
    return p;
  }
  function tmdbFichaDe(id, tipo, alternativos) {
    if (!id) return Promise.resolve(null);
    return tmdbGet('/' + (tipo || 'tv') + '/' + id + '?language=pt-BR' + (alternativos ? '&append_to_response=alternative_titles' : ''));
  }
  function tmdbGet(p) {
    // SEM CHAVE. O app pede os DADOS ao backend e nunca sabe que a chave do TMDB existe: ela fica em
    // b1streaming_control.public_api_keys e e' usada do lado de la (server/tmdb_dados.go). Medido em
    // 19/10/2026: entregar a chave ao aparelho e' entregar a conta da API a quem tenha ele na mao.
    //
    // O backend exige sessao (401 sem token), entao logado fora a fonte simplesmente nao responde — e
    // nesse caso quem manda na imagem continua sendo o Kitsu, como antes.
    var a = platAuth();
    if (!a) return Promise.resolve(null);
    var sep = p.indexOf('?') >= 0 ? '&' : '?';
    return fetch(platBase() + '/api/v1/tmdb' + p, { headers: { Authorization: 'Bearer ' + a.access } })
      .then(function (r) { return r.ok ? r.json() : null; }, function () { return null; });
  }
  // TMDB is asked for the episode text and has to prove it found the same show before any of it is used. Measured on
  // titles with awkward names and split seasons: a title search alone picked the wrong entry in 6 of 10 - JJK came
  // back with 59 episodes against AniList's 24, Solo Leveling with 25 against 12 - and a wrong entry is worse than
  // none, because it puts another episode's title and synopsis under the right number. Two checks, and anything
  // that fails stays silent and leaves Kitsu's English in place.
  // TMDB is asked for the episode text, and it has to prove it found the same show before any of it is used. Title
  // search alone is not enough: it picks the wrong entry often enough to matter, and a wrong entry is worse than
  // none, because it puts another episode's title and synopsis under the right number.
  //
  // What actually separates the right entry is not the year - Solo Leveling is 2022 on AniList and 2024 on TMDB, and
  // an exact-year check threw it away - but the episode count. Every wrong entry measured (Jujutsu Kaisen 59
  // against 24, Frieren 38 against 28, Solo Leveling 25 against 12) was caught by the count alone. So candidates
  // are tried in order and the first one whose episode count fits is taken; if none fits, nothing is applied.
  //
  // A long anime is the one case where a mismatch is legitimate: Naruto's 220 episodes are seasons 1 to 8 on TMDB,
  // so its season 1 is a real prefix and those episodes may be used, with the rest left to Kitsu.
  function tmdbEhAnime(x) {
    return x.original_language === 'ja' || (x.genre_ids || []).indexOf(16) >= 0;
  }
  function tmdbNome(x) {
    return String(x.original_name || x.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  }
  function tmdbBase(titulo) {
    return String(titulo || '').replace(/\s*[:\-–]?\s*(final\s+)?(season|cour|part)\s*\d*.*$/i, '').trim();
  }
  function tmdbDia(x) {
    if (!x || !x.air_date) return null;
    var t = Date.parse(x.air_date + 'T00:00:00Z');
    return isNaN(t) ? null : t;
  }
  // TMDB is where the Portuguese episode text actually is: Kitsu carries the picture but its titles and synopses are
  // English, and AniList carries neither.
  //
  // AniList holds no TMDB id and no public service will lend one - Kitsu keeps no TMDB mapping for anime, and the
  // TheTVDB ids it does keep are unknown to TMDB (measured, 0 of 20) - so the show is found by name. Every attempt to
  // tell the candidates apart by the name itself has been unreliable: TMDB fills in original_name inconsistently, and
  // "Naruto" finds Naruto Shipuden first, because the sequel is the better known entry.
  //
  // What does separate them is a fact rather than a guess: the day the first episode aired. AniList dates Naruto to
  // 3 October 2002 and TMDB dates it to 3 October 2002, while Naruto Shipuden starts in 2007. A candidate is taken
  // when its season opens on the day AniList says, to the fortnight.
  //
  // Two things a name cannot decide are settled the same way. A split season has no entry of its own - TMDB files
  // Attack on Titan as one show of five seasons - so "Attack on Titan Season 3" falls back to the series and asks it
  // for season 3. And a show TMDB keeps whole, like Solo Leveling, whose 25 episodes are two seasons filed as one,
  // falls back to season 1 and is cut to the length AniList expects.
  function tmdbEpisodes(titulo, temporada, premier, totalAniList, chave) {
    // Sem gate: nao ha chave para esperar. O backend responde null sem sessao, e quem nao esta logado
    // fica com o Kitsu, como sempre.
    if (!titulo) return {};
    var s = temporada > 0 ? temporada : 1;
    var tmdbProcura = function (nome) {
      return tmdbGet('/search/tv?language=en&query=' + encodeURIComponent(nome)).then(function (j) {
        var r = (j && j.results) || [];
        if (!r.length) return [];
        r.sort(function (x, y) {
          var a = tmdbEhAnime(x) ? 0 : 1, b = tmdbEhAnime(y) ? 0 : 1;
          if (a !== b) return a - b;
          return (y.vote_count || 0) - (x.vote_count || 0);
        });
        return r.slice(0, 4);
      });
    };
    var tmdbTemporada = function (id) {
      return tmdbGet('/tv/' + id + '/season/' + s + '?language=pt-BR').then(function (e) {
        var lista = (e && e.episodes) || [];
        if (lista.length || s === 1) return lista;
        return tmdbGet('/tv/' + id + '/season/1?language=pt-BR').then(function (e2) {
          return (e2 && e2.episodes) || [];
        });
      });
    };
    var tmdbEscolhe = function (cands) {
      // asked in order, and the one that opens on the right day wins; if none does, the best known one is taken
      var corridos = [], resto = cands.slice();
      return (function passo() {
        if (!resto.length) return Promise.resolve(corridos.shift() || null);
        var id = resto.shift().id;
        return tmdbTemporada(id).then(function (lista) {
          if (!lista.length) return passo();
          var dia = tmdbDia(lista[0]);
          corridos.push({ id: id, lista: lista });
          if (dia != null && premier && Math.abs(dia - premier) <= 1209600000) return { id: id, lista: lista };
          return passo();
        }, passo);
      })().then(function (escolhida) {
        return escolhida || (corridos[0] || null);
      });
    };
    return tmdbProcura(titulo).then(function (cands) {
      if (!cands.length && s !== 1) return tmdbProcura(tmdbBase(titulo));
      return cands;
    }).then(function (cands) {
      if (!cands || !cands.length) return {};
      return tmdbEscolhe(cands).then(function (escolha) {
        if (!escolha) return {};
        // A serie escolhida e' a MESMA que vai trazer a sinopse em portugues. Sem isto o app sabe a
        // temporada e nao sabe a ficha, e a descricao da tela continua sendo a do AniList, em ingles.
        if (escolha.id) tmdbSaber(chave, escolha.id, 'tv');
        return tmdbMonta(escolha.lista || [], totalAniList);
      });
    });
  }
  function tmdbMonta(lista, totalAniList) {
    // Nenhum episodio que ainda nao passou ganha imagem. O TMDB abre a temporada inteira assim que ela e'
    // criada, com entrada vazia para o que vem depois: a tela do proprio dono mostrava Dragon Ball Super:
    // Beerus com 2 episodios no ar e 19 listados no TMDB, e o 19º ja era o proximo a estrear. Uma imagem de
    // episodio que nao aconteceu e' informacao errada na tela, e o app nao pode afirmar o que nao mediu.
    // Episodio sem air_date tambem fica de fora: sem data nao ha como dizer que ja passou.
    var hoje = Date.now();
    if (totalAniList && lista.length > totalAniList) lista = lista.slice(0, totalAniList);
    var out = {};
    lista.forEach(function (x) {
      if (!x.episode_number) return;
      if (!x.air_date) return;
      var quando = epISO(new Date(x.air_date + 'T00:00:00Z').getTime() / 1000);
      // O que ainda nao estreou entra MARCADO, e so com a data. Antes ele simplesmente sumia, e a tela
      // ficava com um cartao vazio que so dizia "EP 4" — indistinguivel de um app quebrado. O cartao
      // precisa dizer que o episodio existe, que ainda vai ao ar e QUANDO. A imagem e o titulo
      // continuam de fora: e' a regra de sempre, e vale tambem para quem ja tem still no TMDB.
      if (Date.parse(x.air_date + 'T00:00:00Z') > hoje) { out[x.episode_number] = { pendente: 1, at: quando }; return; }
      out[x.episode_number] = {
        thumb: x.still_path ? TMDB_IMG + x.still_path : '',
        title: x.name || '',
        desc: String(x.overview || '').trim(),
        at: quando
      };
    });
    return out;
  }

  // ----- TV shows: seasons and episodes from Cinemeta -----
  state.tvMeta = {};
  state.epInfo = {};                                            // per anime id: episode artwork keyed by episode number
  function loadTvMeta(a) {
    var c = state.tvMeta[a.id]; if (c && c.seasons) return Promise.resolve(c); if (c && c.then) return c;
    var p = api({ action: 'tv_meta', id: a.id }).then(function (m) { state.tvMeta[a.id] = m; return m; }, function (e) { delete state.tvMeta[a.id]; throw e; });
    state.tvMeta[a.id] = p; return p;
  }
  function tvSeasons(a) { var m = state.tvMeta[a.id]; return m && m.seasons ? m.seasons : null; }
  function tvFirst(a) { var ss = tvSeasons(a); return ss && ss[0] ? ss[0].s * 1000 + ss[0].eps[0].e : 1001; }
  function tvStep(a, ep, d) {                                        // next / previous episode code, 0 when there is none
    var ss = tvSeasons(a), list = [];
    if (!ss) return d > 0 ? ep + 1 : (tvE(ep) > 1 ? ep - 1 : 0);
    ss.forEach(function (x) { x.eps.forEach(function (v) { list.push(x.s * 1000 + v.e); }); });
    var i = list.indexOf(ep); if (i < 0) return d > 0 ? list[0] || 0 : 0;
    return list[i + d] || 0;
  }
  function renderTvEpisodes(a, ranges, box) {
    var ss = tvSeasons(a);
    if (!ss) { box.textContent = T('loading.episodes'); return; }
    if (!ss.length) { box.textContent = T('no.episodes.listed.for.this.show.yet'); return; }
    if (state.tvSeason >= ss.length) state.tvSeason = 0;
    ss.forEach(function (x, i) { var b = el('button', 'chip focusable' + (i === state.tvSeason ? ' on' : ''), T('d.season') + x.s); b.__season = i; ranges.appendChild(b); });
    var se = ss[state.tvSeason], p = progOf(a), cur = p ? p.ep : 0, now = Date.now(), info = epInfoOf(a), rich = false;
    for (var q = 0; q < se.eps.length; q++) { var q2 = info[se.s * 1000 + se.eps[q].e]; if (q2 && (q2.thumb || q2.desc)) { rich = true; break; } }
    box.className = rich ? 'cards' : '';
    se.eps.forEach(function (v) {
      var code = se.s * 1000 + v.e, future = v.aired && Date.parse(v.aired) > now, inf = info[code] || {};
      var e = rich ? epCard(code, 'E' + v.e, inf, ' focusable' + (future ? ' seen' : '')) : el('div', 'ep focusable' + (future ? ' seen' : ''), 'E' + v.e);
      e.title = (v.name || '') + (future ? ' (not aired yet)' : '');
      if (code === cur) { e.className += ' cur'; if (p.dur) e.appendChild(el('div', 'pbar', '<i style="width:' + Math.min(100, p.time / p.dur * 100) + '%"></i>')); }
      else if (cur && code < cur) e.className += ' seen';
      e.__ep = code; box.appendChild(e);
    });
  }
  function closeDetail() {
    state.view = state.tab;
    $('detail').className = 'hidden';
    if (isHomeTab(state.tab)) renderContinue();
    if (state.tab === 'history') renderHistory();
    if (state.tab === 'list') renderList();
    var f = state.returnFocus;
    if (f && document.body.contains(f)) setFocus(f); else setFocus($('heroPlay'));
  }
  function alNextEp(a) { var n = state.alProg[a.id]; return n ? Math.min(n + 1, a.episodes || n + 1) : 0; }
  function startFromDetail() {
    var a = state.anime, p = progOf(a), al = !p && !isVid(a) ? alNextEp(a) : 0;
    play(a, a.kind === 'movie' ? 1 : isTv(a) ? (p ? p.ep : tvFirst(a)) : (p ? p.ep : al || 1));
  }

  // ======================= Player =======================
  var video = $('video');
  function hud(show) {
    if (state.view !== 'player') return;
    var h = $('phud'); clearTimeout(state.hudTimer);
    if (show === false) { h.className = 'fade'; $('player').className = 'idle'; $('player').removeAttribute('data-hud'); return; }
    h.className = ''; $('player').className = ''; $('player').setAttribute('data-hud', '1');
    state.hudTimer = setTimeout(function () { if (!video.paused) hud(false); }, 3500);
  }
  function pmsg(t, busy) { $('pMsg').textContent = t || ''; $('spinner').className = busy ? 'on' : ''; hud(); }
  function paintPlayBtn() {
    document.querySelector('[data-act="toggle"]').innerHTML = ic(video.paused ? 'play' : 'pause');
  }
  function initPlayerIcons() {
    var map = { back: 'back', prev: 'prev', next: 'next', cc: 'cc', fs: 'fs' };
    Object.keys(map).forEach(function (k) { document.querySelector('[data-act="' + k + '"]').innerHTML = ic(map[k]); });
    paintPlayBtn();
  }
  function play(a, ep, startAt, keepVia, skip) {
    var tk = ++state.token, movie = isVid(a);
    abortSources(); hideOldEng();                                                               // the previous lookup is not needed any more
    state.srcSkip = skip || [];                                                   // sources already tried for this episode
    if (!keepVia) { state.dubFailed = false; state.preRetried = false; state.oldTry = false; }
    if (!keepVia && state.via && state.anime && state.anime.id !== a.id) state.via = 'auto';
    state.anime = a; state.ep = ep; state.view = 'player'; state.skip = null; hideEmbed();
    if (state.os.key !== osKey()) state.os = newOs(osKey());
    $('player').className = ''; $('player').setAttribute('data-kind', movie ? a.kind : 'anime');
    $('skipBtn').className = 'skipbtn hidden';
    $('pTitle').textContent = a.kind === 'movie' ? a.title : isTv(a) ? a.title + ' - ' + epLabel(a, ep) : a.title + ' - ' + T('d.episode') + ep;
    if (isTv(a)) loadTvMeta(a).catch(function () {});
    stopVideo();
    var pr = progOf(a);
    if (startAt == null) startAt = pr && pr.ep === ep ? pr.time : 0;
    if (!keepVia) addHist(a, ep);
    pmsg(movie ? 'Finding a stream…' : state.srcSkip.length ? 'Trying more sources… (' + state.srcSkip.length + ' checked)' : 'Finding an English-subbed stream…', true);
    state.srcCtl = !movie && window.AbortController ? new AbortController() : null;                  // Tizen 4 has no AbortController: stale answers are ignored instead
    var usedPre = false;
    var req = movie ? api(ext({ action: 'movie_sources', via: isTv(a) && state.mvia === 'archive' ? 'auto' : state.mvia || 'auto', id: a.id, title: a.title, year: a.year || '', quality: state.mq !== 'auto' ? state.mq : '', t: startAt > 5 ? Math.floor(startAt) : '', addon: addonUrl() },
        isTv(a) ? { type: 'series', s: tvS(ep), e: tvE(ep) } : {}))
      : (function () { var pre = takePrefetch(a, ep); if (pre) { usedPre = true; return pre; } return api({ action: 'sources', via: state.via || 'auto', audio: state.audioPref === 'dub' ? 'dub' : '', id: a.id, title: a.title, alt: a.titleRomaji || '', syn: (a.synonyms || []).join('|'), ep: ep, skip: state.srcSkip.join(','), order: iqOrder() }, { signal: state.srcCtl && state.srcCtl.signal }); })();
    req.then(function (d) {
      if (tk !== state.token) return;
      if (!movie && d.trace) iq.recordTrace(d.trace);                             // which sources answered / failed / timed out, as seen by the backend
      if (usedPre) d.pre = true;
      if (movie && d.addonError) toast(T('add.on') + d.addonError);
      if (movie && d.mode === 'embed' && d.embeds && d.embeds.length) {
        var elist = embedOrder(d.embeds);
        if (state.mvia === 'custom') { var cu = customUrl(d, a, ep); if (cu) elist = [{ key: 'custom', name: customSrc().name, url: cu }].concat(elist); else toast(T('the.custom.player.needs.a.tmdb.id.this.title.does.not.have.using.anoth')); }
        state.embeds = elist; state.embedIdx = 0;
        if (OLD_ENGINE && !state.oldTry) { showOldEng(false); return; }          // this TV cannot run the hosted players: say so instead of hanging on "fetching media"
        startEmbed(elist[0].url, elist[0].key === 'custom' ? elist[0].name : null); return;
      }
      if (!d.url) throw new Error(d.error || 'No stream found');
      startVideo(d, startAt, tk);
      if (!(d.subtitles && d.subtitles.length) && !d.hardsub) osFetchList(function () { if (tk === state.token) subAuto(); });   // OpenSubtitles automatically
      if (d.skip) state.skip = d.skip;                                              // the source's own intro/outro times
      if (!movie && a.mal) api({ action: 'skip', mal: a.mal, ep: ep }).then(function (sk) { if (tk === state.token && sk && (sk.op || sk.ed)) state.skip = sk; }).catch(function () {});
    }).catch(function (e) {
      if (e && e.name === 'AbortError') return;
      if (tk === state.token && !movie && e.data && e.data.trace) iq.recordTrace(e.data.trace);
      if (tk === state.token && !movie && e.nojson && e.status >= 500 && state.srcSkip.length < 3) {   // the backend call died without an answer (e.g. Cloudflare CPU limit): drop the lead source and ask again
        var lead = iqOrder().split(',').filter(function (k) { return state.srcSkip.indexOf(k) < 0; })[0];
        if (lead && (!state.via || state.via === 'auto')) { iq.recordTrace([{ k: lead, ok: false, ms: 0, kind: 'fail' }]); return play(a, ep, startAt, true, state.srcSkip.concat([lead])); }
      }
      if (tk === state.token && !movie && e.data && e.data.retry && e.data.skip && state.srcSkip.length < 12) {   // server ran out of its per-call budget: continue with the remaining sources
        return play(a, ep, startAt, true, String(e.data.skip).split(','));
      }
      if (tk === state.token && !movie && state.audioPref === 'dub' && !state.dubFailed) {   // no English dub here: fall back to Japanese audio
        state.dubFailed = true; state.audioPref = 'sub'; toast(T('no.english.dub.for.this.episode.using.japanese.audio'));
        return play(a, ep, startAt, true);
      }
      if (tk === state.token) { pmsg('Could not start playback: ' + e.message + '  (press Back to return)', false); }
    });
  }
  // ---- Old TV engines (Tizen 4/5/5.5/6): the hosted movie/TV players are written for 2020+ browsers and do not run there ----
  function showOldEng(failed) {
    pmsg('', false);
    var b = $('oldEng'), has = !!addonUrl(), tz = CHROME_V >= 76 ? '6' : CHROME_V >= 69 ? '5.5' : CHROME_V >= 63 ? '5' : '4';
    b.innerHTML = '<h3>' + (failed ? 'The player did not start on this TV' : 'This TV\'s browser is too old for these players') + '</h3>' +
      '<p>The hosted movie and TV players need a 2020 or newer browser. This TV has Chromium ' + (CHROME_V || '56') + ' (Tizen ' + tz + '), which cannot run them.</p>' +
      '<p>' + (has ? 'Your stream add-on had no stream for this title.' : 'You can still watch here: enter a <b>stream add-on</b> address below. It gives us a plain video file that plays in our own player, which this TV can run.') + '</p>' +
      '<input id="oeUrl" class="focusable" type="text" placeholder="https://your-addon.example/manifest.json" value="' + esc(addonUrl()) + '" autocomplete="off" spellcheck="false">' +
      '<div class="setrow"><button id="oeSave" class="btn primary focusable">Save add-on and play</button><button id="oeTry" class="btn focusable">' + (failed ? 'Try the next player' : 'Try the player anyway') + '</button></div>' +
      '<p class="hint">Up / Down to move · OK to type or press · Back to return. Public-domain films and all anime play normally.</p>';
    b.className = ''; state.oldEng = { failed: failed }; setFocus($('oeUrl'));
  }
  function hideOldEng() { $('oldEng').className = 'hidden'; state.oldEng = null; }
  function oldEngGo(useAddon) {
    var failed = state.oldEng && state.oldEng.failed;
    if (useAddon) {
      var u = $('oeUrl').value.trim();
      if (!/^(https?|stremio):\/\/\S+$/i.test(u)) { toast(T('enter.the.add.on.address.first.it.starts.with.https')); setFocus($('oeUrl')); return; }
      store.set('ea_addon', u); state.mvia = 'addon'; store.set('ea_msrc', 'addon'); hideOldEng(); play(state.anime, state.ep, 0, true); return;
    }
    var list = state.embeds || [], i = failed ? (state.embedIdx || 0) + 1 : (state.embedIdx || 0);
    hideOldEng();
    if (!list[i]) { pmsg('None of the players started on this TV. Press Back to return.', false); return; }
    state.embedIdx = i; state.oldTry = true; startEmbed(list[i].url);
  }
  function oldEngKey(e) {
    var k = e.keyCode, ids = ['oeUrl', 'oeSave', 'oeTry'], cur = state.focusEl ? ids.indexOf(state.focusEl.id) : -1;
    if (isBackKey(k) || k === KEY.STOP) { e.preventDefault(); state.lastBack = Date.now(); hideOldEng(); closePlayer(); return; }
    if (k === KEY.UP || k === KEY.DOWN) { e.preventDefault(); setFocus($(ids[Math.max(0, Math.min(2, (cur < 0 ? 0 : cur) + (k === KEY.DOWN ? 1 : -1)))])); return; }
    if (cur === 0) { if (k === KEY.ENTER && !(document.activeElement && document.activeElement.tagName === 'INPUT')) { e.preventDefault(); $('oeUrl').focus(); } return; }   // OK opens the TV keyboard; while typing, keys go to it
    if (k === KEY.ENTER) { e.preventDefault(); if (cur === 1) oldEngGo(true); else oldEngGo(false); }
  }
  // Hosted embed player (iframe). Used for movies when no direct file exists; Back always exits.
  function startEmbed(url, customName) {
    stopVideo();
    state.embed = true; state.embedKind = !customName && /cinesrc\.st/.test(url) ? 'cinesrc' : 'vidcore';   // 'vidcore' = the VidCore/VidFast/Videasy message API (a custom player is treated the same way)
    state.embedName = customName || (/vidfast/.test(url) ? 'VidFast' : /videasy/.test(url) ? 'Videasy' : /cinesrc/.test(url) ? 'CineSrc' : 'VidCore');
    state.cin = { t: 0, d: 0, paused: true, stamp: performance.now(), live: false };
    state.vcNoCmd = false; state.vcChk = null; state.embedHeard = false;
    var f = $('embedFrame');
    f.className = 'show';
    f.src = url;
    pmsg('Loading player… (press Enter to focus it, Back to exit)', true);
    f.onload = function () { if (state.embed) pmsg('', false); };
    $('player').setAttribute('data-embed', '1');
    $('embedCtl').className = '';                    // bottom control bar: Down opens it
    state.ebar = { open: false, idx: 2 };
    clearInterval(state.ebarTick); state.ebarTick = setInterval(paintEbar, 500);
    clearInterval(state.vcPoll); if (state.embedKind === 'vidcore') state.vcPoll = setInterval(function () { cinSend('getStatus'); }, 2000);
    setTimeout(function () { if (state.embed) pmsg('', false); }, 6000);
    var etk = state.token; clearTimeout(state.embedDog);                  // watchdog: a player that never says a word did not start
    state.embedDog = setTimeout(function () {
      if (etk !== state.token || !state.embed || state.embedHeard) return;
      if (OLD_ENGINE) { hideEmbed(); showOldEng(true); }
      else toast(T('player.not.responding.press.up.then.source.to.try.another.player'));
    }, OLD_ENGINE ? 20000 : 30000);
    startSubLoop();                                  // OpenSubtitles overlay, locked to the player clock
    osFetchList(function () { subAuto(); });
  }
  function hideEmbed() {
    state.embed = false; state.embedKind = null; $('player').removeAttribute('data-embed');
    $('embedSubs').textContent = ''; $('embedCtl').className = 'hidden'; state.ebar = { open: false, idx: 2 };
    clearInterval(state.ebarTick); clearInterval(state.vcPoll); clearTimeout(state.ebarHide); clearTimeout(state.embedDog);
    var f = $('embedFrame');
    if (f.className !== '') { f.className = ''; f.removeAttribute('src'); }
  }
  function clearTracks() {
    while (video.firstChild) video.removeChild(video.firstChild);
    state.trackUrls.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) {} });
    state.trackUrls = [];
  }
  // Start at the best quality the connection can sustain (hls.js default starts low)
  function newHls() {
    var h = new Hls({ maxBufferLength: 45, maxMaxBufferLength: 90, backBufferLength: 60, abrEwmaDefaultEstimate: 10000000, startLevel: -1, capLevelToPlayerSize: false,
                      manifestLoadingMaxRetry: 4, levelLoadingMaxRetry: 4, fragLoadingMaxRetry: 6, fragLoadingRetryDelay: 600 });
    h.on(Hls.Events.MANIFEST_PARSED, function () { applyQualityPref(); setQualityLabel(); });
    h.on(Hls.Events.AUDIO_TRACKS_UPDATED, function () { var i = hlsAudio(state.audioPref); if (i >= 0 && h.audioTrack !== i) h.audioTrack = i; if (state.menuOpen) renderMenu(); });
    h.on(Hls.Events.LEVEL_SWITCHED, function () { setQualityLabel(); });
    return h;
  }
  // saved choice: 'auto' or a height (e.g. 1080). Locks to the best level <= that height.
  function applyQualityPref() {
    var movie = isVid(state.anime);
    var pref = movie ? store.get('ea_mq', 'auto') : store.get('ea_q', 'auto'), h = state.hls;
    if (pref !== 'auto') pref = parseInt(pref, 10) || 'auto';
    if (!h || !h.levels || pref === 'auto') return;
    var best = -1, bh = 0;
    h.levels.forEach(function (l, i) { if (l.height <= pref && l.height >= bh) { bh = l.height; best = i; } });
    if (best < 0) best = 0;
    h.currentLevel = best;
  }
  function qualityOptions() {
    var h = state.hls, d = state.src, out = [];
    if (h && h.levels && h.levels.length) {
      out.push({ label: 'Auto', pref: 'auto', apply: function () { h.currentLevel = -1; } });
      h.levels.map(function (l, i) { return { i: i, h: l.height, bw: l.bitrate }; })
        .sort(function (a, b) { return b.h - a.h || b.bw - a.bw; })
        .filter(function (x, k, arr) { return !k || arr[k - 1].h !== x.h; })
        .forEach(function (x) { out.push({ label: x.h + 'p', pref: x.h, apply: function () { h.currentLevel = x.i; } }); });
    } else if (d && d.qualities && d.qualities.length > 1) {
      d.qualities.forEach(function (q, i) {
        out.push({ label: q.label, pref: parseInt(q.label, 10) || 'auto', apply: function () {
          state.qIdx = i; var at = video.currentTime; video.src = q.url;
          var sv = store.get('ea_vol', null); if (sv) { try { video.volume = sv.v; video.muted = !!sv.m; } catch (e) {} }
    try { video.playbackRate = state.speed || 1; } catch (e) {}
    video.onloadedmetadata = function () { if (at > 1) video.currentTime = at; };
          var pr = video.play(); if (pr && pr.catch) pr.catch(function () {});
        } });
      });
    }
    return out;
  }
  function curQualityIndex(opts) {
    var h = state.hls;
    if (h && h.levels && h.levels.length) {
      // hls.js: currentLevel = the level PLAYING now (changes only after the next fragment), loadLevel = the level asked for.
      // Reading currentLevel made the row lag one press behind, so Left/Right seemed stuck on the same quality.
      if (h.autoLevelEnabled) return 0;
      var lv = h.levels[h.loadLevel >= 0 ? h.loadLevel : h.currentLevel];
      for (var i = 1; i < opts.length; i++) if (lv && opts[i].label === lv.height + 'p') return i;
      return 0;
    }
    return state.qIdx || 0;
  }
  function setQualityLabel() {
    var b = document.querySelector('[data-act="menu"]'); if (!b) return;
    var opts = qualityOptions();
    if (!opts.length) { b.textContent = 'HD'; return; }
    var h = state.hls;
    if (h && h.levels && h.levels.length) {
      var auto = h.autoLevelEnabled, live = h.levels[auto ? (h.currentLevel >= 0 ? h.currentLevel : h.loadLevel) : (h.loadLevel >= 0 ? h.loadLevel : h.currentLevel)];
      b.textContent = (auto ? 'Auto ' : '') + (live ? live.height + 'p' : '');
    } else b.textContent = opts[curQualityIndex(opts)].label;
  }
  // ======================= Subtitles (OpenSubtitles) & CineSrc control =======================
  // A sprite subtitle is an image, not a line of text: the cue payload is the sprite's URL plus the #xywh= region to
  // cut out of it (WebVTT image cues). Reading that as text printed the fragment on screen, which is what this used
  // to do. The path is relative to the .vtt, so the caller hands us the track URL to resolve it against.
  var IMG_CUE = /^(\S+)\s*#xywh=(\d+),(\d+),(\d+),(\d+)\s*$/;
  function subAbs(u, base) { try { return base ? new URL(u, base).href : u; } catch (e) { return u; } }
  function parseVtt(text, base) {
    var cues = [], blocks = String(text).replace(/\r/g, '').split(/\n\n+/);
    function tm(x) { var m = x.match(/(?:(\d+):)?(\d+):(\d+)[.,](\d+)/); return m ? (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]) + (+('0.' + m[4])) : 0; }
    blocks.forEach(function (b) {
      var lines = b.split('\n'), i = 0;
      while (i < lines.length && lines[i].indexOf('-->') < 0) i++;
      if (i >= lines.length) return;
      var t = lines[i].split('-->');
      var txt = lines.slice(i + 1).join('\n').replace(/<[^>]+>/g, '').replace(/\{[^}]*\}/g, '').trim();
      var im = IMG_CUE.exec(txt);
      if (im) { cues.push({ s: tm(t[0]), e: tm(t[1]), img: { src: subAbs(im[1], base), x: +im[2], y: +im[3], w: +im[4], h: +im[5] } }); return; }
      if (txt) cues.push({ s: tm(t[0]), e: tm(t[1]), text: txt });
    });
    cues.sort(function (a, b) { return a.s - b.s; });
    return cues;
  }
  function vttTime(x) { x = Math.max(0, x); var h = Math.floor(x / 3600), m = Math.floor(x % 3600 / 60), sec = x % 60; return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec.toFixed(3); }
  function cuesToVtt(cues, off) { return 'WEBVTT\n\n' + cues.map(function (c, i) { return (i + 1) + '\n' + vttTime(c.s + off) + ' --> ' + vttTime(c.e + off) + '\n' + c.text; }).join('\n\n') + '\n'; }
  // One subtitle model for every player: items = tracks shipped with the stream (any language) + OpenSubtitles (English / Japanese).
  // They are drawn by our own overlay, locked to the real playback clock (video.currentTime, or CineSrc's clock) — no native <track>
  // (which is what made subtitles unreliable), so sync is exact and works the same on TV, laptop and embeds.
  var LANG_NAMES = { en: 'English', ja: 'Japanese', ml: 'Malayalam', hi: 'Hindi', ta: 'Tamil', te: 'Telugu', kn: 'Kannada', bn: 'Bengali', es: 'Spanish', pt: 'Portuguese', fr: 'French', de: 'German', ar: 'Arabic',
                     it: 'Italian', id: 'Indonesian', ru: 'Russian', ko: 'Korean', zh: 'Chinese', tr: 'Turkish', vi: 'Vietnamese', ms: 'Malay', fa: 'Persian', pl: 'Polish', nl: 'Dutch', th: 'Thai' };
  var LANG_ORDER = ['en', 'ja', 'ml', 'hi', 'ta', 'te'];
  function newOs(key) { return { key: key, items: [], idx: -1, off: 0, cues: [], osLoaded: false, osLoading: false, userPick: false, auto: false }; }
  state.os = newOs('');
  function osKey() { var a = state.anime; return a ? (a.kind === 'movie' ? 'm:' + a.id : (isTv(a) ? 't:' : 'a:') + a.id + ':' + state.ep) : ''; }
  function subCode(it) { return it.lang || 'en'; }
  function subLabel(it) { return it.label; }
  // stream-provided tracks (replaces only the stream items, keeps OpenSubtitles ones)
  function subSetStream(list) {
    var o = state.os, keep = o.items.filter(function (x) { return x.kind === 'os'; }), n = {};
    var st = (list || []).map(function (t) {
      n[t.lang] = (n[t.lang] || 0) + 1;
      return { kind: 'stream', lang: t.lang || 'en', label: (LANG_NAMES[t.lang] || t.label || 'Subtitles') + (t.label && /sdh|cc/i.test(t.label) ? ' (SDH)' : '') + (n[t.lang] > 1 && !/sdh/i.test(t.label || '') ? ' #' + n[t.lang] : ''), url: t.url, short: 'Stream' + (t.label && /sdh|cc/i.test(t.label) ? ' (SDH)' : ''), cues: null };
    });
    o.items = st.concat(keep); o.idx = -1; o.cues = [];
  }
  function osFetchList(cb) {
    var a = state.anime, k = osKey();
    if (state.os.key === k && (state.os.osLoaded || state.os.osLoading)) { if (state.os.osLoaded && cb) cb(); return; }
    if (state.os.key !== k) state.os = newOs(k);
    state.os.osLoading = true;
    var req = a.kind === 'movie' ? api({ action: 'subs', imdb: a.id }) : isTv(a) ? api({ action: 'subs', imdb: a.id, season: tvS(state.ep), episode: tvE(state.ep) })
      : api({ action: 'subs', anilist: a.id, ep: state.ep });
    req.then(function (r) {
      if (state.os.key !== k) return;
      var cnt = {};
      (r.subtitles || []).forEach(function (x) {
        var code = x.lang || 'en'; cnt[code] = (cnt[code] || 0) + 1;
        state.os.items.push({ kind: 'os', lang: code, label: (LANG_NAMES[code] || code) + T('opensubtitles') + cnt[code], short: 'OpenSubtitles #' + cnt[code], release: x.release || '', url: x.url, cues: null });
      });
      state.os.osLoaded = true; state.os.osLoading = false;
      if (cb) cb();
      if (state.menuOpen) renderMenu();
    }).catch(function () {
      if (state.os.key !== k) return;
      if (!state.os.retried) { state.os.retried = true; state.os.osLoading = false; setTimeout(function () { if (state.os.key === k && !state.os.osLoaded) osFetchList(cb); }, 1500); return; }
      state.os.osLoaded = true; state.os.osLoading = false; if (state.menuOpen) renderMenu();
    });
  }
  // choose an item (idx -1 = off)
  function subSelect(idx, quiet) {
    var o = state.os, it = o.items[idx];
    o.idx = it ? idx : -1;
    if (!it) { o.cues = []; return Promise.resolve(); }
    if (it.cues) { o.cues = it.cues; if (!quiet) toast(subLabel(it)); return Promise.resolve(); }
    var k = o.key; o.cues = [];
    return fetch(it.url).then(function (r) { return r.text(); }).then(function (t) {
      it.cues = parseVtt(t);
      if (state.os.key === k && state.os.idx === idx) { state.os.cues = it.cues; if (!quiet) toast(subLabel(it) + ' · ' + it.cues.length + ' lines'); }
    }).catch(function () { toast(T('could.not.load.that.subtitle')); });
  }
  function loadCues(it) {
    if (it.cues) return Promise.resolve(it.cues);
    return fetch(it.url).then(function (r) { return r.text(); }).then(function (t) { it.cues = parseVtt(t, it.url); return it.cues; }).catch(function () { it.cues = []; return it.cues; });
  }
  // How far OpenSubtitles cues sit from a reference track (the stream's own subtitles, perfectly synced to the picture).
  // Nearest-start matching, histogram in 0.25 s bins; returns {off, share} where off = seconds to ADD to the video clock.
  function alignOffset(os, ref) {
    var diffs = [], j = 0, i;
    for (i = 0; i < os.length; i++) {
      while (j + 1 < ref.length && Math.abs(ref[j + 1].s - os[i].s) <= Math.abs(ref[j].s - os[i].s)) j++;
      var d = os[i].s - (ref[j] ? ref[j].s : 1e9); if (Math.abs(d) <= 120) diffs.push(d);
    }
    if (diffs.length < 8) return null;
    var bins = {}, best = null;
    diffs.forEach(function (d) { var k = Math.round(d / 0.25); bins[k] = (bins[k] || 0) + 1; });
    Object.keys(bins).forEach(function (k) { var c = (bins[k] || 0) + (bins[+k - 1] || 0) + (bins[+k + 1] || 0); if (!best || c > best.c) best = { k: +k, c: c }; });
    var near = diffs.filter(function (d) { return Math.abs(d - best.k * 0.25) <= 0.6; });
    var off = near.reduce(function (a, b) { return a + b; }, 0) / near.length;
    return { off: Math.round(off * 10) / 10, share: best.c / diffs.length };
  }
  function itemsOf(lang, kind) { var out = []; state.os.items.forEach(function (it, i) { if (it.lang === lang && (!kind || it.kind === kind)) out.push(i); }); return out; }
  function anyOf(kind) { var out = []; state.os.items.forEach(function (it, i) { if (it.kind === kind) out.push(i); }); return out; }
  // Automatic choice, no clicks needed: OpenSubtitles in the remembered language (the stream's own track by default).
  // When the stream carries its own reference track, every OpenSubtitles candidate is scored against it and the best-aligned one wins
  // (its offset is applied), so the text is OpenSubtitles' but the timing is locked to this exact release.
  function subAuto() {
    var o = state.os, pref = store.get('ea_sublang', 'auto'), kind = store.get('ea_subkind', 'os');
    if (pref === 'off') pref = 'auto';                                    // legacy value: "Off" is per-title now
    if (o.userPick) return;
    // "auto" (the default) takes whichever subtitle track the stream itself carries, in any language: on a multi-audio anime
    // that track is usually already the one the viewer wants. Only when the stream carries none do we fall back to
    // OpenSubtitles in English, which is what this used to do unconditionally.
    var auto = pref === 'auto';
    var key = o.key, st = auto ? anyOf('stream') : itemsOf(pref, 'stream'), os = itemsOf(auto ? 'en' : pref, 'os'), hard = state.src && state.src.hardsub;
    if (hard && !st.length) return;                                    // picture already has burned-in subtitles
    if (kind === 'stream' && st.length) { if (o.idx < 0) { subSelect(st[0], true); o.auto = true; } return; }   // you explicitly prefer the stream's own track
    if (!os.length) {                                                  // OpenSubtitles not (yet) available: show the stream track meanwhile
      if (st.length && o.idx < 0) { subSelect(st[0], true); o.auto = true; }
      return;
    }
    if (!st.length) { if (o.idx < 0 || o.auto) { o.off = 0; subSelect(os[0], true); o.auto = true; } return; }   // no reference: first OpenSubtitles file
    if (o.idx < 0) { subSelect(st[0], true); o.auto = true; }           // instant: stream English while OpenSubtitles are compared
    loadCues(o.items[st[0]]).then(function (ref) {
      return Promise.all(os.slice(0, 6).map(function (i) { return loadCues(o.items[i]).then(function (c) { return { i: i, a: alignOffset(c, ref), n: c.length }; }); }));
    }).then(function (res) {
      if (state.os.key !== key || state.os.userPick) return;
      var best = null; res.forEach(function (r) { if (!best || (r.a ? r.a.share : -1) > (best.a ? best.a.share : -1)) best = r; });
      if (!best) best = { i: os[0], a: null };
      state.os.off = best.a && best.a.share >= 0.3 ? best.a.off : 0; state.os.auto = true;
      subSelect(best.i, true);                                          // ALWAYS OpenSubtitles (best-aligned file), never left on the stream track
      if (Math.abs(state.os.off) >= 0.3) toast(T('opensubtitles.auto.aligned') + (state.os.off > 0 ? '+' : '') + state.os.off.toFixed(1) + 's)');
      if (state.menuOpen) renderMenu();
    });
  }
  function rememberSub(idx) { var it = state.os.items[idx]; if (it) { store.set('ea_sublang', it.lang); store.set('ea_subkind', it.kind); } }

  // ---- Embeds with a documented postMessage API: CineSrc (cinesrc:*) and VidCore (timeupdate / PLAYER_EVENT / ended) ----
  var CIN = 'https://cinesrc.st', VCO = 'https://vidcore.io';
  state.cin = { t: 0, d: 0, paused: true, stamp: 0, last: 0 };
  function isCin() { return state.embed && (state.embedKind === 'cinesrc' || (state.embedKind === 'vidcore' && state.cin.live)); }
  function cinSend(cmd, args) {
    try {
      var w = $('embedFrame').contentWindow;
      if (state.embedKind === 'vidcore') {
        var t = args && args.length ? args[0] : cinNow();
        w.postMessage({ command: cmd, time: t }, '*');
        w.postMessage({ action: cmd, time: t }, '*');
      }
      else w.postMessage({ type: 'cinesrc:command', command: cmd, args: args || [] }, CIN);
    } catch (e) {}
  }
  function vcFocus() {
    hideEbar();
    try { $('embedFrame').focus(); } catch (e) {}
    toast(state.embedName + ' player selected — use its own controls; press Back to leave');
  }
  function cinNow() { return state.cin.t + (state.cin.paused ? 0 : (performance.now() - state.cin.stamp) / 1000); }
  // VidCore documents seek/play/pause commands, but if its player ignores them we say so instead of failing silently
  function vcExpect(target) {
    if (state.embedKind !== 'vidcore') return;
    var chk = { target: target, sent: Date.now(), ok: false, seen: false }; state.vcChk = chk;
    setTimeout(function () {
      if (state.vcChk !== chk || chk.ok || !state.embed || !chk.seen) return;
      state.vcNoCmd = true;
      toast(state.embedName + ' is not following remote commands — press OK to use its own controls, or pick another source in ⚙ Settings');
    }, 3500);
  }
  function cinSeek(delta) {
    if (state.embedKind === 'vidcore' && state.vcNoCmd) { vcFocus(); return; }
    if (state.embedKind === 'vidcore' && !state.cin.live) { cinSend('getStatus'); toast(T('the.player.has.not.reported.its.position.yet.try.again.in.a.moment')); return; }
    var t = Math.max(0, cinNow() + delta); state.cin.t = t; state.cin.stamp = performance.now(); cinSend('seek', [t]); vcExpect(t); toast((delta > 0 ? '+' : '') + delta + 's'); }
  function cinToggle() {
    if (state.cin.paused) { cinSend('play'); state.cin.paused = false; state.cin.stamp = performance.now(); }
    else { state.cin.t = cinNow(); cinSend('pause'); state.cin.paused = true; }
  }
  window.addEventListener('message', function (e) {
    var fromFrame = false; try { fromFrame = e.source === $('embedFrame').contentWindow; } catch (er) {}
    var raw = e.data; if (typeof raw === 'string' && /^\s*\{/.test(raw)) { try { raw = JSON.parse(raw); } catch (er2) {} }   // some players post JSON strings
    if ((fromFrame || /vidcore|vidfast|videasy/i.test(e.origin)) && state.embed && state.embedKind === 'vidcore' && raw && typeof raw === 'object') {
      var v = raw, vd = v.data || {}, vc = state.cin; state.embedHeard = true;
      if (!vc.live && (v.type === 'timeupdate' || v.type === 'PLAYER_EVENT')) { vc.live = true; pmsg('', false); }
      if (v.type === 'timeupdate') {
        var vt = +vd.currentTime || 0, ck = state.vcChk;
        if (ck && !ck.ok && Date.now() - ck.sent > 400) { ck.seen = true; if (Math.abs(vt - ck.target) < 4) { ck.ok = true; state.vcNoCmd = false; } }
        if (Math.abs(vt - vc.t) > 0.05 && vt > vc.t) vc.paused = false;
        vc.t = vt; vc.d = +vd.duration || vc.d; vc.stamp = performance.now(); saveEmbedProgress();
      } else if (v.type === 'PLAYER_EVENT') {
        if (vd.currentTime != null) { vc.t = +vd.currentTime || 0; vc.stamp = performance.now(); }
        if (vd.duration) vc.d = +vd.duration;
        if (vd.event === 'playerstatus' && vd.paused != null) vc.paused = !!vd.paused;
        if (vd.event === 'play' || vd.event === 'playing') vc.paused = false;
        else if (vd.event === 'pause') vc.paused = true;
        else if (vd.event === 'ended') embedEnded();
      } else if (v.type === 'ended') embedEnded();
      return;
    }
    if (!(fromFrame || e.origin === CIN) || state.embedKind !== 'cinesrc' || !state.embed || !e.data || typeof e.data !== 'object') return;
    var m = e.data, c = state.cin;
    if (/^cinesrc:/.test(m.type || '')) state.embedHeard = true;
    switch (m.type) {
      case 'cinesrc:timeupdate': {                                   // only counts as "playing" while the time is actually moving
        var nt = +m.currentTime || 0;
        if (Math.abs(nt - c.t) > 0.05 && nt > c.t) c.paused = false;
        c.t = nt; c.d = +m.duration || c.d; c.stamp = performance.now(); saveEmbedProgress(); break;
      }
      case 'cinesrc:seeked': case 'cinesrc:seeking': c.t = +m.currentTime || 0; c.stamp = performance.now(); break;
      case 'cinesrc:play': c.paused = false; c.stamp = performance.now(); break;
      case 'cinesrc:pause': c.t = cinNow(); c.paused = true; break;
      case 'cinesrc:loadedmetadata': c.d = +m.duration || c.d; break;
      case 'cinesrc:ended': embedEnded(); break;
      case 'cinesrc:ready': pmsg('', false); break;
    }
  });
  // ---- Bottom control bar for embedded movie players (Down opens it) ----
  function ebarItems() { return [].slice.call(document.querySelectorAll('#embedCtl .ectl')); }
  function paintEbar() {
    if (!state.embed) return;
    var c = state.cin, now = cinNow(), known = state.embedKind === 'cinesrc' || c.live;
    $('eTime').textContent = known ? fmt(now) : '--:--';
    $('eDur').textContent = known && c.d ? fmt(c.d) : '--:--';
    $('eFill').style.width = known && c.d ? Math.min(100, now / c.d * 100) + '%' : '0';
    var pb = document.querySelector('#embedCtl .eplay'); if (pb) pb.textContent = c.paused ? '▶' : '❚❚';
    ebarItems().forEach(function (b, i) { b.className = b.className.replace(/ ?sel/g, '') + (state.ebar.open && i === state.ebar.idx ? ' sel' : ''); });
  }
  function showEbar() {
    if (!state.embed) return;
    if (!state.ebar.open) state.ebar.idx = 2;                       // always starts on play/pause
    state.ebar.open = true; $('embedCtl').className = 'open'; paintEbar();
    clearTimeout(state.ebarHide); state.ebarHide = setTimeout(hideEbar, 8000);
  }
  function hideEbar() {
    clearTimeout(state.ebarHide); state.ebar.open = false;
    if (state.embed) { $('embedCtl').className = ''; paintEbar(); }
  }
  function ebarAct(a) {
    if (a === 'back10') cinSeek(-10); else if (a === 'fwd10') cinSeek(10); else if (a === 'toggle') cinToggle();
    else if (a === 'cc') { var so = subOptions(); so.opts[(so.cur + 1) % so.opts.length].apply(); }
    else if (a === 'syncm' || a === 'syncp') { state.os.off = Math.max(-15, Math.min(15, Math.round((state.os.off + (a === 'syncp' ? 0.5 : -0.5)) * 10) / 10)); toast(T('subtitle.sync.b830') + (state.os.off >= 0 ? '+' : '') + state.os.off.toFixed(1) + 's'); }
    else if (a === 'menu') { hideEbar(); openMenu(); }
    else if (a === 'exit') closePlayer();
    else if (a === 'seek') toast(T('use.left.right.to.seek.10s'));
    paintEbar();
  }
  function ebarKey(k) {
    var items = ebarItems(), cur = items[state.ebar.idx], onSeek = cur && cur.getAttribute('data-ec') === 'seek';
    clearTimeout(state.ebarHide); state.ebarHide = setTimeout(hideEbar, 8000);
    if (k === KEY.LEFT || k === KEY.RIGHT) {
      if (onSeek) cinSeek(k === KEY.LEFT ? -10 : 10);
      else state.ebar.idx = Math.max(1, Math.min(items.length - 1, state.ebar.idx + (k === KEY.LEFT ? -1 : 1)));
    }
    else if (k === KEY.UP) { if (!onSeek) state.ebar.idx = 0; else hideEbar(); }
    else if (k === KEY.DOWN) { if (onSeek) state.ebar.idx = 2; }
    else if (k === KEY.ENTER) ebarAct(cur.getAttribute('data-ec'));
    else if (k === KEY.RW) cinSeek(-30); else if (k === KEY.FF) cinSeek(30);
    else if (k === KEY.PLAY || k === KEY.PAUSE || k === KEY.PLAYPAUSE || k === KEY.SPACE) cinToggle();
    paintEbar();
  }
  function saveEmbedProgress() {
    var c = state.cin; if (!state.anime || Date.now() - state.lastSave < 5000 || c.t < 5 || !c.d) return;
    state.lastSave = Date.now(); setProg(state.anime, state.ep, c.t, c.d);
  }
  function embedEnded() {                                            // movie: done; TV: next episode
    var a = state.anime; if (!a) return;
    if (isTv(a)) { var n = tvStep(a, state.ep, 1); if (n) { setProg(a, n, 0, 0); if (store.get('ea_autonext', true) === false) { closePlayer(); toast(T('episode.finished')); return; } play(a, n, 0); return; } setProg(a, state.ep, 0, 0); closePlayer(); return; }
    removeProg(keyOf(a)); closePlayer();
  }
  function renderSubs() {
    state.subRaf = requestAnimationFrame(renderSubs);
    var box = $('embedSubs'), o = state.os;
    if (state.view !== 'player' || o.idx < 0 || !o.cues.length || (state.embed && !isCin())) { if (box.__img) { box.__img = ''; box.innerHTML = ''; } else if (box.textContent) box.textContent = ''; return; }
    var t = (isCin() ? cinNow() : video.currentTime) + o.off, cues = o.cues, lo = 0, hi = cues.length - 1, hit = null;
    while (lo <= hi) {                                               // last cue starting at or before t
      var mid = (lo + hi) >> 1;
      if (cues[mid].s <= t) { hit = mid; lo = mid + 1; } else hi = mid - 1;
    }
    var txt = '', cue = null;
    for (var i = hit; i !== null && i >= 0 && i > hit - 3; i--) if (cues[i].e >= t) { cue = cues[i]; break; }
    if (cue && cue.img) { subImage(box, cue.img); return; }
    if (box.__img) { box.__img = ''; box.innerHTML = ''; }
    txt = cue ? cue.text : '';
    if (box.textContent !== txt) box.textContent = txt;
  }
  // A sprite cue is a window onto one big sheet: size the window to the picture and slide the sheet behind it.
  // The region is in sheet pixels, so it is scaled against the video - a subtitle line, not the whole frame -
  // which keeps one fansub's 1080p sheet and another's 4K sheet the same size on screen.
  function subImage(box, im) {
    var key = im.src + '#' + im.x + ',' + im.y + ',' + im.w + ',' + im.h;
    if (box.__img === key) return;
    box.__img = key; box.textContent = '';
    var wrap = el('div', 'subimg'), pic = el('img');
    pic.alt = '';
    pic.onload = function () {
      var vw = video.videoWidth || 1920, vh = video.videoHeight || 1080;
      // same four steps the text overlay uses (1.7 / 2.1 / 2.6 / 3.1 rem), so the setting means the same thing here
      var sz = { s: 1.7 / 2.1, m: 1, l: 2.6 / 2.1, xl: 3.1 / 2.1 }[subSize()] || 1;
      var k = Math.min(vh * 0.085 * sz / im.h, vw * 0.6 * sz / im.w);
      wrap.style.width = Math.round(im.w * k) + 'px';
      wrap.style.height = Math.round(im.h * k) + 'px';
      pic.style.width = Math.round((pic.naturalWidth || im.w) * k) + 'px';
      pic.style.height = 'auto';
      pic.style.left = Math.round(-im.x * k) + 'px';
      pic.style.top = Math.round(-im.y * k) + 'px';
    };
    pic.src = im.src;
    wrap.appendChild(pic); box.appendChild(wrap);
  }
  function startSubLoop() { cancelAnimationFrame(state.subRaf); state.subRaf = requestAnimationFrame(renderSubs); }

  // Anime sources in Auto order (AnimeX is the default; the rest are fallbacks, also pickable here)
  var SOURCES = ['auto', 'animex', 'anikoto', 'animeyubi', 'aniwaves'];
  var SRC_NAMES = { auto: 'Auto (AnimeX first)', animex: 'AnimeX', anikoto: 'AniKoto', animeyubi: 'AnimeYubi', aniwaves: 'AniWaves' };
  // subtitle languages available now (English, Japanese, Malayalam, Hindi, Tamil, Telugu first), plus Off
  function subLangs() {
    var seen = {}, langs = [];
    state.os.items.forEach(function (it) { if (!seen[it.lang]) { seen[it.lang] = 1; langs.push(it.lang); } });
    langs.sort(function (a, b) { var x = LANG_ORDER.indexOf(a), y = LANG_ORDER.indexOf(b); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y) || (LANG_NAMES[a] || a).localeCompare(LANG_NAMES[b] || b); });
    return langs;
  }
  function pickLang(lang) {                                           // default file for a language: OpenSubtitles #1, else the stream track
    var os = itemsOf(lang, 'os'), st = itemsOf(lang, 'stream'), i = os.length ? os[0] : st[0];
    state.os.userPick = true; state.os.off = 0; subSelect(i); rememberSub(i);
  }
  function subOptions() {                                             // used by the quick toggle (green key / CC button)
    var o = state.os, opts = [{ label: 'Off', apply: function () { o.userPick = true; subSelect(-1); } }];
    subLangs().forEach(function (l) { opts.push({ label: LANG_NAMES[l] || l, apply: function () { pickLang(l); } }); });
    var cur = 0; if (o.idx >= 0) { var l2 = o.items[o.idx].lang, k = subLangs().indexOf(l2); cur = k + 1; }
    return { opts: opts, cur: cur };
  }
  // ----- audio: Japanese (original) / English (dub) -----
  // Audio tracks: an HLS manifest usually carries more than the two we advertise. Portuguese (Brazil) is very
  // often there as por/pt/pt-BR even when no source is marked as a Portuguese dub, so it is matched on the
  // manifest rather than asked for from the backend.
  var AUD_RE = { sub: /^ja|^jp|japan/i, dub: /^en|engl/i, ptbr: /^pt|^por|portugu|brasil|brazil/i };
  function hlsAudio(kind) {                                          // find the HLS audio track for 'sub' (Japanese), 'dub' (English) or 'ptbr' (Portuguese BR)
    var h = state.hls, tr = (h && h.audioTracks) || [], i, re = AUD_RE[kind] || AUD_RE.sub;
    if (tr.length < 2) return -1;
    for (i = 0; i < tr.length; i++) if (re.test(tr[i].lang || '') || re.test(tr[i].name || '')) return i;
    // Nothing matched "Original". On a film or series that is normal - there is no Japanese track to find - and the
    // first track the manifest lists is the original mix. Falling back to it gives the same three choices the same
    // meaning everywhere instead of the setting quietly doing nothing outside anime.
    return kind === 'sub' ? 0 : -1;
  }
  function audioKindOf(s) { for (var k in AUD_RE) if (AUD_RE[k].test(s)) return k; return 'sub'; }
  function audioCur() {
    var h = state.hls;
    if (h && h.audioTracks && h.audioTracks.length > 1 && h.audioTrack >= 0) {
      var t = h.audioTracks[h.audioTrack] || {};
      return audioKindOf((t.lang || '') + ' ' + (t.name || ''));
    }
    return state.srcAudio === 'dub' ? 'dub' : state.srcAudio === 'ptbr' ? 'ptbr' : 'sub';
  }
  function setAudio(kind) {
    store.set('ea_audio', kind); state.audioPref = kind;
    var i = hlsAudio(kind);
    if (i >= 0) { if (state.hls) state.hls.audioTrack = i; toast(T('a.set') + T('a.' + kind)); return; }
    if (audioCur() === kind) return;
    // Films and series have no version to look up: their audio lives in the manifest or nowhere at all, so a miss
    // means this source simply does not carry that track. Only anime can ask the backend for another version.
    if (isVid(state.anime)) { toast(T('a.no.track')); return; }
    toast(T('a.lookup.' + kind));
    var at = video.currentTime; closeMenu(); play(state.anime, state.ep, at > 5 ? at : 0, true);
  }
  // ----- subtitle position & size (every player: our overlay is drawn by renderSubs) -----
  var SUBPOS = ['Lowest', 'Low (default)', 'Medium', 'Classic (v1.04)', 'High', 'Highest'];
  var SUBSIZE = [['s', 'Small'], ['m', 'Medium (default)'], ['l', 'Large'], ['xl', 'Extra large']];
  function subPos() { var v = store.get('ea_subpos', 1); return v >= 0 && v < SUBPOS.length ? v : 1; }
  function subSize() { var v = store.get('ea_subsize', 'm'); return /^(s|m|l|xl)$/.test(v) ? v : 'm'; }
  function applySubStyle() { $('player').setAttribute('data-subpos', String(subPos())); $('player').setAttribute('data-subsize', subSize()); }
  function setSubPos(v) { store.set('ea_subpos', v); applySubStyle(); toast(T('subtitle.position.2359') + SUBPOS[v]); }
  // ----- app settings: one row per setting, OK cycles through the choices -----
  var ACCENTS = { pink: '255,61,127', cyan: '0,200,230', violet: '150,110,255', green: '61,220,151', orange: '255,150,50' };
  function applyAccent() {
    var k = store.get('ea_accent', 'pink'), rgb = ACCENTS[k] || ACCENTS.pink, p = rgb.split(',');
    var r = document.documentElement.style;
    r.setProperty('--accent-rgb', rgb);
    r.setProperty('--accent', 'rgb(' + rgb + ')');
    // O brilho acompanha a cor de destaque. Sem isto, `--glow` ficava no
    // ciano do :root para sempre: trocar a cor trocava os botoes e nao
    // tocava borda de campo focado, spinner, halo do menu e dos cards.
    r.setProperty('--glow', 'rgb(' + rgb + ')');
  }
  var QOPTS = [['auto', T('v.q.auto')], ['1080', T('v.q.1080')], ['720', T('v.q.720')], ['480', T('v.q.480')]];
  // Subtitles: a curated short list, because a settings row cycles on OK and the full 24-language list is in the
  // player's Subtitle menu. "auto" follows the stream's own track when it has one.
  var SUBLANG = [['auto', T('w.auto')], ['en', 'English'], ['pt', 'Portuguese'], ['es', 'Spanish'], ['ja', 'Japanese']];
  var APPSET = [
    ['ea_lang', T('set.lang'), I18N.detect(), I18N.opts(), function (v) {
      I18N.set(v);
      location.reload();                             // labels are baked when a view is painted, so the cheapest correct change is a reload
    }, 'lang'],
    ['ea_sublang', T('set.sublang'), 'auto', SUBLANG, function (v) { store.set('ea_sublang', v); }, 'lang'],
    ['ea_audio', T('set.audio'), 'sub', [['sub', T('v.audio.sub')], ['dub', T('v.audio.dub')], ['ptbr', T('v.audio.ptbr')]], function (v) { state.audioPref = v; }, 'lang'],
    ['ea_start', T('set.start'), 'home', [['home', T('nav.anime')], ['movies', T('nav.movies')], ['tv', T('nav.tv')], ['live', T('nav.live')]], '', 'ui'],
    ['ea_accent', T('set.accent'), 'pink', [['pink', T('v.accent.pink')], ['cyan', T('v.accent.cyan')], ['violet', T('v.accent.violet')], ['green', T('v.accent.green')], ['orange', T('v.accent.orange')]], applyAccent, 'ui'],
    ['ea_hero', T('set.hero'), true, [[true, T('w.rotate')], [false, T('w.off')]], '', 'ui'],
    ['ea_engine', T('set.engine'), 'auto', [['auto', T('v.engine.auto')], ['avplay', T('v.engine.avplay')], ['html5', T('v.engine.html5')]], '', 'play'],
    ['ea_autonext', T('set.autonext'), true, [[true, T('w.on')], [false, T('w.off')]], '', 'play'],
    ['ea_autoskip', T('set.autoskip'), false, [[false, T('w.off')], [true, T('w.on')]], '', 'play'],
    ['ea_q', T('set.qanime'), 'auto', QOPTS, '', 'play'],
    ['ea_mq', T('set.qmovie'), 'auto', [['auto', T('v.q.auto')], ['2160', T('v.q.2160')], ['1080', T('v.q.1080')], ['720', T('v.q.720')], ['480', T('v.q.480')]], function (v) { state.mq = v; }, 'play'],
    ['ea_adwarn', T('set.adwarn'), true, [[true, T('w.show')], [false, T('w.hide')]], '', 'play'],
    ['ea_noads', T('set.noads'), false, [[false, T('w.off')], [true, T('w.on')]], '', 'play']
  ].filter(function (r) { return r[0] !== 'ea_engine' || IS_TIZEN; });      // AVPlay is the Samsung TV's own player: on LG and Android there is no such choice to offer
  function setLabel(row) {
    var cur = store.get(row[0], row[2]), o = row[3].filter(function (x) { return String(x[0]) === String(cur); })[0];
    // the settings row offers a short list, but the player's own subtitle menu can store any of the 24 codes: name it, don't leak "ml"
    return o ? o[1] : (LANG_NAMES[cur] || String(cur));
  }
  var SET_BOX = { ui: 'setAppUi', play: 'setApp', src: 'setAppSrc', lang: 'setAppLang' };
  function setBox(row) { return $(SET_BOX[row[5]] || SET_BOX.play); }   // every setting belongs to exactly one card
  function setRowByTag(tag) {                                    // rows are split across four cards, so find one by its tag, never by child position
    var boxes = [SET_BOX.ui, SET_BOX.play, SET_BOX.src, SET_BOX.lang], b, ch, i;
    for (b = 0; b < boxes.length; b++) {
      ch = $(boxes[b]) ? $(boxes[b]).children : [];
      for (i = 0; i < ch.length; i++) if (ch[i].__set === tag) return ch[i];
    }
    return null;
  }
  function tmdbDiagTexto() {
    // Codigo, nao frase: nao ha texto traduzido para isto, e o que importa e' o bit que a tela mostra.
    // Nao ha mais "chave" nenhuma aqui para mostrar — o que se mostra e' de onde o build veio e se ha
    // sessao, que sao as duas coisas que respondem "por que a imagem nao veio".
    return 'build ' + BUILD_ID + ' · ' + location.origin + ' · sessao: ' + (platAuth() ? 'sim' : 'nao');
  }
  function paintTmdb() {
    var d = $('setTmdbDiag'); if (!d) return;
    d.textContent = tmdbDiagTexto();
  }
  function paintSetCards() {
    var map = { setCardUi: 'set.card.ui', setCardPlay: 'set.card.play', setCardSrc: 'set.card.src', setCardServer: 'set.card.server',
                setCardSubs: 'set.card.subs', setCardPerf: 'set.card.perf', setCardTips: 'set.card.tips', setCardLang: 'set.card.lang' };
    for (var id in map) { var e = $(id); if (e) e.textContent = T(map[id]); }
    var hint = $('setLangHint'); if (hint) hint.textContent = T('set.langhint');
  }
  function paintSettingsApp() {
    var any = $('setApp'); if (!any) return;
    for (var k in SET_BOX) { var box = $(SET_BOX[k]); if (box) box.innerHTML = ''; }
    APPSET.forEach(function (row, i) { var e = el('button', 'setr focusable', '<span>' + esc(row[1]) + '</span><b>' + esc(setLabel(row)) + '</b>'); e.__set = i; setBox(row).appendChild(e); });
    var src = $(SET_BOX.src);
    var ab = el('button', 'setr focusable', '<span>' + T('set.addon') + '</span><b>' + (addonUrl() ? esc(addonName()) : T('set.none')) + '</b>'); ab.__set = 'addon'; src.appendChild(ab);
    var c = customSrc(), cb = el('button', 'setr focusable', '<span>' + T('set.custom') + '</span><b>' + (c ? esc(c.name) : T('set.none')) + '</b>'); cb.__set = 'custom'; src.appendChild(cb);
    $('setCustomHelp').textContent = c ? c.url : addonUrl() ? T('add.on') + addonUrl() : 'Add a player of your own with an address like https://player.example/movie/{tmdb} ({imdb} {tmdb} {s} {e} are filled in).';
  }
  function cycleAppSetting(i) {
    var row = APPSET[i], cur = store.get(row[0], row[2]), opts = row[3], at = 0, k;
    for (k = 0; k < opts.length; k++) if (String(opts[k][0]) === String(cur)) at = k;
    var nv = opts[(at + 1) % opts.length][0]; store.set(row[0], nv); if (row[4]) row[4](nv);
    paintSettingsApp();
    setFocus(setRowByTag(i), true);
    if (row[0] === 'ea_hero' && state.hero.length > 1) setHeroList(state.hero);
  }
  function editCustomSource() {
    var c = customSrc() || {};                                                              // the TV keyboard works on input fields: use the two fields in the settings page
    $('setCustomName').value = c.name || ''; $('setCustomUrl').value = c.url || ''; $('setCustomBox').className = ''; setFocus($('setCustomName'));
  }
  function editAddon() { $('setAddonUrl').value = addonUrl(); $('setAddonBox').className = ''; setFocus($('setAddonUrl')); }
  function saveAddon() {
    var u = $('setAddonUrl').value.trim();
    if (!u) { store.set('ea_addon', ''); if (state.mvia === 'addon') { state.mvia = 'auto'; store.set('ea_msrc', 'auto'); } toast(T('add.on.removed')); }
    else if (!/^(https?|stremio):\/\/\S+$/i.test(u)) { toast(T('enter.the.add.on.address.for.example.https.example.com.manifest.json')); return; }
    else { store.set('ea_addon', u); toast(T('add.on.saved.movies.and.shows.now.play.in.our.own.player')); }
    $('setAddonBox').className = 'hidden'; paintSettingsApp(); setFocus(setRowByTag('addon'));
  }
  function saveCustomSource() {
    var n = $('setCustomName').value.trim(), u = $('setCustomUrl').value.trim();
    if (!u) { store.set('ea_custom_src', null); if (state.mvia === 'custom') { state.mvia = 'auto'; store.set('ea_msrc', 'auto'); } toast(T('custom.player.removed')); }
    else if (!/^https?:\/\/\S+$/i.test(u) || !/\{(imdb|tmdb|id)\}/.test(u)) { toast(T('the.address.must.start.with.http.s.and.contain.imdb.or.tmdb')); return; }
    else { store.set('ea_custom_src', { name: n || 'Custom', url: u }); toast(T('custom.player.saved.pick.it.under.source.on.a.movie.page')); }
    $('setCustomBox').className = 'hidden'; paintSettingsApp(); setFocus(setRowByTag('custom'));
  }
  function resetAppSettings() {
    APPSET.forEach(function (row) { try { localStorage.removeItem(row[0]); } catch (e) { /* ignore */ } });
    ['ea_custom_src', 'ea_addon', 'ea_adseen', 'ea_lite', 'ea_subpos', 'ea_subsize', 'ea_live_set'].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } });
    state.audioPref = 'sub'; state.mq = 'auto'; applyAccent(); applySubStyle(); paintSettingsApp(); paintSetSubs(); toast(T('settings.reset.playlists.favorites.and.progress.are.kept'));
  }
  function paintSetSubs() {
    $('setSubPos').innerHTML = T('position') + SUBPOS[subPos()]; $('setSubSize').innerHTML = T('size') + optName(SUBSIZE, subSize());
    $('setLite').innerHTML = T(LITE ? 'n.liteon' : 'n.liteoff');
  }
  var SPEEDS = [0.75, 1, 1.25, 1.5, 2];
  function menuRows() {
    var opts = qualityOptions(), qi = curQualityIndex(opts);
    var movie = isVid(state.anime);
    var vias = movie ? srcOpts().map(function (o) { return o[0]; }) : SOURCES, cur = movie ? (state.mvia || 'auto') : (state.via || 'auto'), vi = Math.max(0, vias.indexOf(cur));
    var names = movie ? (function () { var n = {}; srcOpts().forEach(function (o) { n[o[0]] = o[1]; }); return n; })() : SRC_NAMES;
    function srcLabel(k) {                                          // SourceIQ status: Recommended / Reliable / Untested / Temporarily unavailable
      if (movie) return names[k] || k;
      if (k === 'auto') return 'Auto · ' + (SRC_NAMES[iq.order(SRC_KEYS)[0]] || 'AnimeX') + ' first';
      var st = iq.status(k, SRC_KEYS); return (SRC_NAMES[k] || k) + (st && st.short ? ' · ' + st.short : '');
    }
    var srcRow = { key: 'source', label: 'Source', value: srcLabel(vias[vi]),
      change: function (dir) {
        var nv = vias[(vi + dir + vias.length) % vias.length];
        if (movie) { state.mvia = nv; store.set('ea_msrc', nv); } else state.via = nv;
        var at = state.embed ? (isCin() ? cinNow() : 0) : video.currentTime; toast(T('source') + srcLabel(nv));
        closeMenu(); state.oldTry = false; play(state.anime, state.ep, at > 5 ? at : 0, true);
      } };
    var posRow = { key: 'subpos', label: T('subtitle.position.8f50'), value: SUBPOS[subPos()],
      change: function (dir) { setSubPos(Math.max(0, Math.min(SUBPOS.length - 1, subPos() - dir))); } };    // Right = lower
    var syncRow = { key: 'sync', label: T('subtitle.sync.aac5'), value: (state.os.off >= 0 ? '+' : '') + state.os.off.toFixed(1) + 's',
      change: function (dir) { state.os.userPick = true; state.os.off = Math.max(-15, Math.min(15, Math.round((state.os.off + dir * 0.5) * 10) / 10)); } };
    function subRow() {
      var so = subOptions(), loading = state.os.osLoading && !state.os.osLoaded;
      return { key: 'subs', label: 'Subtitles', value: so.opts[so.cur].label + (loading ? ' · loading…' : ''),
        change: function (dir) {
          if (!state.os.osLoaded && !state.os.osLoading) { osFetchList(); toast(T('fetching.opensubtitles')); }
          var n = (so.cur + dir + so.opts.length) % so.opts.length; so.opts[n].apply();
        } };
    }
    function fileRow() {                                              // which file of the chosen language (OpenSubtitles #1..#n / stream track)
      var o = state.os; if (o.idx < 0) return null;
      var lang = o.items[o.idx].lang, group = itemsOf(lang); if (group.length < 2) return null;
      var pos = group.indexOf(o.idx), it = o.items[o.idx];
      return { key: 'file', label: T('subtitle.file'), value: (it.short || it.label) + ' (' + (pos + 1) + '/' + group.length + ')',
        change: function (dir) { o.userPick = true; o.off = 0; var ni = group[(pos + dir + group.length) % group.length]; subSelect(ni); rememberSub(ni); } };
    }
    if (movie && state.embed) {
      if (state.embedKind === 'vidcore') return isCin() ? [srcRow, subRow(), fileRow(), syncRow, posRow,
        { key: 'q', label: 'Quality', value: T('auto.up.to.4k'), change: function () { toast(state.embedName + ' picks quality automatically'); } }] : [srcRow,
        { key: 'subs', label: 'Subtitles', value: T('use.players.cc'), change: function () { toast(state.embedName + ' has its own subtitle button inside the player'); } },
        { key: 'q', label: 'Quality', value: T('auto.up.to.4k'), change: function () { toast(state.embedName + ' picks quality automatically'); } }];
      return [srcRow, subRow(), fileRow(), syncRow, posRow,
        { key: 'q', label: 'Quality', value: optName(MOVIE_QUALITIES, String(state.mq)),
          change: function (dir) {
            var qs = MOVIE_QUALITIES.map(function (o) { return o[0]; }), n = qs[(qs.indexOf(String(state.mq)) + dir + qs.length) % qs.length];
            state.mq = n; store.set('ea_mq', n); var at = cinNow(); closeMenu(); toast(T('quality') + optName(MOVIE_QUALITIES, n)); play(state.anime, state.ep, at > 5 ? at : 0, true);
          } }];
    }
    var rows = [
      { key: 'quality', label: 'Quality', value: opts.length ? opts[qi].label : T('single.stream'),
        change: function (dir) { if (opts.length < 2) { toast(T('this.source.has.a.single.quality')); return; }
          var n = (qi + dir + opts.length) % opts.length; opts[n].apply(); store.set(movie ? 'ea_mq' : 'ea_q', String(opts[n].pref)); setQualityLabel(); toast(T('quality') + opts[n].label); } }
    ];
    // Original / English / Portuguese (BR), for anime, films and series alike. Portuguese and Original are read off the
    // manifest, so the backend is asked for a normal stream (audio: ''); only a real English dub changes the lookup,
    // and that lookup only exists for anime.
    rows.push({ key: 'audio', label: T('set.audio'), value: T('a.' + audioCur()), change: function () {
      var order = ['sub', 'dub', 'ptbr'], i = order.indexOf(audioCur()); setAudio(order[(i + 1) % order.length]);
    } });
    rows.push(subRow());
    var fr = fileRow(); if (fr) rows.push(fr);
    if (state.os.idx >= 0) rows.push(syncRow);
    rows.push(posRow);
    rows.push({ key: 'speed', label: 'Speed', value: (state.speed || 1) + '×', change: function (dir) {
      var i = Math.max(0, SPEEDS.indexOf(state.speed || 1)); state.speed = SPEEDS[(i + dir + SPEEDS.length) % SPEEDS.length]; video.playbackRate = state.speed; } });
    rows.push(srcRow);
    return rows;
  }
  function renderMenu() {
    var rows = menuRows().filter(Boolean), box = $('mrows'); box.innerHTML = '';
    if (state.menuIdx >= rows.length) state.menuIdx = rows.length - 1;
    state.menuRows = rows;
    rows.forEach(function (r, i) {
      var d = el('div', 'mrow' + (i === state.menuIdx ? ' sel' : ''), '<span class="ml">' + esc(r.label) + '</span><span class="mv">◀ ' + esc(r.value) + ' ▶</span>');
      d.onclick = function () { state.menuIdx = i; r.change(1); if (!$('pmenu').className.match(/hidden/)) renderMenu(); };
      box.appendChild(d);
    });
  }
  function openMenu() { state.menuIdx = Math.min(state.menuIdx || 0, 6); if (!state.os.osLoaded && !state.os.osLoading && state.anime) osFetchList(); state.menuOpen = true; $('pmenu').className = ''; renderMenu(); hud(); clearTimeout(state.hudTimer); }
  function closeMenu() { state.menuOpen = false; $('pmenu').className = 'hidden'; hud(); }
  function menuKey(k) {
    var n = state.menuRows.length;
    if (k === KEY.UP) state.menuIdx = (state.menuIdx + n - 1) % n;
    else if (k === KEY.DOWN) state.menuIdx = (state.menuIdx + 1) % n;
    else if (k === KEY.LEFT) state.menuRows[state.menuIdx].change(-1);
    else if (k === KEY.RIGHT || k === KEY.ENTER) state.menuRows[state.menuIdx].change(1);
    else if (k === KEY.PLAY || k === KEY.PAUSE || k === KEY.PLAYPAUSE) { if (!state.embed) togglePlay(); return; }   // media keys never close the menu
    else return;                                                                  // only Back closes it
    if (state.menuOpen) renderMenu();
  }
  function startVideo(d, startAt, tk) {
    clearTracks();
    state.src = d; state.pPlay = { key: d.key, t0: performance.now(), ok: false, failed: false }; state.triedProxy = false; state.startAt = startAt; state.qIdx = 0; state.menuOpen = false; $('pmenu').className = 'hidden';
    // Subtitle tracks from the stream are fetched through the API (CORS-open) and drawn by our overlay (exact sync)
    state.srcAudio = d.audio || 'sub';
    subSetStream(d.subtitles || []);
    subAuto();
    startSubLoop();
    state.hasSoftSubs = !!(d.subtitles && d.subtitles.length);
    if (state.hasSoftSubs) osFetchList(function () { subAuto(); });
    var isHls = d.type === 'hls' || /m3u8/i.test(d.url);
    if (isHls && window.Hls && Hls.isSupported() && !(window.AVP && AVP.use())) {   // Samsung AVPlay (avp.js) plays HLS itself
      state.hls = newHls();
      state.hls.loadSource(d.url);
      state.hls.attachMedia(video);
      state.netRetry = 0; state.mediaRetry = 0;
      state.hls.on(Hls.Events.ERROR, function (_, e) {                       // self-heal before giving up
        if (!e.fatal) return;
        if (e.type === Hls.ErrorTypes.NETWORK_ERROR && state.netRetry++ < 3) { state.hls.startLoad(); return; }
        if (e.type === Hls.ErrorTypes.MEDIA_ERROR && state.mediaRetry++ < 3) { state.hls.recoverMediaError(); return; }
        if (!fallbackToProxy() && !streamDead()) pmsg('Playback error: ' + e.details, false);
      });
    } else {
      video.src = d.url; // native HLS (Tizen/Safari) or mp4
    }
    video.onloadedmetadata = function () {
      if (startAt > 5 && startAt < video.duration - 30) video.currentTime = startAt;
    };
    setQualityLabel();
    var pr = video.play(); if (pr && pr.catch) pr.catch(function () { pmsg('Press Enter / Space to play', false); });
    clearTimeout(state.startTimer);                                          // never started after 25s: other route, then next source
    state.startTimer = setTimeout(function startCheck() {
      if (tk !== state.token || state.view !== 'player' || video.paused || video.readyState >= 3 || video.currentTime > 0.5) return;
      if (fallbackToProxy()) { toast(T('slow.source.switching.route')); state.startTimer = setTimeout(startCheck, 20000); } else streamDead();
    }, 25000);
  }
  video.addEventListener('playing', function () {
    if (state.liveOn) return;
    clearTimeout(state.waitTimer); pmsg('', false); paintPlayBtn();
    var p = state.pPlay;
    if (p && !p.ok && p.key && state.anime && !isVid(state.anime)) { p.ok = true; iq.recordPlay(p.key, true, performance.now() - p.t0); }      // time to first frame
  });
  video.addEventListener('pause', function () { if (state.liveOn) return; paintPlayBtn(); hud(); });
  video.addEventListener('waiting', function () {
    if (state.liveOn) return;
    pmsg('', true);
    clearTimeout(state.waitTimer);                                           // stalled for 15s -> try the server relay once
    state.waitTimer = setTimeout(function () { if (state.view === 'player' && video.readyState < 3 && !video.paused) { if (fallbackToProxy()) toast(T('slow.connection.switching.route')); } }, 15000);
  });
  video.addEventListener('volumechange', function () { store.set('ea_vol', { v: video.volume, m: video.muted }); });
  // Look up the next episode's stream while this one plays, so "next episode" starts instantly
  function sourceParams(a, ep) {
    return { action: 'sources', via: state.via || 'auto', audio: state.audioPref === 'dub' ? 'dub' : '', id: a.id, title: a.title, alt: a.titleRomaji || '', syn: (a.synonyms || []).join('|'), ep: ep, skip: '', order: iqOrder() };
  }
  function abortSources() {                         // leaving a search / episode: stop work nobody is waiting for
    if (state.srcCtl) { try { state.srcCtl.abort(); } catch (e) {} state.srcCtl = null; }
  }
  function dropPrefetch() {
    if (state.pre && state.pre.ctl) { try { state.pre.ctl.abort(); } catch (e) {} }
    state.pre = null;
  }
  function prefetchNext() {
    var a = state.anime; if (!a || isVid(a) || (a.episodes && state.ep >= a.episodes)) return;
    var key = a.id + ':' + (state.ep + 1) + ':' + state.audioPref + ':' + (state.via || 'auto');
    if (state.pre && state.pre.key === key) return;
    var ctl = window.AbortController ? new AbortController() : null;
    var p = api(sourceParams(a, state.ep + 1), { signal: ctl && ctl.signal }); p.catch(function () {});
    state.pre = { key: key, p: p, at: Date.now(), ctl: ctl };
  }
  function takePrefetch(a, ep) {
    var pre = state.pre, key = a.id + ':' + ep + ':' + state.audioPref + ':' + (state.via || 'auto');
    if (!pre || pre.key !== key || state.srcSkip.length || Date.now() - pre.at > 10 * 60000) return null;   // older links may be stale
    state.pre = null; return pre.p;
  }
  // This source's stream does not play here: ask the server for the next source (Auto mode only)
  function nextSource() {
    var d = state.src, a = state.anime;
    if (!d || !d.key || !a || isVid(a) || (state.via && state.via !== 'auto') || state.srcSkip.length >= 12) return false;
    var at = video.currentTime > 5 ? video.currentTime : state.startAt;
    toast(T('that.source.did.not.play.trying.the.next.one'));
    play(a, state.ep, at, true, state.srcSkip.concat([d.key]));
    return true;
  }
  // If the direct link fails in this viewer's browser/TV, retry once through our own server
  function fallbackToProxy() {
    var d = state.src;
    if (!d || !d.proxyUrl || state.triedProxy || d.proxyUrl === d.url) return false;
    state.triedProxy = true;
    pmsg('Switching route…', true);
    var at = video.currentTime > 5 ? video.currentTime : state.startAt;
    state.startAt = at;
    if (state.hls) { state.hls.destroy(); state.hls = null; }
    if (/m3u8/i.test(d.proxyUrl) || d.type === 'hls') {
      if (window.Hls && Hls.isSupported()) { state.hls = newHls(); state.hls.loadSource(d.proxyUrl); state.hls.attachMedia(video); }
      else video.src = d.proxyUrl;
    } else video.src = d.proxyUrl;
    var pr = video.play(); if (pr && pr.catch) pr.catch(function () {});
    return true;
  }
  video.addEventListener('error', function () {
    if (state.liveOn || !video.getAttribute('src')) return;
    if (!fallbackToProxy() && !streamDead()) pmsg('Video error — the stream could not be played', false);
  });
  video.addEventListener('progress', function () {
    if (state.liveOn) return;
    if (video.duration && video.buffered.length) $('seekBuf').style.width = video.buffered.end(video.buffered.length - 1) / video.duration * 100 + '%';
  });
  video.addEventListener('timeupdate', function () {
    if (state.liveOn) return;                                                  // live TV: infinite duration, nothing to save
    var d = video.duration, t = video.currentTime;
    if (d) $('seekBar').style.width = t / d * 100 + '%';
    $('pTime').textContent = fmt(t) + ' / ' + fmt(d);
    if (Date.now() - state.lastSave > 5000 && t > 3 && d) { state.lastSave = Date.now(); setProg(state.anime, state.ep, t, d); alMaybeUpdate(state.anime, state.ep, t, d); }
    updateSkip(t);
    if (d && t > d * 0.6 && t > 60) prefetchNext();
  });
  // Skip intro / outro (AniSkip timestamps)
  function updateSkip(t) {
    var sk = state.skip, b = $('skipBtn'), hit = null;
    if (sk && sk.op && t >= sk.op.start - 1 && t < sk.op.end - 1) hit = { to: sk.op.end, label: T('skip.intro') };
    else if (sk && sk.ed && t >= sk.ed.start - 1 && t < sk.ed.end - 1) hit = { to: sk.ed.end, label: T('skip.outro') };
    if (hit && store.get('ea_autoskip', false) === true && state.skipTo !== hit.to) { state.skipTo = hit.to; video.currentTime = hit.to; toast(hit.label + ' skipped'); return; }      // Settings: skip automatically
    if (hit) { state.skipTo = hit.to; b.innerHTML = hit.label + ' ' + ic('next'); if (b.className !== 'skipbtn show') b.className = 'skipbtn show'; }
    else if (b.className !== 'skipbtn hidden') b.className = 'skipbtn hidden';
  }
  function doSkip() { if (state.skipTo) { video.currentTime = state.skipTo; $('skipBtn').className = 'skipbtn hidden'; hud(); } }
  video.addEventListener('ended', function () {
    if (state.liveOn) return;
    var a = state.anime;
    if (isVid(a)) { embedEnded(); return; }
    if (a.episodes && state.ep >= a.episodes) { setProg(a, state.ep, 0, 0); closePlayer(); return; }
    setProg(a, state.ep + 1, 0, 0);
    if (store.get('ea_autonext', true) === false) { closePlayer(); toast(T('episode.finished')); return; }       // Settings: play the next episode automatically
    play(a, state.ep + 1, 0);
  });
  function stopVideo() {
    if (state.hls) { state.hls.destroy(); state.hls = null; }
    try { video.pause(); video.removeAttribute('src'); video.load(); } catch (e) {}
    clearTracks();
    $('seekBar').style.width = '0'; $('seekBuf').style.width = '0';
  }
  function closePlayer() {
    state.token++; abortSources(); dropPrefetch(); state.menuOpen = false; $('pmenu').className = 'hidden'; $('skipBtn').className = 'skipbtn hidden'; hideEmbed();
    if (video.duration && video.currentTime > 3) setProg(state.anime, state.ep, video.currentTime, video.duration);
    stopVideo();
    if (document.fullscreenElement && document.exitFullscreen) { try { document.exitFullscreen(); } catch (e) {} }
    $('player').className = 'hidden';
    state.view = 'detail';
    paintDetailButtons(); renderEpisodes();
    var cur = $('dEps').querySelector('.cur');
    setFocus(cur || $('dPlay'));
  }
  function seek(sec) { if (video.duration) { video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + sec)); } toast((sec > 0 ? '+' : '') + sec + 's'); hud(); }
  function togglePlay() { if (video.paused) { var p = video.play(); if (p && p.catch) p.catch(function () {}); } else video.pause(); hud(); }
  function stepEp(d) {
    var a = state.anime, n = state.ep + d;
    if (a.kind === 'movie') return;
    if (isTv(a)) { n = tvStep(a, state.ep, d); if (!n) { toast(d > 0 ? 'This is the last episode' : 'This is the first episode'); return; } play(a, n, 0); return; }
    if (n < 1 || (a.episodes && n > a.episodes)) { toast(d > 0 ? 'This is the last episode' : 'This is the first episode'); return; }
    play(a, n, 0);
  }
  function toggleCC() {
    var so = subOptions();
    if (so.opts.length < 2) { toast(state.os.osLoading ? 'Looking for subtitles…' : 'English subtitles are built into this video'); if (!state.os.osLoaded) osFetchList(); return; }
    var n = so.cur === 0 ? Math.max(1, store.get('ea_lastsub', 1)) : 0;
    so.opts[n].apply(); if (n > 0) store.set('ea_lastsub', n);
    if (n === 0) toast(T('subtitles.off'));
  }
  function toggleFS() {
    var p = $('player');
    if (document.fullscreenElement) document.exitFullscreen();
    else if (p.requestFullscreen) p.requestFullscreen();
  }
  function playerAct(a) {
    ({ back: closePlayer, toggle: togglePlay, rew: function () { seek(-10); }, ff: function () { seek(10); },
       prev: function () { stepEp(-1); }, next: function () { stepEp(1); }, cc: toggleCC, fs: toggleFS, menu: function () { state.menuOpen ? closeMenu() : openMenu(); } })[a]();
  }
  $('embedCtl').addEventListener('click', function (e) {
    var b = up(e.target, 'ectl'); if (!b) return;
    var a = b.getAttribute('data-ec');
    if (a === 'seek') {                                                  // click on the bar = jump there
      var c = state.cin, r = b.getBoundingClientRect();
      if (c.d && (state.embedKind === 'cinesrc' || c.live)) { var t = Math.max(0, Math.min(c.d - 5, (e.clientX - r.left) / r.width * c.d)); c.t = t; c.stamp = performance.now(); cinSend('seek', [t]); }
      paintEbar(); return;
    }
    ebarAct(a);
  });
  $('player').addEventListener('mousemove', function () { if (state.embed && !state.menuOpen) showEbar(); });
  $('player').addEventListener('click', function (e) {
    if (e.target.id === 'skipBtn' || up(e.target, 'skipbtn')) { doSkip(); return; }
    var b = up(e.target, 'pbtn');
    if (b) { playerAct(b.getAttribute('data-act')); return; }
    if (e.target.id === 'seek' || e.target.parentNode.id === 'seek') {
      var r = $('seek').getBoundingClientRect();
      if (video.duration) video.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * video.duration;
      hud(); return;
    }
    if (state.menuOpen && !up(e.target, 'mrow') && e.target.id !== 'pmenu' && !up(e.target, 'pmenu') && !up(e.target, 'pbtn')) { closeMenu(); return; }
    if (e.target === video) togglePlay();
  });
  $('player').addEventListener('mousemove', function () { if (state.view === 'player') hud(); });
  $('player').addEventListener('dblclick', function (e) { if (e.target === video) toggleFS(); });

  // ======================= Spatial navigation =======================
  function setFocus(e, noScroll) {
    if (!e) return;
    var prev = state.focusEl;
    if (prev) prev.className = prev.className.replace(/\s*\bfocused\b/g, '');
    if (document.activeElement && document.activeElement !== e && document.activeElement.tagName === 'INPUT') document.activeElement.blur();
    state.focusEl = e;
    e.className += ' focused';
    if (hasCls(e, 'card')) warmNear(e);
    if (EA.live) EA.live.onFocus(e);
    if (!noScroll) ensureVisible(e);
  }
  function scrollRoot(e) {
    return up(e, 'view') || ($('detail').contains(e) ? $('dScroll') : null);
  }
  function ensureVisible(e) {
    var track = e.parentNode;
    if (track && hasCls(track, 'track')) track.scrollLeft = e.offsetLeft - (track.clientWidth - e.offsetWidth) / 2;
    var root = scrollRoot(e);
    if (!root || up(e, 'tab') || $('nav').contains(e)) return;
    if (up(e, 'row') === null && $('hero').contains(e)) { root.scrollTop = 0; return; }
    var rem = parseFloat(document.documentElement.style.fontSize) || 16;
    var anchor = up(e, 'row') || e, r = anchor.getBoundingClientRect(), er = e.getBoundingClientRect(), vr = root.getBoundingClientRect();
    var topSafe = vr.top + (root === $('dScroll') ? 1 : $('nav').offsetHeight) * (root === $('dScroll') ? rem : 1);
    if (er.top < topSafe || er.bottom > vr.bottom - rem) root.scrollTop += r.top - (topSafe + rem);
  }
  function candidates() {
    var roots = state.view === 'notice' ? [$('notice')] : state.view === 'modal' ? [$('liveModal')] : state.view === 'detail' ? [$('detail')] : [$('nav'), activeView()], out = [];
    roots.forEach(function (r) {
      var all = r.querySelectorAll('.focusable');
      for (var i = 0; i < all.length; i++) out.push(all[i]);
    });
    return out;
  }
  function activeView() { return $(VIEW_OF[state.tab]); }
  function center(e) { var r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height }; }
  function move(dir) {
    var cur = state.focusEl;
    if (!cur || !document.body.contains(cur) || cur.offsetParent === null && !$('nav').contains(cur)) {
      var f = candidates()[0]; if (f) setFocus(f); return;
    }
    var c = center(cur), best = null, bestScore = Infinity;
    candidates().forEach(function (e) {
      if (e === cur || e.offsetParent === null && !(e.parentNode && e.parentNode.id === 'tabs')) return;
      var p = center(e), dx = p.x - c.x, dy = p.y - c.y, main, off;
      if (dir === 'left' || dir === 'right') {
        if (Math.abs(dy) > c.h * 0.6) return;            // same row only
        main = dir === 'left' ? -dx : dx; off = Math.abs(dy);
      } else {
        main = dir === 'up' ? -dy : dy; off = Math.abs(dx);
        if (main < 4) return;
      }
      if (main <= 1) return;
      var score = main + off * 3;
      if (score < bestScore) { bestScore = score; best = e; }
    });
    if (best) setFocus(best);
  }

  function activate(e) {
    if (e.tagName === 'INPUT') { e.focus(); return; }
    if (e.__live && EA.live) { EA.live.activate(e); return; }
    if (e.id && /^live[A-Z]/.test(e.id) && EA.live) { EA.live.activate(e); return; }
    if (e.__tab) { showTab(e.__tab, e.__tab !== 'search'); if (e.__tab === 'search') setFocus($('searchInput')); return; }
    if (e.__stype) { state.smode = e.__stype; paintTypeChips(); $('searchGrid').innerHTML = ''; runSearch(); return; }
    if (e.id === 'heroPlay') { var h = state.hero[state.heroIdx]; if (h) { state.returnFocus = e; var p = progOf(h); state.anime = h;
      if (isTv(h) && !p) { loadTvMeta(h).then(function () { play(h, tvFirst(h)); }, function () { play(h, 1001); }); return; }
      play(h, h.kind === 'movie' ? 1 : (p ? p.ep : 1)); } return; }
    if (e.id === 'heroInfo') { var h2 = state.hero[state.heroIdx]; if (h2) openDetail(h2); return; }
    if (e.id === 'setSave') { store.set('ea_server', $('serverInput').value.trim()); $('setUsing').textContent = T('currently.using') + apiBase(); toast('Saved'); state.cache = {}; loadHome(true); return; }
    if (e.id === 'setReset') { store.set('ea_server', ''); $('serverInput').value = ''; $('setUsing').textContent = T('currently.using') + apiBase(); toast(T('reset.to.default')); state.cache = {}; loadHome(true); return; }
    if (e.id === 'setTest') { testStreams(); return; }
    if (e.id === 'noticeOk') { hideNotice(false); return; }
    if (e.id === 'noticeNever') { hideNotice(true); return; }
    if (e.id === 'setTips') { store.set('ea_notice_off', !store.get('ea_notice_off', false)); paintTipsBtn(); toast(store.get('ea_notice_off', false) ? 'Startup tips off' : 'Startup tips on'); return; }
    if (e.id === 'retryHome') { loadHome(true); return; }
    if (e.id === 'accLogin') { doAuth('login'); return; }
    if (e.id === 'accLogout') { logout(); return; }
    if (e.id === 'accSync') { syncNow(true); return; }
    if (e.id === 'alLink') { alStartLink(); return; }
    if (e.id === 'alAuto') { store.set('ea_al_auto', !alAutoOn()); renderAniList(); return; }
    if (e.id === 'alUnlink') { alUnlink(); return; }
    if (e.id === 'dAL') { alCycle(); return; }
    if (e.id === 'clearHist') { clearHist(); renderHistory(); toast(T('history.cleared')); setFocus($('clearHist')); return; }
    if (e.id === 'dSrcBtn' || e.id === 'dQBtn') { var dk = e.id === 'dSrcBtn' ? 'src' : 'q'; openDropKey() === dk ? closeDrops(true) : openDrop(dk); return; }
    if (e.__dropval !== undefined) { pickDrop(e.__drop, e.__dropval); return; }
    if (e.id === 'dRemove') { removeProg(keyOf(state.anime)); paintDetailButtons(); renderEpisodes(); toast(T('removed.from.continue.watching')); setFocus($('dPlay')); return; }
    if (e.id === 'dBack') { closeDetail(); return; }
    if (e.id === 'dPlay') { startFromDetail(); return; }
    if (e.id === 'dList') { toggleList(state.anime); paintDetailButtons(); return; }
    if (e.__genre !== undefined) { state.genre = state.genre === e.__genre ? '' : e.__genre; paintChips(); runSearch(); return; }
    if (e.__season !== undefined) { state.tvSeason = e.__season; renderEpisodes(); setFocus($('dRanges').children[e.__season]); return; }
    if (e.__set !== undefined) { if (e.__set === 'custom') editCustomSource(); else if (e.__set === 'addon') editAddon(); else cycleAppSetting(e.__set); return; }
    if (e.id === 'setAddonSave') { saveAddon(); return; }
    if (e.id === 'setAddonCancel') { $('setAddonBox').className = 'hidden'; setFocus(setRowByTag('addon')); return; }
    if (e.id === 'setCustomSave') { saveCustomSource(); return; }
    if (e.id === 'setCustomCancel') { $('setCustomBox').className = 'hidden'; setFocus(setRowByTag('custom')); return; }
    if (e.id === 'setResetAll') { resetAppSettings(); return; }
    if (e.id === 'setSubPos') { setSubPos((subPos() + 1) % SUBPOS.length); paintSetSubs(); return; }
    if (e.id === 'setSubSize') { var zs = SUBSIZE.map(function (x) { return x[0]; }); store.set('ea_subsize', zs[(zs.indexOf(subSize()) + 1) % zs.length]); applySubStyle(); paintSetSubs(); return; }
    if (e.id === 'setLite') { LITE = !LITE; store.set('ea_lite', LITE); document.body.className = (IS_TV ? 'tv' : 'desktop') + (LITE ? ' lite' : ''); paintSetSubs(); toast(T('lite.mode') + (LITE ? 'on' : 'off')); if (!LITE && state.hero.length > 1) setHeroList(state.hero); return; }
    if (e.__range !== undefined) { state.epRange = e.__range; renderEpisodes(); var rs = $('dRanges').children; setFocus(rs[e.__range]); return; }
    if (e.__ep) { play(state.anime, e.__ep); return; }
    if (e.__cont) { state.returnFocus = e; state.anime = e.__anime; play(e.__anime, e.__cont.ep); return; }
    if (e.__anime) { openDetail(e.__anime); }
  }

  function testStreams() {
    var out = $('setOut'); out.textContent = T('testing.every.scraper.can.take.30s');
    store.set('ea_server', $('serverInput').value.trim());
    $('setUsing').textContent = T('currently.using') + apiBase();
    api({ action: 'debug', title: 'Solo Leveling', alt: 'Ore dake Level Up na Ken', ep: 1 }).then(function (d) {
      out.innerHTML = d.providers.map(function (p) {
        return p.ok ? '<span class="ok">✔ ' + esc(p.provider) + '  ' + p.ms + 'ms</span>'
                    : '<span class="bad">✘ ' + esc(p.provider) + ': ' + esc(String(p.error).slice(0, 160)) + '</span>';
      }).join('\n');
    }).catch(function (e) { out.innerHTML = '<span class="bad">Server unreachable: ' + esc(e.message) + '</span>'; });
  }

  // Remove a card from Continue Watching / History (mouse ✕, or Delete / X / red button on the remote)
  function removeCard(c) {
    if (!c) return false;
    var key = keyOf(c.__anime);
    if (c.__cont) { removeProg(key); toast(T('removed.from.continue.watching')); }
    else if (c.__hist) { removeHist(c.__hist.key || key, c.__hist.ep); toast(T('removed.from.history')); }
    else return false;
    var next = c.nextSibling || c.previousSibling, track = c.parentNode;
    track.removeChild(c);
    if (hasCls(track, 'track') && !track.children.length) { var row = track.parentNode; row.parentNode.removeChild(row); }
    var hm = $('histMsg'); if (c.__hist && !$('histGrid').children.length) hm.textContent = T('nothing.watched.yet');
    setFocus(next || $('heroPlay'));
    return true;
  }

  // ----- first-run notice (controls) with T('dont.show.again') -----
  // The welcome box is static markup in index.html; the text lives in the dictionary like everything else.
  // Descriptions are set as HTML on purpose: they keep the bold key names in the middle of the sentence.
  function paintNotice() {
    var set = { ntTitle: T(T('n.title')), ntSub: T(T('n.sub')), ntRemote: T(T('n.remote')), ntPlayer: T(T('n.player')), ntSeek: T(T('n.seek')),
                ntColour: T(T('n.colour')), ntLaptop: T(T('n.laptop')), ntMovies: T(T('n.movies')), noticeOk: T(T('n.gotit')), noticeNever: T(T('n.never')) };
    for (var id in set) { var e = $(id); if (e) e.textContent = T(set[id]); }
    // the n.* keys are declared with @ in tools/i18n_strings.json, so they keep their capital D exactly as written
    var desc = { ntRemoteD: 'n.remoteD', ntPlayerD: 'n.playerD', ntSeekD: 'n.seekD', ntColourD: 'n.colourD', ntLaptopD: 'n.laptopD', ntMoviesD: 'n.moviesD' };
    for (var id2 in desc) { var e2 = $(id2); if (e2) e2.innerHTML = T(desc[id2]); }
  }
  function showNotice() {
    paintNotice();
    state.noticePrev = state.view; state.view = 'notice';
    $('notice').className = ''; setFocus($('noticeOk'));
  }
  function hideNotice(never) {
    if (never) { store.set('ea_notice_off', true); toast(T('tips.hidden.turn.them.back.on.in.settings')); }
    $('notice').className = 'hidden';
    state.view = state.noticePrev && state.noticePrev !== 'notice' ? state.noticePrev : state.tab;
    var f = isHomeTab(state.tab) ? $('heroPlay') : null; if (f) setFocus(f);
  }
  function paintTipsBtn() { var off = store.get('ea_notice_off', false); $('setTips').innerHTML = T(off ? 'n.tipsoff' : 'n.tipson'); }
  function goBack() {
    if (state.liveOn && EA.live) { EA.live.back(); return; }                           // Live TV player: its own Back
    if (state.view === 'notice') { hideNotice(false); return; }
    if (state.view === 'modal' && EA.live) { EA.live.closeModal(); return; }
    if (state.view === 'player' && state.oldEng) { hideOldEng(); closePlayer(); return; }
    if (state.view === 'player' && state.menuOpen) { closeMenu(); return; }          // Back closes the settings menu first
    if (state.view === 'player' && state.embed && state.ebar && state.ebar.open) { hideEbar(); return; }
    if (state.view === 'detail' && anyDropOpen()) { closeDrops(true); return; }
    if (state.view === 'player') closePlayer();
    else if (state.view === 'detail') closeDetail();
    else if (state.tab !== 'home') showTab('home', true);
    else if (IS_TIZEN && window.tizen && tizen.application) tizen.application.getCurrentApplication().exit();
    else if (IS_WEBOS && window.webOS && webOS.platformBack) webOS.platformBack();                    // LG: pops the TV's own "leave the app?" dialog from webOS 6.0 on
    else if (window.AniNative && AniNative.exit) AniNative.exit();                                   // Android TV / Fire TV app
  }

  document.addEventListener('keydown', function (e) {
    var k = e.keyCode;
    if (IS_WEBOS && window.console && console.log) console.log('webOS keydown', k, e.key || '');        // LG publishes no keyCode table: read it off the Simulator's Web Inspector instead of guessing
    if (EA.live && EA.live.key(e)) return;                                            // Live TV: its own lists, zapping and player keys
    if (state.view === 'player' && state.oldEng) { oldEngKey(e); return; }
    if (state.view === 'player') {
      e.preventDefault();
      if (state.embed && !state.menuOpen && state.ebar && state.ebar.open) {
        if (isBackKey(k)) { state.lastBack = Date.now(); hideEbar(); } else ebarKey(k);
        return;
      }
      if (state.embed && !state.menuOpen) {
        if (k === KEY.DOWN) { showEbar(); return; }
        if (isBackKey(k) || k === KEY.STOP) { state.lastBack = Date.now(); closePlayer(); }
        else if (k === KEY.LEFT || k === KEY.RW) cinSeek(k === KEY.RW ? -30 : -10);
        else if (k === KEY.RIGHT || k === KEY.FF) cinSeek(k === KEY.FF ? 30 : 10);
        else if (isCin() && (k === KEY.ENTER || k === KEY.SPACE || k === KEY.PLAYPAUSE || k === KEY.PLAY || k === KEY.PAUSE)) cinToggle();
        else if (isCin() && k === 404) { var so = subOptions(); so.opts[(so.cur + 1) % so.opts.length].apply(); }
        else if (k === KEY.ENTER) {
          if (OLD_ENGINE && !state.embedHeard) { toast(T('the.player.has.not.started.press.down.for.controls.up.for.source.back.')); return; }   // focusing a dead frame would swallow the remote
          try { $('embedFrame').focus(); } catch (e) {} toast(T('player.selected.press.back.to.exit'));
        }
        else if (k === KEY.UP || k === 81 || k === 83 || k === 403 || k === 457) openMenu();
        return;
      }
      if (state.menuOpen) { if (isBackKey(k)) { state.lastBack = Date.now(); closeMenu(); } else menuKey(k); return; }
      if (isBackKey(k) || k === KEY.STOP) { state.lastBack = Date.now(); closePlayer(); }
      else if (k === KEY.ENTER && $('skipBtn').className === 'skipbtn show') doSkip();
      else if (k === KEY.ENTER || k === KEY.SPACE || k === KEY.PLAYPAUSE || k === KEY.PLAY || k === KEY.PAUSE) togglePlay();
      else if (k === KEY.LEFT || k === KEY.RW) seek(-10);
      else if (k === KEY.RIGHT || k === KEY.FF) seek(10);
      else if (k === KEY.UP || k === 81 || k === 83 || k === 403 || k === 457) openMenu();      // Up / Q / S / red / info
      else if (k === KEY.DOWN) hud();
      else if (k === 70) toggleFS();
      else if (k === 77) { video.muted = !video.muted; toast(video.muted ? 'Muted' : 'Unmuted'); }
      else if (k === 67 || k === 404) toggleCC();
      else if (k === 78) stepEp(1);
      else if (k === 80) stepEp(-1);
      else hud();
      return;
    }
    var ae = document.activeElement, typing = ae && ae.tagName === 'INPUT';
    if (typing) {
      if (k === KEY.ENTER) { e.preventDefault(); ae.blur(); if (ae.id === 'searchInput') { clearTimeout(state.searchTimer); runSearch(); } return; }
      if (k === KEY.BACK || k === KEY.ESC) { e.preventDefault(); ae.blur(); return; }
      if (k === KEY.DOWN) { e.preventDefault(); ae.blur(); move('down'); }
      else if (k === KEY.UP) { e.preventDefault(); ae.blur(); move('up'); }
      return; // everything else edits the text
    }
    if ((k === 46 || k === 88 || k === 403) && state.focusEl && removeCard(state.focusEl)) { e.preventDefault(); return; }
    switch (k) {
      case KEY.UP: e.preventDefault(); move('up'); break;
      case KEY.DOWN: e.preventDefault(); move('down'); break;
      case KEY.LEFT: e.preventDefault(); move('left'); break;
      case KEY.RIGHT: e.preventDefault(); move('right'); break;
      case KEY.ENTER: e.preventDefault(); if (state.focusEl) activate(state.focusEl); break;
      case KEY.BACK: case KEY.ESC: case KEY.BKSP: case 166: case 461: case 10182: e.preventDefault(); state.lastBack = Date.now(); goBack(); break;
      default:
        // laptop convenience: "/" jumps to search
        if (k === 191 && state.view !== 'detail') { e.preventDefault(); showTab('search'); }
    }
  });

  // Mouse / Magic Remote pointer support
  var lastMouseMove = 0;                                                         // a still cursor under a screen that changed must not steal the remote's focus
  document.addEventListener('mousemove', function () { lastMouseMove = Date.now(); }, true);
  document.addEventListener('mouseover', function (e) {
    if (state.view === 'player' || Date.now() - lastMouseMove > 350) return;
    var f = up(e.target, 'focusable');
    if (f && f !== state.focusEl && f.tagName !== 'INPUT') setFocus(f, true);
  });
  document.addEventListener('click', function (e) {
    if (state.view === 'player') return;
    var rb = up(e.target, 'rowbtn');
    if (rb) { var tr = rb.parentNode.parentNode.parentNode.querySelector('.track'); tr.scrollLeft += parseInt(rb.getAttribute('data-dir'), 10) * tr.clientWidth * 0.8; return; }
    if (state.view === 'detail' && anyDropOpen() && !up(e.target, 'dsopt') && e.target.id !== 'dSrcBtn' && e.target.id !== 'dQBtn' && !up(e.target, 'focusable')) closeDrops(false);
    var cx = up(e.target, 'cx');
    if (cx) { removeCard(up(cx, 'card')); return; }
    var f = up(e.target, 'focusable');
    if (!f) return;
    if (f !== state.focusEl) setFocus(f, true);
    activate(f);
  });
  $('searchInput').addEventListener('input', function () {
    clearTimeout(state.searchTimer);
    state.searchTimer = setTimeout(runSearch, 450);
  });
  ['viewHome', 'viewSearch', 'viewList', 'viewHistory', 'viewAccount', 'viewSettings'].forEach(function (id) {
    $(id).addEventListener('scroll', function () { $('nav').className = this.scrollTop > 40 ? 'solid' : ''; });
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && state.view === 'player' && !(EA.live && EA.live.playing())) video.pause(); });

  // ======================= Bridge for public/live.js (Live TV) =======================
  // Aviso de 'verificando sua sessao', usado so na renovacao do boot.
  function bootMsg(mostrar) {
    var e = $('bootMsg'); if (!e) return;
    e.className = mostrar ? 'bootmsg' : 'bootmsg hidden';
    if (mostrar) e.textContent = T('login.checking');
  }
  var EA = window.EA = { state: state, T: T, $: $, el: el, esc: esc, ic: ic, fmt: fmt, store: store, toast: toast, setFocus: setFocus, KEY: KEY, isBackKey: isBackKey, apiBase: apiBase, video: video,
    hasCls: hasCls, up: up, IS_TV: IS_TV, IS_TIZEN: IS_TIZEN, IS_WEBOS: IS_WEBOS, OLD_ENGINE: OLD_ENGINE, CHROME_V: CHROME_V, lite: function () { return LITE; }, showTab: showTab, paintTabs: paintTabs, live: null };

  // ======================= Init =======================
  // O gate de verdade. Ficar so dentro de showTab nao adianta: a viewHome
  // ja vem visivel no HTML e o app pinta a home sem passar por showTab, entao
  // o app abria direto nela — que e' exatamente o defeito que o dono
  // reportou. Aqui, sem credencial da plataforma, a primeira tela e' o login.
  (function () {
    // Tres casos, e a ordem conta. Com sessao viva: entra na home de verdade —
    // antes nao rodava showTab NENHUMA VEZ e os botoes do menu ficavam sem
    // icone nem rotulo, porque paintTabs() so roda dentro de showTab.
    // A sessao guardada e' lida ANTES de platAuth(): essa chamada pode limpar
    // o store quando o token vence, e o refresh token mora nele.
    var a = store.get('ea_plat', null);
    if (platAuth()) {
      showTab('home', false);
      // sessao ja guardada: o avatar ainda precisa ser buscado
      platBuscarAvatar().then(function () { paintTabs(); });
      return;
    }
    if (a && a.refresh) {
      // Token vencido mas refresh ainda vale: renova antes de pedir a senha.
      // O aviso Centralizado existe para NAO mostrar o login nesse caminho — um
      // relampago dele para quem ja esta logado seria o defeito que o dono viu.
      bootMsg(true);
      platRefresh(a).then(function () { bootMsg(false); showTab('home', false); })
                   .catch(function () {
                     // Refresh tambem vencido: a sessao morta fica guardada e o
                     // proximo boot tentaria de novo para sempre. Limpa aqui.
                     store.set('ea_plat', null);
                     bootMsg(false);
                     showLogin();
                   });
      return;
    }
    showLogin();
  })();
  try {
    if (window.tizen && tizen.tvinputdevice) {
      ['MediaPlayPause', 'MediaPlay', 'MediaPause', 'MediaStop', 'MediaFastForward', 'MediaRewind', 'ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue', 'Info', 'ChannelUp', 'ChannelDown', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].forEach(function (n) {
        try { tizen.tvinputdevice.registerKey(n); } catch (e) {}
      });
    }
  } catch (e) {}
  // Tizen's hardware back event (fires when the key is pressed while an embedded iframe has focus); ignore it if keydown already handled the same press
  document.addEventListener('tizenhwkey', function (e) { if (e.keyName === 'back' && Date.now() - (state.lastBack || 0) > 500) { e.preventDefault && e.preventDefault(); goBack(); } });
  // Answers, on the engine that is actually running, the questions docs/WEBOS.md could not: does localStorage
  // work on the file: scheme, is there a CORS bypass, does webOSTV.js exist, what keyCodes does the remote send.
  // Loaded with ?probe=1; posts the result to the dev server, because a TV or Simulator exposes no debug port
  // we can attach to from outside.
  function runProbe() {
    var keys = [], hlsTrack = function () {
      var tr = [];
      try {
        var v = document.createElement('video');
        if (window.Hls) { tr = ['(hls.js presente)']; }
      } catch (e) {}
      return tr;
    };
    document.addEventListener('keydown', function (e) {
      if (keys.indexOf(e.keyCode) < 0) { keys.push(e.keyCode); post(); }
    }, true);
    function post() {
      var ls = 'falhou';
      try { localStorage.setItem('__probe', '1'); ls = localStorage.getItem('__probe') === '1' ? 'funciona' : 'escreve mas nao le'; localStorage.removeItem('__probe'); }
      catch (e) { ls = 'lanca: ' + (e && e.name); }
      var r = {
        ua: navigator.userAgent,
        webOS_global: !!window.webOS,
        webOSTV_js: typeof webOS === 'undefined' ? 'ausente' : (webOS && webOS.fetchAppId ? 'presente' : 'presente (parcial)'),
        platformBack: typeof webOS === 'undefined' ? 'n/a' : typeof webOS.platformBack,
        service_request: typeof webOS === 'undefined' ? 'n/a' : typeof webOS.service,
        platform_tv: typeof webOS === 'undefined' ? 'n/a' : String(!!(webOS.platform && webOS.platform.tv)),
        localStorage_file: ls,
        origin: String(location.origin),
        cookies_enabled: navigator.cookieEnabled,
        IntersectionObserver: typeof IntersectionObserver,
        fetch: typeof fetch,
        Promise: typeof Promise,
        CSS_gap: !!(window.CSS && CSS.supports && CSS.supports('gap', '1px')),
        CSS_inset: !!(window.CSS && CSS.supports && CSS.supports('inset', '0')),
        hlsjs: !!window.Hls,
        lang: window.I18N && I18N.lang(),
        keys_seen: keys.slice()
      };
      // a real cross-origin read: does webOS let a page fetch a provider that sends no CORS header?
      fetch('http://127.0.0.1:9/nope', { mode: 'cors', cache: 'no-store' }).then(
        function () { r.cors_offsite = 'permitiu (inesperado)'; send(r); },
        function (e) { r.cors_offsite = 'bloqueou (' + (e && e.name) + ') - como esperado'; send(r); }
      );
    }
    function send(r) {
      var b = JSON.stringify(r);
      try { var x = new XMLHttpRequest(); x.open('POST', 'http://127.0.0.1:3000/probe', true); x.send(b); }
      catch (e) {}
      // a corner panel, not a full-screen cover: the point is to watch the app while reading the report
      var pre = document.createElement('pre');
      pre.style.cssText = 'position:fixed;right:0;bottom:0;width:34em;max-height:52vh;overflow:auto;z-index:99999;'
        + 'background:#000;color:#0f0;padding:10px;border:2px solid #0f0;margin:0;'
        + 'font:11px/1.35 monospace;white-space:pre-wrap;word-break:break-word;opacity:.94';
      pre.textContent = 'PROBE  (envie para fechar)\n' + JSON.stringify(r, null, 1);
      document.body.appendChild(pre);
    }
    post();
  }
  initPlayerIcons();
  applySubStyle(); applyAccent();
  $('setResetAll').textContent = T(T(T('n.resetall')));      // static markup with no text of its own, like the welcome box
  if (window.__PROBE__ || /[?&]probe=1/.test(location.search)) runProbe();   // ?probe=1 answers the open webOS questions from a real TV
  buildChips();
  paintTabs();
  setFocus($('heroPlay'));
  loadHome();
  (function () { var st = store.get('ea_start', 'home'); if (/^(movies|tv|live)$/.test(st)) showTab(st, false); })();                       // Settings: Start on
  if (auth()) syncNow(false);
  if (alAuth() && !alAuth().id) alLoadViewer().then(function () { state.alRowAt = 0; renderContinue(); }).catch(function () {});
  if (!store.get('ea_notice_off', false)) showNotice();
})();
