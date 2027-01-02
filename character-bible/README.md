# Character Performance Manager

O [índice JSON](character.json) associa os códigos E01–E12 e M01–M12 aos arquivos de cada expressão e movimento. Resolva os caminhos a partir desta pasta. O identificador textual permanece igual ao usado pelo [gerenciador](../src/digital/CharacterPerformanceManager.mjs).

- Consulte o JSON de cada item para saber quando usar a atuação, sua duração e as combinações sugeridas.
- Use SVG ou PNG transparente de 1280 × 1440 para composição. Os clipes WebM a 30 fps têm fundo claro para revisão.
- Importe [host.glb](identity/host.glb) no Blender para uma apresentação frontal ou levemente oblíqua. O desenho em oito camadas articuladas tem uma animação de apresentação. Para outros ângulos, consulte as vistas individuais na pasta identity. Evite órbitas completas em torno das camadas planas.
- Consulte as pranchas de [expressões](../design/acting/Expressoes.pdf), [movimentos](../design/acting/Movimentos.pdf), [mãos V2](../design/hands/Biblia-Maos.pdf), [posturas em pé](../design/standing/Biblia-Em-Pe.pdf) e a [galeria](../design/acting/Galeria.html).
- Para smartphones, use sempre `posePhoneHand(rig, phoneRoot, 'show'|'read'|'call')` (`src/digital/hand-rig.mjs`) garantindo orientação vertical (retrato). Para personagens em pé, use `sampleStandingPose` / `applyStandingPose` (`src/digital/standing.mjs`, `ST01–ST12`) evitando braços rígidos à frente do tronco.

## Planejar uma cena

Na raiz do kit, execute `npm run character:plan` para processar o [exemplo bilíngue de 18 segundos](../design/acting/example.json). Para outro roteiro, use `npm run character:plan -- caminho/roteiro.json out/performance.json`. Em projetos do kit, use `node scripts/script-workflow.mjs --project meu-caso --mode acting`. O plano é separado do roteiro aprovado.

Cada entrada de beats usa startSec e durationSec em segundos absolutos de início e duração, sem sobreposições. O gerenciador procura palavras e frases em narration ou, na ausência de fala, em visual. Confira cues[].review para termos ambíguos, trechos sem correspondência e sincronização aproximada. O campo camera sugere o enquadramento. A edição decide o corte.

Exemplo de direção manual para um trecho de três segundos

```json
{
  "beats": [{
    "startSec": 0, "durationSec": 3,
    "narration": "Ele comparou os dois recibos.",
    "acting": {"motion": "compare", "emotion": "doubt", "intensity": 0.7, "start": 4, "look": {"x": -6, "y": 2}}
  }]
}
```

A direção explícita em acting tem prioridade. Use start e hold em quadros locais, intensidade de 0 a 1 e showHost false no trecho para ocultar o personagem. Os intervalos incluem o primeiro quadro e excluem o último. Cortes contíguos preservam a expressão anterior. A respiração e as piscadas seguem o tempo global.

Use dialogue true só quando o personagem fala. Forneça visemes com from, to e shape (closed, round, wide ou rest) em quadros locais. Como alternativa, words com text, start e end em segundos locais produz uma aproximação. O gerenciador não analisa o áudio. A boca fica em repouso sem marcações de fala.

## Renderização

```js
import {CharacterPerformanceManager} from './src/digital/CharacterPerformanceManager.mjs'
const manager = new CharacterPerformanceManager(script.beats)
const fragment = manager.svg(30)
const pose = manager.sample(30)
```

Passe beats ao renderizador 2D ou defina PERFORMANCE_SCRIPT com o caminho do roteiro ou do plano antes de executar scripts/office.mjs. O escritório 3D aproveita o rosto, a fala, a visibilidade e a respiração. Os braços continuam com a coreografia do teclado. O GLB é uma exportação independente.

Para reconstruir a biblioteca após editar as poses ou as [regras de seleção](../src/digital/context.mjs), rode `npm run character:export` com as dependências do projeto, Chrome (ou CHROME_BIN) e FFmpeg disponíveis. Execute `node --test tests/character-manager.test.mjs` para verificar o resultado.

## Elenco em 2D e 3D

O apresentador de chapéu vermelho usa o papel padrão `host`. Para um personagem anônimo, defina `"role": "hooded"` no trecho de beats. A escolha é editorial. Ela preserva o corpo, o movimento e a escala do apresentador, troca o figurino por um capuz escuro e oculta o rosto. O escritório aplica o figurino pelo mesmo campo em sample. As expressões não passam de um papel para outro.

Para grupos em 2D, use `manager.svg(frame, 0)`, `manager.svg(frame, 1)` e assim por diante, cada um em sua posição. Os índices deslocam as piscadas e a respiração sem deslocar a fala ou a marcação de tempo. Reserve o capuz para dramatizações e mantenha o apresentador identificável como narrador da investigação.

## Variação de cenas

Em cada trecho de beats, informe direction para dirigir a câmera, a ação e a tela. O comando npm run character:plan gera shotReview com os índices dos trechos que repetem camera, layout ou composition no episódio, mesmo quando os planos não são consecutivos. Revise esses avisos pelo contexto da fala. A verificação compara as marcações fornecidas no roteiro e não analisa pixels.

```json
{
  "beats": [
    {"startSec":0,"durationSec":3,"role":"host","acting":{"motion":"scan","emotion":"focus"},"direction":{"camera":"records","action":"read","room":"lab","insert":true,"layout":"ledger","title":"DIGITAL TRACES","items":["Request","Message","Receipt"]}},
    {"startSec":3,"durationSec":2,"role":"host","acting":{"motion":"type","emotion":"resolve"},"direction":{"camera":"overhead","action":"enter","room":"lab"}},
    {"startSec":5,"durationSec":3,"role":"hooded","acting":{"motion":"type","emotion":"focus"},"direction":{"camera":"pipes","action":"hesitate"}}
  ]
}
```

O apresentador pode trabalhar no escritório (office) ou na sala de arquivos (lab). O personagem encapuzado trabalha no porão (basement). Os dois usam a mesma anatomia e controles de sobrancelhas e boca.

Para as cenas 3D, consulte shot-design.mjs para as posições de câmera. As ações incluem type, read, hesitate, chin, recoil e enter. Sincronize o som de Enter a 71% do intervalo entre o primeiro e o último quadro. Reserve digitação contínua para type. Use insert apenas no plano exclusivo do monitor, evitando interseção do ator com a câmera. Os layouts são document, graph, hub, ledger, timeline, chart, envelope, queue, shield e focus. Use títulos e dados do roteiro. Para uma cena 2D, use composition como identificador da composição visual. Os nomes de composição não desenham a arte automaticamente.
