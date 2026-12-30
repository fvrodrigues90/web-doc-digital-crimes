# Contrato de vídeo v3

O usuário mantém `projects/<id>/video.json` e `prompt.md`; o agente prepara storyboard, busca e revisão de acervo, `media.json` e créditos. Consulte `PRODUCAO-V2.md` para o fluxo completo.

Configuração: `id`, `title`, duração inteira de 3 a 1800 segundos, fps 24/30/60, dimensões pares de **1920×1080 ou superiores em 16:9 exato** (até 3840×2160), language, simulation (`flood`, `earthquake`, `subduction`), style (`low-poly`, `documentary`), textOverlay e audio. `disclaimer` é metadado para documentação/descrição e não é queimado na imagem. Narração e música só entram com caminhos explícitos sob `public/`; clipes de arquivo são sempre silenciados.

Storyboard: cenas contíguas sem lacunas, pelo menos 3 segundos, cobrindo a duração inteira, com id/startSec/durationSec/headline/detail/intensityStart/intensityEnd/cameraStart/cameraEnd/lookAt e `kind`. `kind` é `archive`, `low-poly` ou `graphic`. Cenas `low-poly` duram no máximo 10 segundos e exigem justificativa; episódios também exigem o registro `archiveSearch`. Cenas archive referenciam um asset verificado em `media.json`. A duração do recorte não pode exceder o vídeo original. Os parâmetros de intensidade visual não são grandezas físicas.

Fontes/licenças ficam nos arquivos de créditos e proveniência. Não há marca do canal ou rodapé permanente. Títulos do conteúdo e etiquetas do gráfico são permitidos. `textOverlay: false` remove títulos editoriais, sem apagar as etiquetas intrínsecas dos diagramas.

Antes do storyboard, roteiro e configurações precisam de aprovação explícita registrada e válida. Ver PRODUCAO-V3.md. Novos campos: kind=map, map/route/camera, cameraPreset/cameraMode/orbitDegrees, motion e lettering temporizado. Modelos GLB, texturas e HDR usam IDs de assets aprovados. Imagens geradas são ilustrações sob os termos do provedor, não arquivos históricos de domínio público.

Extensão v4: production-settings.json contém soundEffects e overlays (desligados por padrão). Storyboard pode programar arrays globais soundEffects/overlays, com assets licenciados, início, duração, recorte, volume/fades ou opacidade/blend. Ver EFEITOS-V4.md.


Extensão v5: map.renderMode (flat/globe-3d), camera3d, pontos com locationId/revealSec/globeLabelOffset e bases 2D com calibração e assinatura. Configurações iniciais podem conter mapPolicy e mediaSelection. Fotografias e imagens geradas exigem videoSearch revisado quando footageFirst está ativo. Efeitos aceitam purpose e syncTo por marcador. Providers de SFX: original/mixed. O guia atual é PRODUCAO-V5.md.


Extensão v6: durationMode=narration usa a duração integral do áudio e timestamps.json revisado como master. Origem Drive vinculada à aprovação, TXT/MP3 com hash, alinhamento de palavras e revisão técnica em fases plan/production. O storyboard passa a ser derivado; câmera, elementos, áudio e transições seguem eventos temporizados. Legados fixed permanecem compatíveis. Guia: PRODUCAO-V6.md.

Extensão v7 para novos projetos: scene-plan enumera SC001/V001/I001 antes do master; sceneRef inclui número, tipo, arquivo e ID/URL Drive. Cenas prontas exigem origem/licença, qualidade/perspectiva revisadas e hash local. NativeProbe, crop, zoom e displayBox governam a qualidade efetiva. CinematicDirector dirige POV/panorâmica/ciência e valida evolução visível em repetições. SoundPlan contém camadas narration/ambience/impact/music, intervalos em quadros, automação, efeitos ligados a eventos e camas com crossfade/ducking. ModelInstances compõe objetos GLB licenciados e reutilizados. Guia: PRODUCAO-V7.md.


## Release 8
Human POV requires photorealistic footage/generated imagery with reviewed anonymity; low-poly human POV is rejected. Screen effects and prepared embedded visual events are frame-driven and narration-anchored. See PRODUCAO-V8.md for bounded generated-source enlargement and exact provenance.

## Release 9

TypographyDirector e AtmosphereDirector automáticos, com fontes locais Fontsource/OFL e eventos atmosféricos frame-accurate no master. Campos opcionais video.json: typography e atmosphere; eventos kind=atmosphere e cues de lettering com role. Clipes presentationBaked preservam seus eventos incorporados e não recebem o mesmo tratamento novamente. Saída padrão 16:9 1920×1080 ou superior; aspectRatio="9:16" admite explicitamente 1080×1920 ou superior na proporção exata. Esta opção é a exceção introduzida pela solicitação mais recente ao requisito antigo de apenas paisagem. Guia: PRODUCAO-V9.md.

Correção v9.1: typography.surface=auto/shadow/plate; títulos com sombra sobre mídia e indicação científica projetada com contorno duplo. A auditoria informa a base do contraste. Ver CONTRASTE-V9.md.
