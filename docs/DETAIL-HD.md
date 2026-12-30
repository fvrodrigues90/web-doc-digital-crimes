# Modelos e relevo para documentários

Use Node.js 22 ou superior e `npm ci`. A geração do terreno requer Python, Pillow, NumPy e curl. Para vídeo, instale o FFmpeg e configure o Blender quando necessário. A pasta de trabalho deve ser a raiz do kit.

## Modelos

Para cada objeto principal, use o link indicado se disponível para download oficial, sem reconfirmação de autoria ou licença. Ofereça a criação do zero e um campo livre para outro link, inclusive quando o seletor do Blender omitir esse campo. Um link enviado diretamente já conta como escolha desse modelo. Verifique origem e licença. Conserve os créditos e as condições de publicação separadamente da seleção. Registre approvedFromScratch=true apenas com autorização expressa. Se a opção ficar indisponível, preserve o plano anterior e pergunte antes de substituir. Não trate uma busca sem resultado como autorização.


Para navios, aviões, tripulações e botes, procure no cache e nos repositórios antes da modelagem manual. Ofereça a opção de colar um URL no chat junto ao seletor. Para verificar a escolha, use `node scripts/model-asset-manager.mjs verify sketchfab URL`. A operação de cache exige acesso autorizado. Não envie o modelo original ao Git. Registre licença, autor, alterações e data no projeto. Use indicação de ilustração quando o objeto for apenas representativo.

## Relevo

Execute `python scripts/terrain-hd.py config/atlas/terrain-hd-example.json --output .cache/coast --dry-run`. Retire a última opção para obter os dados de elevação públicos. Para reutilizar apenas dados locais, use `--offline --cache PASTA`. Atribua as fontes de [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) e confira os créditos regionais do provedor.

Cada crop define zoom-base, longitude, latitude, largura e altura em pixels Mercator. minimumVisibleWidth mede a menor largura visível na mesma escala durante a aproximação. Separe o recorte quando o detalhe necessário ultrapassar o limite do gerador. A textura JPG e o mapa de altura PNG usam os mesmos limites em bounds.json. Cada nível de cinza da altura corresponde a 18 m. Mantenha projeção, malha, luz e escala de altitude constantes durante a tomada. Confira a costa e a posição das cidades no detalhe máximo. Imobilize a câmera antes dos desenhos.

## Revisão

Execute `node scripts/documentary-detail.mjs plano.json` sobre um objeto com width e scenes. Em cada cena, informe id, fromFrame e toFrame. principalModels aceita role, source, creator e license, ou searches e fallbackReason para objetos próprios. Para aircraft use state ready ou flight com wings deployed. Em storage use folded. Para map3D informe lockFrame, firstGraphicFrame, holdUntilExclusive, autoBroll false, terrainLod fixed, textureWidth e visibleFraction. O produto dos dois últimos valores deve cobrir a largura do vídeo. Essa verificação documental complementa a inspeção do render.

Use `node --test tests/documentary-detail.test.mjs` para testar as regras.

Para renderizar no Three.js importe buildTerrain de src/terrain-hd.mjs. Passe os limites de uma região em bounds.json, a textura JPG e um Uint8Array com o canal vermelho do PNG de altura. Crie o objeto uma única vez por plano. Projete o Vector3 de anchor(longitude, latitude) com a câmera da própria cena. Confira a posição no render antes de desenhar.

## Alternativas de modelos

Quando o link de um modelo falhar, busque outros modelos disponíveis da mesma classe. Mostre somente alternativas pertinentes com link, autor e download confirmado. Pergunte qual usar e deixe sempre o campo de texto livre para outro link. Se não houver correspondência ou se a busca falhar, peça um link no campo livre. Não troque automaticamente de modelo. A modelagem do zero continua sujeita à aprovação do usuário.

O comando `node scripts/model-asset-manager.mjs verify sketchfab URL "LCAC"` aceita como último argumento o tipo procurado. Se o download estiver indisponível, use o resultado de modelChoice para apresentar a pergunta no chat com resposta livre. No terminal interativo também é possível colar outro URL. O novo link passa pela mesma verificação.
