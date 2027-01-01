// Digital Crimes • Bíblia de Mãos (Hand Bible) — Biomecânica e poses anatômicas a 30 fps.
// Convenção local da mão: +Z aponta do pulso para a ponta dos dedos; +Y = dorso; -Y = palma.
// Lado interno (polegar) = -side; lado externo (mindinho) = +side.
// Flexão positiva (mcp, pip, dip > 0) fecha o dedo para a palma (-Y) pela regra da mão direita.

export const HAND_VERSION = 1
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

function makePose(code, id, name, when, how, anatomy, wrist, fingers, thumb) {
 return { code, id, name, when, how, anatomy, wrist, fingers, thumb }
}

// 12 poses canônicas com cascata anatômica natural (indicador < médio < anelar < mindinho no repouso)
export const handPoses = {
 rest: makePose(
  'H01', 'rest', 'Repouso natural',
  'Mão relaxada sobre a mesa, apoiada no colo ou aguardando uma fala.',
  'Pulso levemente estendido. Os dedos formam uma cascata progressiva: o indicador curva menos e o mindinho curva mais.',
  'Cascata fisiológica: MCP 0.28 → 0.56 rad; PIP 0.30 → 0.58 rad; polegar relaxado em semi-oposição.',
  { pitch: -0.06, roll: 0.14, yaw: 0.0 },
  [f(0.28, 0.30, 0.18, -0.05), f(0.36, 0.38, 0.24, -0.01), f(0.46, 0.48, 0.30, 0.03), f(0.56, 0.58, 0.36, 0.07)],
  { oppose: 0.42, mcp: 0.20, ip: 0.16, pitch: 0.12 }
 ),
 typeArch: makePose(
  'H02', 'typeArch', 'Arco de digitação',
  'Mãos posicionadas sobre a fileira base do teclado prontas para tocar as teclas.',
  'Pulso neutro e ligeiramente elevado. Os dedos formam arco firme para que a ponta atinja cada tecla sem chapar a palma.',
  'PIP flexionada entre 0.68 e 0.84 rad; polegar paira sobre a barra de espaço.',
  { pitch: -0.14, roll: 0.04, yaw: 0.0 },
  [f(0.42, 0.72, 0.46, -0.05), f(0.46, 0.78, 0.50, 0.00), f(0.48, 0.80, 0.52, 0.05), f(0.52, 0.84, 0.54, 0.10)],
  { oppose: 0.36, mcp: 0.16, ip: 0.14, pitch: 0.24 }
 ),
 mouseGrip: makePose(
  'H03', 'mouseGrip', 'Apoio no mouse',
  'Conduzindo o cursor, revisando logs ou clicando em confirmações.',
  'Palma côncava moldada ao corpo do mouse. Indicador e médio repousam sobre os botões; polegar e anelar estabilizam as laterais.',
  'Arco palmar suave (MCP 0.36–0.52), leve adução lateral e polegar abraçando o lado interno.',
  { pitch: -0.08, roll: 0.12, yaw: -0.04 },
  [f(0.36, 0.46, 0.28, -0.04), f(0.40, 0.50, 0.32, 0.01), f(0.52, 0.62, 0.40, 0.06), f(0.62, 0.70, 0.44, 0.08)],
  { oppose: 0.68, mcp: 0.30, ip: 0.22, pitch: 0.20 }
 ),
 point: makePose(
  'H04', 'point', 'Apontar pista',
  'Indicando um gráfico, registro, data ou linha no monitor ou no papel.',
  'Indicador estendido com leve curvatura humana (~8°). Demais dedos dobram progressivamente em cascata e o polegar firma o dedo médio.',
  'Nunca usar dedo 100% reto: MCP 0.06 / PIP 0.12 no indicador evitam aparência robótica.',
  { pitch: -0.10, roll: 0.22, yaw: 0.0 },
  [f(0.06, 0.12, 0.06, -0.04), f(0.95, 1.25, 0.78, 0.02), f(1.10, 1.38, 0.88, 0.05), f(1.22, 1.48, 0.94, 0.08)],
  { oppose: 0.58, mcp: 0.34, ip: 0.26, pitch: -0.14 }
 ),
 openPalm: makePose(
  'H05', 'openPalm', 'Palma aberta (explicar)',
  'Explicando um raciocínio, demonstrando transparência ou acalmando um passageiro.',
  'Antebraço supinado com palma voltada para cima/frente, dedos gentilmente abertos em leque e pontas suavemente relaxadas.',
  'Spread positivo/negativo orgânico (-0.16 → +0.16 rad); flexão mínima mantendo volume vivo.',
  { pitch: -0.22, roll: 1.05, yaw: 0.0 },
  [f(0.10, 0.18, 0.10, -0.14), f(0.14, 0.22, 0.12, -0.03), f(0.20, 0.28, 0.16, 0.07), f(0.26, 0.34, 0.20, 0.16)],
  { oppose: 0.24, mcp: 0.08, ip: 0.08, pitch: -0.18 }
 ),
 pinchMic: makePose(
  'H06', 'pinchMic', 'Ajustar microfone',
  'Falando algo decisivo pelo rádio ou posicionando o microfone do headset.',
  'Pinça precisa entre ponta do polegar e do indicador; médio, anelar e mindinho acompanham em cascata aberta para equilibrar o gesto.',
  'Polegar em alta oposição (1.06 rad) encontrando indicador em arco suave (MCP 0.52 / PIP 0.74).',
  { pitch: 0.18, roll: 0.65, yaw: 0.08 },
  [f(0.52, 0.74, 0.52, -0.04), f(0.68, 0.86, 0.54, 0.02), f(0.84, 0.98, 0.62, 0.06), f(0.98, 1.08, 0.68, 0.10)],
  { oppose: 1.06, mcp: 0.44, ip: 0.48, pitch: 0.34 }
 ),
 phoneGrip: makePose(
  'H07', 'phoneGrip', 'Segurar smartphone',
  'Exibindo a tela de um celular para alguém ou para a câmera.',
  'Os quatro dedos envolvem a lateral e o verso do aparelho sem invadir a tela; o polegar trava a borda oposta.',
  'Dedo médio/anelar mais flexionados (PIP 1.18–1.28 rad) formando o berço firme na traseira do aparelho.',
  { pitch: 0.06, roll: 0.18, yaw: 0.0 },
  [f(0.68, 1.04, 0.68, -0.03), f(0.82, 1.18, 0.76, 0.01), f(0.90, 1.24, 0.80, 0.04), f(0.98, 1.30, 0.84, 0.07)],
  { oppose: 0.96, mcp: 0.38, ip: 0.34, pitch: 0.18 }
 ),
 phoneCall: makePose(
  'H08', 'phoneCall', 'Celular no ouvido',
  'Durante ligação telefônica (ex.: André conversando com Bia).',
  'Pegada relaxada nas bordas laterais com a tela voltada para o ouvido; câmera traseira e costas do aparelho ficam livres para a câmera.',
  'Flexão envolvente suave (MCP 0.60–0.88) com polegar baixo sustentando o corpo do smartphone.',
  { pitch: 0.12, roll: 0.45, yaw: 0.06 },
  [f(0.60, 0.92, 0.56, -0.02), f(0.70, 1.06, 0.64, 0.02), f(0.78, 1.14, 0.70, 0.05), f(0.88, 1.22, 0.76, 0.08)],
  { oppose: 0.88, mcp: 0.32, ip: 0.28, pitch: 0.22 }
 ),
 chinRest: makePose(
  'H09', 'chinRest', 'Mão no queixo',
  'Pausa analítica, desconfiança ou reflexão antes de concluir uma hipótese.',
  'Indicador dobrado apoia o contorno do maxilar, polegar sobe suave pela lateral da bochecha e os dedos inferiores recolhem.',
  'Assimetria clara entre indicador sustentador (PIP 0.66) e dedos recolhidos (PIP 1.25–1.42).',
  { pitch: 0.30, roll: 0.28, yaw: 0.0 },
  [f(0.50, 0.66, 0.38, -0.04), f(0.88, 1.22, 0.78, 0.01), f(1.04, 1.34, 0.86, 0.04), f(1.16, 1.42, 0.92, 0.07)],
  { oppose: 0.30, mcp: 0.14, ip: 0.18, pitch: -0.22 }
 ),
 deskTap: makePose(
  'H10', 'deskTap', 'Batida rítmica na mesa',
  'Marcando o ritmo sincronizado de rajadas ou pausas de investigação.',
  'Pulso arma a subida antecipada antes de descer; dedos arqueados tocam o tampo juntos e amortecem no impacto.',
  'Indicador e médio alinhados para toque nítido; anelar e mindinho ligeiramente mais curvados.',
  { pitch: -0.28, roll: 0.05, yaw: 0.0 },
  [f(0.32, 0.44, 0.24, -0.04), f(0.36, 0.48, 0.26, 0.00), f(0.52, 0.66, 0.38, 0.04), f(0.64, 0.76, 0.44, 0.08)],
  { oppose: 0.38, mcp: 0.18, ip: 0.14, pitch: 0.16 }
 ),
 tensionShake: makePose(
  'H11', 'tensionShake', 'Sacudir tensão',
  'Parar de digitar em momento de estresse e sacudir as mãos para soltar a musculatura.',
  'Dedos frouxos acompanham o balanço do pulso com atraso de fase: primeiro gira o pulso, milissegundos depois cedem as pontas.',
  'Molas de flexão soltas (0.24–0.64 rad) com abertura leve e pronação/supinação oscilante.',
  { pitch: 0.22, roll: -0.45, yaw: 0.10 },
  [f(0.24, 0.34, 0.20, -0.10), f(0.32, 0.42, 0.26, -0.02), f(0.42, 0.54, 0.32, 0.06), f(0.52, 0.64, 0.38, 0.14)],
  { oppose: 0.26, mcp: 0.14, ip: 0.12, pitch: -0.08 }
 ),
 carrySupport: makePose(
  'H12', 'carrySupport', 'Apoio de objeto',
  'Lia ou André segurando a base da caixa do bolo de aniversário ou um bilhete.',
  'Palma virada para cima formando prateleira estável; dedos curvam suavemente abraçando a borda inferior sem perfurar a caixa.',
  'Supinação plena (~1.35 rad) e curvatura suave nas falanges distais para contato real.',
  { pitch: -0.18, roll: 1.35, yaw: 0.0 },
  [f(0.22, 0.36, 0.22, -0.08), f(0.26, 0.40, 0.24, -0.01), f(0.30, 0.44, 0.28, 0.05), f(0.36, 0.50, 0.32, 0.11)],
  { oppose: 0.45, mcp: 0.22, ip: 0.18, pitch: 0.06 }
 )
}

export const handMotions = {
 typeFlow: { code: 'HM01', id: 'typeFlow', name: 'Digitação articulada', pose: 'typeArch', frames: [6, 48, 8], note: 'Cada dedo golpeia de forma independente com contra-equilíbrio nos dedos adjacentes.' },
 micAdjust: { code: 'HM02', id: 'micAdjust', name: 'Ajustar microfone', pose: 'pinchMic', frames: [10, 32, 12], note: 'Mão direita sobe em arco, pinça o microfone próximo à boca e acomoda de volta.' },
 screenPoint: { code: 'HM03', id: 'screenPoint', name: 'Apontar para a tela', pose: 'point', frames: [9, 36, 12], note: 'O pulso lidera o alcance; o indicador termina de estender 3 quadros depois.' },
 tensionRelease: { code: 'HM04', id: 'tensionRelease', name: 'Aliviar tensão', pose: 'tensionShake', frames: [8, 36, 14], note: 'Pulso pronado/supinado rapidamente enquanto os dedos seguem com atraso inercial.' },
 chairRecline: { code: 'HM05', id: 'chairRecline', name: 'Relaxar na cadeira', pose: 'openPalm', frames: [16, 44, 16], note: 'Cadeira e tronco reclinam enquanto as mãos soltam o teclado em cascata suave.' },
 mouseScrub: { code: 'HM06', id: 'mouseScrub', name: 'Varrer log no mouse', pose: 'mouseGrip', frames: [8, 42, 10], note: 'Deslize contínuo do antebraço mantendo os dedos moldados à carcaça do mouse.' },
 phoneCheck: { code: 'HM07', id: 'phoneCheck', name: 'Ler celular', pose: 'phoneGrip', frames: [10, 30, 12], note: 'Tela voltada para o personagem; o público vê a traseira com as câmeras e os dedos.' },
 phoneShow: { code: 'HM08', id: 'phoneShow', name: 'Mostrar celular', pose: 'phoneGrip', frames: [10, 32, 12], note: 'Giro suave do pulso apresenta a tela limpa para a câmera sem tampar o texto.' },
 phoneEar: { code: 'HM09', id: 'phoneEar', name: 'Atender ligação', pose: 'phoneCall', frames: [10, 42, 12], note: 'Aparelho encostado ao ouvido com a tela para dentro e pegada lateral firme.' },
 empathyPalms: { code: 'HM10', id: 'empathyPalms', name: 'Palmas abertas', pose: 'openPalm', frames: [12, 34, 14], note: 'Antebraços giram suavemente para cima enfatizando sinceridade ou explicação.' },
 chinThink: { code: 'HM11', id: 'chinThink', name: 'Refletir no queixo', pose: 'chinRest', frames: [12, 40, 14], note: 'Indicador dobra até o queixo; ombros e respiração desaceleram.' },
 deskBeat: { code: 'HM12', id: 'deskBeat', name: 'Marcar compasso', pose: 'deskTap', frames: [8, 30, 10], note: 'Duas batidas nítidas com antecipação de pulso antes de cada toque.' }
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
 // Micro respiração orgânica (nunca deixar mão congelada como estátua)
 const addAlive = (s, amp = 1) => {
  const w = Math.sin(t * 2.4 + side * 1.3) * 0.028 * amp
  s.wrist.pitch += w * 0.7
  s.fingers.forEach((fg, i) => {
   fg.mcp += w * (0.6 + i * 0.14)
   fg.pip += Math.sin(t * 2.9 + i * 0.5 + side) * 0.022 * amp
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
    // Dedo ativo se estende um pouco e mergulha com a ponta sobre a tecla
    fg.mcp += 0.28 * press
    fg.pip -= 0.16 * press
    fg.dip += 0.18 * press
   } else {
    // Dedos vizinhos fazem leve contra-equilíbrio alternado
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
  if (side === -1) {
   const lead = ease(u / 0.24)
   const lag = ease((u - 0.05) / 0.24) // dedos chegam depois do pulso
   const target = sampleHandPose('pinchMic')
   const out = blendHandPose(rest, target, lag)
   out.wrist.pitch = rest.wrist.pitch + (target.wrist.pitch - rest.wrist.pitch) * lead
   out.wrist.roll = rest.wrist.roll + (target.wrist.roll - rest.wrist.roll) * lead
   const micro = Math.sin(t * 5.2) * 0.04 * lead
   out.fingers[0].mcp += micro
   out.thumb.ip += micro * 0.8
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
   return addAlive(out, 0.6)
  }
  return addAlive(rest, 0.8)
 }

 if (action === 'shakeTension' || action === 'tensionRelease') {
  const env = ease(u / 0.16) * (1 - ease((u - 0.82) / 0.18))
  const base = blendHandPose(rest, sampleHandPose('tensionShake'), env)
  // Wrist-lead / finger-lag: o pulso oscila na frente e os dedos seguem atrasados!
  const wPhase = t * 24 + side * 1.4
  base.wrist.roll += 0.72 * Math.sin(wPhase) * env
  base.wrist.pitch += 0.28 * Math.cos(wPhase * 0.9) * env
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
  target.wrist.roll = 0.55
  target.wrist.pitch = -0.18
  target.fingers.forEach((fg, i) => { fg.mcp -= 0.08; fg.pip -= 0.10; fg.spread += (i - 1.5) * 0.04 })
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
   return addAlive(blendHandPose(rest, sampleHandPose('chinRest'), ease(u / 0.28)), 0.45)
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
  const a = ease(u / 0.30)
  return addAlive(blendHandPose(rest, sampleHandPose('openPalm'), a), 0.8)
 }

 if (action === 'handsOff') {
  const a = ease(u / 0.30)
  const target = sampleHandPose('openPalm')
  target.wrist.roll = 0.65
  target.wrist.pitch = -0.14
  return addAlive(blendHandPose(rest, target, a * 0.75), 0.7)
 }

 if (action === 'holdPhone' || action === 'phoneCheck' || action === 'phoneShow') {
  if (side === -1) {
   return addAlive(blendHandPose(rest, sampleHandPose('phoneGrip'), ease(u / 0.25)), 0.35)
  }
  return addAlive(rest, 0.6)
 }

 if (action === 'phoneEar') {
  return addAlive(sampleHandPose('phoneCall'), 0.3)
 }

 if (action === 'carrySupport') {
  return addAlive(sampleHandPose('carrySupport'), 0.25)
 }

 if (action === 'hesitate') {
  const a = ease(u * 2.5)
  const p = blendHandPose(rest, sampleHandPose('openPalm'), a * 0.4)
  return addAlive(p, 0.8)
 }

 if (action === 'recoil') {
  const a = Math.sin(Math.PI * ease((u - 0.34) * 3))
  const p = sampleHandPose('openPalm')
  p.wrist.pitch = -0.28 * a
  return clampHandJoints(blendHandPose(rest, p, Math.max(0, a)))
 }

 return addAlive(rest, 0.75)
}
