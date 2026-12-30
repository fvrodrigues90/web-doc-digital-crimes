# Produção v9 — TypographyDirector e AtmosphereDirector

A direção de apresentação agora faz parte do CinematicDirector, da preparação de cenas numeradas e do master de timestamps. Novos projetos recebem os diretores habilitados, intensidade atmosférica 0,20 e qualidade balanced. Projetos aprovados anteriormente conservam suas configurações e arquivos; a demonstração técnica usa cenas do documentário de 2004 em um projeto separado.

## Fontes e papéis

As fontes do Google Fonts chegam pelo Fontsource, com versões fixadas no package-lock e arquivos WOFF2 locais. O render aguarda explicitamente as sete faces, verifica seu carregamento e mede texto com a fonte real. Não depende de CDN, conta Google ou conexão em tempo de renderização. Manifesto com hashes, versões, fontes e SIL Open Font License 1.1 em public/fonts/manifest.json; os quatro textos de licença acompanham o pacote.

| Papel semântico | Fonte automática | Tratamento |
| --- | --- | --- |
| episode-title | Barlow Condensed 700 | título e revelação |
| chapter-title | Barlow Condensed 600 | entrada suave |
| documentary-explanation | Newsreader 400; Source Sans 3 em contexto técnico | leitura contínua |
| scientific-data | IBM Plex Mono 500 | números tabulares, revelação discreta |
| map-label | Source Sans 3 600 | etiquetas sem distorção |
| dramatic-emphasis | Barlow Condensed 700 | destaque breve |

O agente interpreta prompt.md; os diretores atribuem os papéis sem exigir edição de JSX. Cues também podem declarar seu papel no master. Tamanho, margens, cores e famílias por papel são configuráveis em video.json. Pesos ausentes do pacote são rejeitados. O texto quebra em palavras, reduz o tamanho até um mínimo legível e bloqueia overflow em vez de esconder conteúdo. A medição aproximada do planejamento é substituída por canvas.measureText no navegador, com verificação adicional de overflow no DOM. Mapas conferem as caixas SVG efetivamente renderizadas.

Os textos editoriais ficam fora da gradação, do ruído, dos filtros de tela e dos tremores. A correção v9.1 prefere títulos claros com sombra e contorno fino sobre imagens, reservando placas para dados/rótulos pequenos. A auditoria distingue contraste glifo/contorno de contraste texto/placa; a imagem composta também deve ser inspecionada. Consulte CONTRASTE-V9.md. As etiquetas geográficas mantêm sua câmera/projeção e linhas de ligação. Templates antigos mantêm sua apresentação quando o diretor está desabilitado; novos gráficos devem usar lettering/timeline e seus papéis, evitando texto literal dentro de geometria ou imagens.

16:9, mínimo 1920×1080, continua sendo o padrão. A solicitação atual acrescenta suporte explícito a 9:16, mínimo 1080×1920: video.json deve declarar aspectRatio: "9:16", ou criar com --format 9:16. Não basta trocar a resolução. A área segura padrão é 6% horizontal/7,5% vertical em paisagem e 8,5%/10% em retrato. Fotos horizontais são inseridas com enquadramento preservado sobre fundo atmosférico em retrato, sem ampliar excessivamente a fonte.

## Atmosfera por contexto e por quadro

Biblioteca: human-danger, archival-matte, scientific-ocean, scientific-topography, geographic, cinematic-depth, memorial e portrait-context. A escolha considera tipo visual, perspectiva e passagem de narração. Trechos de perdas humanas usam memorial; mapas usam geographic, sem bloom/aberração que prejudiquem leitura. Não se aplica um único filtro indiscriminadamente ao filme inteiro.

- Fundos científicos: gradiente com deslocamento lento, névoa por fractal noise, linhas topográficas, grade técnica e poucas partículas.
- Fotografias e vídeos: correção de cor discreta, vinheta, grão; aberração cromática subpixel quando adequada. Imagens usam Remotion Img/effects; vídeos com gradação usam @remotion/media Video/effects. Clipes antigos sem efeitos conservam OffthreadVideo.
- Three.js: iluminação declarativa calculada pelo quadro, bloom moderado de baixa resolução e aberração discreta via @react-three/postprocessing/postprocessing. O adapter aguarda a inicialização dos passes e confirma o quadro com composer.render(0), resolvendo a incompatibilidade do primeiro advance do ThreeCanvas com a montagem assíncrona do composer. Não há efeitos temporais que acumulem delta.
- @remotion/effects 4.0.539 é usado de fato para fractal-noise, noise, color-correction, chromatic-aberration e glow. @react-three/postprocessing 3.2.2 e postprocessing 6.39.1 integram as cenas Three.js.

Toda variação usa quadro/fps, seed estável e curvas determinísticas. Cada cue possui fromFrame, toFrame, intensidade limitada a 0..0,35 e fades suaves. Não há flashes, cores alternantes, tremor adicional contínuo ou distorção exagerada. Texto e dados ficam acima dos efeitos. Névoa usa buffer limitado a 480 px no modo balanced (720 no high), ruído usa meia resolução e bloom usa quarto da resolução. Cenas sem benefício dispensam esses passes. O relatório de desempenho mede o custo real; não promete tempo real neste ambiente.

## Configuração automática

Exemplo de opções, que o agente pode preparar a partir do prompt:

```json
{
  "typography": {
    "enabled": true,
    "tone": "documentary",
    "sizes": {"chapter-title": 76, "scientific-data": 98},
    "safeMarginX": 0.06,
    "safeMarginY": 0.075
  },
  "atmosphere": {"enabled": true, "preset": "auto", "intensity": 0.2, "quality": "balanced"}
}
```

Opções explícitas de video.json prevalecem sobre padrões locais. Em prompt.md, a linha opcional `Atmosphere: scientific-topography` sugere um preset quando a configuração está em auto. Um contexto técnico no prompt ajusta a fonte das explicações. A maioria dos projetos deve manter auto e permitir variação entre cenas.

No fluxo narrado: aprovar roteiro/configurações e narração; importar/alinha-la; preparar/verificar as cenas numeradas; criar/revisar timestamps; compilar/renderizar. Efeitos atmosféricos ao vivo precisam de eventos kind=atmosphere no master revisado. Alterar atmosfera depois dessa revisão exige recompilar/revisar o master; o render não inventa cues fora dele. A sincronização continua a derivar da fala medida.

Na preparação de clipes, texto/atmosfera podem ser incorporados ao MP4. O sidecar registra directedScene, presentationDigest, presentationBaked e embeddedEvents. A adoção preserva esses dados somente quando o hash confere. O master descreve os eventos incorporados e não os aplica novamente. Modificar fontes/estilo de texto já queimado em um clipe exige uma nova versão desse clipe; não é possível trocar sua fonte alterando apenas o master. Configurações de apresentação e manifesto das fontes participam da identidade de cache.

## Demonstração e verificações

O projeto presentation-directors-lab reutiliza imagem fotográfica gerada, gráfico, globo georreferenciado e corte tectônico do documentário do tsunami de 2004. É uma demonstração técnica solicitada, sem nova narração ou aprovação fictícia de episódio. Nenhum fato ou áudio do filme aprovado é alterado. Comparação horizontal: 24 s, 1920×1080, 30 fps; cada exemplo mostra 3 s antes e 3 s depois. Adaptação vertical: 9 s, 1080×1920, 30 fps. Ambos são silenciosos para avaliar as mudanças visuais.

```bash
npm ci
npm run sync:fonts
npm run doctor
npm run check
npm run presentation:prepare
npm run presentation:preview
npm run presentation:render
npm run presentation:benchmark
```

Saídas: out/presentation-directors-v9.mp4, out/presentation-directors-v9-portrait.mp4 e out/presentation-v9-review/. A revisão inclui imagens, fontes/caixas reais no navegador, comparação repetida de pixels, medições antes/depois e validação de dimensão, fps, duração e decodificação. A comparação de desempenho inclui inicialização de página e fontes; não isola apenas o shader nem representa garantia em outra máquina.

O companion HTML/GSAP é gerado automaticamente com os mesmos diretores, fontes e estados de quadros:

```bash
npm run presentation:hyperframes
python -m http.server 8768 --bind 127.0.0.1
# http://127.0.0.1:8768/hyperframes/presentation-v9/index.html
node scripts/qa-presentation-html.mjs
```

Ele registra uma timeline pausada em window.__timelines e permite window.seekPresentation(frame). O teste em Chromium confirma carregamento de fontes, ausência de overflow e imagem idêntica ao voltar ao mesmo quadro. Esse companion suporta gráficos HTML/SVG; mapas 3D, mídia e a exportação principal continuam sob Remotion. O CLI completo de exportação do HyperFrames não é certificado por esse teste.

Fontes e versões: https://fonts.google.com/, https://fontsource.org/docs/getting-started/introduction, https://www.remotion.dev/docs/effects e https://react-postprocessing.docs.pmnd.rs/introduction. A reprodução histórica e os diagramas continuam sendo ilustrações, com sua origem descrita nos créditos externos.
