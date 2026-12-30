# Globo documental V2
Todo projeto novo usa blue-marble-v2 no mapa global. Em Python, carregar scripts/globe_v2.py e chamar render((longitude, latitude, raio, centroX, centroY)). A saída é BGR 1920 × 1080. A projeção ortográfica tem norte acima. project((lon, lat), camera) usa a mesma câmera e devolve None para o hemisfério oculto. A câmera interpola o caminho curto em longitude com aceleração e desaceleração suaves. Câmera e pontos usam graus e pixels de saída.

A referência visual é o globo aprovado da Parte 2 V2 de Why this Bomb was Inspired by a Cartoon. Usar config/globe-v2.json, textura NASA Blue Marble de julho de 2004 e seu crédito. A fonte de 21.600 × 10.800 está no ZIP e é validada por SHA-256. O motor usa textura de até 16.384 × 8.192 conforme a GPU, mipmaps, iluminação contínua, relevo e batimetria sem bandas, halo e fundo azul. A passagem 3840 × 2160 é reduzida por área. Para Remotion usar GlobeMap3D, que usa a mesma imagem, luz em espaço de câmera e amostragem 2×. O atlas e o cache incremental referenciam o mesmo arquivo. Preservar eventual textura própria explicitamente indicada pela produção.

Instalar numpy, opencv-python-headless e moderngl com glcontext em Python 3.11+ e disponibilizar OpenGL 3.3. Exemplo de teste na raiz do kit

    python scripts/globe_v2.py --camera -55 43 465 1200 540 --output globe.png

Em cada cena, medir a fala, escolher a região correspondente e conferir litorais e marcadores no plano distante e no zoom. Manter o planeta legível por cinco segundos ou mais. Fazer movimentos sem desenhos sobrepostos. Após estabilizar, revelar ícones da biblioteca, anéis, legenda ou arco com associação direta à voz. Retirar traçados antes do novo movimento. Nunca reutilizar os pontos ou a rota do episódio anterior como padrão. Em escala local trocar pelo terreno de alta resolução do atlas. A imagem moderna serve para fisiografia. Fronteiras, instalações e controle territorial exigem fontes da época. Identificar percursos ilustrativos.

Manter o ganho da trilha da produção e usar efeitos da pasta SoundEffects no evento correspondente. O som de câmera exige escolha explícita. Conferir inteligibilidade na janela da voz e remover ornamentos sem função. Revisor deve conferir quadro inicial, giro, chegada e legibilidade do plano parado. Preservar entregas antigas.
