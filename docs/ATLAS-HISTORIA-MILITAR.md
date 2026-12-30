# História Militar 1.0

O globo responde “onde estamos?”. O mapa regional mostra o que a geografia acrescenta à história. Em El Alamein, o marcador fica entre o Mediterrâneo e o Deserto Ocidental. A leste, o Nilo se abre em dois braços. Em Malta, a cor territorial e o contorno tracejado situam a condição política do arquipélago em 1942. Ambas as cenas são ilustrações documentais.

## Primeira renderização

Extraia a pasta inteira e execute os comandos na raiz do kit, com Node, npm e as dependências usuais do projeto. Os dois mapas vêm prontos, incluindo as bases, os desenhos e os créditos. Depois da instalação das dependências e do navegador Remotion, a renderização lê os recursos locais.

```powershell
npm.cmd ci
. ./scripts/production-env.ps1
npm.cmd run atlas:render -- el-alamein
npm.cmd run atlas:render -- malta-1942
```

No macOS/Linux, use `npm` e o navegador configurado para Remotion. Os MP4s saem em `out/<id>-atlas.mp4`. Para escolher outro destino, acrescente o caminho do MP4 ao comando. A composição **HistoryAtlas** também está no Remotion Studio. A amostra padrão é El Alamein. Para outra região, carregue como props o arquivo `public/data/atlas/<id>/atlas.json`.

## Criar um mapa para o próximo roteiro

1. Duplique um arquivo de `config/atlas/`. Troque o `id`, o centro em longitude/latitude WGS84, a largura geográfica em graus (`spanDegrees`), o período, o texto e a fonte histórica. Use `globeSeconds` para definir a duração da abertura e zero para começar no terreno.
2. Escolha `terrainZoom` segundo a extensão a mostrar. O DEM Mapzen Terrarium fornece a elevação em metros. O preparo calcula declives, luz de relevo e cores de altitude. A base regional é uma vista de cima com sombreamento. O globo usa uma esfera Three.js com câmera 3D. O exemplo do Egito usa zoom 7, e o de Malta, zoom 11. O aumento de zoom do DEM não muda o detalhe dos vetores.
3. Defina as camadas em ordem de pintura. Cada `at` indica segundos a partir da **entrada do mapa regional**. O tempo no clipe é `globeSeconds + at`. Para acompanhar a narração, some também o início do clipe no episódio e registre a frase no mestre de timestamps.
4. Para preparar outra região, instale Python 3 com Pillow e NumPy no ambiente de produção. O primeiro preparo consulta os provedores públicos e grava os insumos em `.cache/history-atlas/`. O segundo comando abaixo refaz a mesma operação a partir desse cache.

```powershell
python -m pip install Pillow numpy
python scripts/prepare-history-atlas.py config/atlas/meu-mapa.json
python scripts/prepare-history-atlas.py config/atlas/meu-mapa.json --offline
npm.cmd run atlas:render -- meu-mapa
```

Se só alterar cores, texto, coordenadas ou tempos, repita o preparo em modo offline com o cache da região. O MP4 pode entrar como clipe preparado no fluxo normal de `SceneVideos`. Lance o início da câmera, a entrada de cada desenho, a frase narrada e os sons na montagem do episódio. A prévia técnica é silenciosa.

## Camadas e desenho

| Tipo | Uso na tela | Dados de edição |
|---|---|---|
| `region` | Deserto, delta, maciço ou outra região geográfica | Nome na Natural Earth ou polígono GeoJSON, cor e legenda |
| `territory` | Território político de uma data específica | Polígono, cor, `period`, `source`, legenda e traço opcional |
| `river`, `line` | Hidrografia e traçados editoriais | LineString ou MultiLineString. Use `dash` para distinguir uma linha aproximada |
| `point` | Cidade, lugar de memória ou referência de arquivo | Coordenada, nome e deslocamento do rótulo em pixels |
| `ring` | Destacar uma feição visível no relevo | Coordenada central, raio e chamada. O raio é um recurso gráfico |
| `label` | Identificar mares, ilhas ou regiões | Nome, coordenada, cor e deslocamento opcional |

Cada camada aceita `color`, `label`, `at` e, quando necessário, `legend`. As camadas de área usam preenchimento translúcido para manter o relevo visível. Combine cores com contornos, traços e rótulos. O deslocamento de texto move a chamada e mantém a feição na coordenada. A escala gráfica representa a latitude central. O norte fica para cima.

Para desenhar no QGIS ou em outro editor, exporte uma **FeatureCollection GeoJSON em EPSG:4326**, com ordem longitude, latitude. Guarde o arquivo ao lado da configuração e indique-o em `file`. O exemplo `malta-ilhas.geojson` contém seis polígonos do arquipélago. Use Polygon/MultiPolygon com anéis internos para áreas e LineString/MultiLineString para traços. Separe cada período ou estilo em um arquivo e uma camada. Para duas datas com fronteiras diferentes, prepare dois mapas com a mesma câmera e corte entre eles no timestamp da mudança.

Nas camadas Natural Earth, use `dataset` e `names`, como em `el-alamein.json`. O nome precisa corresponder a uma feição da coleção. Para fontes mais detalhadas ou mapas de época, importe o GeoJSON do acervo. O enquadramento regional opera dentro de uma única extensão Mercator, sem cruzar o antimeridiano ou os polos.

## Montagem das amostras

| El Alamein | Elemento que entra |
|---|---|
| 00:00–00:04 | Globo 3D se aproxima do norte da África |
| 00:04 | Corte para o relevo regional, com o Mediterrâneo ao norte |
| 00:04,3 | Marcador de El Alamein no litoral |
| 00:05,8 | Área e rótulo do Deserto Ocidental |
| 00:07,4–00:07,6 | Nilo e seus braços, seguidos da chamada do rio |
| 00:09,8–00:10,1 | Realce do delta e identificação do Sinai |
| 00:11,9–00:14 | Elipse e chamada nas montanhas do sul do Sinai |

| Malta | Elemento que entra |
|---|---|
| 00:00–00:00,6 | Mapa regional, preenchimento político de 1942 e identificação de Gozo |
| 00:02,6 | Elipse e chamada em Comino |
| 00:03,7 | Identificação da ilha de Malta |
| 00:05,4–00:08 | Localização de Valletta |

## Briefing para histórias de guerra

Registre o lugar, o intervalo histórico e a pergunta que o mapa precisa responder. Vincule cada testemunho ou imagem de arquivo à data, ao lugar e à pessoa quando identificada. Alterne o mapa com um documento ou uma perspectiva humana quando o roteiro passar da visão regional para a experiência de um indivíduo. Diferencie arquivo de época, reconstrução e ilustração nos créditos.

Para uma mudança territorial, registre a edição e a data do mapa consultado, o significado de cada preenchimento e a margem de incerteza. Em Malta, a fonte histórica sustenta o estatuto colonial de 1942. O litoral usa a geometria de referência de 2010 do geoBoundaries, tanto para a máscara de terra (`landFile`) quanto para o território. No Egito, os polígonos da Natural Earth em escala 1:10 milhões localizam aproximadamente as regiões físicas. Obras portuárias, hidrografia, cidades e fronteiras podem ter mudado. Em planos locais, use material georreferenciado adequado à data e à escala.

Na revisão, compare o primeiro quadro, o último e cada entrada de camada com o roteiro. Confira se os limites, cores, escala, nomes e evidência de época continuam legíveis em tela pequena. Compare cenas cartográficas próximas e identifique a informação acrescentada por cada uma. Atribua ambiente, música e efeitos a ações ou fontes identificadas quando houver narração.

## Fontes e reprodução

### Câmera em perspectiva e relevo local

O teste [Tóquio e Pearl Harbor](../projects/atlas-toquio-1942/LEIA-ME.txt) usa um terreno de elevação com detalhe regional e local. A câmera percorre a malha, passa de vista alta a oblíqua e reenquadra as miniaturas. As anotações acompanham as coordenadas geográficas durante a mudança de escala. O plano de câmera e as legendas podem ser editados em `projects/atlas-toquio-1942/direcao.py`. O motor reutilizável está em `scripts/atlas3d/`.

Para gerar provas por quadro, execute `npm run atlas:relevo -- -Stage stills`. Para renderizar e montar o teste completo, use `npm run atlas:relevo`. A montagem aplica as passagens de foco nas janelas registradas em `timestamps.json`.

Cada pasta `public/data/atlas/<id>/` inclui base PNG, configuração pronta, `sources.json` com SHA-256 dos insumos e produtos e `terrain-attribution.md` com os créditos do provedor. Ao usar o mapa, leve as fontes e os créditos aplicáveis para os créditos do episódio. A renderização confere a integridade dos produtos preparados.

- Elevação e batimetria do Mapzen, distribuídas pelo registro AWS Open Data. As atribuições variam conforme os dados de origem. [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) · [Atribuições dos provedores](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)
- Hidrografia, terra e regiões físicas em domínio público. [Natural Earth, feições físicas 1:10m](https://www.naturalearthdata.com/downloads/10m-physical-vectors/) · [Termos](https://www.naturalearthdata.com/about/terms-of-use/)
- Geometria de Malta, geoBoundaries e Wikimedia Commons. O catálogo identifica o ano de referência 2010 e a licença de domínio público. [Metadados e atribuição MLT ADM0](https://www.geoboundaries.org/api/current/gbOpen/MLT/ADM0/)
- Contexto histórico de El Alamein. [Australian War Memorial](https://www.awm.gov.au/collection/E84345)
- Estatuto de Malta e contexto do arquipélago durante a guerra. [Residency Malta Agency](https://residencymalta.gov.mt/about-malta-live/) · [Heritage Malta](https://heritagemalta.mt/explore/ju88/)
