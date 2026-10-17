// Interface language: English, Portuguese (Brazil) and Spanish.
// ES5 on purpose (Tizen 4 = Chromium 56). Works in browsers (window.I18N) and Node (module.exports) for tests.
//
// English is the source of truth and the fallback: a key missing from pt/es falls back to English rather than
// showing the raw key, so a partial translation is never worse than no translation.
(function () {
  'use strict';

  var EN = {
    'lang.name': 'English',
    // navigation
    'nav.anime': 'Anime', 'nav.movies': 'Movies', 'nav.tv': 'TV Shows', 'nav.live': 'Live TV',
    'nav.search': 'Search', 'nav.list': 'My List', 'nav.history': 'History', 'nav.account': 'Account',
    'nav.settings': 'Settings',
    // settings rows
    'set.lang': 'Interface language', 'set.engine': 'Player engine (Samsung TVs)', 'set.start': 'Start on',
    'set.accent': 'Accent colour', 'set.autonext': 'Play the next episode automatically',
    'set.autoskip': 'Skip intro and outro automatically', 'set.audio': 'Default audio (anime)',
    'set.qanime': 'Default quality (anime)', 'set.qmovie': 'Default quality (movies and TV)',
    'set.hero': 'Rotate the home banner', 'set.adwarn': 'Show an "Ads" tag on sources with popups',
    'set.noads': 'Movies and TV: try ad-free sources first', 'set.addon': 'Stream add-on (movies & shows on any TV)',
    'set.custom': 'Custom movie player', 'set.none': 'None', 'set.lite': 'Lite mode', 'set.tips': 'Startup tips',
    // shared words
    'w.on': 'On', 'w.off': 'Off', 'w.auto': 'Auto', 'w.show': 'Show', 'w.hide': 'Hide', 'w.rotate': 'Rotate',
    'w.best': 'best available', 'w.nothing': 'Nothing selected', 'w.saved': 'Saved', 'w.cancel': 'Cancel',
    // settings choices
    'v.accent.pink': 'Pink', 'v.accent.cyan': 'Cyan', 'v.accent.violet': 'Violet', 'v.accent.green': 'Green', 'v.accent.orange': 'Orange',
    'v.audio.sub': 'Japanese (sub)', 'v.audio.dub': 'English (dub)', 'v.audio.ptbr': 'Português (Brasil)',
    'v.q.auto': 'Auto', 'v.q.2160': '4K', 'v.q.1080': '1080p', 'v.q.720': '720p', 'v.q.480': '480p',
    'v.engine.auto': 'Auto (AVPlay on Tizen 4)', 'v.engine.avplay': 'Samsung AVPlay', 'v.engine.html5': 'Standard HTML5',
    // search and empty states
    's.anime': 'Search anime (English titles)…', 's.movies': 'Search movies…', 's.tv': 'Search TV shows…',
    's.popular': 'Popular right now', 's.none': 'No results found.',
    // audio feedback
    'a.sub': 'Japanese (sub)', 'a.dub': 'English (dub)', 'a.ptbr': 'Português (Brasil)',
    'a.set': 'Audio: ', 'a.lookup.sub': 'Switching to Japanese audio…', 'a.lookup.dub': 'Looking for an English dub…', 'a.lookup.ptbr': 'Looking for a Portuguese audio track…',
    'a.nopt': 'No Portuguese audio track in this stream - keeping the current one.',
    // notices
    'n.welcome': 'Welcome to B1XtreamPlayer',
    // genres are proper nouns and stay as AniList returns them
  };

  var PT = {
    'lang.name': 'Português (Brasil)',
    'nav.anime': 'Anime', 'nav.movies': 'Filmes', 'nav.tv': 'Séries de TV', 'nav.live': 'TV Aberta',
    'nav.search': 'Buscar', 'nav.list': 'Minha Lista', 'nav.history': 'Histórico', 'nav.account': 'Conta',
    'nav.settings': 'Configurações',
    'set.lang': 'Idioma da interface', 'set.engine': 'Motor de vídeo (TVs Samsung)', 'set.start': 'Abrir em',
    'set.accent': 'Cor de destaque', 'set.autonext': 'Tocar o próximo episódio automaticamente',
    'set.autoskip': 'Pular abertura e encerramento automaticamente', 'set.audio': 'Áudio padrão (anime)',
    'set.qanime': 'Qualidade padrão (anime)', 'set.qmovie': 'Qualidade padrão (filmes e séries)',
    'set.hero': 'Girar o banner da tela inicial', 'set.adwarn': 'Mostrar a tag "Ads" em fontes com pop-up',
    'set.noads': 'Filmes e séries: tentar primeiro as fontes sem anúncios', 'set.addon': 'Add-on de streams (filmes e séries em qualquer TV)',
    'set.custom': 'Player de filmes personalizado', 'set.none': 'Nenhum', 'set.lite': 'Modo leve', 'set.tips': 'Dicas iniciais',
    'w.on': 'Ligado', 'w.off': 'Desligado', 'w.auto': 'Auto', 'w.show': 'Mostrar', 'w.hide': 'Ocultar', 'w.rotate': 'Girar',
    'w.best': 'melhor disponível', 'w.nothing': 'Nada selecionado', 'w.saved': 'Salvo', 'w.cancel': 'Cancelar',
    'v.accent.pink': 'Rosa', 'v.accent.cyan': 'Ciano', 'v.accent.violet': 'Violeta', 'v.accent.green': 'Verde', 'v.accent.orange': 'Laranja',
    'v.audio.sub': 'Japonês (legendado)', 'v.audio.dub': 'Inglês (dublado)', 'v.audio.ptbr': 'Português (Brasil)',
    'v.q.auto': 'Auto', 'v.q.2160': '4K', 'v.q.1080': '1080p', 'v.q.720': '720p', 'v.q.480': '480p',
    'v.engine.auto': 'Auto (AVPlay na Tizen 4)', 'v.engine.avplay': 'Samsung AVPlay', 'v.engine.html5': 'HTML5 padrão',
    's.anime': 'Buscar anime (títulos em inglês)…', 's.movies': 'Buscar filmes…', 's.tv': 'Buscar séries de TV…',
    's.popular': 'Populares agora', 's.none': 'Nenhum resultado encontrado.',
    'a.sub': 'Japonês (legendado)', 'a.dub': 'Inglês (dublado)', 'a.ptbr': 'Português (Brasil)',
    'a.set': 'Áudio: ', 'a.lookup.sub': 'Mudando para o áudio em japonês…', 'a.lookup.dub': 'Procurando a dublagem em inglês…', 'a.lookup.ptbr': 'Procurando uma trilha de áudio em português…',
    'a.nopt': 'Sem trilha de áudio em português neste stream - mantendo a atual.',
    'n.welcome': 'Bem-vindo ao B1XtreamPlayer',
  };

  var ES = {
    'lang.name': 'Español',
    'nav.anime': 'Anime', 'nav.movies': 'Películas', 'nav.tv': 'Series de TV', 'nav.live': 'TV Abierta',
    'nav.search': 'Buscar', 'nav.list': 'Mi Lista', 'nav.history': 'Historial', 'nav.account': 'Cuenta',
    'nav.settings': 'Ajustes',
    'set.lang': 'Idioma de la interfaz', 'set.engine': 'Motor de vídeo (TV Samsung)', 'set.start': 'Abrir en',
    'set.accent': 'Color de acento', 'set.autonext': 'Reproducir el siguiente episodio automáticamente',
    'set.autoskip': 'Saltar intro y outro automáticamente', 'set.audio': 'Audio predeterminado (anime)',
    'set.qanime': 'Calidad predeterminada (anime)', 'set.qmovie': 'Calidad predeterminada (películas y series)',
    'set.hero': 'Girar el banner de inicio', 'set.adwarn': 'Mostrar la etiqueta "Ads" en fuentes con pop-ups',
    'set.noads': 'Películas y series: probar primero las fuentes sin anuncios', 'set.addon': 'Complemento de streams (películas y series en cualquier TV)',
    'set.custom': 'Reproductor de películas personalizado', 'set.none': 'Ninguno', 'set.lite': 'Modo ligero', 'set.tips': 'Consejos iniciales',
    'w.on': 'Sí', 'w.off': 'No', 'w.auto': 'Auto', 'w.show': 'Mostrar', 'w.hide': 'Ocultar', 'w.rotate': 'Girar',
    'w.best': 'mejor disponible', 'w.nothing': 'Nada seleccionado', 'w.saved': 'Guardado', 'w.cancel': 'Cancelar',
    'v.accent.pink': 'Rosa', 'v.accent.cyan': 'Cian', 'v.accent.violet': 'Violeta', 'v.accent.green': 'Verde', 'v.accent.orange': 'Naranja',
    'v.audio.sub': 'Japonés (subtítulos)', 'v.audio.dub': 'Inglés (doblaje)', 'v.audio.ptbr': 'Portugués (Brasil)',
    'v.q.auto': 'Auto', 'v.q.2160': '4K', 'v.q.1080': '1080p', 'v.q.720': '720p', 'v.q.480': '480p',
    'v.engine.auto': 'Auto (AVPlay en Tizen 4)', 'v.engine.avplay': 'Samsung AVPlay', 'v.engine.html5': 'HTML5 estándar',
    's.anime': 'Buscar anime (títulos en inglés)…', 's.movies': 'Buscar películas…', 's.tv': 'Buscar series de TV…',
    's.popular': 'Populares ahora', 's.none': 'No se encontraron resultados.',
    'a.sub': 'Japonés (subtítulos)', 'a.dub': 'Inglés (doblaje)', 'a.ptbr': 'Portugués (Brasil)',
    'a.set': 'Audio: ', 'a.lookup.sub': 'Cambiando al audio en japonés…', 'a.lookup.dub': 'Buscando el doblaje en inglés…', 'a.lookup.ptbr': 'Buscando una pista de audio en portugués…',
    'a.nopt': 'Sin pista de audio en portugués en este stream - se mantiene la actual.',
    'n.welcome': 'Bienvenido a B1XtreamPlayer',
  };

  var DICT = { en: EN, pt: PT, es: ES }, KEY = 'ea_lang', cur = 'en';

  function get(k, d) { try { return localStorage.getItem(k); } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function norm(v) { return DICT[v] ? v : 'en'; }

  // A BCP-47 tag to one of our three languages. Pure, so the mapping can be tested without a browser or a
  // particular machine locale: pt-BR and pt-PT both land on pt, es-419 on es, anything else on English.
  function fromTag(tag) {
    var n = String(tag || '').toLowerCase();
    if (/^pt(-|_|\b)/.test(n)) return 'pt';
    if (/^es(-|_|\b)/.test(n)) return 'es';
    return 'en';
  }

  // The saved choice always wins. With nothing saved, follow the TV's own language, so a Brazilian TV that has
  // never been set up opens in Portuguese rather than English.
  function detect() {
    var saved = get(KEY);
    if (saved) return norm(saved);
    var nav = (typeof navigator !== 'undefined' && navigator) || {};              // some webviews have no navigator
    return fromTag(nav.language || nav.userLanguage);
  }

  // t() falls back to English and then to the key itself, so a missing translation can never blank a label
  function t(k) { var d = DICT[cur]; return d[k] !== undefined ? d[k] : (EN[k] !== undefined ? EN[k] : k); }
  function lang() { return cur; }
  function opts() { return [['en', t('lang.name')], ['pt', PT['lang.name']], ['es', ES['lang.name']]]; }
  // set() saves and switches: a caller that only persists would keep reading English until something reloaded.
  function set(v) { put(KEY, norm(v)); cur = norm(v); apply(); }
  function boot() { cur = detect(); apply(); }
  function apply() {
    try { document.documentElement.lang = cur === 'pt' ? 'pt-BR' : cur; } catch (e) {}
    try { document.documentElement.className = (document.documentElement.className || '').replace(/\s*lang-\w+\b/g, '') + ' lang-' + cur; } catch (e) {}
  }

  var I18N = { t: t, lang: lang, opts: opts, set: set, boot: boot, apply: apply, DICT: DICT, KEY: KEY, detect: detect, fromTag: fromTag, norm: norm };
  if (typeof window !== 'undefined') window.I18N = I18N;
  if (typeof module !== 'undefined') module.exports = I18N;
  boot();
}());