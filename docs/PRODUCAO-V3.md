# Produção v3 — roteiro aprovado, movimento e assets

## O que mudou

Permanece obrigatório: 16:9, pelo menos 1920×1080, sem nome fixo de canal nem rodapé permanente de fontes/disclaimer. Os créditos e a distinção entre registro real e ilustração ficam nos arquivos de proveniência e na descrição do vídeo.

Toda nova produção de um episódio começa pelo roteiro. O agente escreve `script.json` a partir de `prompt.md`, apresenta os blocos e as configurações de câmera, B-roll, lettering e imagens geradas, e aguarda aprovação explícita. Só então pesquisa/baixa assets, gera imagens, monta o storyboard e renderiza. Autorização genérica para atualizar o ambiente não aprova o roteiro de um episódio. Os projetos `technical-test` são fixtures de engenharia; não são episódios aprovados.

## Roteiro e aprovação

```bash
npm run script:draft -- --project meu-video
npm run script:view -- --project meu-video
npm run script:status -- --project meu-video
```

`script:draft` cria **a estrutura**, sem chamar uma API paga de texto. O agente deve escrever o roteiro de verdade: título, resumo, blocos com duração, `screenText`, `visual`, `narration` (vazio para vídeo sem voz) e fatos/fontes a verificar. A skill local `.agents/skills/video-script/SKILL.md` ensina esse fluxo ao Codex. O roteiro de Sumatra foi preparado como exemplo completo, **sem aprovação**. Nenhum novo episódio desse projeto é liberado por essa atualização.

Depois de receber a mensagem explícita do usuário, o agente registra essa mensagem exata em um arquivo de trabalho e executa:

```bash
npm run script:approve -- --project meu-video --message-file caminho/mensagem-do-usuario.txt
```

O agente nunca pode aprovar o próprio roteiro ou inventar a mensagem. A aprovação inclui SHA-256 de `prompt.md`, `video.json`, `script.json` e das configurações efetivas de produção. Alterar qualquer um invalida a aprovação. `render`, `still`, `preview`, `validate`, buscas/downloads, adoção de assets e as chamadas MCP de produção verificam esse estado antes de prosseguir. Os arquivos locais permanecem editáveis pelo proprietário; este é um controle de fluxo auditável, não um mecanismo de autenticação independente do sistema operacional.

## Configurar antes da produção

`config/production-settings.json` define os padrões. `script:draft` copia os padrões para `projects/<id>/production-settings.json`, que é apresentado junto com o roteiro.

- `camera`: enabled, preset, escala inicial/final, pan inicial/final em porcentagem e rotação em graus. Aplicado aos gráficos e câmeras 3D. Nas cenas low poly, `cameraStart`, `cameraEnd` e `lookAt` continuam definindo a trajetória; `cameraMode: orbit` permite um arco intermediário com `orbitDegrees`.
- `broll`: movimento editorial de fotos estáticas, com os mesmos parâmetros. Não inventa quadros novos nem transforma foto histórica em filmagem do evento. Clipes reais preservam seu movimento original. `scene.motion` pode substituir a configuração de uma tomada.
- `lettering`: enabled, preset de entrada, cor e tamanho. Cada cena pode ter `lettering: [{startSec, durationSec, text, x, y, fontSize}]`. Tempos são locais à cena; x/y são porcentagens. Não são legendas automáticas. O texto entra/sai apenas no trecho definido.

## Quatro curvas exatas fornecidas pelo usuário

`camera-presets.js` é a fonte única para Remotion e pode ser consultada por CSS/GSAP:

| Preset | Bézier | Uso padrão |
|---|---|---|
| impact | 0.16, 1, 0.3, 1 | Whip zoom/revelação |
| cinematic | 0.65, 0, 0.35, 1 | Câmera e B-roll suaves |
| elastic | 0.34, 1.56, 0.64, 1 | Lettering e elementos gráficos |
| snappy | 0.85, 0, 0.15, 1 | Whip pan/transição rápida |

As animações são calculadas pelo frame, sem ticker CSS/GSAP ou câmera baseada no relógio. O overshoot de elastic é preservado para gráficos; mapas com placa fixa usam impact/cinematic/snappy para evitar extrapolação do canvas.

## Remotion Maps + MapLibre

A skill oficial `remotion-maps` foi instalada de `remotion-dev/skills` em `.agents/skills/remotion-maps/`; `INSTALLATION.json` registra o commit. Foram lidos SKILL.md, a técnica MapLibre e a referência de estabilidade. Não é preciso chave de Mapbox/MapTiler.

`kind: map` usa MapLibre GL JS, Turf e o Natural Earth local (domínio público). A tomada tem:

```json
{"kind":"map","cameraPreset":"cinematic","map":{"route":[[95.98,3.295],[80,7]],"start":{"center":[91,5],"zoom":2.8},"end":{"center":[88.5,5.7],"zoom":3.05}}}
```

As coordenadas são longitude/latitude. A implementação atual aceita duas pontas de rota, reveladas geodesicamente pelo Turf, e movimento 2D de pan/zoom. A câmera do MapLibre permanece fixa em uma placa ampliada, e o reenquadramento é aplicado à placa para reduzir shimmer. O worker é servido localmente. Não há `flyTo` assíncrono nem tiles comerciais. Esta técnica não é uma câmera de terreno 3D. Para trajetos extensos, alta aproximação ou 4K, planejar placas/tomadas e validar cobertura/nitidez; a homologação visual desta versão é Full HD.

Se futuramente forem usados tiles OSM ou de outro provedor, seus termos e a atribuição exigida precisam ser respeitados. A opção atual usa somente geografia local de domínio público e não exige rodapé de provedor.

## MCPs configurados no projeto

```bash
npm run mcp:configure
npm run mcp:call -- --provider threenative
npm run mcp:call -- --provider openverse
```

`.mcp.json` e `.codex/config.toml` apontam para os servidores locais. Em outra pasta/máquina, `mcp:configure` atualiza os caminhos absolutos. Reiniciar/recarregar o cliente de projeto é necessário para registrar as ferramentas em sua interface; o chat atual também pode utilizá-las pelo cliente SDK/CLI acima. Instalar arquivos de configuração não adiciona automaticamente ferramentas ao catálogo de uma conversa em execução.

Para chamar uma ferramenta, passar JSON por `--args-file` (incluindo `projectId`) e, opcionalmente, salvar evidência com `--save`:

```bash
npm run mcp:call -- --provider threenative --tool polyhaven_search_assets --args-file consulta.json --save resultado.json
```

### ThreeNative Asset MCP — conectado e consultado

Pacote real `threenative-asset-mcp`, versão fixada em package-lock. A ponte expõe as ferramentas gratuitas de Poly Haven, ambientCG e Smithsonian, além da descoberta e download livre com aceitação explícita da licença. Não expõe compras/Fab, áudio ou geração de criaturas. A consulta de modelos CC0 pelo Poly Haven respondeu nesta máquina. Licença e adequação ainda são verificadas por asset; “gratuito” não basta.

GLB, texturas e HDR aprovados podem ser adotados em `media.json` com `assets:adopt`, com fonte, revisão, evidência e hash. Campos de cena: `modelAssetId`, `textureAssetId`, `environmentAssetId`, `modelScale` e `modelPosition`. O loader aceita GLB v2 com dependências incorporadas; ambientes Radiance HDR, texturas JPG/PNG. Não há conversão automática de FBX/BLEND ou descompactação/adaptação irrestrita de pacotes externos. Cenas com modelos externos também respeitam o máximo de 10 segundos. A adoção precisa registrar autoria, licença e proveniência como nos acervos históricos.

### Openverse MCP — servidor local pronto, acesso externo pendente

Servidor local implementado com o SDK MCP e a API primária do Openverse, sem gateway comercial adicional. Oferece `search_images` e `get_image`, restringindo a busca inicial a CC0/PDM. A listagem de ferramentas funciona. A consulta real da API retornou **HTTP 403 / verificação Cloudflare** nesta máquina; não foi tratada como resultado vazio nem como busca bem-sucedida. O servidor precisa de acesso liberado pelo provedor a partir do ambiente. Wikimedia Commons, NASA e Internet Archive permanecem disponíveis como alternativas já existentes; não são apresentados como resultados Openverse.

## Reproduzir e testar

```bash
npm ci
npm run sync:gsap
npm run sync:maplibre
npm run mcp:configure
npm run check
npm run render -- --project motion-lab
```

`motion-lab` é um teste de engenharia de 12s: foto em movimento, mapa/rota, câmera 3D e gráfico, com lettering. Não constitui início de um episódio sem roteiro aprovado. A nova configuração se aplica às próximas produções; vídeos antigos no Drive não são substituídos por essa atualização.


## Bases de mapas para exportação

Episódios sem rota animada podem pré-renderizar as bases cartográficas com `node scripts/prepare-map-plates.mjs <projeto>`. O comando respeita a aprovação do roteiro, desenha cada mapa no MapLibre em 3840×2160 e registra `map.platePath` no storyboard. A composição final calcula a mesma projeção Mercator e anima centro/zoom no Remotion, usando os presets aprovados. Regenerar as bases após alterar pontos, câmera, estilo ou geografia do mapa. Rotas GeoJSON animadas continuam utilizando MapScene.

A composição auxiliar MapPlateExport serve somente para preparar bases locais. A exportação final permanece LastPerspective, em 16:9 e no mínimo 1920×1080. `npm run render -- --project <id> --concurrency 2` permite ajustar paralelismo (1–8); o padrão conservador continua em 1.
