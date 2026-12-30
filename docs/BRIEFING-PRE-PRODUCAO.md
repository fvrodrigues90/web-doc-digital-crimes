# Briefing e configuração de pré-produção

Preencha os campos da segunda coluna antes de apresentar o roteiro. O agente transfere as escolhas para os arquivos do episódio e apresenta os valores efetivos com o roteiro. As pastas podem variar de uma produção para outra.

| Decisão | Preencher ou confirmar |
| --- | --- |
| Identificação | ID do projeto, título, tema, pergunta central, recorte, datas, locais, público e idioma |
| Entrega | Duração estimada, partes e intervalos, versão, pasta de destino no Drive, formatos e responsável pela revisão manual |
| Narração | Com voz ou silencioso. Em `Narration`, indicar ID da pasta e nomes exatos do TXT e MP3. Para duplicatas, indicar os IDs dos arquivos. Informar idioma, pronúncias e pausas intencionais. O padrão de alinhamento usa modelo `small` e idioma automático |
| Imagem | 1920 × 1080 a 30 fps por padrão. O kit admite 24, 30 ou 60 fps e retrato explícito de 1080 × 1920. Indicar idioma dos textos, títulos, legendas quando solicitadas e formato do enquadramento |
| Fontes e cenas | Fontes primárias, direitos, créditos, limites da reconstrução, perspectiva humana, cenas científicas ou panorâmicas contínuas, duração e planos reservados. Informar os IDs de `SceneImages` e `SceneVideos` |
| Direção visual | Vídeo, animação ou foto conforme a evidência. Definir câmera e B-roll (preset, escala, pan e rotação), lettering, moldura, paleta, mapas e pontos de referência. Indicar as palavras que motivam traços e efeitos. Revisar cortes de pelo menos 3 s |
| Acervos e serviços | Selecionar Commons, NASA, Coverr e outros acervos relevantes. Imagens geradas usam ImageGen. Para modelos Sketchfab, usar o Blender MCP com Sketchfab habilitado e conta autenticada. Registrar autor, URL, licença e limitações por item |
| Som e efeitos | Indicar silêncio, ambientes, impactos, foley, transições e overlays. Informar os ganhos, fades e o limite de intensidade. Para novos projetos, os ganhos iniciais são ambiente 0,06 e efeito pontual 0,10. Overlays Mixkit dependem da licença por item |
| Música | Selecionar uma faixa que cubra a parte inteira. Registrar pasta Soundtrack, nome e ID do MP3, autor, autorização e crédito. Começar em −22 dB fixos. |
| Revisão e entrega | Registrar aprovação do roteiro e da narração. Conferir timestamps, direitos, legibilidade, clareza, fluidez, repetição e relação entre ação e som. Entregar o MP4 candidato, créditos, relatório de áudio e versão ao revisor |

## Configurar o episódio

1. Use o esqueleto `projects/novo-tema` fornecido no kit ou crie um projeto com `npm run new:project -- --id meu-tema --duration 60 --simulation documentary`. A duração em modo narrado será medida pelo MP3. Preencha o `prompt.md` do projeto e confira em `video.json` os campos `title`, `language`, `durationMode`, `width`, `height`, `fps`, `textOverlay` e `audio`.
2. Em `production-settings.json`, preencha `narrationSync.folderId`, `textFileName`, `audioFileName`, `sceneLibrary.imagesFolderId`, `sceneLibrary.videosFolderId` e, se houver música, `soundtrack.folderId`. Confira os blocos de câmera, B-roll, lettering, tipografia, atmosfera, SFX, efeitos de tela, overlays, mapas, qualidade e diretores. O comando `npm run script:view -- --project meu-tema` apresenta o roteiro e as configurações. Registre a pasta de exportação no briefing.
3. Para usar Coverr, defina a credencial localmente. No PowerShell 7, execute `$env:COVERR_API_KEY = Read-Host -MaskInput 'Chave Coverr'` no terminal que iniciará as ferramentas. Outra opção é guardar a chave no arquivo privado `last-perspective-private/COVERR_API_KEY`, ao lado da pasta do kit. O briefing registra apenas **configurada** ou **pendente** e o plano da conta. A integração envia a chave pelo cabeçalho HTTP. No diretório do kit, execute `npm run mcp:configure`. [Autenticação oficial da Coverr](https://api.coverr.co/docs/auth)
4. Para usar o Sketchfab, conecte o Blender com o add-on MCP ativo. Verifique a biblioteca com `get_addon_status`. A autenticação pode ser conferida na sessão do Blender por uma consulta de conta à API oficial. Use `search_assets` para pesquisa. O ModelAssetManager consulta a API oficial e aceita modelos com download disponível, CC0 ou CC BY. Para importar, use a sessão autenticada do Blender ou defina SKETCHFAB_OAUTH_ACCESS_TOKEN no ambiente. Registre o UID, o hash e a autoria. O guia MODELOS-E-CAMERA.md detalha os comandos.

## Preparar a faixa de fundo

No Drive conectado, liste os arquivos da pasta indicada, escolha um MP3 e leia seus metadados. Salve os campos oficiais `id`, `name`, `parents`, `trashed` e `md5Checksum` em `drive-file.json`. Obtenha o MP3 correspondente pelo conector. Em `direitos.json`, registre `creator`, `reviewedBy`, `commercialUse` e `statement` com a base da autorização de sincronização e uso no vídeo. Acrescente `sourceUrl` quando houver comprovante externo. Execute antes da aprovação do episódio.

```sh
npm run soundtrack:import -- --project meu-tema --file musica.mp3 --drive-metadata drive-file.json --rights direitos.json
```

O importador confere pasta, checksum, codec e duração, registra a origem em `media.json` e seleciona a música em `video.json → audio.musicPath`. Para deixar sem música, use `musicPath: null`. Com `continuousScore` ativo, escolha uma faixa que cubra toda a locução. O diretor avisa quantos quadros faltam quando ela é curta.

## Mixagem e revisão

Novos documentários usam ganho fixo de −22 dB na música (linear 0,07943282), 0,06 no ambiente e 0,10 nos efeitos pontuais. A voz usa ganho 1. A música mantém o nível do início ao fim da locução, sem automação, fades ou repetição. Confira a fala mais baixa antes de fixar o nível da série. Ao mudar a mixagem, atualize o plano sonoro e revise os timestamps. Consulte a [revisão do kit](REVISAO-2026-12-12.md).

Na exportação de um episódio com música e voz, o kit compara o áudio decodificado do MP4 com a narração original em janelas de meio segundo. O relatório ao lado do MP4 registra o menor destaque da voz, desvios de ganho, pico verdadeiro e timecodes. O alvo inicial é voz pelo menos 12 dB acima do restante da mixagem nas janelas faladas e pico final de até −1 dBTP. O revisor escuta especialmente a fala mais baixa, as entradas de música e os finais de frase. Ajuste a faixa ou o ganho se a música dificultar a compreensão.

## Revisar planos próximos e efeitos

Use o Python do kit com NumPy e FFmpeg disponíveis. A checagem amostra três quadros do MP4 em cada cena, compara entradas a até 30 segundos de distância e registra as sinalizações com timecode. Preencha o campo `layout` quando a mesma composição puder aparecer em mais de um plano.

```powershell
. ./scripts/production-env.ps1
& $env:NARRATION_PYTHON scripts/review-shot-proximity.py out/meu-tema.mp4 projects/meu-tema/timestamps.json --output out/meu-tema-similaridade.json
```

No Linux, use o executável do ambiente Python configurado no kit para rodar o mesmo script.

Na revisão visual do MP4, confira os pares sinalizados, o contraste e as legendas a 480 px. Use azul-marinho para o globo. Em gráficos e planos 3D, ligue cada seta, desenho e legenda à palavra medida. Na perspectiva humana, verifique em reprodução o enquadramento em tela cheia, o som do ambiente e os efeitos junto aos gestos visíveis. Confira a presença da trilha em suas entradas e nas pausas, além da margem da voz no relatório.

## Abertura 3D em novos temas

Nos primeiros 60 segundos, priorize ação já em curso no ambiente descrito pela narração. Ajuste a duração ao áudio. Alterne acompanhamento, detalhe físico, escala, reação e consequência quando fizerem sentido. Reserve os efeitos para os acontecimentos visíveis. Confira o primeiro quadro, sombras, contato com o ambiente, enquadramento final e continuidade entre planos. Respeite trechos manuais e exceções editoriais com opening3D.mode definido como manual.

Para um modelo importado, planeje a primeira cena como animation. No render de cena use kind low-poly e defina action3D com heroId, assetId e follow. Em modelInstances use o mesmo id e assetId e inclua motionKeys. Cada chave tem frame local, position XYZ absoluta e rotation XYZ opcional em radianos. Use ease linear para manter velocidade ou smooth para partida e parada. Comece no quadro zero. Com follow ativo a câmera e o alvo acompanham o deslocamento, somado ao movimento de modelCameraPath. Modelos auxiliares podem ter trajetórias independentes. Exemplo de configuração parcial de um plano com duração de 4 segundos a 30 fps, substituindo o identificador pelo modelo aprovado.

```json
{
  "kind": "low-poly",
  "action3D": {"heroId":"flight","assetId":"airplane","follow":true},
  "modelInstances": [{
    "id":"flight","assetId":"airplane","position":[0,2,0],
    "motionKeys":[
      {"frame":0,"position":[0,2,0],"rotation":[0,0,0]},
      {"frame":119,"position":[9,5,0],"rotation":[0,0,0.2]}
    ]
  }],
  "cameraStart":[0,3,10],"cameraEnd":[2,4,8],"lookAt":[0,2,0]
}
```
