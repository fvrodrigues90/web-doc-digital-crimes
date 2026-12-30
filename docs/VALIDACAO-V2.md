# Validação realizada

- Node 24.22.1, npm 11.9.0, FFmpeg/ffprobe 7.1.5 e Chromium 156 disponíveis. curl disponível para preservar proxy e certificados do ambiente.
- 13 testes automatizados passaram; TypeScript passou.
- flood-30, quake-60, sumatra-2004 e pipeline-demo validam em 1920x1080.
- Buscas reais: Wikimedia Commons (5 vídeos candidatos), NASA (7 imagens candidatas), Internet Archive (11 candidatos). Resultados registrados, sem presumir autorização.
- Download real de vídeo USGS (6.324.639 bytes) e fotografia USGS (917.799 bytes) foi exercitado. Vídeo rejeitado por evidências visuais de terceiros; não incluído no pacote. Foto conferida e incluída com evidência de licença e SHA-256.
- pipeline-demo.mp4 renderizado: 9,000 segundos, 270 quadros, H.264, 1920x1080, 30fps, sem faixa de áudio. Combina fotografia, Three.js low poly e gráfico. Decodificação completa no FFmpeg sem erros. Frames das cenas de acervo e 3D revisados.
- smoke-video.mp4 renderizado com padrão sintético original de 3s com áudio de teste na entrada: saída 1920x1080, 90 quadros/30fps, sem áudio. Verifica composição OffthreadVideo e silenciamento. Arquivo de teste não é material histórico.
- Sumatra: frame da composição horizontal revisado; o MP4 original de 30 segundos anteriormente entregue não foi sobrescrito. O demonstrativo de 9s não é uma nova edição completa desse episódio.
- Os gráficos e os módulos 3D são ilustrativos. Reconstruções específicas precisam de planejamento e módulos adequados a cada novo acontecimento.
- Para reproduzir em outra máquina: npm ci; npm run sync:gsap; npm run check. Dependências não são incluídas no ZIP.
