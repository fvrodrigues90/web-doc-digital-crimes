// Digital Crimes • Bíblia de Mãos V2 — Biomecânica, objetos e expressões a 30 fps.
// Convenção local da mão: +Z aponta do pulso para a ponta dos dedos; +Y = dorso; -Y = palma.
// Lado interno (polegar) = -side; lado externo (mindinho) = +side.
// Flexão positiva (mcp, pip, dip > 0) fecha o dedo para a palma (-Y) pela regra da mão direita.
// Campo `aim` define a orientação 3D canônica no espaço do personagem para a mão direita (side = -1);
// para a mão esquerda (side = +1), o eixo X é espelhado automaticamente por handAimFor().

export const HAND_VERSION = 2
export const HAND_FPS = 30

export const JOINT_LIMITS = {
 wristPitch: [-0.95, 1.05], // flexão/extensão do pulso
 wristRoll: [-1.45, 1.45],  // pronação/supinação
 wristYaw: [-0.55, 0.55],   // desvio radial/ulnar
 mcp: [-0.22, 1.55],        // articulação da base do dedo
 pip: [0.00, 1.85],         // articulação medial (nunca hiperestende)
 dip: [0.00, 1.35],         // articulação distal
 spread: [-0.32, 0.32],     // abertura lateral
 thumbOppose: [0.00, 1.25], // oposição do polegar rumo à palma
 thumbMcp: [-0.15, 1.15],
 thumbIp: [0.00, 1.35],
 thumbPitch: [-0.45, 0.85]
}

const f = (mcp, pip, dip, spread = 0) => ({ mcp, pip, dip, spread })
const clampVal = (v, [lo, hi]) => Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : 0))
const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * x * (10 + x * (-15 + 6 * x)) }

function makePose(code, id, name, category, when, how, anatomy, contact, avoid, reference, aim, wrist, fingers, thumb) {
 return { code, id, name, category, when, how, anatomy, contact, avoid, reference, aim, wrist, fingers, thumb }
}

// 14 poses canônicas (objetos + expressões) com orientação 3D anatômica real
export const handPoses = {
 rest: makePose(
  'H01', 'rest', 'Repouso natural', 'expression',
  'Mão relaxada sobre a mesa, apoiada no colo ou aguardando uma fala.',
  'Pulso levemente estendido. Os dedos formam uma cascata progressiva: o indicador curva menos e o mindinho curva mais.',
  'Cascata fisiológica: MCP 0.28 → 0.56 rad; PIP 0.30 → 0.58 rad; polegar relaxado em semi-oposição.',
  'Pulso e antebraço apoiados ou fluindo suavemente em direção à mesa sem rigidez.',
  'Evitar dedos perfeitamente alinhados na mesma altura ou palma chapada na mesa.',
  'Postura fisiológica neutra de mão descansando sobre superfície plana.',
  { forward: [0.08, -0.06, 0.99], up: [-0.12, 0.99, 0.05] },
  { pitch: -0.06, roll: 0.14, yaw: 0.0 },
  [f(0.28, 0.30, 0.18, -0.05), f(0.36, 0.38, 0.24, -0.01), f(0.46, 0.48, 0.30, 0.03), f(0.56, 0.58, 0.36, 0.07)],
  { oppose: 0.42, mcp: 0.20, ip: 0.16, pitch: 0.12 }
 ),
 typeArch: makePose(
  'H02', 'typeArch', 'Arco de digitação', 'object',
  'Mãos posicionadas sobre a fileira base do teclado prontas para tocar as teclas.',
  'Pulso neutro e ligeiramente elevado. Os dedos formam arco firme para que a ponta atinja cada tecla sem chapar a palma.',
  'PIP flexionada entre 0.68 e 0.84 rad; polegar paira sobre a barra de espaço.',
  'Pontas dos dedos (não as unhas nem a palma) atingem a face superior das teclas.',
  'Evitar digitar apenas com um dedo ou manter o pulso caído sob o teclado.',
  'Ergonomia clássica de digitação com dez dedos em concha suave.',
  { forward: [0.04, -0.05, 0.99], up: [0.0, 0.99, 0.05] },
  { pitch: -0.14, roll: 0.04, yaw: 0.0 },
  [f(0.42, 0.72, 0.46, -0.05), f(0.46, 0.78, 0.50, 0.00), f(0.48, 0.80, 0.52, 0.05), f(0.52, 0.84, 0.54, 0.10)],
  { oppose: 0.36, mcp: 0.16, ip: 0.14, pitch: 0.24 }
 ),
 mouseGrip: makePose(
  'H03', 'mouseGrip', 'Apoio no mouse', 'object',
  'Conduzindo o cursor, revisando logs ou clicando em confirmações.',
  'Palma côncava moldada ao corpo do mouse. Indicador e médio repousam sobre os botões; polegar e anelar estabilizam as laterais.',
  'Arco palmar suave (MCP 0.36–0.52), leve adução lateral e polegar abraçando o lado interno.',
  'Base da palma e pontas do indicador/médio acompanham o contorno da carcaça.',
  'Evitar mão flutuando acima do mouse ou dedos esticados além dos botões.',
  'Pegada palm/relaxed claw sobre mouse ergonômico de mesa.',
  { forward: [-0.04, -0.06, 0.99], up: [-0.08, 0.99, 0.06] },
  { pitch: -0.08, roll: 0.12, yaw: -0.04 },
  [f(0.36, 0.46, 0.28, -0.04), f(0.40, 0.50, 0.32, 0.01), f(0.52, 0.62, 0.40, 0.06), f(0.62, 0.70, 0.44, 0.08)],
  { oppose: 0.68, mcp: 0.30, ip: 0.22, pitch: 0.20 }
 ),
 point: makePose(
  'H04', 'point', 'Apontar pista', 'expression',
  'Indicando um gráfico, registro, data ou linha no monitor ou no papel.',
  'Antebraço, pulso e indicador quase estendido formam uma linha contínua até o alvo; os outros dedos recolhem em cascata.',
  'Nunca usar dedo 100% reto: MCP 0.06 / PIP 0.12 no indicador evitam aparência robótica.',
  'Direção do antebraço coincide com o eixo do indicador apontando diretamente para o monitor.',
  'Evitar pulso quebrado apontando para baixo ou dedos fechados em punho rígido idêntico.',
  'Gesto dêitico humano de ênfase em apresentação ou investigação.',
  { forward: [0.08, 0.42, 0.90], up: [-0.24, 0.88, -0.40] },
  { pitch: -0.06, roll: 0.14, yaw: 0.0 },
  [f(0.06, 0.12, 0.06, -0.04), f(0.95, 1.25, 0.78, 0.02), f(1.10, 1.38, 0.88, 0.05), f(1.22, 1.48, 0.94, 0.08)],
  { oppose: 0.58, mcp: 0.34, ip: 0.26, pitch: -0.14 }
 ),
 openPalm: makePose(
  'H05', 'openPalm', 'Palma aberta (explicar)', 'expression',
  'Explicando um raciocínio, demonstrando transparência ou acalmando um passageiro.',
  'Antebraço supinado com palma voltada para cima/dentro, dedos gentilmente abertos em leque e pontas relaxadas.',
  'Spread orgânico (-0.14 → +0.16 rad); flexão mínima mantendo volume vivo e natural.',
  'Palma ligeiramente côncava voltada ao interlocutor ou ao espaço central do gesto.',
  'Evitar palmas voltadas para baixo como abanadores ou dedos colados e retos.',
  'Gesto ilustrativo aberto típico de diálogo empático e explicações claras.',
  { forward: [0.18, 0.28, 0.94], up: [-0.72, -0.62, 0.30] },
  { pitch: -0.08, roll: 0.10, yaw: 0.0 },
  [f(0.10, 0.18, 0.10, -0.14), f(0.14, 0.22, 0.12, -0.03), f(0.20, 0.28, 0.16, 0.07), f(0.26, 0.34, 0.20, 0.16)],
  { oppose: 0.24, mcp: 0.08, ip: 0.08, pitch: -0.14 }
 ),
 pinchMic: makePose(
  'H06', 'pinchMic', 'Ajustar microfone', 'object',
  'Somente quando Red fala algo importante pelo headset com outra pessoa em outro cenário. Para pensar ou escutar, mantenha as mãos baixas e use olhar e cabeça.',
  'Antebraço sobe vindo de baixo do queixo; palma voltada para o rosto e dorso para fora. Polegar e indicador pinçam a haste logo atrás da espuma, enquanto médio, anelar e mindinho acompanham em cascata suave.',
  'Indicador (MCP 0.34 / PIP 0.46) encontra polegar oposto (0.94 rad); dedos posteriores caem em arco natural ao longo da haste.',
  'Pinça entre polpa do polegar e ponta do indicador apoiada na haste logo atrás da cápsula de espuma.',
  'NUNCA dobrar o punho 90° para frente como garra perto da orelha nem deixar os dedos pendurados apontando para a câmera.',
  'Referência fotográfica real: operadora de headset segurando a haste sob o queixo com antebraço erguido.',
  { forward: [0.32, 0.82, 0.48], up: [-0.88, 0.36, -0.30] },
  { pitch: -0.04, roll: 0.0, yaw: 0.0 },
  [f(0.46, 0.58, 0.34, -0.03), f(0.32, 0.44, 0.24, 0.02), f(0.42, 0.56, 0.34, 0.06), f(0.54, 0.68, 0.42, 0.10)],
  { oppose: 1.02, mcp: 0.34, ip: 0.38, pitch: 0.24 }
 ),
 phoneGrip: makePose(
  'H07', 'phoneGrip', 'Ler smartphone', 'object',
  'Segurando o celular para leitura própria (público vê a traseira com as câmeras).',
  'Pulso sobe por baixo do aparelho; palma acolhe a metade inferior da traseira deixando o módulo de câmeras totalmente visível.',
  'Flexão firme em médio/anelar (PIP 0.98–1.12 rad) sustentando a base e a borda lateral.',
  'Tela voltada aos olhos do personagem; dedos abaixo do módulo de câmeras traseiras.',
  'NUNCA segurar o celular na horizontal/de lado nem tampar a lente traseira; use posePhoneHand(rig, phone, "read") para garantir retrato vertical.',
  'Pegada unilateral confortável para leitura de tela em altura do peito.',
  { forward: [0.55, 0.68, 0.48], up: [-0.35, 0.55, 0.76] },
  { pitch: -0.04, roll: 0.06, yaw: 0.0 },
  [f(0.58, 0.82, 0.50, -0.03), f(0.68, 0.98, 0.60, 0.01), f(0.76, 1.08, 0.66, 0.04), f(0.84, 1.12, 0.70, 0.07)],
  { oppose: 0.86, mcp: 0.30, ip: 0.28, pitch: 0.16 }
 ),
 phoneCall: makePose(
  'H08', 'phoneCall', 'Celular no ouvido', 'object',
  'Durante ligação telefônica (ex.: André conversando com Bia).',
  'Aparelho vertical encostado junto à bochecha/ouvido; dedos seguram a metade inferior da traseira sem tocar no olho ou na sobrancelha.',
  'Flexão envolvente suave (MCP 0.54–0.66 / PIP 0.76–0.91) abaixo da ilha de câmeras.',
  'Tela encostada no ouvido; traseira fosca com duas câmeras visíveis à câmera externa.',
  'NUNCA segurar o celular na horizontal/atravessado no rosto nem tocar olho/sobrancelha; use posePhoneHand(rig, phone, "call") para retrato vertical.',
  'Pegada lateral vertical de chamada telefônica em postura natural.',
  { forward: [0.06, 0.96, 0.24], up: [-0.90, 0.10, 0.42] },
  { pitch: 0.0, roll: 0.0, yaw: 0.0 },
  [f(0.54, 0.76, 0.46, -0.02), f(0.58, 0.81, 0.50, 0.02), f(0.62, 0.86, 0.54, 0.05), f(0.66, 0.91, 0.58, 0.08)],
  { oppose: 0.18, mcp: 0.08, ip: 0.08, pitch: -0.10 }
 ),
 chinRest: makePose(
  'H09', 'chinRest', 'Mão no queixo', 'expression',
  'Pausa analítica, desconfiança ou reflexão antes de concluir uma hipótese.',
  'Antebraço sobe vindo de baixo; indicador dobrado e polegar formam apoio em V sob o maxilar enquanto os dedos inferiores recolhem.',
  'Assimetria clara entre indicador sustentador (PIP 0.66) e dedos recolhidos (PIP 1.25–1.42).',
  'Articulação média do indicador e polegar encostam na linha inferior do queixo.',
  'Evitar mão flutuando diante do pescoço ou apontando reta contra a boca.',
  'Pose reflexiva clássica de apoio mandibular durante análise.',
  { forward: [0.30, 0.88, 0.36], up: [-0.84, 0.30, 0.44] },
  { pitch: -0.02, roll: 0.06, yaw: 0.0 },
  [f(0.50, 0.66, 0.38, -0.04), f(0.88, 1.22, 0.78, 0.01), f(1.04, 1.34, 0.86, 0.04), f(1.16, 1.42, 0.92, 0.07)],
  { oppose: 0.30, mcp: 0.14, ip: 0.18, pitch: -0.22 }
 ),
 deskTap: makePose(
  'H10', 'deskTap', 'Batida rítmica na mesa', 'expression',
  'Marcando o ritmo sincronizado de rajadas ou pausas de investigação.',
  'Pulso arma a subida antecipada antes de descer; dedos arqueados tocam o tampo juntos e amortecem no impacto.',
  'Indicador e médio alinhados para toque nítido; anelar e mindinho ligeiramente mais curvados.',
  'Pontas do indicador e médio marcam o contato percussivo na superfície.',
  'Evitar bater com a palma inteira ou manter o pulso imóvel.',
  'Gesto rítmico discreto de contagem ou ênfase temporal.',
  { forward: [0.06, -0.10, 0.99], up: [-0.08, 0.99, 0.10] },
  { pitch: -0.24, roll: 0.05, yaw: 0.0 },
  [f(0.32, 0.44, 0.24, -0.04), f(0.36, 0.48, 0.26, 0.00), f(0.52, 0.66, 0.38, 0.04), f(0.64, 0.76, 0.44, 0.08)],
  { oppose: 0.38, mcp: 0.18, ip: 0.14, pitch: 0.16 }
 ),
 tensionShake: makePose(
  'H11', 'tensionShake', 'Sacudir tensão', 'expression',
  'Parar de digitar em momento de estresse e sacudir as mãos para soltar a musculatura.',
  'Antebraços elevados; dedos frouxos acompanham o balanço rápido do pulso com atraso de fase.',
  'Molas de flexão soltas (0.24–0.64 rad) com abertura leve e pronação/supinação oscilante.',
  'Sem contato com objeto: mãos livres no ar liberando tensão articular.',
  'Evitar dedos rígidos ou punhos fechados durante a sacudida.',
  'Movimento natural de alívio muscular após longas sequências no teclado.',
  { forward: [-0.10, -0.22, 0.97], up: [0.0, 0.97, 0.22] },
  { pitch: 0.18, roll: -0.32, yaw: 0.08 },
  [f(0.24, 0.34, 0.20, -0.10), f(0.32, 0.42, 0.26, -0.02), f(0.42, 0.54, 0.32, 0.06), f(0.52, 0.64, 0.38, 0.14)],
  { oppose: 0.26, mcp: 0.14, ip: 0.12, pitch: -0.08 }
 ),
 carrySupport: makePose(
  'H12', 'carrySupport', 'Apoio de objeto', 'object',
  'Lia ou André segurando a base da caixa do bolo de aniversário ou de um volume leve.',
  'Palma plenamente supinada (voltada para cima) formando prateleira estável sob o objeto.',
  'Supinação plena com dedos suavemente curvados abraçando a borda inferior sem perfurar a caixa.',
  'Face palmar plana sustenta a superfície inferior da caixa em contato contínuo.',
  'Evitar palma inclinada para baixo ou dedos atravessando a lateral da caixa.',
  'Apoio bilateral de caixa leve com cotovelos próximos ao tronco.',
  { forward: [0.0, 0.08, 0.99], up: [0.0, -0.99, 0.08] },
  { pitch: -0.06, roll: 0.0, yaw: 0.0 },
  [f(0.22, 0.36, 0.22, -0.08), f(0.26, 0.40, 0.24, -0.01), f(0.30, 0.44, 0.28, 0.05), f(0.36, 0.50, 0.32, 0.11)],
  { oppose: 0.45, mcp: 0.22, ip: 0.18, pitch: 0.06 }
 ),
 phoneShow: makePose(
  'H13', 'phoneShow', 'Mostrar smartphone', 'object',
  'Exibindo a tela de um celular para alguém ou diretamente para a câmera.',
  'Antebraço sobe na diagonal por baixo/trás do aparelho; palma acolhe a traseira fosca e os 4 dedos abraçam a borda lateral esquerda sem invadir o texto da tela.',
  'Dedos curvados (MCP 0.72–0.84, PIP 0.96–1.08); polegar recolhido atrás da borda oposta (pitch -0.34).',
  'Borda lateral e traseira apoiadas nos dedos curvados; tela 100% livre e legível para a câmera.',
  'NUNCA segurar o celular na horizontal/de lado nem deixar dedos espetados na tela; use posePhoneHand(rig, phone, "show") para garantir retrato vertical.',
  'Demonstração frontal de bilhete digital ou tela de diagnóstico.',
  { forward: [-0.58, 0.80, -0.14], up: [0.18, 0.04, -0.98] },
  { pitch: 0.0, roll: 0.0, yaw: 0.0 },
  [f(0.72, 0.96, 0.62, -0.03), f(0.76, 1.00, 0.65, -0.01), f(0.80, 1.04, 0.68, 0.01), f(0.84, 1.08, 0.71, 0.03)],
  { oppose: 0.10, mcp: 0.04, ip: 0.06, pitch: -0.34 }
 ),
 handsUp: makePose(
  'H14', 'handsUp', 'Mãos levantadas (pausa)', 'expression',
  'Afastando as mãos do teclado para provar transparência, surpresa ou pausa defensiva.',
  'Antebraços dobrados para cima na altura do peito; palmas claramente voltadas para frente/fora com dedos abertos e naturais.',
  'Spread orgânico (-0.12 → +0.14 rad) com leve arco nas falanges (PIP 0.18–0.30).',
  'Mãos totalmente visíveis e afastadas do teclado, comunicando ausência de ação ou surpresa.',
  'Evitar palmas penduradas para baixo como nadadeiras diante da barriga.',
  'Gesto universal de "mãos limpas / sem tocar no teclado / surpresa".',
  { forward: [0.14, 0.92, 0.36], up: [0.0, 0.36, -0.93] },
  { pitch: -0.06, roll: 0.0, yaw: 0.0 },
  [f(0.14, 0.20, 0.12, -0.12), f(0.18, 0.24, 0.14, -0.03), f(0.22, 0.28, 0.16, 0.05), f(0.28, 0.34, 0.20, 0.14)],
  { oppose: 0.22, mcp: 0.10, ip: 0.08, pitch: -0.12 }
 )
}

export const handMotions = {
 typeFlow: { code: 'HM01', id: 'typeFlow', name: 'Digitação articulada', pose: 'typeArch', frames: [6, 48, 8], note: 'Cada dedo golpeia de forma independente com contra-equilíbrio nos dedos adjacentes.' },
 micAdjust: { code: 'HM02', id: 'micAdjust', name: 'Ajustar microfone', pose: 'pinchMic', frames: [10, 32, 12], note: 'Antebraço sobe vindo de baixo; polegar e indicador pinçam a haste atrás da espuma e acomodam.' },
 screenPoint: { code: 'HM03', id: 'screenPoint', name: 'Apontar para a tela', pose: 'point', frames: [9, 36, 12], note: 'O pulso lidera o alcance alinhado ao antebraço; o indicador termina de estender 3 quadros depois.' },
 tensionRelease: { code: 'HM04', id: 'tensionRelease', name: 'Aliviar tensão', pose: 'tensionShake', frames: [8, 36, 14], note: 'Pulso pronado/supinado rapidamente enquanto os dedos seguem com atraso inercial.' },
 chairRecline: { code: 'HM05', id: 'chairRecline', name: 'Relaxar na cadeira', pose: 'rest', frames: [16, 44, 16], note: 'Cadeira e tronco reclinam enquanto as mãos pousam em cascata suave sobre a borda da mesa.' },
 mouseScrub: { code: 'HM06', id: 'mouseScrub', name: 'Varrer log no mouse', pose: 'mouseGrip', frames: [8, 42, 10], note: 'Deslize contínuo do antebraço mantendo os dedos moldados à carcaça do mouse.' },
 phoneCheck: { code: 'HM07', id: 'phoneCheck', name: 'Ler celular', pose: 'phoneGrip', frames: [10, 30, 12], note: 'Tela voltada para o personagem; o público vê a traseira com as câmeras livres.' },
 phoneShow: { code: 'HM08', id: 'phoneShow', name: 'Mostrar celular', pose: 'phoneShow', frames: [10, 32, 12], note: 'Antebraço sobe em diagonal exibindo a tela limpa com os dedos curvados na borda lateral.' },
 phoneEar: { code: 'HM09', id: 'phoneEar', name: 'Atender ligação', pose: 'phoneCall', frames: [10, 42, 12], note: 'Aparelho vertical encostado no ouvido com tela para dentro e dedos abaixo da sobrancelha.' },
 empathyPalms: { code: 'HM10', id: 'empathyPalms', name: 'Palmas abertas', pose: 'openPalm', frames: [12, 34, 14], note: 'Antebraços giram suavemente com palmas para cima/dentro enfatizando explicação sincera.' },
 chinThink: { code: 'HM11', id: 'chinThink', name: 'Refletir no queixo', pose: 'chinRest', frames: [12, 40, 14], note: 'Antebraço sobe até o maxilar; indicador dobrado e polegar sustentam o queixo.' },
 deskBeat: { code: 'HM12', id: 'deskBeat', name: 'Marcar compasso', pose: 'deskTap', frames: [8, 30, 10], note: 'Duas batidas nítidas com antecipação de pulso antes de cada toque.' },
 handsUpPause: { code: 'HM13', id: 'handsUpPause', name: 'Mãos para o alto', pose: 'handsUp', frames: [8, 34, 12], note: 'Antebraços sobem em pausa clara com palmas voltadas para frente fora do teclado.' },
 carryBox: { code: 'HM14', id: 'carryBox', name: 'Apoiar caixa', pose: 'carrySupport', frames: [10, 40, 12], note: 'Palmas plenamente supinadas sustentam a base da caixa sem atravessar as laterais.' }
}

const ACTION_TO_POSE = {
 type: 'typeArch', typeFlow: 'typeArch', enter: 'typeArch',
 scrubMouse: 'mouseGrip', mouseScrub: 'mouseGrip',
 headset: 'pinchMic', micAdjust: 'pinchMic',
 pointScreen: 'point', screenPoint: 'point', point: 'point',
 openPalms: 'openPalm', empathyPalms: 'openPalm',
 handsOff: 'handsUp', recoil: 'handsUp', handsUpPause: 'handsUp',
 chin: 'chinRest', chinThink: 'chinRest',
 tapBeat: 'deskTap', deskBeat: 'deskTap',
 shakeTension: 'tensionShake', tensionRelease: 'tensionShake',
 holdPhone: 'phoneGrip', phoneCheck: 'phoneGrip',
 phoneShow: 'phoneShow',
 phoneEar: 'phoneCall',
 carrySupport: 'carrySupport', carryBox: 'carrySupport',
 leanBack: 'rest', chairRecline: 'rest', hesitate: 'openPalm', listen: 'rest', rest: 'rest'
}

// Retorna o vetor anatômico { forward, up } espelhado corretamente para mão direita (-1) ou esquerda (+1)
export function handAimFor(actionOrPose, side = -1) {
 const poseId = handPoses[actionOrPose] ? actionOrPose : (ACTION_TO_POSE[actionOrPose] || 'rest')
 const aim = handPoses[poseId].aim
 const mirror = side < 0 ? 1 : -1
 return {
  forward: [aim.forward[0] * mirror, aim.forward[1], aim.forward[2]],
  up: [aim.up[0] * mirror, aim.up[1], aim.up[2]]
 }
}

export function clampHandJoints(state) {
 return {
  wrist: {
   pitch: clampVal(state?.wrist?.pitch ?? 0, JOINT_LIMITS.wristPitch),
   roll: clampVal(state?.wrist?.roll ?? 0, JOINT_LIMITS.wristRoll),
   yaw: clampVal(state?.wrist?.yaw ?? 0, JOINT_LIMITS.wristYaw)
  },
  fingers: [0, 1, 2, 3].map(i => {
   const fg = state?.fingers?.[i] || {}
   return {
    mcp: clampVal(fg.mcp ?? 0, JOINT_LIMITS.mcp),
    pip: clampVal(fg.pip ?? 0, JOINT_LIMITS.pip),
    dip: clampVal(fg.dip ?? 0, JOINT_LIMITS.dip),
    spread: clampVal(fg.spread ?? 0, JOINT_LIMITS.spread)
   }
  }),
  thumb: {
   oppose: clampVal(state?.thumb?.oppose ?? 0, JOINT_LIMITS.thumbOppose),
   mcp: clampVal(state?.thumb?.mcp ?? 0, JOINT_LIMITS.thumbMcp),
   ip: clampVal(state?.thumb?.ip ?? 0, JOINT_LIMITS.thumbIp),
   pitch: clampVal(state?.thumb?.pitch ?? 0, JOINT_LIMITS.thumbPitch)
  }
 }
}

export function cloneHandPose(p) {
 return clampHandJoints({
  wrist: { ...p.wrist },
  fingers: p.fingers.map(fg => ({ ...fg })),
  thumb: { ...p.thumb }
 })
}

export function sampleHandPose(id) {
 const p = handPoses[id]
 if (!p) throw new Error('Unknown hand pose: ' + id)
 return cloneHandPose(p)
}

export function blendHandPose(a, b, w) {
 const t = Math.max(0, Math.min(1, w))
 const lerp = (x, y) => x + (y - x) * t
 return clampHandJoints({
  wrist: {
   pitch: lerp(a.wrist.pitch, b.wrist.pitch),
   roll: lerp(a.wrist.roll, b.wrist.roll),
   yaw: lerp(a.wrist.yaw, b.wrist.yaw)
  },
  fingers: [0, 1, 2, 3].map(i => ({
   mcp: lerp(a.fingers[i].mcp, b.fingers[i].mcp),
   pip: lerp(a.fingers[i].pip, b.fingers[i].pip),
   dip: lerp(a.fingers[i].dip, b.fingers[i].dip),
   spread: lerp(a.fingers[i].spread, b.fingers[i].spread)
  })),
  thumb: {
   oppose: lerp(a.thumb.oppose, b.thumb.oppose),
   mcp: lerp(a.thumb.mcp, b.thumb.mcp),
   ip: lerp(a.thumb.ip, b.thumb.ip),
   pitch: lerp(a.thumb.pitch, b.thumb.pitch)
  }
 })
}

// Biomecânica dinâmica com wrist-lead / finger-lag e micro-variação viva
export function sampleHandMotion(action, u, t, side = -1, typingInfo = null) {
 const rest = sampleHandPose('rest')
 const addAlive = (s, amp = 1) => {
  const w = Math.sin(t * 2.4 + side * 1.3) * 0.025 * amp
  s.wrist.pitch += w * 0.6
  s.fingers.forEach((fg, i) => {
   fg.mcp += w * (0.5 + i * 0.12)
   fg.pip += Math.sin(t * 2.9 + i * 0.5 + side) * 0.020 * amp
  })
  return clampHandJoints(s)
 }

 if (action === 'type' || action === 'typeFlow') {
  const arch = sampleHandPose('typeArch')
  const info = typingInfo || {}
  const activeF = Number.isInteger(info.finger) ? info.finger : -1
  const press = info.press || 0
  const thumbPress = info.thumbPress || 0
  arch.fingers.forEach((fg, i) => {
   if (activeF === i) {
    fg.mcp += 0.28 * press
    fg.pip -= 0.16 * press
    fg.dip += 0.18 * press
   } else {
    const wave = 0.06 * Math.sin(t * 10 + i * 1.4 + side)
    fg.mcp += wave - 0.10 * press
    fg.pip += 0.05 * press + wave * 0.4
   }
  })
  arch.thumb.mcp += 0.32 * thumbPress
  arch.thumb.ip += 0.22 * thumbPress
  arch.wrist.pitch += 0.05 * Math.sin(t * 6.5 + side)
  return clampHandJoints(arch)
 }

 if (action === 'enter') {
  const arch = sampleHandPose('typeArch')
  if (side === -1) {
   const press = ease(1 - Math.abs(u - 0.71) / 0.09)
   arch.fingers[3].mcp += 0.30 * press
   arch.fingers[3].pip -= 0.18 * press
   arch.fingers[0].mcp -= 0.08 * press
  }
  return addAlive(arch, 0.5)
 }

 if (action === 'headset' || action === 'micAdjust') {
  if (side === -1 || action === 'micAdjust') {
   const lead = ease(u / 0.24)
   const lag = ease((u - 0.05) / 0.24)
   const target = sampleHandPose('pinchMic')
   const out = blendHandPose(rest, target, lag)
   out.wrist.pitch = rest.wrist.pitch + (target.wrist.pitch - rest.wrist.pitch) * lead
   const micro = Math.sin(t * 4.6) * 0.03 * lead
   out.fingers[0].mcp += micro
   out.thumb.ip += micro * 0.7
   return clampHandJoints(out)
  }
  return addAlive(rest, 0.8)
 }

 if (action === 'pointScreen' || action === 'screenPoint' || action === 'point') {
  if (side === -1) {
   const lead = ease(u / 0.25)
   const lag = ease((u - 0.06) / 0.25)
   const target = sampleHandPose('point')
   const out = blendHandPose(rest, target, lag)
   out.wrist.pitch = rest.wrist.pitch + (target.wrist.pitch - rest.wrist.pitch) * lead
   return addAlive(out, 0.5)
  }
  return addAlive(rest, 0.8)
 }

 if (action === 'shakeTension' || action === 'tensionRelease') {
  const env = ease(u / 0.16) * (1 - ease((u - 0.82) / 0.18))
  const base = blendHandPose(rest, sampleHandPose('tensionShake'), env)
  const wPhase = t * 24 + side * 1.4
  base.wrist.roll += 0.68 * Math.sin(wPhase) * env
  base.wrist.pitch += 0.24 * Math.cos(wPhase * 0.9) * env
  base.fingers.forEach((fg, i) => {
   const fLag = Math.sin(wPhase - 0.65 - i * 0.22) * env
   fg.mcp += 0.22 * fLag
   fg.pip += 0.26 * Math.abs(fLag)
   fg.spread += 0.08 * fLag
  })
  return clampHandJoints(base)
 }

 if (action === 'leanBack' || action === 'chairRecline') {
  const a = ease(u / 0.42)
  const target = sampleHandPose('rest')
  target.wrist.roll = 0.22
  target.wrist.pitch = -0.10
  target.fingers.forEach((fg, i) => { fg.mcp -= 0.06; fg.pip -= 0.08; fg.spread += (i - 1.5) * 0.03 })
  return addAlive(blendHandPose(rest, target, a), 0.7)
 }

 if (action === 'scrubMouse' || action === 'mouseScrub') {
  if (side === -1) {
   const m = sampleHandPose('mouseGrip')
   const click = Math.max(0, Math.sin(t * 2.1) - 0.85) * 4
   m.fingers[0].mcp += 0.14 * click
   return addAlive(m, 0.35)
  }
  return addAlive(rest, 0.6)
 }

 if (action === 'chin' || action === 'chinThink') {
  if (side === 1) {
   return addAlive(blendHandPose(rest, sampleHandPose('chinRest'), ease(u / 0.28)), 0.35)
  }
  return addAlive(rest, 0.6)
 }

 if (action === 'tapBeat' || action === 'deskBeat') {
  if (side === -1) {
   const tap = Math.exp(-Math.pow((u - 0.28) / 0.055, 2)) + Math.exp(-Math.pow((u - 0.58) / 0.055, 2))
   const p = sampleHandPose('deskTap')
   const k = Math.min(1, tap)
   p.wrist.pitch = -0.34 * (1 - k) + 0.06 * k
   p.fingers.forEach(fg => { fg.mcp += 0.18 * k; fg.pip -= 0.10 * k })
   return clampHandJoints(p)
  }
  return addAlive(rest, 0.5)
 }

 if (action === 'openPalms' || action === 'empathyPalms') {
  return addAlive(blendHandPose(rest, sampleHandPose('openPalm'), ease(u / 0.30)), 0.6)
 }

 if (action === 'handsOff' || action === 'handsUpPause') {
  return addAlive(blendHandPose(rest, sampleHandPose('handsUp'), ease(u / 0.26)), 0.5)
 }

 if (action === 'holdPhone' || action === 'phoneCheck') {
  if (side === -1) {
   return addAlive(blendHandPose(rest, sampleHandPose('phoneGrip'), ease(u / 0.25)), 0.3)
  }
  return addAlive(rest, 0.6)
 }

 if (action === 'phoneShow') {
  return addAlive(sampleHandPose('phoneShow'), 0.2)
 }

 if (action === 'phoneEar') {
  return addAlive(sampleHandPose('phoneCall'), 0.25)
 }

 if (action === 'carrySupport' || action === 'carryBox') {
  return addAlive(sampleHandPose('carrySupport'), 0.2)
 }

 if (action === 'hesitate') {
  const a = ease(u * 2.5)
  return addAlive(blendHandPose(rest, sampleHandPose('openPalm'), a * 0.45), 0.7)
 }

 if (action === 'recoil') {
  const a = Math.sin(Math.PI * ease((u - 0.28) * 2.6))
  return clampHandJoints(blendHandPose(rest, sampleHandPose('handsUp'), Math.max(0, a)))
 }

 return addAlive(rest, 0.75)
}
