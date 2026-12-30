# Produção v7 — direção cinematográfica e biblioteca de cenas

Novos projetos usam a v7. Projetos existentes mantêm suas configurações e aprovações; os vídeos entregues não foram refeitos nesta atualização. A v7 adiciona arquivos e validações executáveis, não uma API independente de geração de roteiros.

## Ordem de trabalho

1. Escrever e aprovar roteiro, narração e configurações iniciais.
2. Importar o TXT/MP3 da pasta Narration, preservar idioma/velocidade e medir os tempos da fala.
3. **Antes dos timestamps**, preparar uma lista de cenas com CinematicDirector.
4. Consultar SceneVideos/SceneImages, resolver candidatos e versões; o usuário pode criar e enviar parte das cenas nessa etapa.
5. Pesquisar o que faltar, preparar cenas, verificar qualidade/contexto/licença e enviar as versões prontas ao Drive. Reutilizar assets/arquivos existentes antes de gerar outros.
6. Vincular os arquivos locais verificados aos IDs observados no Drive. Só depois criar timestamps.json, agora com cenas enumeradas e referências de vídeo/imagem.
7. Planejar som, textos, elementos e transições no master; revisar sincronização e descrições; renderizar e verificar o MP4.

A revisão técnica continua sendo do agente. Uma aprovação de manutenção do ambiente não aprova um novo roteiro. O modo technical-test identifica testes, sem substituir aprovação editorial de um episódio.

## Pastas e contribuição do usuário

- SceneVideos: https://drive.google.com/drive/folders/LOCAL_DRIVE_ID_19
- SceneImages: https://drive.google.com/drive/folders/LOCAL_DRIVE_ID_19

A planilha legível scene-plan.md informa os nomes. Exemplo: `meu-video__V001__v001.mp4` e `meu-video__I001__v001.png`. V e I têm numeração própria; SC001 identifica o plano na sequência. O prefixo evita misturar vídeos de projetos diferentes. Os exemplos cinematic-director-lab nas pastas são testes genéricos.

Você pode reservar uma cena para produzi-la, enviar à pasta correspondente e informar sua origem. O agente registra productionOwner=user e aguarda seu upload, sem gerar uma concorrente. A reserva pode ser feita pelo comando `node scripts/scenes.mjs --mode reserve --project meu-video --slot V001 --owner user` ou por uma mensagem sua identificando os slots. O agente consulta a pasta antes de criar outra. Versões novas usam v002, v003 etc.; a escolha entre versões é explícita. Um candidato encontrado precisa ser assistido e ter contexto/direitos conferidos antes de entrar no filme. Conteúdo próprio pode ser identificado como User-Provided com declaração de uso comercial; estar no Drive não transforma material de terceiros em domínio público.

```bash
npm run scenes:plan -- --project meu-video
npm run scenes:request -- --project meu-video --slot V001
```

O primeiro comando usa limites medidos do áudio para definir duração/brief, sem construir ainda o master visual. A abertura recebe perspectiva humana; a fala em segunda pessoa favorece POV. Planos longos são subdivididos em limites reais de palavras. Pausas longas ou beats silenciosos exigem um plano explícito de silêncio medido; o diretor não inventa tempos nem estica clipes.

## Consulta real ao Drive

O conector Google Drive pertence ao agente desta conversa. Os CLIs não contêm OAuth, cookies ou uma API local fictícia de Drive. Use list_folder para pastas pequenas ou search paginado com filtro de pasta para listagens maiores. Registre todas as páginas e os campos observados:

```json
{
  "complete": true,
  "checkedAt": "DATA_REAL_DA_CONSULTA_ISO",
  "folders": {
    "video": {"id": "ID_OBSERVADO"},
    "image": {"id": "ID_OBSERVADO"}
  },
  "files": [
    {"id":"ID_OBSERVADO","name":"meu-video__V001__v001.mp4","mimeType":"video/mp4","folderId":"ID_OBSERVADO","url":"URL_OBSERVADA_NO_CONECTOR"}
  ]
}
```

```bash
npm run scenes:catalog -- --project meu-video --catalog-file /arquivo/listagem-observada.json
npm run scenes:request -- --project meu-video --slot V001
```

Listagens parciais ou antigas não autorizam geração/upload. O prazo padrão é 15 minutos. A existência de candidatos bloqueia a criação de duplicatas; uma rejeição precisa explicar qualidade/contexto/licença por candidato e estar vinculada ao brief atual. Para revisar um slot sem sobrescrever arquivos:

```bash
node scripts/scenes.mjs --mode revise --project meu-video --slot V001 --reason "Motivo concreto da nova versão desta cena."
```

Depois de upload ou escolha de arquivo existente, leia seus metadados de volta, atualize o catálogo e vincule:

```bash
npm run scenes:bind -- --project meu-video --slot V001 --drive-id ID_OBSERVADO --asset-id asset-local-revisado
npm run scenes:status -- --project meu-video --ready
```

Vincular não aprova automaticamente a qualidade; status --ready verifica todas as cenas, direitos, bytes, duração e perspectiva. Mudanças na seleção invalidam os timestamps/revisão correspondentes. Atualizar a listagem com arquivos não usados não altera o master já aprovado.

## Qualidade de imagem

O problema do trecho anterior era fonte de **640×480 ampliada e recortada** para preencher 1920×1080. Exportar um MP4 em Full HD não recupera detalhes ausentes. Na v7, a resolução nativa, o crop e o zoom de B-roll entram no cálculo. Full-frame exige altura nativa mínima de 1080 e ampliação máxima de 1,2×. A resolução original de uma derivação deve permanecer em nativeProbe; esse campo nunca aumenta a resolução física disponível.

```bash
npm run scenes:quality -- --file /cena.mp4 --output-dir /pasta/revisao
```

O comando salva amostras reais e fingerprints. **Inspecione essas imagens.** Resolução/fingerprints não medem, sozinhos, foco, compressão, conteúdo ou realismo. Copie probe/contentFingerprint para o asset e registre qualityReview com visualChecked, notas concretas, perspective e sourceSha256. A revisão perde validade se os bytes mudarem.

Material de baixa resolução deve ser substituído. Um inset pequeno pode ser escolhido quando seu tamanho real evita ampliação e a composição acrescenta contexto; a imagem não deve ser promovida falsamente a HD. Nenhuma autorização automática de upscale é criada.

## CinematicDirector e repetição

Alternar conforme a narrativa: humano/POV na abertura e nos trechos experienciais; panorâmica para situar o espaço; ciência para explicar mecanismos. A alternância não é aleatória. POV em 3D usa escala humana, olho entre 1,2 e 2,2 m, alvo coerente e campo de visão apropriado. Um modelo em pedestal com câmera aérea não é POV.

O mesmo asset ou frames perceptualmente semelhantes dispara a revisão de repetição. Crop, legenda e renomeação não bastam. evolution precisa apontar uma adição renderizada: novo objeto em cena 3D ou um gráfico visível, com tamanho/duração suficientes. Na versão atual, a regra automática é conservadora; o agente também compara visualmente as amostras para detectar cenas parecidas que escapem ao fingerprint.

Os arquivos preparados são vídeos/imagens finais de cada plano. A câmera de um plano 3D já renderizado fica no clipe, evitando outro zoom digital desnecessário no master.

## Repositórios e composição 3D

Há seis GLBs reutilizáveis, texturas incorporadas e evidência de licença em public/assets3d/kenney-city. Fonte oficial: https://github.com/KenneyNL/Starter-Kit-City-Builder . O README declara os assets CC0; o código Godot tem licença MIT e não foi importado. Os GLBs são compatíveis com Three.js/GLTFLoader. O commit e os hashes originais/derivados estão no manifest.json. A textura externa foi incorporada sem mudar a geometria.

```bash
npm run assets3d:cache
npm run assets3d:cache -- --project meu-video --use kenney-building-small-a,kenney-road-straight
npm run scenes:render -- --project meu-video --slot V001 --recipe /arquivo/cena.recipe.json
```

ModelScene3D compõe várias instâncias e compartilha os modelos carregados em cache. scenes:render pode preparar um plano antes dos timestamps após aprovação/consulta Drive. Uma cena local idêntica por brief, receita e hash pode ser reutilizada; uma revisão diferente recebe outro nome, sem sobrescrever a anterior.

O ThreeNative Asset MCP foi consultado com sucesso para modelos Poly Haven/CC0. Kenney, Poly Haven, ambientCG e Smithsonian permanecem disponíveis por ferramentas permitidas, com revisão por item. Não presumir que todo repositório ou exemplo Three.js tem a mesma licença. Não adotar GLB com dependências externas faltantes.

## SoundDirector

Camadas executadas pelo renderer: narration, ambience, impact e music. A voz aprovada entra uma vez, integralmente e sem ducking. Música entra apenas com caminho/configuração e metadados de licença. Ambientes usam arquivos locais revisados e, quando o contexto é comum, formam uma cama contínua com crossfade entre loops e através de cortes. A redução de volume é dirigida pelos intervalos de fala, com ataque/release e automação por quadro.

audioIntent nas cenas pode declarar environment e continuityGroup. SoundDirector procura somente assets locais licenciados com tags apropriadas e agrupa cortes relacionados. Se não houver arquivo compatível, interrompe a escolha em vez de inserir um som aleatório. Impactos devem referenciar um evento visual real; sons pesados de explosão, booms dramáticos e gritos são rejeitados por metadados/tags e pela revisão editorial.

```bash
npm run sound:plan -- --project meu-video
```

Uma cama explicitamente escolhida também pode ser usada com --ambience-asset e uma justificativa concreta em --reason. soundPlan fica no arquivo principal e na tabela de revisão. Alterar a mixagem invalida a revisão dos timestamps. O teste cinematic-director-lab tem vento original atravessando cortes e um tick associado à seta visível; não tem narração nem música. Os testes unitários verificam ducking com intervalos sintéticos, sem alegar validação acústica de uma nova narração.

## Imagens e vídeos

Consulte a biblioteca de cenas e o acervo de vídeos. Use ImageGen para as imagens autorizadas e registre a proveniência.
