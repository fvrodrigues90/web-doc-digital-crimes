# Motion Canvas no Last Perspective

Abra o editor 2D com `npm run mc:studio`. O Vite indica o endereço local. O projeto de exemplo abre as cenas revisadas de Hiroshima e Nagasaki com a linha do tempo e a árvore de objetos do Motion Canvas. As funções em `motion-canvas/editorial.tsx` controlam o desenho das folhas, textos, traços progressivos e entradas. As cenas vinculam os sinais aos quadros medidos. Para trabalhar com outros episódios, crie cenas em `motion-canvas/scenes/` e registre o projeto em `motion-canvas/project.ts`.

No Windows, carregue primeiro `. ./scripts/production-env.ps1`. Rode `npm run mc:render -- 5520 .cache/hiroshima/parte-3/editorial-motion-final.mp4` para renderizar as 16 cenas 2D da Parte 3. O Chromium local usa o caminho `CHROME_BIN` e o FFmpeg usa o ambiente do projeto. O render confere todos os números de quadro exportados, codifica o MP4 visual a 30 fps e encerra o servidor e o navegador. O segmento não leva áudio. A rotina Python `projects/hiroshima-nagasaki-1945/revisar_estilos_parte3.py` verifica o hash do vídeo anterior e importa as cenas com a duração exata. O áudio AAC original é copiado e verificado por hash.

Carregue a skill relevante em `.agents/skills/`. `remotion-maps` cobre cartografia e localizadores, `remotion-elements` cobre componentes reutilizáveis, `remotion-captions` cobre legendas sincronizadas, `remotion-docs` cobre APIs e `remotion-multimedia` cobre processamento em navegador. `remotion-markup`, `remotion-render`, `remotion-studio` e `remotion-best-practices` completam o fluxo. As skills acompanham o kit. O projeto usa Remotion 4.0.547 e expõe `remotion elements use` e `remotion elements add-library`. Adote os documentos e as notícias usando `documentary-documents`.

[Motion Canvas · código e licença MIT](https://github.com/motion-canvas/motion-canvas) · [Motion Canvas · editor e exportação](https://motioncanvas.io/docs/rendering/) · [Remotion · Agent Skills](https://www.remotion.dev/docs/ai/skills)

