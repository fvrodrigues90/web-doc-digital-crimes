# Produção v2 — horizontal, acervo e 3D

## Padrão obrigatório

Toda composição e exportação tem proporção exata 16:9 e pelo menos 1920×1080. Também são aceitos 2560×1440 e 3840×2160. O validador rejeita vertical, 720p e proporções diferentes antes da renderização. As configurações dos projetos existentes e o gerador de novos projetos foram migrados. MP4s exportados anteriormente não são alterados automaticamente.

Não há nome de canal, “Arquivo / 2004”, rodapé permanente, fontes ou aviso fixo sobrepostos. Permanecem títulos e explicações relativos à cena. Créditos, fontes, licenças e informação de que uma cena é ilustrativa são guardados nos arquivos `<id>-credits.md` e `<id>-provenance.json`, gerados em `out/`, para a descrição do YouTube. Marcas já presentes em mídia externa exigem revisão editorial; não são apagadas automaticamente.

## Fluxo de um episódio

1. O usuário informa o assunto em `projects/<id>/prompt.md` e os parâmetros em `video.json`.
2. O agente pesquisa **primeiro vídeos reais do acontecimento**, verificando data, local, autoria e licença por arquivo. Depois considera fotografias históricas e gráficos relevantes ao instante narrado. Uma imagem de outro país, outra data ou de uma simulação não pode ser apresentada como filmagem daquele acontecimento.
3. O agente registra candidatos, seleciona o material, verifica a página primária e revisa visualmente o arquivo. Fontes governamentais também podem incluir material de terceiros. Resultado de busca não significa autorização.
4. Na ausência de filmagem adequada, o agente documenta a pesquisa e a razão no storyboard e cria uma cena 3D **de até 10 segundos**. Módulos prontos: inundação e oscilação urbana. Novos acontecimentos exigem um novo módulo de cena, determinístico e revisado; não há geração genérica de qualquer cenário a partir de texto.
5. Valida, renderiza frames, exporta e verifica o MP4. O agente entrega o vídeo e os créditos; não publica no YouTube.

A busca e o download são automatizados por comandos. A seleção histórica e a avaliação dos direitos continuam a cargo do agente, com evidências registradas; não há aprovação automática de todos os resultados de um acervo.

## Buscar

```bash
npm run archive:search -- --project sumatra-2004 --provider commons --query "2004 Indian Ocean tsunami" --type video
npm run archive:search -- --project sumatra-2004 --provider nasa --query "2004 tsunami" --type image
npm run archive:search -- --project sumatra-2004 --provider internet-archive --query "Sumatra tsunami 2004" --type video
```

Os três provedores foram consultados com sucesso nesta máquina, sem chave de API. Cada consulta gera `projects/<id>/search-<provedor>-<data>.json`, com candidatos **não aprovados** e metadados. NASA pode retornar o manifesto de mídias em `page`: o agente abre esse manifesto para localizar o original. Internet Archive pode devolver itens com direitos restritos: a presença no acervo não libera seu uso.

Acervos de referência para checagem direta: USGS, NOAA, NASA, Wikimedia Commons, Internet Archive e DVIDS. As três primeiras buscas acima são integrações via API; USGS/NOAA/DVIDS são investigados pela busca web e página primária, não por uma API local implementada. A política inicial de download aceita somente `Public-Domain` e `CC0-1.0`. CC BY, CC BY-SA, NC, ND, conteúdo pago, licença ausente ou ambígua não entram automaticamente. O recorte de domínio público deve ser avaliado no contexto da publicação comercial; outras restrições e elementos de terceiros também fazem parte da revisão.

## Baixar material aprovado

O agente cria `projects/<id>/media.json` com um array `assets`. Exemplo real e completo em `projects/pipeline-demo/media.json`. Campos obrigatórios:

- `id`, `title`, `type` (`image` ou `video`), `mediaKind` (`footage`, `photo` ou `simulation`).
- `sourcePage`, `downloadUrl`, `creator`, `recordedDate` (indicar quando só se conhece a data de publicação), `location`, `context`, `contextType` (`exact-event`, `aftermath` ou `illustration`).
- `license`, `licenseEvidenceUrl`, `licenseEvidence` (trecho curto observado na página), `reviewed: true`, `commercialUse: true`, `reviewedAt`, `reviewedBy`.

```bash
npm run archive:download -- --project meu-video --asset meu-clipe
```

Download limitado a 250 MB por arquivo. O comando salva o original sob `public/media/<id>/`, uma cópia da evidência de licença, o hash SHA-256 e os metadados do ffprobe. URLs não são executadas como código. A validação verifica o hash e a duração disponível antes de aceitar os recortes do vídeo. Se o site bloqueia o cliente HTTP, o agente pode guardar em `reviewSnapshotPath` o trecho capturado por outra ferramenta da página primária, com URL, data e contexto. Nunca inventar uma licença para contornar um bloqueio.

A amostra USGS “2004 Tsunami” foi baixada para teste, mas **rejeitada após inspeção visual**, por conter marca de emissora e créditos de terceiros apesar do rótulo de domínio público. A decisão está em `projects/pipeline-demo/rejected-media.json`; o vídeo rejeitado fica somente no cache, fora do pacote distribuível. A foto “Boat carried inland…” foi aprovada com base na página primária e no autor identificado.

## Montagem

Cada cena tem `kind`:

- `archive`: `assetId` aprovado, `trimStartSec` em segundos alinhados a frames e `fit` (`contain`, padrão que preserva o enquadramento, ou `cover`, que recorta). `OffthreadVideo` renderiza vídeos com áudio original desativado; `Img` renderiza fotos. Não se prolonga um clipe além de sua duração.
- `low-poly`: `simulation: flood` ou `earthquake`, câmera, intensidade visual e `fallbackReason`. Máximo de 10 segundos. Para episódios normais, `archiveSearch` precisa conter `query`, `checkedAt`, `outcome` (`not-found` ou `unsuitable`) e `notes` com referência aos candidatos/evidências consultados. Falha de rede não prova ausência de acervo.
- `graphic`: módulo tectônico do perfil `subduction`. Gráficos são ilustrações, não filmagens. O módulo atual é o explicador de Sumatra e precisa de adaptação editorial para outros eventos.

Os perfis técnicos `flood-30`, `quake-60` e `pipeline-demo` têm `productionProfile: technical-test`, para testar a pipeline sem fingir que houve busca histórica para uma cidade procedural. Novos projetos são episódios e exigem pesquisa antes de usar fallback 3D.

Material de arquivo pode ser de baixa resolução. A saída será 1080p, mas isso não transforma um original antigo em filmagem nativa HD. Não distorcer proporção nem anunciar nitidez inexistente.

## Executar e verificar

```bash
npm ci
npm run sync:gsap
npm run doctor
npm run check
npm run smoke:video
npm run validate -- --project pipeline-demo
npm run render -- --project pipeline-demo
```

Node >=22, npm, FFmpeg/ffprobe, curl e Chromium. WebGL por software (`swangle`) funciona sem GPU. `CHROME_BIN` permite outro executável. O teste `smoke:video` gera um padrão original com som, testa o compositor de clipes e verifica que o resultado não contém áudio. `pipeline-demo` combina fotografia licenciada, Three.js e gráfico em 9 segundos a 1920×1080/30fps. Não é uma nova edição de 30 segundos do episódio de Sumatra.
