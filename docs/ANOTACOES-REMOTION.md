# Fundos e anotações no Remotion

O arquivo `src/typography/editorial-surfaces.json` fornece o fundo azul-escuro, o fundo claro e a geometria da moldura. A cor clara `#DCDDD1` vem dos pixels da referência fornecida pelo usuário. Use a mudança de fundo para separar blocos editoriais. Cores de linhas, diagramas, fotos, documentos e marcadores podem variar conforme a função da informação. Nos gráficos, deixe conteúdo e fontes dentro da moldura.

O componente `DrawAnnotations` aceita seta reta ou curva, elipse e sublinhado. Autorize cada traço com uma palavra medida e descreva o alvo que o espectador deve localizar. As coordenadas seguem uma área de 1920 × 1080 e escalam com a composição. `drawFrames` é o tempo de desenho, `holdFrames` mantém o traço e `fadeFrames` define a saída. `EditorialFrame` desenha a moldura em uma composição nova. `editorialSurface` no storyboard seleciona a cor da moldura para uma cartela já preparada com o fundo correspondente.

Em episódios narrados, inclua um evento `annotation` no master de timestamps. Use `startAnchor` com `type: "word"`, o índice do alinhamento e o deslocamento necessário. Marque em `targetVisibleFrame` o quadro em que o alvo já está plenamente legível, incluindo o fim da sua transição de entrada. Comece o traço e o foley em um quadro posterior. A duração entre `fromFrame` e `toFrame` corresponde à soma das três fases. Para o som, use um evento `sfx` com o mesmo intervalo do desenho e referência ao ID da anotação. O SoundDirector pode reduzir o efeito durante a fala.

Em fotos de acervo, localize o objeto na imagem nativa e confirme a identificação em legenda, inventário ou outro registro primário. Registre em `photo` os campos `assetId`, `sourceSha256`, `sourceUrl`, `catalogId`, `subject`, `evidence`, `reviewedBy`, `width`, `height` e a região normalizada `region: [x,y,w,h]`. Use o espaço da imagem como base para as coordenadas de desenho de 1920 × 1080. O centro da elipse ou a ponta da seta deve alcançar a região confirmada. A projeção acompanha o recorte e o movimento da foto. Se a identidade do objeto estiver incerta, deixe a cena sem marcação. Confirme contraste e alinhamento no MP4.

Nos projetos de duração fixa, declare `annotations` no storyboard com `id`, `fromFrame` e `targetVisibleFrame` relativos à cena, além da forma e das durações. É possível informar `sound: {path, volume}` com um WAV em `public/`. Os sons originais em `public/audio/editorial/` podem ser reproduzidos executando `scripts/generate-annotation-foley.py` com o Python de produção.

O exemplo de Hiroshima utiliza os seguintes comandos no Windows, após carregar `. ./scripts/production-env.ps1`.

```powershell
node scripts/render-motion-canvas.mjs 5520 .cache/hiroshima/parte-3/editorial-paleta-r3.mp4
node_modules/.bin/remotion.cmd render projects/hiroshima-nagasaki-1945/anotacoes-r3.tsx AnnotationReel .cache/hiroshima/parte-3/anotacoes-r3.mov --image-format=png --pixel-format=yuva444p10le --codec=prores --prores-profile=4444
& $env:NARRATION_PYTHON scripts/generate-annotation-foley.py
& $env:NARRATION_PYTHON projects/hiroshima-nagasaki-1945/revisar_anotacoes_parte3.py
```

O último comando produz a Revisão 3 com os planos codificados e a mixagem PCM de referência. Para a Revisão 4, use a mesma composição de origem, `editorial-paleta-r3.mp4`, e o MP4 da Revisão 3. Renderize `anotacoes-r4.tsx` com o mesmo ID e opções, salvando em `.cache/hiroshima/parte-3/anotacoes-r4-final.mov`. Execute `revisar_alvos_parte3.py` e `verificar_alvos_parte3.py`. A rotina verifica as fontes, o alvo visível, a ordem de entrada e a sincronização do som no novo corte. [Remotion · vídeo transparente](https://www.remotion.dev/docs/transparent-videos)

