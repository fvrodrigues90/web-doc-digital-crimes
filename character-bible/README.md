# Character Performance Manager

O [índice JSON](character.json) associa os códigos E01–E12 e M01–M12 aos arquivos de cada expressão e movimento. Resolva os caminhos a partir desta pasta. O identificador textual permanece igual ao usado pelo [gerenciador](../src/digital/CharacterPerformanceManager.mjs).

- Consulte o JSON de cada item para saber quando usar a atuação, sua duração e as combinações sugeridas.
- Use SVG ou PNG transparente de 1280 × 1440 para composição. Os clipes WebM a 30 fps têm fundo claro para revisão.
- Importe [host.glb](identity/host.glb) no Blender para uma apresentação frontal ou levemente oblíqua. O desenho em oito camadas articuladas tem uma animação de apresentação. Para outros ângulos, consulte as vistas individuais na pasta identity. Evite órbitas completas em torno das camadas planas.
- Consulte as pranchas de [expressões](../design/acting/Expressoes.pdf), [movimentos](../design/acting/Movimentos.pdf) e a [galeria](../design/acting/Galeria.html).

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
