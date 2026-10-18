"""One-off fix: give the welcome-box entries real English text.

The batch that added the welcome box wrote the key name into i18n_strings.json where the English text goes
("n.remoteD": [...]), so the English value ended up as the literal string "n.remoteD" and an English TV rendered
those names in the welcome box. Portuguese and Spanish had been written correctly, which is why it only showed
up on a device set to English. tools/i18n_seed.py carried the broken values into the JSON when it migrated the
hand-written half of the dictionary.

Run:  python tools/i18n_fix_english.py
"""
import io, json, os, sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
jp = os.path.join(root, 'tools/i18n_strings.json')
d = json.load(io.open(jp, encoding='utf-8'))

# full [english, portuguese, spanish] for the welcome box: this file is the authority for these 21 strings
STRINGS = {
    # --- the detail page had no translated strings at all: every label below was a literal ---
    'd.back': ['Back', 'Voltar', 'Volver'],
    'd.mylist': ['My List', 'Minha Lista', 'Mi lista'],
    'd.inmylist': ['In My List', 'Na Minha Lista', 'En Mi lista'],
    'd.play': ['Play', 'Tocar', 'Reproducir'],
    'd.continue': ['Continue', 'Continuar', 'Continuar'],
    'd.resume': ['Resume', 'Retomar', 'Retomar'],
    'd.playmovie': ['Play Movie', 'Tocar o filme', 'Reproducir la película'],
    'd.playanlist': ['(AniList)', '(AniList)', '(AniList)'],
    'd.season': ['Season ', 'Temporada ', 'Temporada '],
    'd.episode': ['Episode ', 'Episódio ', 'Episodio '],
    'd.engsub': ['ENG SUB', 'LEG INGLÊS', 'SUB ING'],
    'd.movie.badge': ['MOVIE', 'FILME', 'PELÍCULA'],
    'd.continue.watching': ['Continue Watching', 'Continue Assistindo', 'Seguir viendo'],
    'd.nodesc': ['No description available.', 'Sem descrição disponível.', 'Sin descripción disponible.'],
    'd.min': ['min', 'min', 'min'],
    # AniList hands back English enum codes for format and status; these are the only words shown to the viewer
    'd.fmt.TV_SHORT': ['Short TV', 'TV curta', 'TV corta'],
    'd.fmt.TV': ['TV', 'TV', 'TV'],
    'd.fmt.TV_SPECIAL': ['TV Special', 'Especial de TV', 'Especial de TV'],
    'd.fmt.MOVIE': ['Movie', 'Filme', 'Película'],
    'd.fmt.TV_SHOW': ['TV Show', 'Série de TV', 'Serie de TV'],
    'd.fmt.OVA': ['OVA', 'OVA', 'OVA'],
    'd.fmt.ONA': ['ONA', 'ONA', 'ONA'],
    'd.fmt.SPECIAL': ['Special', 'Especial', 'Especial'],
    'd.fmt.MUSIC': ['Music', 'Música', 'Música'],
    'd.st.RELEASING': ['Releasing', 'Em exibição', 'En emisión'],
    'd.st.FINISHED': ['Finished', 'Finalizado', 'Finalizado'],
    'd.st.NOT_YET_RELEASED': ['Not released yet', 'Ainda não lançado', 'Sin estrenar'],
    'd.st.CANCELLED': ['Cancelled', 'Cancelado', 'Cancelado'],
    'd.st.HIATUS': ['On hiatus', 'Em pausa', 'En pausa'],
    'save': ['Save', 'Salvar', 'Guardar'],
    'cancel': ['Cancel', 'Cancelar', 'Cancelar'],
    'set.tmdb': ['TMDB key', 'Chave do TMDB', 'Clave de TMDB'],
    'set.tmdb.on': ['Set', 'Configurada', 'Configurada'],
    'set.tmdb.off': ['Not set', 'Não configurada', 'Sin configurar'],
    'set.tmdb.help': ['TMDB is the only source that writes episode titles and synopses in your language. The key is free at themoviedb.org and stays on this device.',
                      'O TMDB é a única fonte que escreve título e sinopse dos episódios no teu idioma. A chave é grátis no themoviedb.org e fica só neste aparelho.',
                      'TMDB es la única fuente que escribe el título y la sinopsis de los episodios en tu idioma. La clave es gratis en themoviedb.org y se queda en este dispositivo.'],
    'set.tmdb.bad': ['That is not a TMDB key (32 letters and numbers)', 'Essa não é uma chave do TMDB (32 letras e números)', 'Esa no es una clave de TMDB (32 letras y números)'],
    'set.tmdb.check': ['Checking the key...', 'Conferindo a chave...', 'Comprobando la clave...'],
    'set.tmdb.ok': ['TMDB key works', 'A chave do TMDB funciona', 'La clave de TMDB funciona'],
    'd.episodes.n': ['episodes', 'episódios', 'episodios'],
    'set.card.ui': ['Interface', 'Interface', 'Interfaz'],
    'set.card.play': ['Playback', 'Reprodução', 'Reproducción'],
    'set.card.src': ['Sources', 'Fontes', 'Fuentes'],
    'set.audio': ['Default audio', 'Áudio padrão', 'Audio predeterminado'],
    'v.audio.sub': ['Original', 'Original', 'Original'],
    'v.audio.dub': ['English', 'Inglês', 'Inglés'],
    'a.sub': ['Original', 'Original', 'Original'],
    'a.dub': ['English', 'Inglês', 'Inglés'],
    'a.no.track': ['This source has no other audio track.', 'Esta fonte não tem outra trilha de áudio.', 'Esta fuente no tiene otra pista de audio.'],
    'set.langhint': ['Interface text, audio and subtitles - for anime, films and series alike. Changing the interface language reloads the app.', 'Texto da interface, áudio e legendas - para animes, filmes e séries. Trocar o idioma da interface reinicia o app.', 'Texto de la interfaz, audio y subtítulos: para animes, películas y series por igual. Cambiar el idioma de la interfaz reinicia la app.'],
    'set.card.server': ['Stream server', 'Servidor de streams', 'Servidor de flujos'],
    'set.card.subs': ['Subtitles', 'Legendas', 'Subtítulos'],
    'set.card.perf': ['Performance', 'Desempenho', 'Rendimiento'],
    'set.card.tips': ['Tips', 'Dicas', 'Consejos'],
    'set.card.lang': ['Language', 'Idioma', 'Idioma'],
    'set.sublang': ['Default subtitle language', 'Idioma padrão das legendas', 'Idioma predeterminado de los subtítulos'],
    'n.title': ['Welcome to B1XtreamPlayer', 'Bem-vindo ao B1XtreamPlayer', 'Bienvenido a B1XtreamPlayer'],
    'n.sub': ['Quick controls — everything below also works with the mouse / Magic Remote.', 'Controles rápidos — tudo abaixo também funciona com o mouse / Magic Remote.', 'Controles rápidos — todo lo de abajo también funciona con el ratón / Magic Remote.'],
    'n.remote': ['Remote', 'Controle', 'Mando'],
    'n.remoteD': ['◄ ► ▲ ▼ move · <b>OK</b> select / play · <b>Return</b> back', '◄ ► ▲ ▼ mover · <b>OK</b> seleciona / toca · <b>Voltar</b> sai', '◄ ► ▲ ▼ mover · <b>OK</b> selecciona / reproduce · <b>Atrás</b> sale'],
    'n.player': ['In the player', 'No player', 'En el reproductor'],
    'n.playerD': ['<b>▲ Up</b> opens Settings: Quality, Audio (Japanese / English dub / Portuguese), Subtitles (English, others) + sync, Speed, Source', '<b>▲ Para cima</b> abre Configurações: Qualidade, Áudio (japonês / dublado em inglês / português), Legendas (inglês, outras) + sincronia, Velocidade, Fonte', '<b>▲ Arriba</b> abre Ajustes: Calidad, Audio (japonés / doblaje en inglés / portugués), Subtítulos (inglés, otros) + sincronización, Velocidad, Fuente'],
    'n.seek': ['Seek & skip', 'Avançar e pular', 'Avanzar y saltar'],
    'n.seekD': ['◄ ► jump 10s · <b>OK</b> pause · ▼ show controls · <b>Skip Intro</b> button appears automatically', '◄ ► pula 10s · <b>OK</b> pausa · ▼ mostra os controles · o botão <b>Pular abertura</b> aparece sozinho', '◄ ► avanza 10s · <b>OK</b> pausa · ▼ muestra los controles · el botón <b>Saltar intro</b> aparece solo'],
    'n.colour': ['Colour keys', 'Teclas de cor', 'Teclas de color'],
    'n.colourD': ['<b>Red</b> settings (or remove a Continue Watching card) · <b>Green</b> subtitles on/off', '<b>Vermelho</b> configurações (ou remove um card de Continue Assistindo) · <b>Verde</b> legenda liga/desliga', '<b>Rojo</b> ajustes (o quita una tarjeta de Continuar viendo) · <b>Verde</b> subtítulos on/off'],
    'n.laptop': ['Laptop', 'Notebook', 'Portátil'],
    'n.laptopD': ['Space pause · ←/→ 10s · <b>Q</b> or <b>S</b> settings · <b>C</b> subtitles · <b>F</b> fullscreen · <b>/</b> search', 'Espaço pausa · ←/→ 10s · <b>Q</b> ou <b>S</b> configurações · <b>C</b> legendas · <b>F</b> tela cheia · <b>/</b> buscar', 'Espacio pausa · ←/→ 10s · <b>Q</b> o <b>S</b> ajustes · <b>C</b> subtítulos · <b>F</b> pantalla completa · <b>/</b> buscar'],
    'n.movies': ['Movies & TV', 'Filmes e séries', 'Películas y series'],
    'n.moviesD': ['Pick <b>Source</b> and <b>Quality</b> on the movie or show page before pressing Play', 'Escolha <b>Fonte</b> e <b>Qualidade</b> na página do filme ou da série antes de tocar em Play', 'Elige <b>Fuente</b> y <b>Calidad</b> en la página de la película o serie antes de pulsar Reproducir'],
    'n.gotit': ['Got it', 'Entendi', 'Entendido'],
    'n.never': ["Don't show again", 'Não mostrar de novo', 'No mostrar más'],
    'n.liteOn': ['✓ Lite mode: On', '✓ Modo leve: Ligado', '✓ Modo ligero: Sí'],
    'n.liteOff': ['✕ Lite mode: Off', '✕ Modo leve: Desligado', '✕ Modo ligero: No'],
    'n.tipsOn': ['✔ Startup tips: On', '✔ Dicas iniciais: Ligadas', '✔ Consejos iniciales: activados'],
    'n.tipsOff': ['✕ Startup tips: Off', '✕ Dicas iniciais: Desligadas', '✕ Consejos iniciales: desactivados'],
    'n.resetall': ['Reset all settings', 'Restaurar todas as configurações', 'Restaurar todos los ajustes'],
}

fixed, dropped = 0, []
for k, triple in STRINGS.items():
    d['@' + k] = triple                                   # explicit key, so the key stays n.title, not n.title
    fixed += 1
    if k in d: dropped.append(k)                           # the broken derived-key form, removed below
for k in dropped: d.pop(k, None)

with io.open(jp, 'w', encoding='utf-8') as fh:
    json.dump(d, fh, ensure_ascii=False, indent=2)
    fh.write('\n')
print('rewrote %d welcome-box entries as explicit keys with real English' % fixed)