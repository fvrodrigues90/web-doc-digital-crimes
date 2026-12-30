# Ícones para documentários militares

O catálogo em `public/vendor/documentary-icons/catalog.json` reúne ícones de informação, silhuetas de equipamento e símbolos editoriais de unidade. `assets.json` registra a fonte, autor, licença, URL e SHA-256 de cada SVG e PNG. Os SVGs importados ficam em `svg/`, e as máscaras de 512 × 512 ficam em `mask/`. As licenças ISC e MIT estão em `licenses/`. Os créditos do Game-icons.net identificam o autor de cada desenho e a licença CC BY 3.0. Ao publicar um ícone com essa licença, inclua o crédito correspondente e indique alterações como recoloração ou recorte.

## Seleção para a cena

Use o modelo exato quando a narração o nomear, como `b17`, `p51` ou `me262`. `select_icon()` reconhece IDs, aliases e frases específicas com filtros de função e época. Uma seleção ambígua retorna `None` e pede decisão editorial. Use papel `unit` para uma legenda de unidade e `equipment` para objetos. As convenções padronizadas do Milsymbol servem para a legenda editorial atual. As silhuetas genéricas de tanque e navio ilustram categorias. Para identificar uma classe ou um veículo de época, selecione ou desenhe a silhueta específica. O submarino moderno e o U-boat Type VII têm IDs distintos.

As fontes ficam na faixa editorial de marfim, azul desaturado, cinza, vermelho contido e ocre. `draw_icon()` recebe cor, escala, rotação, opacidade, contorno e sombra. `motion()` avalia o estado do ícone por tempo de cena e oferece entrada, saída, escala, pulso e deslocamento. Use o resultado como parâmetros da composição. Em mapas, conclua o movimento de câmera antes de revelar traços e marcações geográficas. Mantenha o texto de identificação separado do ícone sempre que distinguir os dois for importante.

## Uso local e revisão

```powershell
node scripts/build-documentary-icons.mjs build
node scripts/build-documentary-icons.mjs png b17 out/b17.png 2048 '#eee8d9'
python scripts/documentary_icons.py --preview public/vendor/documentary-icons/contact-sheet.png
```

Use `fetch` para obter arquivos faltantes pelo Iconify ou para gerar símbolos com o Milsymbol 3.0.3 na primeira preparação. Uma compilação normal usa apenas o acervo local. Use `refresh-units` para refazer os símbolos a partir dos códigos armazenados. Confira `contact-sheet.png` a cada mudança de catálogo.

Lucide mantém um [plugin para Figma](https://www.figma.com/community/plugin/939567362549682242/Lucide-Icons). Para compartilhar o acervo em um arquivo de design, importe os SVGs oficiais e autorais da pasta local com seus IDs e mantenha o manifesto de créditos junto aos componentes.
