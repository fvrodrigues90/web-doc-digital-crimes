# Correção de legibilidade — v9.1

Preferência permanente solicitada: textos legíveis com sombra sobre imagens e cores distintas para setas/indicações. Evitar texto amarelo sobre fachadas claras e setas bege sobre placas tectônicas claras.

TypographyDirector usa surface=auto: títulos e destaques preferem texto claro com sombra escura em camadas e contorno sólido fino; explicações sobre mídia usam o mesmo tratamento. Não há tarja opaca nesses títulos. Dados científicos e rótulos pequenos podem manter uma placa para leitura. surface=shadow ou plate permite uma preferência explícita em video.json; o contexto de mídia é definido automaticamente pelo CinematicDirector. O caminho principal repassa agora as opções tipográficas específicas da cena.

O helper contrast-core escolhe um contorno claro ou escuro contrastante com a cor do glifo. O relatório registra se o contraste foi calculado entre glifo/contorno ou texto/placa opaca. O limiar 4,5:1 refere-se a esse par de cores; uma sombra desfocada, sozinha, não prova contraste com todos os pixels de uma fotografia. Também é obrigatória a inspeção do resultado real, inclusive em regiões claras/escuras e durante a movimentação. Os quadros do teste foram inspecionados visualmente. A auditoria mantém fontes carregadas, tamanhos, margens e overflow.

No corte tectônico, a seta de movimento e o traço da falha usam núcleo azul, contorno escuro e borda clara, com espessura proporcional à resolução. A oposição dos dois contornos preserva a leitura em superfícies claras e escuras; o teste numérico exige pelo menos 3:1 entre cores adjacentes. O traço da falha permanece linha, sem inventar uma nova seta/direção física.

Essas indicações são SVGs projetados das posições 3D originais, com o mesmo campo de visão, câmera, alvo, proporção e quadro da cena Three.js. Não há correção arbitrária de coordenadas em pixels nem movimento por relógio. Os indicadores ficam fora do pós-processamento que poderia lavar suas cores. Os testes comparam os pontos com transformações Three.js e conferem projeções de referência.

Clipes preparados incluem a indicação no sidecar como embedded event. A identidade do cache inclui o helper de contraste, a projeção e os componentes visuais; um clipe com a indicação antiga não pode ser reutilizado como se já estivesse corrigido. Texto já queimado em um MP4 exige nova versão desse clipe. Arquivos entregues anteriormente foram preservados.

## Prévia corrigida

Projeto técnico contrast-legibility-lab: duas comparações antes/depois, 12 segundos, 1920×1080, 30 fps, sem áudio. Usa as mesmas ilustrações e conteúdo do teste anterior; não é novo roteiro de episódio. Saída out/contrast-legibility-v9.mp4. Imagens e auditoria em out/contrast-v9-review. Execute `npm run contrast:preview` ou `npm run contrast:render`. O vídeo anterior de 140,7 segundos não foi rerenderizado.
