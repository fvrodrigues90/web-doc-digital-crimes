# Briefing do próximo documentário Last Perspective

| Campo | Definição |
|---|---|
| Tema e pergunta central | Pendente |
| Recorte, locais e período | Pendente |
| Público e idioma | Inglês como ponto de partida. Confirmar no roteiro. |
| Duração e divisão em partes | Estimativa de trabalho no `video.json`. Medir a duração e os cortes a partir da narração aprovada. |
| Voz | Selecionar o TXT e o MP3 correspondentes na pasta `Narration` e registrar os nomes exatos. |
| Fontes primárias e direitos | Registrar URL, autor, licença e finalidade de cada item. Identificar reconstruções e diagramas. |
| Abertura e planos prioritários | Definir o gancho, a ação visível e os momentos em que a narração pede mudança de perspectiva. |
| Mapas de história militar | Registrar a pergunta de cada mapa, escala, data, pontos e infraestrutura ligados à fala, presença de unidades, controle territorial e eventuais limites aproximados. Usar o atlas editorial e o catálogo permanente do kit. |
| Ambiências, foley e trilha | Buscar cada efeito na pasta `SoundEffects` pelo contexto do roteiro. Criar um som quando a busca não encontrar um efeito relacionado. Selecionar a trilha em `Soundtrack`. |
| Revisão e entrega | Registrar a aprovação do roteiro e da voz, a revisão independente e o destino da exportação. |

## Padrão editorial

Aplicar a [revisão de dezembro](../../docs/REVISAO-2026-12-12.md). Descrever a ação humana em `visibleAction` quando a cena usar `human-pov`. Preparar em cada cena uma sequência de palavra, ação visível, evolução gráfica e som, com início e fim em quadros. Conferir a fonte de cada marcador, a posição no quadro e a superfície. Usar −22 dB constantes na trilha selecionada e conferir o trecho audível de cada efeito.

- Full HD horizontal, 1920 × 1080 a 30 fps. Usar retrato quando o briefing pedir esse formato.
- Abertura com um gancho ligado à fala. Reservar os planos humanos em tela cheia e escala real para ações visíveis e marcantes. Motivar câmera, ambiência e efeitos pela ação.
- Nos planos documentais, usar gráficos, mapas ou renderização 3D conforme a explicação. Vincular a animação dos desenhos, setas, contadores e legendas às palavras medidas. Usar fundo azul-marinho para o globo e distinguir regiões por cor e forma. Nos mapas, terminar a câmera antes de iniciar o traço e manter o enquadramento fixo até o corte.
- Para planos de história militar, selecionar as camadas úteis definidas no [guia do atlas editorial](../../docs/ATLAS-CAMADAS-DOCUMENTAIS.md). Vincular cada marca histórica a uma fonte, período, precisão e trecho ouvido. Reutilizar os ícones vetoriais e miniaturas 3D revisadas.
- Dar aos planos densos cinco segundos de leitura legível quando a fala permitir, incluindo globos e mapas. Reduzir a quantidade de informação quando a narração exigir um trecho menor. Manter fotos de acervo em janelas fixas e usar um único movimento por still em tela cheia.
- Planejar efeitos pontuais junto ao gesto ou à mudança visível. Conferir em reprodução a entrada da trilha, o foley e a inteligibilidade da voz.
- Revisar cortes de pelo menos três segundos e composições parecidas em planos com entradas próximas. Conferir o MP4, os timestamps e o relatório de áudio antes da entrega.

## Fluxo de produção

1. Completar este briefing e apresentar o roteiro e a configuração efetiva para aprovação.
2. Vincular a narração aprovada e medir as palavras e pausas. Conferir os acervos `SceneImages` e `SceneVideos` antes de preparar os planos numerados.
3. Compilar os timestamps de imagem e som, renderizar e executar a checagem de cenas próximas no MP4. Submeter o candidato à revisão independente.

O tema, as fontes e as aprovações são registrados neste projeto à medida que forem definidos. [Guia do kit](../../docs/BRIEFING-PRE-PRODUCAO.md)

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
