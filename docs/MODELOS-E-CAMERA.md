# Modelos 3D e direção de câmera

O comando `npm run models --` pesquisa os catálogos e prepara arquivos para a estação. Execute os exemplos a partir da raiz do kit. No Windows, carregue `. ./scripts/production-env.ps1` para disponibilizar o FFprobe.

| Objetivo | Comando |
| --- | --- |
| Ativar o MCP no projeto | `node scripts/configure-mcp.mjs` |
| Pesquisar GLBs CC0 via MCP | `npm run models -- search 3dassets bench` |
| Preparar um modelo pelo identificador da busca | `npm run models -- cache 3dassets SLUG` |
| Pesquisar materiais e ambientes | `npm run models -- search polyhaven studio` |
| Listar os formatos oferecidos por um item | `npm run models -- variants polyhaven studio_small_03` |
| Baixar um ambiente HDR | `npm run models -- cache polyhaven studio_small_03 hdri.1k.hdr` |

## Sketchfab e cache privado

No PowerShell, carregue o ambiente do projeto. O comando de modelos usa MODEL_PYTHON, NARRATION_PYTHON ou python. Pesquise com `npm run models -- search sketchfab "museum artifact"`. O gerenciador consulta `GET /v3/search` com `type=models` e `downloadable=true` e verifica a ficha oficial de cada resultado. Use `npm run models -- verify sketchfab UID` para verificar novamente um item.

Para preparar o recurso com OAuth autorizado, defina SKETCHFAB_OAUTH_ACCESS_TOKEN somente no processo e execute `npm run models -- cache sketchfab UID`. Se a conta já estiver conectada no Blender MCP, use o mesmo gerenciador na sessão do Blender. Defina kit como o caminho local da pasta extraída e uid como o identificador escolhido.

```python
from pathlib import Path
import runpy
manager = runpy.run_path(str(Path(kit) / "scripts" / "sketchfab_assets.py"))
result = manager["cache_model"](uid)
```

O primeiro acesso autorizado resolve `GET /v3/models/UID/download`. Cada consulta ao cache revê a ficha oficial. O UID, a revisão do catálogo e os metadados de licença identificam a versão. O checksum protege os bytes preparados. O diretório retornado contém asset.glb e provenance.json para uso local. O conversor reúne buffers e imagens num GLB binário, elimina blocos idênticos, conserva as definições PBR, alinha a maior extensão horizontal e centraliza a base. A escala de exposição é ilustrativa. Formatos externos sem recursos locais ou compressão meshopt ainda não suportada interrompem a preparação. Modelos com licença NC, ND, SA, restrita ou ausente e modelos indisponíveis ficam fora da seleção automática.

No Blender, `bpy.ops.import_scene.gltf(filepath=str(Path(result["directory"]) / "asset.glb"))` carrega a cópia preparada para direção avançada. Para Three.js e Remotion, vincule o UID e modelSha256 em video.json e escreva as cartelas cronometradas em prompt.md. O bloco gallery controla órbita, distância, altura, orientação e iluminação. Execute `npm run models:preview -- model-gallery-demo`. O exemplo gera o MP4, quadros de inspeção e credits.json em out/model-gallery-demo. Registre adaptações e atribuição junto ao vídeo. Distribua somente o filme incorporando a obra e seus créditos.

**Revisão e adoção.** O cache `.cache/model-assets/PROVEDOR/ID/HASH/` contém o recurso e a ficha `provenance.json` com fonte, autor, licença, variante, hash e formato verificado. Confira a fidelidade histórica pela fonte primária, aplique os campos editoriais da produção, salve a evidência de licença e use o fluxo existente `npm run assets:adopt -- --project PROJETO --file ARQUIVO --metadata-file FICHA.json`. Credite autor, modelo, Sketchfab, link e licença no produto final para os modelos obtidos do Sketchfab. O gerenciador local atende 3DAssets.dev e Poly Haven. Para as texturas, escolha uma variante JPG ou PNG retornada por `variants`. A iluminação ambiente aceita HDR Radiance. [3DAssets.dev MCP](https://3dassets.dev/docs/mcp) · [Poly Haven](https://polyhaven.com/our-api)

**Câmera.** `src/directors/Cinematic3DCamera.tsx` calcula posição e alvo a partir do quadro Remotion. Nas cenas de modelos, configure `cameraStart`, `cameraEnd`, `lookAt`, `cameraTargetEnd`, `cameraFov`, `cameraWindow` e `cameraPreset` no manifesto. O diretor respeita a janela e a curva do projeto. A maquete de Hiroshima em `projects/hiroshima-nagasaki-1945/maquete-r5.tsx` exemplifica um plano ilustrativo em Three.js, React Three Fiber e Drei.

## Enquadrar detalhes de um modelo durante a narração

Planeje o primeiro enquadramento para apresentar o objeto. Nos planos seguintes, use o ângulo que revele o detalhe citado. Combine aproximação frontal, deslocamento lateral, mudança de altura, vista inferior ou recuo conforme a geometria e a fala. Aplique a regra a aeronaves, navios, veículos, estruturas e outros modelos. Evite repetir a mesma órbita entre planos próximos. Antecipe a chegada da câmera e mantenha o enquadramento durante a leitura. Confira a definição da textura e presença de sombra nos closes.

Em `ModelScene3D`, use `modelCameraPath` com `position` e `target` em coordenadas da cena, em quadros locais crescentes a partir de zero. A curva desacelera em cada parada. Repita uma pose em outro quadro para prolongar a leitura. Use `modelDetailMarkers` para a revelação de círculos e linhas junto da palavra. Informe `modelId` para interpretar `point` no espaço local do objeto, com rotação, posição e escala da instância. O modelo único usa ID `main`. Alvos sem `modelId` usam coordenadas da cena. O marcador é projetado junto com o enquadramento em cada quadro. `offset` desloca a cartela em unidades equivalentes a pixels de Full HD, e `toFrame` é exclusivo.

```json
{
  "modelCameraPath": [
    {"frame": 0, "position": [5, 3, 7], "target": [0, 0, 0]},
    {"frame": 72, "position": [3, 1.5, 4], "target": [0.8, 0.4, 0]},
    {"frame": 130, "position": [3, 1.5, 4], "target": [0.8, 0.4, 0]}
  ],
  "modelDetailMarkers": [
    {"id": "flight-deck", "label": "Flight deck", "modelId": "main", "point": [0.8, 0.4, 0], "fromFrame": 72, "toFrame": 142, "offset": [-170, -78]}
  ]
}
```

Em placas 3D externas, `scripts/model_camera.py` fornece `ModelCameraTrack`, `ModelPose` e `draw_model_anchor` para interpolação e marcações projetadas. Use a matriz do próprio renderizador. Para mapas 2D e 3D, mantenha a regra de câmera parada até o corte depois de começar o desenho. Em reconstruções de postos internos marcados na superfície externa, identifique a posição como aproximada e anote a fonte do diagrama.

Para retratos, valide nome, posto, procedência do item, autoria e permissão para o uso pretendido. Uma foto coletiva pode virar miniatura se o acervo identificar a pessoa e a licença permitir recorte e reutilização. Registre retrato, pessoa, licença e URL no manifesto. Com licença ou identidade pendente, mantenha a cartela com o posto e a marcação no modelo.

**Revisão do enquadramento.** Examine início, meio e fim da cena no MP4 exportado, inclusive a 480 px. Registre a fala e a dúvida do público que um elemento adicional resolveria. Preserve a área livre quando ela orientar o olhar ou der tempo para ler. Confira a vista humana em tela cheia e a continuidade nos quadros anteriores e posteriores ao corte.

