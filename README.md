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

## Bíblia do personagem

- [Expressões](design/acting/Expressoes.pdf) e [movimentos](design/acting/Movimentos.pdf), com fichas ilustradas a 30 fps.
- Baixe [Galeria.html](design/acting/Galeria.html) e abra no navegador. O arquivo funciona offline. Escolha o gesto, ajuste emoção e intensidade e salve o JSON.
- [Catálogo de direção](design/acting/catalog.json). Os novos roteiros guardam as sugestões de atuação em actionDirection.acting. Ajuste esses valores à narração. O gesto começa no quadro local start e hold controla os quadros de sustentação.

```js
import {host} from './src/digital/host.mjs'
const acting = {motion:'compare', emotion:'doubt', intensity:0.7, start:0, hold:50, speech:'rest'}
const grupoSVG = host(27/30, acting.motion, acting)
```

Use tempo local em segundos e enquadre o grupo com viewBox="-35 -15 684 800". A galeria mostra o gesto em uma prévia 2D. As poses de boca são manuais. O escritório usa officeCues para mesclar emoções e a sua própria mecânica de mãos sobre o teclado. Edite os perfis em src/digital/acting.mjs e execute npm run digital:bible para atualizar os PDFs, a galeria e o catálogo. A regeneração usa Chrome ou CHROME_BIN.

## Atuação de Red com o headset

Ao pensar, ouvir uma fala em off ou conversar no mesmo ambiente, Red reage com a cabeça e o olhar, mantendo a mão longe da haste. O gesto requer uma fala importante dirigida a alguém em outro cenário, com o headset como canal. Chamadas em viva-voz e telefone de mão ficam de fora. Marque a fala explicitamente no roteiro.

```js
const beat = {
  startSec: 0, durationSec: 3, storySpeaker: 'Red', dialogue: true,
  narration: 'Hold the shipment!', voiceInSec: 0.2, voiceOutSec: 2.7,
  direction: {room:'office', action:'headset', communication:{
    device:'headset', important:true, listener:'Dispatcher', remoteScene:'dock'
  }}
}
```

Use o plano do CharacterPerformanceManager a cada quadro. Os tempos de fala são absolutos em segundos. Sem a indicação de comunicação, o plano troca o gesto por read.

## Cena híbrida de escritório

Execute `npm run digital:office` para montar o MP4 de 24 segundos em `out/Digital-Crimes-Office.mp4`. O cenário 3D inclui o apresentador com cores chapadas e chapéu do SVG original. Defina CHROME_BIN se o navegador instalado estiver em um caminho personalizado.

- [Animação e câmera](src/digital/office.mjs) controlam a pose sentada, o olhar, a iluminação e as seis tomadas.
- [Tempos](src/digital/desk-timing.mjs) vinculam cada toque ao deslocamento das mãos e ao som. Frames de corte em 30 fps.
- [Tela](src/digital/monitor.mjs) simula uma investigação fictícia com registros locais. Ao mudar os textos, revise a duração e os momentos de resposta na interface.
- [Áudio](scripts/desk-foley.mjs) compõe o ambiente e os sons de digitação sem voz nem música.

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

## Character Performance Manager

Use a [biblioteca de atuação](character-bible/README.md) para planejar expressões, movimentos e falas a partir do roteiro. Execute npm run character:plan para testar o exemplo bilíngue.
