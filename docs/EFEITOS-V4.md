# Efeitos v4 — SFX locais + Mixkit Overlays

## Recursos disponíveis

- **Efeitos sonoros**. Use sons originais ou licenciados e documente a origem por arquivo.
- **Mixkit Video Overlays**: descoberta de overlays, inspeção da oferta/licença do item, adoção de downloads elegíveis e composição no vídeo com opacidade, recorte, fades e mistura `normal`, `screen`, `multiply`, `overlay`, `lighten` e `soft-light`. O áudio da mídia de overlay é sempre silenciado.

A descoberta de overlays usa o catálogo Mixkit e a licença da página do item.

## Primeiro, configurar e aprovar o roteiro

Em `production-settings.json`, os efeitos são inicialmente **desligados**, preservando produções expressamente sem áudio. Configure antes de aprovar o roteiro:

```json
{
  "soundEffects": {"enabled":true,"provider":"original","masterVolume":0.65,"fadeInSec":0.05,"fadeOutSec":0.15},
  "overlays": {"enabled":true,"provider":"mixkit","opacity":0.2,"blendMode":"screen","fadeInSec":0.2,"fadeOutSec":0.2}
}
```

Esses campos se somam às configurações de câmera, B-roll, lettering e imagens. O hash de aprovação abrange todas as configurações. Ativar SFX não ativa narração/música. O agente apresenta essa escolha junto com o roteiro; não acrescenta sons a um vídeo pedido como silencioso. Manutenção e testes sintéticos de engenharia continuam permitidos sem aprovar um episódio.

## Descobrir e revisar

Para efeitos sonoros, consulte primeiro a pasta [SoundEffects](https://drive.google.com/drive/folders/LOCAL_DRIVE_ID_4). O catálogo local guarda IDs, nomes, rótulos em português e inglês e o MD5 observado de cada arquivo.

```bash
npm run sfx:buscar -- "ondas do mar"
```

Consulte a listagem atual do Drive, inclusive subpastas e todas as páginas, antes de decidir gerar um efeito. Um resultado vazio no índice local pede revisão da pasta e dos nomes relacionados. Registre a cena, o som procurado, os candidatos ouvidos e o motivo da escolha ou da geração. Baixe só o item escolhido pelo conector, confira o MD5 e registre a origem e a licença na adoção local. Para itens aprovados desta pasta, use o provedor `google-drive`, o link individual em `sourcePage` e as tags da cena. O SoundDirector prefere o item do Drive entre ambiências igualmente compatíveis. Acrescente o efeito adotado aos timestamps aprovados quando a ação o pedir.

```bash
npm run effects:discover -- --project meu-video --provider mixkit --query "light leaks"
npm run effects:inspect -- --project meu-video --provider mixkit --url https://mixkit.co/free-stock-video/blue-lights-leaks-overlay-48013/
```

Os comandos respeitam a aprovação do roteiro. `discover` registra URL de catálogo e query para a ferramenta de busca web; o agente abre os itens e seleciona os adequados ao trecho. `inspect` acessa uma página específica do Mixkit e guarda evidência, com classificação conservadora. Não baixa conteúdo pago nem burla autenticação/Cloudflare. Se a interface exige conta/download manual, o arquivo deve ser obtido pelo fluxo autorizado do próprio site e então importado.

**Resultado real da inspeção:** “Blue lights Leaks overlay” (48013) ofereceu o arquivo gratuito sob **Restricted/personal use only** e o uso comercial como premium. Foi rejeitado para uso comercial. A oferta visível prevalece sobre o JSON-LD, que nesse caso continha um link genérico `#videoFree` contraditório. Outros exemplos consultados, como Snow Overlay 8468, também tinham a oferta gratuita pessoal. O rótulo geral “free” do catálogo não libera cada item para YouTube comercial.

## Licenças e evidências

Mixkit comercial gratuito usa `Mixkit-Video-Free-License`. Essas licenças **não são domínio público/CC0**. Permanecem exigidos revisão por item, contexto, criador, datas, uso comercial e evidência. Para efeitos, `contextType` deve ser `illustration`: som e overlay são adições editoriais, não registros originais do acontecimento.

Um item em `media.json` usa todos os campos comuns descritos no guia v2, mais:

| Campo | Mixkit |
| --- | --- |
| provider | mixkit |
| type | overlay |
| license | Mixkit-Video-Free-License |
| itemEvidencePath | Página do item |
| itemLicenseEvidence | Mixkit Stock Video Free License ou Mixkit Free License |

`itemEvidencePath` identifica a página primária exata e sua licença; é separado da evidência da licença geral (`reviewSnapshotPath`/`licenseEvidenceUrl`/`licenseEvidence`). Para uma revisão via ferramenta web, pode ser um snapshot textual com URL, data e trechos efetivamente observados. Não inventar uma oferta Free quando a página diz Restricted. Preservar o certificado de download quando fornecido, especialmente para áudio com registro Content ID. Licença royalty-free não é garantia de ausência de reivindicação automática.

```bash
npm run assets:adopt -- --project meu-video --file arquivo-baixado.mp3 --metadata-file sfx-revisado.json
npm run assets:adopt -- --project meu-video --file overlay-baixado.mp4 --metadata-file overlay-revisado.json
```

Também é possível `archive:download` com uma URL oficial obtida legitimamente e metadados/evidências completos. Não adivinhar URLs de variantes comerciais. Tipos aceitos para SFX: WAV/MP3/OGG/M4A. Overlay: arquivo de vídeo compatível com Remotion; MP4/WebM são as opções de adoção local. Hash SHA-256, duração, canais e sample rate (áudio), dimensões/duração (overlay) são verificados antes da produção.

## Programar na timeline

### Clareza dos efeitos na mixagem

O fluxo principal do kit prepara os efeitos programados, os ambientes e o som de desenho antes da mixagem. O atlas de Tóquio usa o mesmo preparo. Os WAVs de trabalho usam PCM de 24 bits a 48 kHz, filtro abaixo de 22 Hz e atenuação fixa quando o pico medido ultrapassa −6 dBFS. O preparo conserva os canais de origem, a duração e as escolhas de ganho de cada cena. Narração e trilha seguem suas próprias pistas. O master em AAC usa 192 kb/s.

Zooms, panorâmicas, órbitas e recuos ficam sem efeito dedicado por padrão. Para um mapa 3D com som aprovado, identifique o arquivo adotado em `soundEffects.mapCameraAssetId` e programe o cue com `purpose: "map-camera"` vinculado ao evento de câmera. O cue deve caber inteiro na janela desse movimento. O projeto Doolittle usa essa opção para trechos escolhidos de `5_seconds_cam_moviment.mp3`. Sons de passagem editorial recebem a finalidade `transition`.

Escute cada efeito isolado e depois junto da fala. Excesso de ruído gravado, artefatos de compressão e distorção da fonte pedem outra gravação ou um tratamento dirigido ao trecho. Os créditos e os arquivos adotados guardam a proveniência original.

Os tempos são globais ao vídeo, alinhados a frames; não são relativos à cena:

```json
{
  "scenes": [],
  "soundEffects": [{"assetId":"whoosh-aprovado","startSec":5,"durationSec":1.5,"trimStartSec":0,"volume":0.6,"fadeInSec":0.05,"fadeOutSec":0.15}],
  "overlays": [{"assetId":"light-leak-aprovado","startSec":5,"durationSec":2,"trimStartSec":0,"opacity":0.2,"blendMode":"screen","fadeInSec":0.2,"fadeOutSec":0.2}]
}
```

Overlays são compostos por cima da imagem e do lettering existente. `screen` é adequado a brilhos/partículas em fundo preto; `multiply` pode ser útil para texturas claras. A duração do cue e do recorte precisa caber no vídeo e no arquivo original. Os fades não podem ultrapassar a duração. O validador limita ganhos de SFX simultâneos para evitar somas superiores a 1; revisão de mixagem continua necessária quando há narração/música ou material muito alto. Não há normalização/loudness automático de publicação nesta versão.

A origem/licença dos efeitos entra nos sidecars de créditos e proveniência. Overlays não devem alterar o sentido documental da imagem ou simular evidência histórica. Créditos continuam fora da imagem, conforme preferência do usuário.

## Exportar sem redistribuir stock original

Os termos Mixkit restringem distribuição de itens isolados. Os ZIPs de código **não incluem os arquivos originais** de SFX/overlays nem certificados potencialmente pessoais. O usuário pode baixar novamente os arquivos pelo provedor; preservar metadados e evidências de uso no projeto local. O vídeo final pode incorporar os efeitos elegíveis dentro de uma edição criativa, conforme a licença verificada. A autorização permanente do usuário para enviar exportações ao Drive não altera os direitos dos provedores.

## Testes

```bash
npm run check
npm run smoke:effects
```

O teste de integração usa tom e overlay sintéticos originais, em 1920×1080/30fps por 6s. Confere silêncio antes/depois e áudio somente no intervalo programado, além da renderização da mistura e fades do overlay. Não usa um arquivo stock Restricted nem se apresenta como exemplo real baixado desses catálogos.

## Referências primárias consultadas

- Mixkit licenças: https://mixkit.co/license/
- Catálogo overlays: https://mixkit.co/free-stock-video/overlay/
- Oferta específica rejeitada: https://mixkit.co/free-stock-video/blue-lights-leaks-overlay-48013/

Exportação reproduzível: `npm run export:kit -- --output ../exportacoes/last-perspective-v4-kit.zip --include-output effects-test.mp4,effects-test-qa.json`. O exportador omite automaticamente originais stock marcados como incorporated-only e certificados, além do cache de navegador.
