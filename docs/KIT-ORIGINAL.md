# Web Doc Maps 3D

Código do kit Last Perspective para documentários em inglês ou português. Inclui o gerador de projetos, os diretores de cena, som, atmosfera e tipografia, o fluxo de narração, a integração com bibliotecas de modelos e os mapas 2D e 3D.

## Primeiro uso

Com Node.js 22+, npm, FFmpeg e Python disponíveis, execute na raiz

```sh
npm ci
node --test tests/documentary-detail.test.mjs
npm run new:project -- --id documentario-01 --duration 180 --simulation documentary
```

Para o relevo instale Pillow e NumPy. Consulte [Modelos e relevo](docs/DETAIL-HD.md) para gerar as texturas, receber links manuais e testar as cenas. [Atlas de história militar](docs/ATLAS-HISTORIA-MILITAR.md) descreve a cartografia e [Produção](docs/PRODUCAO-V9.md) cobre o fluxo audiovisual.

## Configuração local

Crie `config/drive-folders.json` com as chaves narration, sceneVideos, sceneImages e soundtrack antes de criar projetos conectados. Substitua os identificadores de exemplo pelo catálogo autorizado no ambiente local. Use as integrações de Drive apenas para insumos e entregas de episódios. Versões do código ficam neste repositório.

Este repositório contém código e configurações de exemplo. A instalação local deve fornecer bibliotecas de mídia, fontes, modelos, dados geográficos e credenciais para os recursos utilizados. Algumas demonstrações e testes de integração dependem desses arquivos externos. Não inclua os arquivos de produção nos commits.

Para executar os testes de integração que usam os seis modelos CC0 de exemplo, obtenha o arquivo ZIP do [Kenney City Builder](https://github.com/KenneyNL/Starter-Kit-City-Builder/tree/4535092b740b378b700efd9df9e27a631815b84a) nessa revisão e execute `python scripts/restore-kenney-models.py arquivo.zip 4535092b740b378b700efd9df9e27a631815b84a`. Os binários continuam fora do Git.
