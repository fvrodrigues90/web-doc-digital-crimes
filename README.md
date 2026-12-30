# Digital Crimes

![Abertura ilustrada](design/cover.svg)

Kit de webdocumentários investigativos. O apresentador de chapéu cowboy vermelho conduz o espectador da primeira pergunta ao mapa e aos dados. O piloto visual usa uma transferência fictícia entre São Paulo e Lisboa. Os números são ilustrativos.

## Ver a demonstração

Com Node.js 22+, Chrome e FFmpeg disponíveis, execute os comandos na raiz. Se necessário, defina CHROME_BIN com o caminho do executável do Chrome.

```sh
npm ci
npm run dev
npm run digital:render
```

O Studio mostra a composição DigitalCrimes. A exportação produz um MP4 silencioso de 18 segundos em out/Digital-Crimes.mp4, com 1920 × 1080 e 30 fps. Para outro conjunto de dados, duplique [demo.json](design/demo.json) e passe o JSON e um destino diferente a npm run digital:render -- caso.json out/caso.mp4. Confira o comprimento dos rótulos e o enquadramento. A demonstração usa o recorte do Atlântico, com projeção equiretangular e conexão ilustrativa. Para outros recortes, use o atlas do kit.

## Produzir um episódio

```sh
npm run new:project -- --id caso-01 --duration 180
node scripts/script-workflow.mjs --project caso-01 --mode draft
```

O novo perfil usa o [briefing editorial](docs/BRIEFING-DIGITAL.md) e a [identidade visual](config/digital-crimes.json). As indicações de movimento no primeiro minuto orientam a edição e precisam acompanhar o áudio de cada episódio. O vídeo de demonstração é uma composição independente. A opção --opening-3d em new:project recupera o fluxo de abertura 3D.

## Personagem e linguagem visual

| Investigar | Apontar | Apresentar |
|---|---|---|
| ![Lupa](design/inspect.svg) | ![Gesto](design/point.svg) | ![Dados](design/present.svg) |

O personagem é vetorial e usa a função host(tempoEmSegundos, pose) em [host.mjs](src/digital/host.mjs). As poses são inspect, point e present. O olhar, as piscadas, o lenço, o braço e o chapéu variam com o tempo. Regere as ilustrações com npm run digital:assets. O [roteiro visual](src/digital/story.mjs) controla a câmera, os gráficos e as transições.

## Origem

Cópia independente de [Last Perspective 05716a5](https://github.com/fvrodrigues90/web-doc-maps-3d/tree/05716a544d47c36d7a7dc090bc4bd7cd511ee7a3). O [guia do kit original](docs/KIT-ORIGINAL.md) descreve a produção completa, inclusive as dependências externas de atlas, fontes e mídia. A prévia digital funciona sem esses recursos de produções antigas. O comando antigo de desenvolvimento está disponível como npm run legacy:dev.

Costa simplificada a partir de [Natural Earth, 1:50m, versão 5.1.2](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_land.geojson), domínio público. As coordenadas marcam cidades da história fictícia.
