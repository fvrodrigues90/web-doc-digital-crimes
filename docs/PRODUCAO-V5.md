# Produção v5 — mapas, prioridade de acervo e som

Esta atualização altera o ambiente para os próximos vídeos. O episódio de dois minutos e os mapas de sua exportação anterior permanecem preservados. `geo-motion-lab` é um teste técnico de 12 segundos, não um novo episódio histórico.

## Coordenadas e mapas 2D

Todos os pontos usam `[longitude, latitude]` em WGS84. Use localidades identificáveis, e não um ponto genérico no oceano como representante de um país ou de toda a África Oriental. O catálogo `config/map-locations.json` registra fonte de coordenadas e contexto de Banda Aceh, Cuddalore, Galle, Patong e Hafun. `locationId` vincula a coordenada ao catálogo; a validação rejeita valores trocados ou diferentes. Em mapas novos, cada ponto exige um `locationId` verificado ou um `coordinateSource` HTTPS que documente sua coordenada. Novos lugares devem ser conferidos e registrados antes de montar a cena.

`prepare-map-plates.mjs` fixa explicitamente a projeção Mercator, grava tamanho, centro, zoom, escala e pontos de referência projetados pelo próprio MapLibre. A base PNG recebe hash de integridade e assinatura que inclui geografia, câmera, pontos, rótulos e versão do estilo. Ao editar o estilo do renderizador, incrementar `MAP_STYLE_VERSION` em `scripts/map-core.mjs` e regenerar a base. Modificar esses dados invalida a base. A validação compara a projeção com as referências reais e verifica se a câmera deixa o enquadramento coberto pela imagem.

```bash
node scripts/prepare-map-plates.mjs meu-projeto
npm run validate -- --project meu-projeto
```

Os rótulos 2D permitem `labelAnchor` e `labelOffset`; não devem se sobrepor. Para projetos v5, `mapPolicy.requireCalibration=true` torna a calibração obrigatória. Projetos antigos com configurações locais anteriores conservam a leitura das bases v4; migrar para v5 exige regenerá-las. Essa compatibilidade não altera os arquivos já exportados.

## Mapa 3D e rota

Use `map.renderMode="globe-3d"`. A cena `GlobeMap3D` contém uma esfera em Three.js, textura equiretangular derivada do Natural Earth e câmera espacial. A posição da câmera é `[longitude, latitude, altitudeKm]`, com `target` geográfico e `roll` opcional. A câmera não é uma transformação CSS de uma imagem plana.

`camera3d.start` e `camera3d.end` definem os extremos; os quatro presets Bézier já instalados continuam disponíveis. `route` contém coordenadas geográficas e `routeReveal` controla o início e o término da revelação (frações de 0 a 1 da cena). Rotas no globo aceitam múltiplos pontos de passagem; a rota plana MapLibre conserva dois extremos. A rota segue os arcos geográficos; o globo, os pinos, a linha e os rótulos usam a mesma projeção/câmera a cada quadro. Pontos do hemisfério oculto não exibem rótulos.

`revealSec` controla a entrada de cada ponto. `globeLabelOffset` configura o deslocamento visual do rótulo em pixels, mantendo o pino na coordenada real; linhas-guia conectam rótulo e ponto. Um posicionador de rótulos evita caixas sobrepostas. Todas as animações dependem do quadro Remotion, sem relógios ou física não determinística.

O globo representa a superfície terrestre simplificada. Não inclui relevo DEM, edifícios ou reconstrução física de inundação. Rotas ilustrativas não são tempos de chegada nem trajetos observados de um tsunami. No teste, Galle → Banda Aceh demonstra a animação e está identificado como rota ilustrativa.

Textura offline: `python scripts/prepare-globe-texture.py`. Fonte Natural Earth em domínio público, com hash e projeção em `public/data/globe-natural-earth.json`.

## Vídeos antes de imagens

Novos roteiros recebem `mediaSelection.footageFirst=true` e `minimumVideoSearches=2`. Antes de baixar/adotar uma fotografia ou gerar uma imagem no ImageGen, registrar pesquisas reais de vídeo, por contexto e época. A preferência por vídeo não dispensa licença comercial e correspondência ao acontecimento.

`archive:search` já pesquisa vídeos por padrão. Priorizar registros de câmera de acervos primários, incluindo produções governamentais quando os direitos por item forem verificáveis. Pesquisar Commons, NASA, Internet Archive e catálogos como DVIDS/USGS de acordo com o tema. Um catálogo não garante que todos os itens sejam domínio público. Não tratar um slideshow exportado em MP4 como filmagem real.

Cada fallback contém `videoSearch.searchFiles` (arquivos de resultados relativos ao projeto) e `videoSearch.reason`. Cada arquivo registra `type:"video"`, provedor, consulta, data e candidatos reais. Após inspeção, registrar:

```json
{
  "review": {
    "outcome": "no-eligible-footage",
    "reviewedBy": "revisor",
    "reviewedAt": "data ISO",
    "notes": "Motivo contextual e de direitos, com pelo menos 30 caracteres.",
    "decisions": [
      {"index": 0, "decision": "reject", "reason": "Motivo concreto para rejeitar o candidato 0."}
    ]
  }
}
```

`decisions` cobre todos os candidatos retornados; para uma busca sem resultados a lista pode ficar vazia. Se houver vídeo adequado e licenciado, selecionar o vídeo. A validação rejeita fallback sem pesquisas revisadas, caminhos fora do projeto ou um candidato aprovado.

O roteiro e as configurações continuam sendo apresentados antes da produção e precisam da aprovação do usuário. Manutenção e testes técnicos não são aprovações editoriais de episódios.

## Efeitos sonoros e animações

A biblioteca `public/audio/editorial` contém seis sons sintetizados pelo projeto: ping de mapa, impacto suave, movimento de câmera, passagem de água, grave discreto e clique de texto. `generation.json` registra gerador, parâmetros, hashes e origem. São obras originais do projeto, sem samples de terceiros; não são declaradas domínio público nem gravações históricas. Podem integrar o projeto e ser entregues com seu código.

Use SFX originais ou materiais licenciados identificados por arquivo. A configuração continua inicialmente desligada para preservar vídeos expressamente silenciosos. Se o som for aprovado, planejar efeitos por ação — entrada de marcador, revelação de texto, movimento de câmera, diagrama ou ambiente — além das transições. Evitar sons alarmistas, música ou narração não aprovadas.

Cada cue pode indicar `purpose` (`marker`, `graphic`, `movement`, `ambience` ou `transition`). `syncTo:{sceneId,markerIndex}` associa o som à entrada do marcador; a validação detecta divergência entre as duas posições na linha do tempo. Fades, volume, duração e soma conservadora de ganhos continuam validados. A câmera 3D, a revelação da rota, o indicador de percurso, os pulsos e as entradas dos rótulos oferecem animação contínua dentro da cena.

Mixkit permanece opcional e exige licença comercial Free por item. Transições originais do projeto não dependem de um overlay stock.

## Verificação e demonstração

```bash
npm run check
npm run validate -- --project geo-motion-lab
npm run render -- --project geo-motion-lab --gl angle-egl --concurrency 1
```

O teste técnico usa 1920×1080, 16:9, 30 fps, 12 segundos e dois planos. Verificar o MP4, não apenas imagens de prévia: alinhamento dos pontos, rótulos, início/meio/fim da órbita e sons sincronizados. O fluxo normal de entrega usa o Google Drive já autorizado; isso não publica no YouTube nem modifica compartilhamento público.
