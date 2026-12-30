# Kit Last Perspective para novas produções

O kit reúne o motor de produção, os diretores de cena e som, o agente revisor, as regras editoriais, os recursos genéricos e exemplos de montagem em Python. Extraia o ZIP em uma pasta própria. Os exemplos técnicos `flood-30` e `quake-60` permitem conferir a instalação antes de trabalhar com os materiais de um episódio.

O [briefing de pré-produção](BRIEFING-PRE-PRODUCAO.md) reúne os parâmetros e é copiado para o prompt de cada novo episódio.

## Revisão de 12/12/2026

O [guia de revisão](REVISAO-2026-12-12.md) reúne as configurações dos novos documentários, a conferência de mapas, a direção por ação e as verificações de som. O modelo inicial está em `projects/novo-tema`. A faixa escolhida começa em −25 dB fixos. Confira o ganho na fala mais baixa e mantenha o mesmo nível nas partes seguintes.

## Base editorial de 09/12/2026

### Montagem e leitura

- Segmente o TXT e o MP3 pelas frases completas nas fronteiras de cada parte. Use os quadros do alinhamento para registrar cada cena, palavra de entrada, imagem, ação, animação, efeito, tratamento de tela, transição e áudio. Dê prioridade ao gancho da abertura e passe para a perspectiva humana quando houver uma ação visível e relevante que sustente a imersão.
- Dê aos globos, mapas com várias referências e cartelas densas pelo menos cinco segundos de leitura efetiva quando a fala permitir. Meça da primeira imagem plenamente legível até o começo da saída. Se a fala exigir um corte anterior, simplifique a composição e registre o motivo. Preserve o tempo e as pausas naturais da gravação.
- Deixe as fotos de arquivo em janelas e as fotos com margens imóveis. Para um still em tela cheia, use um único movimento contínuo, como uma aproximação central, um recuo ou uma panorâmica de eixo único. A aproximação automática do kit fica no centro. Anime títulos, contadores e chamadas separadamente no momento em que a fala introduz cada informação.

### Mapas 2D e 3D

- Mostre relevo, hidrografia, cidades, referências do período e territórios conforme a explicação. Use terreno em malha fixa e rasters locais em alta resolução para closes. Combine câmera oblíqua, iluminação, sombra e materiais com contraste para mostrar o volume do terreno e dos modelos. Posicione os modelos pousados no solo, convés ou superfície que a cena pede. Identifique uma reconstrução ilustrativa na tela. Consulte [Atlas e mapas históricos](ATLAS-HISTORIA-MILITAR.md) e [Modelos e câmera](MODELOS-E-CAMERA.md).
- Varie a função e o enquadramento entre globos e mapas próximos. Reserve fundo azul-marinho para o globo. Planeje as passagens entre escalas com enquadramentos geograficamente relacionados, aceleração suave e pontos de referência reconhecíveis. Revise a definição do close e confirme em quadros consecutivos que o relevo não muda de forma durante o zoom.
- Termine panorâmica, zoom e rotação antes de desenhar uma rota, seta, círculo ou outra marca sobre o mapa. Mantenha a câmera e o mapa imóveis até o corte. Se a palavra chegar durante o movimento, registre a palavra e desloque o início para o primeiro quadro conveniente com o mapa fixo. Acrescente a frase exata e o motivo do ajuste à decupagem.
- Projetos documentais novos ativam `stationaryMapStrokes`. A revisão de timestamps verifica `annotation` e `map-route` em planos nativos de mapa e bloqueia qualquer janela de câmera que termine depois do início do traço. A janela `toFrame` é exclusiva. Em um plano de 180 quadros, uma câmera com janela `[0, 90)` permite iniciar o traço no quadro 90. O plano fica fixo até o quadro 179, inclusive. Em mapas renderizados fora do motor ou incorporados em um clipe, conserve no manifesto os quadros da chegada da câmera, da revelação e do corte. Valide o intervalo decodificado com um ponto do terreno fora do desenho.

### Som e revisão

- Procure em `SoundEffects` pelo gesto, mudança ou ambiente da cena. Crie um efeito apenas se a busca revisada não encontrar um arquivo relacionado. Use sons de passagem e contagem nas entradas que justificam cada cue. Um mapa 3D pode usar `5_seconds_cam_moviment.mp3` quando for a escolha aprovada e o trecho couber na janela de movimento.
- Use a faixa aprovada em `Soundtrack` e registre o ganho fixo por parte. Reaproveite o ganho aprovado nas partes seguintes da mesma série. O acréscimo de 3 dB da série da Lua aplica-se à sua referência aprovada. Na mixagem de um tema novo, calibre a faixa escolhida com a voz. O preparo de SFX trabalha em ponto flutuante antes de medir e atenuar o pico. Confira clareza, entrada no quadro correto e ausência de clipping no MP4.
- Entregue ao revisor independente o candidato, sua identificação por hash, os timestamps, as fontes e o relatório de áudio. Confira semelhança de cenas com entradas a até 30 segundos, leitura a 480 px, fluidez de câmera, textura nos closes, estabilidade do mapa do primeiro quadro do traço até o corte, efeitos audíveis e sua relação com a palavra. Registre a checagem em cada cena afetada.

## Preparação

Para recuperar os modelos de exemplo Kenney antes dos testes que os utilizam, obtenha o ZIP do commit indicado em public/assets3d/kenney-city/manifest.json e rode python scripts/restore-kenney-models.py ARQUIVO.zip COMMIT. O ZIP do kit transporta o manifesto, o restaurador e os filmes renderizados quando solicitados.

1. Instale as dependências com `npm ci`. Use `setup.ps1` no Windows ou `setup.sh` no Linux para preparar o ambiente. FFmpeg e FFprobe precisam estar disponíveis no PATH. A instalação de transcrição usa `npm run narration:setup`.
2. No Windows, carregue `. ./scripts/production-env.ps1`. Rode `npm run doctor`, `npm run check` e `npm run hf:doctor`. O HyperFrames tem fluxo e amostra próprios. Remotion, Three.js, efeitos de tela, animação por quadro e montagem incremental têm código versionado no kit.
3. Configure o Google Drive conectado ao seu ambiente. Substitua os marcadores de pastas no arquivo de configuração pelos IDs de `Narration`, `SceneImages` e `SceneVideos` do novo projeto. Use `node scripts/configure-mcp.mjs` para recriar as conexões locais com o caminho desta instalação. As contas, downloads de mídia, MP3 e TXT de episódios ficam vinculados ao projeto que os usa.
4. Crie um projeto com `npm run new:project -- --id seu-projeto --duration 60 --simulation documentary`. Os 60 segundos são uma referência provisória. Preencha `prompt.md` com tema, ângulo, público e fontes iniciais, e ajuste título, idioma e duração provisória em `video.json`. A configuração local inicia com marcadores para as pastas Drive. Vincule as pastas da nova produção e confira os nomes do TXT e MP3 antes do alinhamento. O roteiro, a narração e as autorizações são próprios de cada episódio.

## Do roteiro ao MP4

1. **Roteiro e autorização.** Apresente o roteiro, o tratamento visual e as opções de música, ambiente, impactos e efeitos de tela. Registre a resposta real da pessoa usuária. Para narrativas em partes, registre o recorte e a autorização de cada parte.
2. **Fonte e alinhamento.** Localize o par aprovado de TXT e MP3. Valide os hashes, meça as palavras e pausas e revise as exceções de transcrição. Use os tempos da fala para os cortes e conserve a narração como a trilha principal.
3. **Direção de cena.** Numere as cenas, consulte o acervo do Drive e procure material autorizado. Use o ImageGen conforme a autorização desta produção, com dimensões, prompt e hash no registro. Separe planos humanos fotorrealistas de 3D panorâmico e de diagramas. Prefira cortes de pelo menos três segundos, incluindo cortes internos, e preserve janelas limpas de dez segundos quando solicitadas.
4. **Mapas e clareza.** Identifique o lugar retratado nas fotos de locais com um marcador geográfico proporcional à evidência do acervo. Dê a cada visual 2D ou 3D uma função ligada à fala. Confirme texto legível em escala pequena e diferenças reconhecíveis pela forma e pelos rótulos. Use movimento contínuo calculado por quadro.
5. **Som e tela.** Use o SoundDirector para sincronizar as camadas com ações, reduzir efeitos sob a voz e preservar a trilha aprovada. Identifique efeitos editoriais, volume e origem. Registre transições e tratamentos atmosféricos na timeline.
6. **Revisão e exportação.** Entregue ao `revisor_video` o hash do candidato, os tempos das cenas, a narração e os créditos. Revise cortes, escala humana, duplicações, animação, som e legibilidade no próprio MP4. Decodifique o vídeo completo e confira duração, quadros, resolução e FPS. Faça a exportação versionada para o Drive e verifique o arquivo no destino.

## Progressão em cenas 2D

Acrescente uma informação visual a cada três segundos no máximo dentro de um plano 2D. Use o tempo medido de uma frase para introduzir um desenho, um marcador em mapa, uma comparação visual ou uma imagem em miniatura pertinente e licenciada. Mantenha a escala realista dos planos humanos e use os insets somente em cenas explicativas. Registre a frase, o quadro e o elemento no master. Na revisão, confira os intervalos na entrada, entre adições e da última adição até o corte. Conte o que o espectador consegue reconhecer no vídeo. Um zoom, ornamento, mudança de cor ou texto isolado não conta como nova informação. Os cortes continuam com duração mínima de três segundos.

Nos projetos narrados criados pelo kit, a revisão de timestamps verifica a cadência declarada dos gráficos e dos mapas 2D nativos. O exemplo Python da revisão 2D de Hiroshima inclui marcações, desenhos por quadro e validação da cadência em cada cena revisada. O revisor independente também verifica composições prontas diretamente no MP4.

Use `AGENTS.md` e os guias v6–v9 para as etapas técnicas. Para planos longos com função narrativa, declare `continuousShot: true` e `perspective: "scientific"` ou `"panoramic"` no bloco do roteiro apresentado para aprovação. A montagem preserva a duração medida desse bloco e exige um clipe preparado que cubra a janela. Coloque o plano após a abertura humana ou apresente uma configuração de abertura contextual com `cinematicDirector.humanOpening: false` para aprovação. Para um plano 3D de 15 segundos ou mais, componha as mudanças de câmera e informação em um só clipe e confira o movimento no MP4. O limite de 10 segundos continua aplicável ao fallback procedural. Quando o roteiro prever imagem-base, preserve o PNG limpo separado e registre os 10 segundos no master.

O kit inclui o código dos exemplos Python, inclusive as Partes 4 e 5 de Hiroshima. Os exemplos usam os arquivos, tempos e autorizações de seus episódios. A produção de outro tema começa pelo fluxo genérico com suas próprias fontes e marcações.

Para um plano contínuo, renderize o clipe com a composição dedicada e adote o MP4 na biblioteca de cenas. O comando `scenes:render` continua aplicando o limite nativo de 10 segundos aos planos low poly. Ao vincular o vídeo preparado, a biblioteca verifica a duração efetiva da faixa de vídeo depois do recorte inicial.

As nove skills Remotion incluídas cobrem fundamentos, mapas, Elements, captions, documentação, markup, multimídia, render e Studio. O kit também inclui direção cinematográfica, documentos, sincronização e roteiro. O guia oficial lista outras skills para casos específicos. [Skills oficiais do Remotion](https://www.remotion.dev/docs/agents/skills)

Para buscar e adotar modelos, usar o Sketchfab no Blender MCP e dirigir a câmera de um plano 3D, consulte [Modelos 3D e direção de câmera](MODELOS-E-CAMERA.md).

Na decupagem de modelos 3D, faça cada plano revelar um ponto citado pela narração. Registre ângulo de entrada, alvo, parada e revelação da marcação. Compare planos próximos para variar altura, direção e tipo de movimento. Nas cenas com tripulação, valide o posto em fonte histórica e a identidade e licença de cada retrato antes da montagem. O revisor confere a trajetória e a ancoragem dos desenhos no vídeo exportado.

Para direção 2D no editor visual, exportação de cenas e integração à montagem, consulte [Motion Canvas no Last Perspective](MOTION-CANVAS.md).

Para padronizar cartelas 2D e sincronizar traços e foley, consulte [Fundos e anotações no Remotion](ANOTACOES-REMOTION.md).

Para recriar o pacote reutilizável, execute `node scripts/export-kit.mjs --reusable --output ../exportacoes/Last-Perspective-Kit.zip`.
Para recriar a edição da conta com os vínculos do Drive e os rasters de demonstração do atlas, acrescente `--workspace-config`. Use os IDs de `config/drive-folders.json` ou da configuração local de `projects/novo-tema`. O pacote inclui os vínculos de pastas e o catálogo, e cada episódio seleciona seu próprio material.
