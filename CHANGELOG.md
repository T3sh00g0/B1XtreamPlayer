# Changelog

Todas as alterações notáveis neste projeto serão documentadas neste arquivo.

## [1.7.0-beta.4] - 2026-10-18

### Corrigido
- **Thumbnails e metadados de episódios de animes**:
  - Implementado fallback inteligente de thumbnail com arte oficial do anime (`a.banner || a.cover`) para animes/temporadas novas (ex.: *Overgeared*, *Blue Box*, *The Apothecary Diaries S3*) cujos episódios individuais ainda não possuem imagens cadastradas pela comunidade nas APIs externas, garantindo que 100% dos animes apresentem cards de episódios com thumbnails.
  - Implementado fallback para busca por texto (`filter[text]`) na API do Kitsu testando títulos em inglês e romaji quando o mapeamento de ID do MyAnimeList não estiver cadastrado.
  - Corrigida a extração de títulos e imagens no Kitsu para ler `canonicalTitle`, mapa de idiomas `titles` e todos os formatos de thumbnail (`original`, `large`, `medium`, `small`, `tiny`).
  - Adicionado suporte a busca secundária por título Romaji no TMDB quando o título em inglês não retornar resultados.
  - Adicionada leitura da data de exibição (`airdate`) retornada pela Kitsu.
  - Atualizado backend (`api/index.js`) com `startDate{year month day}` em `MEDIA_FIELDS` e cálculo de `season` e `premier` em `mapMedia`.
  - Garantido que `openDetail` calcule `season` se não estiver presente no registro do anime.
  - Adicionado estilo CSS `.epc .body:empty{display:none}`.
- **Performance e restauração das sessões da Home**:
  - Implementado cache em memória de 15 minutos via `turbo.cached` no endpoint `home` do backend (`api/index.js`), acelerando o carregamento da Home de ~4s para 0ms após a primeira carga.
  - Aumentado o timeout de `fetchJson` para 15 segundos, evitando que a consulta de catálogo do AniList aborte prematuramente por oscilação de rota internacional.
  - Implementado fallback resiliente com múltiplas seções na Home caso a consulta completa com `airingSchedules` falhe temporariamente, impedindo que a Home mostre apenas "Trending Now".
  - Corrigido o cache do frontend em `loadHome` para não congelar respostas incompletas de uma só linha.
