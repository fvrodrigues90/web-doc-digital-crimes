# Produção v8 — realismo humano e efeitos sincronizados

O motor de arquivos permanece workflowVersion=7 para manter compatibilidade. A release 8 muda a direção e adiciona eventos executáveis de efeitos em tela.

## Direção humana

HumanStyle=photorealistic, allowStylizedPOV=false, anonymousPeople=true. A abertura e os trechos experienciais com “you” devem usar filmagem real apropriada e comercialmente licenciada ou reconstrução fotorealista gerada. **Uma câmera na altura dos olhos dentro de uma cidade low poly não satisfaz esse requisito.** Mapas, modelos e diagramas continuam disponíveis para explicar ciência e situar o espaço.

Transmitir perigo pela correnteza, poeira, objetos soltos, estruturas, luz e composição. Evitar rostos identificáveis e sofrimento gráfico. A geração deve corresponder ao contexto e à época, sem fingir que é registro histórico. A informação sobre reconstrução vai nos créditos/proveniência, sem rodapé permanente no quadro.

Pesquisar vídeos primeiro, registrar rejeições por candidato e checar SceneVideos/SceneImages antes da geração e do upload. Se não houver vídeo adequado, gerar um vídeo realista ou uma imagem que receba movimento e efeitos no Remotion. Um still animado não deve ser classificado como filmagem de câmera nem como vídeo generativo.

## Imagens e qualidade

Exportar sempre em 16:9, no mínimo 1920×1080. Manter resolução nativa, hashes e revisão visual. O limite de ampliação efetiva continua 1,2×, incluindo zoom e margem dos efeitos. Reconstruções geradas nítidas de pelo menos 900 px de altura podem entrar com allowGeneratedNearHD=true, revisão explícita de fotorealismo e ampliação dentro desse limite. Isso não autoriza ampliar arquivo antigo de 640×480 nem omitir a resolução real. O gerador desta conversa retornou 1672×941; não chamá-lo de fonte nativa 1080p. No teste, zoom final limitado a 1,035 e margem de shake a 1,008.

## Remotion

Eventos screen-effect no master controlam camera-shake, dust, water-spray e vignette. Intensidade entre 0 e 0,6; tudo depende do quadro, com envelopes de entrada/saída e sem ticker, random sem seed ou estroboscópio. São efeitos editoriais, não evidência física.

Clipes científicos preparados antes dos timestamps conservam embeddedEvents no manifesto por hash. O master descreve cada evento com embedded-visual, validando intervalo e fonte exatos sem aplicar a mesma animação uma segunda vez. A câmera, os pinos e os diagramas permanecem sincronizados à fala medida. Formas podem declarar revealFrames para concluir o desenho e manter a figura legível durante o restante do intervalo.

O detector dHash é conservador. Diagramas esparsos em fundo escuro podem colidir: somente comparação visual documentada entre fontes científicas distintas, vinculada aos hashes, resolve esse caso. Isso nunca libera reutilização do mesmo arquivo nem cria exceção para filmagem humana.

## Som

SoundDirector preserva uma única narração, com ambiente contextual contínuo entre cortes relacionados, ducking, fades e automação. Tremor baixo, pequenos fragmentos, água e passos são ligados às ações; marcadores recebem sinais discretos. Música somente se configurada. Evitar booms dramáticos sobre tragédia humana. Fontes locais originais registram código, seed e licença Project-Original, sem falsa classificação como domínio público.

## Teste solicitado

Projeto tsunami-introducao-realista: mesmos TXT/MP3 aprovados e relidos do Drive/Narration, hashes conferidos, 140,6955 s de áudio preservados; 140,7 s/4.221 quadros no master 30 fps. A nova solicitação autoriza expressamente a revisão visual e o teste com a mesma narração. approval-context.json registra a aprovação anterior e o pedido atual; não foi inventada aprovação para uma nova narração ou roteiro factual.

