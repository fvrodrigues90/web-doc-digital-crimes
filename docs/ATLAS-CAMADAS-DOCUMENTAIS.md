# Atlas editorial de história militar

O kit usa o globo para situar uma região e uma base de terreno em escala local para explicar a fala. Os dois padrões abaixo entram na configuração de novos documentários e em `projects/novo-tema`. As camadas editoriais, os ícones, as miniaturas e os timestamps funcionam sobre ambos. O mapa fictício do Vale do Estuário serve exclusivamente para testes automatizados.

| Perfil | Referência visual |
|---|---|
| `topographic-2d` | [Berlin/Oder](../config/atlas/referencia-oder-2d.json). Tela inteira em vista superior, relevo sombreado com elevação medida, costa e rios legíveis, verde pouco saturado e azul-marinho. Título e legenda compactos. |
| `terrain-3d` | [Tóquio/Kanto](../config/atlas/referencia-kanto-3d.json). O mesmo motor do atlas de Tóquio, com malha de elevação, câmera oblíqua e marcadores projetados sobre a superfície. |

## Escolher o que aparece

| Pergunta do trecho narrado | Camada e feições |
|---|---|
| Onde estão as forças? | `symbol` com `army`, `armored-unit`, `tank`, `infantry`, `artillery`, `military-base`, `ammo-depot` ou `airfield`. As convenções Milsymbol são legendas editoriais atuais. |
| Que infraestrutura explica o trecho? | `symbol` com `city`, `bridge`, `rail-station`, `refinery` ou `power-plant`. Para um traçado documentado, `corridor` com `road`, `railway` ou `gas-pipeline`. |
| Quem controlava a área naquele momento? | `territory` para as áreas documentadas de cada lado ou contestadas, com padrão e legenda. `front` para a linha de frente histórica, com traço próprio e precisão visível na legenda. |
| Onde passavam as divisas entre países? | `boundary` para linhas internacionais datadas, com traço fino em cinza-claro. Declare a data da base na legenda e a data do acontecimento no título. |
| O terreno ajuda a entender o evento? | Escolher elevação, rios, cobertura vegetal e localidades na escala necessária. Usar detalhe regional para o contexto e uma carta local para a região citada. |

O catálogo em `config/atlas-editorial.json` associa cada categoria ao ícone ou estilo de linha. Azul dessaturado, vermelho contido e ocre distinguem lados e contestação. Os preenchimentos são translúcidos. Hachuras, traços e nomes permitem distinguir as camadas por forma. Repetir um nome de legenda agrupa itens relacionados. Em cortes curtos, encerrar camadas anteriores com `untilFrame` ou dividir o mapa em duas vistas.

Para `boundary`, indique `boundaryDate` em `YYYY-MM-DD`, o ano na legenda visível e `boundaryBasis` como `legal` para uma divisão política conforme o critério jurídico da fonte ou `reference` para uma carta histórica de referência. Forneça a geometria em GeoJSON `LineString` ou `MultiLineString` com fonte, data e critério de seleção. Ao extrair linhas de polígonos, preserve as divisas internacionais compartilhadas uma única vez e deixe a costa na camada de terreno. As divisas entram com a câmera parada.

## Preparar uma cena

1. Parta de um dos dois perfis acima, dê um ID próprio e substitua data, fontes e feições pelas da cena. Registre a origem exata de cada camada, incluindo a edição ou intervalo da fonte de controle e linha de frente. Use `status` como `documented`, `approximate` ou `schematic`. Use `approxLabel` no idioma da tela. Mantenha o relevo à vista com contornos, preenchimentos leves e ilustrações pontuais.
2. Prepare GeoJSON EPSG:4326 na ordem longitude, latitude. `featureIds` seleciona as feições de um mesmo arquivo. Pontos usam `coordinate` e, quando útil, `offset` para o rótulo. Áreas usam polígonos com anéis. Corredores e frentes usam linhas. Confira a referência de terra ou água e a posição no recorte final. Os ícones e cores explicam o roteiro a partir das feições revisadas, sem inferir coordenadas pelo nome da categoria. Para comparação de duas datas, use geometrias próprias e a mesma projeção ou explicite a mudança de recorte.
3. Anote `narrationCue` com as palavras exatas e sem ambiguidade para cada revelação. `at` é a entrada em segundos a partir do primeiro quadro do mapa local. Os quadros do globo são somados ao montar a cena. `revealFrames` controla o desenho e `untilFrame` encerra a visualização em uma transição de informação. `camera.settleFrame` marca a parada da aproximação. Quando a fala precisar anteceder a revelação, registre `narrationOffsetFrames` com `offsetReason`. Preserve a locução e revise o intervalo efetivo.
4. As placas de produção têm **3840 × 2160** por padrão para preservar o detalhe no close. No 2D, a elevação fornece sombreamento em projeção Mercator. Para cobertura terrestre, forneça `surfaceCover` com PNG de classes WorldCover georreferenciado no mesmo recorte, `bounds` em longitude/latitude, data, fonte e crédito. No 3D, `terrain3d.cache` aponta para uma pasta relativa a `.cache/`, com o DEM `.npy` e a máscara `-water.png` de cada nível. A câmera e os níveis de exemplo estão no arquivo Kanto. Para um travelling em profundidade, prepare o trecho de aproximação com o motor de Tóquio e passe para o plano ancorado na pose final. Os traços e ícones entram no plano fixo. A escala de mapa plano fica reservada ao perfil 2D.
5. Para substituir um símbolo por uma miniatura, use `modelPlate` com PNG RGBA, URL, crédito e licença. O PNG fica em `public/`. Priorize os acervos autorizados no ModelAssetManager, confira cor, materiais e silhueta e prepare um GLB aprovado. O render transparente permite mostrar o volume como ilustração e fixar sua posição no terreno. A miniatura tem escala editorial. Para câmera que orbita geometrias no terreno, use o motor `scripts/atlas3d` e os modelos aprovados.

```powershell
. ./scripts/production-env.ps1
& $env:NARRATION_PYTHON scripts/prepare-history-atlas.py config/atlas/meu-mapa.json
npm.cmd run atlas:render -- meu-mapa
# Se o modelo registrado for aprovado como GLB, preparar a miniatura:
blender --background --python-exit-code 2 --python scripts/render-atlas-model.py -- modelo.glb public/data/atlas/meu-mapa/miniatura.png
```

A preparação gera base, calibração, créditos e hashes em `public/data/atlas/<id>/`. O render produz um MP4 silencioso 16:9 e um arquivo `.mp4.json` com a mesma assinatura. Leve os dois para a adoção do clipe e mantenha a rotina de cena numerada e revisão. O importador inclui os eventos e as fontes da cartografia. A compilação compara o quadro do evento com a frase na voz medida. Se houver divergência, ajuste a preparação ou o deslocamento documentado e renderize novamente. A mixagem segue o plano original e entra na montagem principal.

Na revisão, veja a posição dos rótulos a 480 px, compare a chegada de cada camada à fala e confirme o terreno fixo até o corte. Em 3D, confira na miniatura a cor, o volume e o enquadramento. Confira lado, data e precisão dos preenchimentos. Registre a origem e a licença de cada elemento nos créditos do episódio. As licenças individuais do catálogo estão em `public/vendor/documentary-icons/assets.json`.

## Conferir um quadro antes de renderizar a cena

```powershell
npm.cmd run atlas:render -- referencia-oder-2d --still-frame 120
npm.cmd run atlas:render -- referencia-kanto-3d --still-frame 120
```

Valide a composição com um quadro após as revelações e, se houver deslocamento, outro quadro na chegada da câmera. Corrija legibilidade e enquadramento antes de renderizar o clipe.
