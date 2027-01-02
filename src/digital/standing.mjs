// Digital Crimes • Bíblia de Posturas e Movimentos em Pé V1 — Biomecânica a 30 fps.
// Convenção espacial do personagem (em pé sobre y = 0):
//   +Z = frente do personagem; +Y = cima; -X = lado direito (arm idx 0, side=-1); +X = lado esquerdo (arm idx 1, side=+1).
// Todos os braços relaxados pendem naturalmente ao lado das coxas (hand.y < elbow.y < 1.15, hand.y < 0.76).
// Quando `phoneMode` está definido ('read' | 'show' | 'call'), o smartphone permanece SEMPRE na vertical (retrato) via posePhoneHand().

export const STANDING_VERSION = 1
export const STANDING_FPS = 30

const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * x * (10 + x * (-15 + 6 * x)) }
const lerp = (a, b, w) => a + (b - a) * w
const lerp3 = (a, b, w) => [lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w)]

const RIGHT_HANG_AIM = { forward: [0.06, -0.98, 0.18], up: [-0.98, -0.08, 0.12] }
const LEFT_HANG_AIM  = { forward: [-0.06, -0.98, 0.18], up: [0.98, -0.08, 0.12] }

const HANG_R = { elbow: [-0.24, 0.93, -0.02], hand: [-0.22, 0.67, 0.04], action: 'rest', aim: RIGHT_HANG_AIM }
const HANG_L = { elbow: [0.24, 0.93, -0.02],  hand: [0.22, 0.68, 0.05],  action: 'rest', aim: LEFT_HANG_AIM }

function mirrorArm(a) {
 return {
  elbow: [-a.elbow[0], a.elbow[1], a.elbow[2]],
  hand: [-a.hand[0], a.hand[1], a.hand[2]],
  action: a.action,
  aim: a.aim ? {
   forward: [-a.aim.forward[0], a.aim.forward[1], a.aim.forward[2]],
   up: [-a.aim.up[0], a.aim.up[1], a.aim.up[2]]
  } : null,
  phoneMode: a.phoneMode || null
 }
}

function mirrorLeg(l) {
 return {
  hip: [-l.hip[0], l.hip[1], l.hip[2]],
  knee: [-l.knee[0], l.knee[1], l.knee[2]],
  ankle: [-l.ankle[0], l.ankle[1], l.ankle[2]],
  shoeYaw: -(l.shoeYaw || 0)
 }
}

function cloneArm(a) {
 return {
  elbow: [...a.elbow],
  hand: [...a.hand],
  action: a.action,
  aim: a.aim ? { forward: [...a.aim.forward], up: [...a.aim.up] } : null,
  phoneMode: a.phoneMode || null
 }
}

function cloneLeg(l) {
 return {
  hip: [...l.hip],
  knee: [...l.knee],
  ankle: [...l.ankle],
  shoeYaw: l.shoeYaw || 0
 }
}

// 12 posturas canônicas em pé (ST01–ST12)
export const standingPoses = {
 relaxedIdle: {
  code: 'ST01', id: 'relaxedIdle', name: 'Repouso relaxado', category: 'idle',
  when: 'Aguardando, ouvindo ou observando um cenário sem carregar objetos.',
  how: 'Leve contrapposto no quadril, joelhos destravados e braços pendendo naturalmente ao lado das coxas com as palmas voltadas para dentro.',
  anatomy: 'Mãos abaixo da linha do quadril (y ≈ 0.67), cotovelos próximos à cintura (y ≈ 0.93) e micro-respiração vertical contínua.',
  avoid: 'NUNCA deixar braços erguidos à frente do abdômen tipo zumbi/T-Rex nem ombros rígidos simétricos.',
  pelvis: { x: 0.025, y: 0.0, z: 0.0, roll: -0.025 },
  torso: { pitch: 0.015, roll: 0.025, yaw: 0.02 },
  head: { pitch: 0.0, roll: -0.02, yaw: -0.02 },
  legs: [
   { hip: [-0.085, 0.78, 0.0], knee: [-0.105, 0.44, 0.015], ankle: [-0.11, 0.09, 0.0], shoeYaw: -0.08 },
   { hip: [0.095, 0.77, 0.01], knee: [0.118, 0.44, 0.045], ankle: [0.125, 0.09, 0.03], shoeYaw: 0.14 }
  ],
  arms: [HANG_R, HANG_L],
  phoneMode: null
 },
 weightShift: {
  code: 'ST02', id: 'weightShift', name: 'Troca de peso', category: 'idle',
  when: 'Espera longa em diálogo, fila ou observação de veículo/terreno.',
  how: 'Peso do corpo oscila suavemente entre a perna esquerda e a direita com leve contra-inclinação de ombros e braços soltos.',
  anatomy: 'Deslocamento lateral orgânico (pelvis.x ±0.035) e fase de respiração descompassada dos braços.',
  avoid: 'Evitar corpo congelado em estátua ou balanço pendular mecânico rápido.',
  pelvis: { x: -0.03, y: -0.005, z: 0.0, roll: 0.035 },
  torso: { pitch: 0.01, roll: -0.03, yaw: -0.03 },
  head: { pitch: -0.01, roll: 0.025, yaw: 0.03 },
  legs: [
   { hip: [-0.092, 0.77, 0.01], knee: [-0.122, 0.44, 0.05], ankle: [-0.132, 0.09, 0.04], shoeYaw: -0.16 },
   { hip: [0.088, 0.78, 0.0], knee: [0.102, 0.44, 0.01], ankle: [0.108, 0.09, 0.0], shoeYaw: 0.06 }
  ],
  arms: [
   { elbow: [-0.25, 0.93, -0.01], hand: [-0.24, 0.67, 0.03], action: 'rest', aim: RIGHT_HANG_AIM },
   { elbow: [0.23, 0.93, -0.03], hand: [0.21, 0.68, 0.06], action: 'rest', aim: LEFT_HANG_AIM }
  ],
  phoneMode: null
 },
 handsOnHips: {
  code: 'ST03', id: 'handsOnHips', name: 'Mãos na cintura', category: 'stance',
  when: 'Avaliando um terreno vazio, surpresa prática ou postura de autoridade.',
  how: 'Cotovelos abertos para os lados, punhos apoiados firmes na linha do quadril e peito levemente erguido.',
  anatomy: 'Triângulo claro entre braços e tronco (silhueta forte mesmo em planos gerais).',
  avoid: 'Evitar cotovelos colados atrás das costas ou mãos flutuando longe do quadril.',
  pelvis: { x: 0.0, y: 0.0, z: 0.0, roll: 0.0 },
  torso: { pitch: -0.02, roll: 0.0, yaw: 0.0 },
  head: { pitch: -0.02, roll: 0.0, yaw: 0.0 },
  legs: [
   { hip: [-0.09, 0.78, 0.0], knee: [-0.12, 0.44, 0.01], ankle: [-0.135, 0.09, 0.0], shoeYaw: -0.12 },
   { hip: [0.09, 0.78, 0.0], knee: [0.12, 0.44, 0.01], ankle: [0.135, 0.09, 0.0], shoeYaw: 0.12 }
  ],
  arms: [
   { elbow: [-0.37, 0.99, 0.01], hand: [-0.20, 0.86, 0.07], action: 'rest', aim: { forward: [0.85, -0.25, 0.46], up: [-0.32, 0.56, 0.76] } },
   { elbow: [0.37, 0.99, 0.01], hand: [0.20, 0.86, 0.07], action: 'rest', aim: { forward: [-0.85, -0.25, 0.46], up: [0.32, 0.56, 0.76] } }
  ],
  phoneMode: null
 },
 armsCrossed: {
  code: 'ST04', id: 'armsCrossed', name: 'Braços cruzados', category: 'stance',
  when: 'Desconfiança, ceticismo, espera ou escuta crítica.',
  how: 'Antebraços dobram na altura inferior do peito sem atravessar o torso; um sobreposto ao outro com leve profundidade em Z.',
  anatomy: 'Mão direita repousa à frente (+Z=0.22) e esquerda logo atrás (+Z=0.20) evitando interpenetração.',
  avoid: 'NUNCA deixar as mãos atravessarem o tronco nem elevar os cotovelos acima do peito.',
  pelvis: { x: 0.015, y: 0.0, z: 0.0, roll: -0.02 },
  torso: { pitch: -0.015, roll: 0.015, yaw: -0.04 },
  head: { pitch: 0.02, roll: -0.02, yaw: 0.05 },
  legs: [
   { hip: [-0.09, 0.78, 0.0], knee: [-0.11, 0.44, 0.01], ankle: [-0.12, 0.09, 0.0], shoeYaw: -0.10 },
   { hip: [0.09, 0.78, 0.01], knee: [0.115, 0.44, 0.04], ankle: [0.125, 0.09, 0.03], shoeYaw: 0.14 }
  ],
  arms: [
   { elbow: [-0.28, 0.95, 0.11], hand: [0.14, 0.95, 0.27], action: 'rest', aim: { forward: [0.96, 0.08, 0.26], up: [-0.12, 0.98, 0.14] } },
   { elbow: [0.28, 0.95, 0.11], hand: [-0.15, 0.91, 0.24], action: 'rest', aim: { forward: [-0.96, -0.04, 0.26], up: [0.10, 0.98, 0.16] } }
  ],
  phoneMode: null
 },
 handInPocket: {
  code: 'ST05', id: 'handInPocket', name: 'Mão no bolso', category: 'idle',
  when: 'Conversa informal, calma ou escuta desarmada.',
  how: 'Uma mão repousa recolhida junto ao bolso lateral/quadril enquanto o braço oposto pende solto e natural.',
  anatomy: 'Assimetria forte entre lado esquerdo e direito quebra qualquer rigidez artificial.',
  avoid: 'Evitar espelhar os dois braços no bolso simultaneamente em cenas explicativas.',
  pelvis: { x: 0.028, y: 0.0, z: 0.0, roll: -0.03 },
  torso: { pitch: 0.01, roll: 0.025, yaw: 0.03 },
  head: { pitch: 0.0, roll: -0.03, yaw: -0.02 },
  legs: [
   { hip: [-0.088, 0.78, 0.0], knee: [-0.108, 0.44, 0.015], ankle: [-0.115, 0.09, 0.0], shoeYaw: -0.08 },
   { hip: [0.092, 0.77, 0.01], knee: [0.12, 0.44, 0.045], ankle: [0.13, 0.09, 0.03], shoeYaw: 0.16 }
  ],
  arms: [
   { elbow: [-0.27, 0.95, -0.02], hand: [-0.19, 0.77, 0.06], action: 'rest', aim: { forward: [0.42, -0.84, 0.34], up: [-0.88, -0.32, 0.34] } },
   { elbow: [0.24, 0.93, -0.02], hand: [0.23, 0.67, 0.05], action: 'rest', aim: LEFT_HANG_AIM }
  ],
  phoneMode: null
 },
 talkExplain: {
  code: 'ST06', id: 'talkExplain', name: 'Conversar explicando', category: 'gesture',
  when: 'Chamando alguém, perguntando ou explicando algo em pé.',
  how: 'Cotovelos ficam junto às costelas enquanto um ou ambos antebraços sobem até a altura baixa do peito com palmas abertas.',
  anatomy: 'Braço ativo gesticula com openPalm em sincronia sutil com a fala; nunca esticado em 90° tipo robô.',
  avoid: 'Evitar cotovelos flutuando altos ou gestos idênticos nos dois braços ao mesmo tempo.',
  pelvis: { x: 0.015, y: 0.0, z: 0.0, roll: -0.02 },
  torso: { pitch: 0.03, roll: 0.02, yaw: 0.04 },
  head: { pitch: -0.02, roll: -0.02, yaw: -0.03 },
  legs: [
   { hip: [-0.088, 0.78, 0.0], knee: [-0.108, 0.44, 0.015], ankle: [-0.115, 0.09, 0.0], shoeYaw: -0.08 },
   { hip: [0.092, 0.775, 0.01], knee: [0.115, 0.44, 0.04], ankle: [0.125, 0.09, 0.03], shoeYaw: 0.12 }
  ],
  arms: [
   { elbow: [-0.25, 0.92, 0.04], hand: [-0.24, 1.00, 0.26], action: 'openPalms', aim: { forward: [0.18, 0.28, 0.94], up: [-0.72, -0.62, 0.30] } },
   { elbow: [0.25, 0.92, 0.03], hand: [0.25, 0.96, 0.22], action: 'openPalms', aim: { forward: [-0.18, 0.24, 0.95], up: [0.72, -0.62, 0.30] } }
  ],
  phoneMode: null
 },
 pointFar: {
  code: 'ST07', id: 'pointFar', name: 'Apontar à distância', category: 'gesture',
  when: 'Indicando outro comprador, caminhão ou endereço distante em área aberta.',
  how: 'Braço ativo estende-se suavemente à frente e para o alto em linha contínua até o alvo; braço oposto pende solto ao lado da coxa.',
  anatomy: 'Indicador guia o eixo do antebraço sem ficar 100% rígido; quadril gira levemente na direção apontada.',
  avoid: 'Evitar levantar o braço oposto sem necessidade ou apontar com pulso quebrado.',
  pelvis: { x: 0.01, y: 0.0, z: 0.0, roll: -0.015 },
  torso: { pitch: 0.04, roll: 0.015, yaw: -0.08 },
  head: { pitch: -0.03, roll: 0.0, yaw: -0.05 },
  legs: [
   { hip: [-0.088, 0.78, 0.02], knee: [-0.11, 0.44, 0.05], ankle: [-0.118, 0.09, 0.04], shoeYaw: -0.14 },
   { hip: [0.09, 0.78, -0.01], knee: [0.112, 0.44, 0.0], ankle: [0.12, 0.09, -0.02], shoeYaw: 0.08 }
  ],
  arms: [
   { elbow: [-0.27, 1.07, 0.14], hand: [-0.22, 1.24, 0.44], action: 'point', aim: { forward: [0.08, 0.42, 0.90], up: [-0.24, 0.88, -0.40] } },
   HANG_L
  ],
  phoneMode: null
 },
 shrugDisbelief: {
  code: 'ST08', id: 'shrugDisbelief', name: 'Dar de ombros', category: 'gesture',
  when: 'Estranhamento, frustração ou reação ao encontrar o terreno vazio.',
  how: 'Cotovelos ficam perto da cintura enquanto os antebraços abrem lateralmente com palmas voltadas para cima e leve inclinação de cabeça.',
  anatomy: 'Mãos afastadas (x ≈ ±0.34, y ≈ 1.04) comunicam "não faz sentido" pela silhueta.',
  avoid: 'Evitar braços retos abertos para baixo como pingüim ou ombros travados.',
  pelvis: { x: 0.0, y: 0.0, z: 0.0, roll: 0.0 },
  torso: { pitch: -0.02, roll: 0.02, yaw: 0.0 },
  head: { pitch: -0.04, roll: -0.09, yaw: 0.04 },
  legs: [
   { hip: [-0.09, 0.78, 0.0], knee: [-0.115, 0.44, 0.015], ankle: [-0.125, 0.09, 0.0], shoeYaw: -0.10 },
   { hip: [0.09, 0.78, 0.0], knee: [0.115, 0.44, 0.015], ankle: [0.125, 0.09, 0.0], shoeYaw: 0.10 }
  ],
  arms: [
   { elbow: [-0.28, 0.95, 0.02], hand: [-0.34, 1.04, 0.24], action: 'openPalms', aim: { forward: [-0.36, 0.22, 0.90], up: [-0.62, -0.74, -0.26] } },
   { elbow: [0.28, 0.95, 0.02], hand: [0.34, 1.04, 0.24], action: 'openPalms', aim: { forward: [0.36, 0.22, 0.90], up: [0.62, -0.74, -0.26] } }
  ],
  phoneMode: null
 },
 phoneReadStand: {
  code: 'ST09', id: 'phoneReadStand', name: 'Ler celular em pé', category: 'phone',
  when: 'Conferindo recibo, chamada ou mapa no smartphone em pé.',
  how: 'Braço ativo segura o aparelho VERTICAL (retrato) na altura do peito voltado para o próprio rosto; braço livre pende solto ao lado da coxa.',
  anatomy: 'Aplica automaticamente posePhoneHand(rig, phone, "read") garantindo eixo +Y para cima e câmeras voltadas para fora.',
  avoid: 'NUNCA segurar o smartphone na horizontal ou deixar o braço livre flutuando à frente.',
  pelvis: { x: 0.022, y: 0.0, z: 0.0, roll: -0.02 },
  torso: { pitch: 0.03, roll: 0.02, yaw: 0.02 },
  head: { pitch: 0.14, roll: -0.03, yaw: -0.04 },
  legs: [
   { hip: [-0.088, 0.78, 0.0], knee: [-0.108, 0.44, 0.015], ankle: [-0.115, 0.09, 0.0], shoeYaw: -0.08 },
   { hip: [0.092, 0.77, 0.01], knee: [0.118, 0.44, 0.045], ankle: [0.125, 0.09, 0.03], shoeYaw: 0.14 }
  ],
  arms: [
   { elbow: [-0.26, 0.95, 0.14], hand: [-0.17, 1.13, 0.35], action: 'phoneGrip', phoneMode: 'read' },
   HANG_L
  ],
  phoneMode: 'read'
 },
 phoneShowStand: {
  code: 'ST10', id: 'phoneShowStand', name: 'Mostrar celular em pé', category: 'phone',
  when: 'Mostrando uma foto, anúncio ou videochamada para alguém ou para a câmera.',
  how: 'Braço ativo ergue o celular VERTICAL (retrato) à frente do ombro com a tela limpa voltada para fora; braço oposto relaxado ao lado do corpo.',
  anatomy: 'Aplica posePhoneHand(rig, phone, "show") mantendo o aparelho 100% em pé (+Y) sem rotação dupla.',
  avoid: 'NUNCA deixar o celular deitado na horizontal nem tampar o texto com os dedos.',
  pelvis: { x: 0.015, y: 0.0, z: 0.0, roll: -0.015 },
  torso: { pitch: 0.01, roll: 0.015, yaw: -0.03 },
  head: { pitch: 0.0, roll: -0.02, yaw: 0.02 },
  legs: [
   { hip: [-0.088, 0.78, 0.0], knee: [-0.11, 0.44, 0.015], ankle: [-0.115, 0.09, 0.0], shoeYaw: -0.08 },
   { hip: [0.092, 0.775, 0.01], knee: [0.115, 0.44, 0.04], ankle: [0.125, 0.09, 0.03], shoeYaw: 0.14 }
  ],
  arms: [
   { elbow: [-0.28, 1.00, 0.12], hand: [-0.21, 1.24, 0.35], action: 'phoneShow', phoneMode: 'show' },
   HANG_L
  ],
  phoneMode: 'show'
 },
 phoneCallStand: {
  code: 'ST11', id: 'phoneCallStand', name: 'Ligação em pé', category: 'phone',
  when: 'Atendendo chamada telefônica em pé sem viva-voz.',
  how: 'Aparelho vertical encostado junto à bochecha/ouvido; braço oposto pende solto ou gesticula discretamente.',
  anatomy: 'Aplica posePhoneHand(rig, phone, "call") com tela para dentro e traseira/câmeras visíveis para fora.',
  avoid: 'NUNCA atravessar o telefone diagonalmente no rosto nem erguer os dedos acima do olho.',
  pelvis: { x: -0.02, y: 0.0, z: 0.0, roll: 0.02 },
  torso: { pitch: 0.01, roll: -0.02, yaw: 0.02 },
  head: { pitch: -0.02, roll: 0.04, yaw: 0.0 },
  legs: [
   { hip: [-0.088, 0.78, 0.0], knee: [-0.108, 0.44, 0.015], ankle: [-0.115, 0.09, 0.0], shoeYaw: -0.08 },
   { hip: [0.092, 0.775, 0.01], knee: [0.115, 0.44, 0.04], ankle: [0.125, 0.09, 0.03], shoeYaw: 0.12 }
  ],
  arms: [
   { elbow: [-0.37, 1.12, 0.08], hand: [-0.31, 1.41, 0.08], action: 'phoneEar', phoneMode: 'call' },
   HANG_L
  ],
  phoneMode: 'call'
 },
 leanInspect: {
  code: 'ST12', id: 'leanInspect', name: 'Inclinar / abaixar', category: 'action',
  when: 'Abaixando até a altura de uma criança ou inclinando-se para inspecionar um objeto.',
  how: 'Tronco inclina suavemente à frente enquanto o quadril desce (opts.crouch 0..1) e os joelhos flexionam mantendo os pés plantados no chão.',
  anatomy: 'Pés fixos em y = 0; joelhos avançam em +Z proporcionalmente ao agachamento leve.',
  avoid: 'Evitar dobrar só a coluna mantendo pernas completamente esticadas ou flutuar acima do chão.',
  pelvis: { x: 0.0, y: -0.02, z: -0.03, roll: 0.0 },
  torso: { pitch: 0.15, roll: 0.0, yaw: 0.0 },
  head: { pitch: -0.08, roll: 0.0, yaw: 0.0 },
  legs: [
   { hip: [-0.09, 0.76, -0.03], knee: [-0.11, 0.43, 0.08], ankle: [-0.115, 0.09, 0.0], shoeYaw: -0.08 },
   { hip: [0.09, 0.76, -0.01], knee: [0.115, 0.43, 0.11], ankle: [0.12, 0.09, 0.04], shoeYaw: 0.12 }
  ],
  arms: [
   { elbow: [-0.24, 0.90, 0.04], hand: [-0.20, 0.67, 0.14], action: 'rest', aim: RIGHT_HANG_AIM },
   { elbow: [0.24, 0.90, 0.04], hand: [0.20, 0.67, 0.14], action: 'rest', aim: LEFT_HANG_AIM }
  ],
  phoneMode: null
 }
}

export const standingMotions = {
 relaxedIdle:    { code: 'SM01', id: 'relaxedIdle',    name: 'Respiração em repouso',   pose: 'relaxedIdle',    frames: [12, 60, 12], note: 'Contrapposto leve com respiração e braços soltos ao lado das coxas.' },
 weightShift:    { code: 'SM02', id: 'weightShift',    name: 'Transferência de peso',   pose: 'weightShift',    frames: [18, 64, 18], note: 'Alterna o apoio entre as pernas em espera prolongada.' },
 handsOnHips:    { code: 'SM03', id: 'handsOnHips',    name: 'Apoiar mãos na cintura',  pose: 'handsOnHips',    frames: [12, 48, 14], note: 'Sobe cotovelos e estabiliza mãos no quadril com firmeza.' },
 armsCrossed:    { code: 'SM04', id: 'armsCrossed',    name: 'Cruzar os braços',        pose: 'armsCrossed',    frames: [14, 52, 14], note: 'Dobras sucessivas sem atravessar o peito.' },
 handInPocket:   { code: 'SM05', id: 'handInPocket',   name: 'Descansar mão no bolso',  pose: 'handInPocket',   frames: [12, 54, 12], note: 'Assimetria casual mantendo braço oposto relaxado.' },
 talkExplain:    { code: 'SM06', id: 'talkExplain',    name: 'Gesticular falando',      pose: 'talkExplain',    frames: [10, 44, 12], note: 'Antebraços sobem até a altura do peito com cadência de fala.' },
 pointFar:       { code: 'SM07', id: 'pointFar',       name: 'Apontar alvo distante',   pose: 'pointFar',       frames: [10, 40, 12], note: 'Braço ativo alinha ombro-indicador; oposto permanece baixo.' },
 shrugDisbelief: { code: 'SM08', id: 'shrugDisbelief', name: 'Reagir dando de ombros',  pose: 'shrugDisbelief', frames: [10, 36, 14], note: 'Abre antebraços e inclina levemente a cabeça.' },
 phoneReadStand: { code: 'SM09', id: 'phoneReadStand', name: 'Consultar celular em pé', pose: 'phoneReadStand', frames: [12, 48, 12], note: 'Celular vertical voltado ao rosto; outro braço solto.' },
 phoneShowStand: { code: 'SM10', id: 'phoneShowStand', name: 'Exibir celular em pé',    pose: 'phoneShowStand', frames: [10, 42, 12], note: 'Celular vertical voltado à câmera/interlocutor.' },
 phoneCallStand: { code: 'SM11', id: 'phoneCallStand', name: 'Atender ligação em pé',   pose: 'phoneCallStand', frames: [12, 54, 12], note: 'Celular vertical encostado junto ao ouvido.' },
 leanInspect:    { code: 'SM12', id: 'leanInspect',    name: 'Inclinar / agachar leve',  pose: 'leanInspect',    frames: [14, 46, 14], note: 'Pés fixos em y = 0 enquanto quadril e joelhos flexionam.' }
}

export function sampleStandingPose(id = 'relaxedIdle', t = 0, opts = {}) {
 const base = standingPoses[id]
 if (!base) throw new Error('Unknown standing pose: ' + id)
 const seed = opts.seed ?? 0
 const mirror = !!opts.mirror
 const crouch = Math.max(0, Math.min(1, opts.crouch ?? 0))
 const talking = !!opts.talking
 const phase = t + seed * 1.73
 const breath = Math.sin(phase * 2.1) * 0.008
 const sway = Math.sin(phase * 0.95) * (id === 'weightShift' ? 0.032 : 0.010)
 const armSway = Math.sin(phase * 1.35) * 0.008
 const talkBounce = talking ? Math.sin(phase * 7.2) * 0.018 : 0

 const pelvis = {
  x: base.pelvis.x + sway,
  y: base.pelvis.y - crouch * 0.24 + breath * 0.4,
  z: base.pelvis.z - crouch * 0.05,
  roll: base.pelvis.roll - sway * 0.65
 }
 const torso = {
  pitch: base.torso.pitch + crouch * 0.14 + breath * 0.6,
  roll: base.torso.roll + sway * 0.45,
  yaw: base.torso.yaw + Math.sin(phase * 0.7) * 0.018
 }
 const head = {
  pitch: base.head.pitch - crouch * 0.08 + Math.sin(phase * 1.4) * 0.014,
  roll: base.head.roll - sway * 0.35,
  yaw: base.head.yaw + Math.sin(phase * 0.85) * 0.025
 }

 let legs = base.legs.map(cloneLeg)
 for (const l of legs) {
  l.hip[0] += pelvis.x
  l.hip[1] += pelvis.y
  l.hip[2] += pelvis.z
  l.knee[0] += pelvis.x * 0.45
  l.knee[1] = Math.max(0.24, l.knee[1] - crouch * 0.12)
  l.knee[2] += crouch * 0.14
 }

 let arms = base.arms.map((a, idx) => {
  const c = cloneArm(a)
  const sideS = idx === 0 ? -1 : 1
  if (c.action === 'rest') {
   c.hand[0] += sway * 0.25 + armSway * sideS * 0.3
   c.hand[1] += breath * 0.6
   c.hand[2] += Math.sin(phase * 1.15 + idx * 1.4) * 0.008
  } else if (c.action === 'openPalms' || c.action === 'point') {
   c.hand[1] += talkBounce * (idx === 0 ? 1 : -0.5) + breath
   c.elbow[1] += talkBounce * 0.3
  } else if (c.phoneMode) {
   c.hand[1] += breath * 0.5
  }
  return c
 })

 if (mirror) {
  pelvis.x = -pelvis.x
  pelvis.roll = -pelvis.roll
  torso.roll = -torso.roll
  torso.yaw = -torso.yaw
  head.roll = -head.roll
  head.yaw = -head.yaw
  legs = [mirrorLeg(legs[1]), mirrorLeg(legs[0])]
  arms = [mirrorArm(arms[1]), mirrorArm(arms[0])]
 }

 const phoneArmIndex = arms.findIndex(a => !!a.phoneMode)
 return {
  id: base.id,
  pelvis,
  torso,
  head,
  legs,
  arms,
  phoneMode: phoneArmIndex >= 0 ? arms[phoneArmIndex].phoneMode : null,
  phoneArmIndex: phoneArmIndex >= 0 ? phoneArmIndex : -1
 }
}

export function blendStandingPose(a, b, w = 0.5) {
 const k = ease(w)
 const blendArm = (x, y) => ({
  elbow: lerp3(x.elbow, y.elbow, k),
  hand: lerp3(x.hand, y.hand, k),
  action: k < 0.5 ? x.action : y.action,
  aim: (x.aim && y.aim) ? { forward: lerp3(x.aim.forward, y.aim.forward, k), up: lerp3(x.aim.up, y.aim.up, k) } : (k < 0.5 ? x.aim : y.aim),
  phoneMode: k < 0.5 ? x.phoneMode : y.phoneMode
 })
 const blendLeg = (x, y) => ({
  hip: lerp3(x.hip, y.hip, k),
  knee: lerp3(x.knee, y.knee, k),
  ankle: lerp3(x.ankle, y.ankle, k),
  shoeYaw: lerp(x.shoeYaw || 0, y.shoeYaw || 0, k)
 })
 const arms = [blendArm(a.arms[0], b.arms[0]), blendArm(a.arms[1], b.arms[1])]
 const phoneArmIndex = arms.findIndex(arm => !!arm.phoneMode)
 return {
  id: k < 0.5 ? a.id : b.id,
  pelvis: {
   x: lerp(a.pelvis.x, b.pelvis.x, k),
   y: lerp(a.pelvis.y, b.pelvis.y, k),
   z: lerp(a.pelvis.z, b.pelvis.z, k),
   roll: lerp(a.pelvis.roll, b.pelvis.roll, k)
  },
  torso: {
   pitch: lerp(a.torso.pitch, b.torso.pitch, k),
   roll: lerp(a.torso.roll, b.torso.roll, k),
   yaw: lerp(a.torso.yaw, b.torso.yaw, k)
  },
  head: {
   pitch: lerp(a.head.pitch, b.head.pitch, k),
   roll: lerp(a.head.roll, b.head.roll, k),
   yaw: lerp(a.head.yaw, b.head.yaw, k)
  },
  legs: [blendLeg(a.legs[0], b.legs[0]), blendLeg(a.legs[1], b.legs[1])],
  arms,
  phoneMode: phoneArmIndex >= 0 ? arms[phoneArmIndex].phoneMode : null,
  phoneArmIndex: phoneArmIndex >= 0 ? phoneArmIndex : -1
 }
}

export function applyStandingPose(actor, poseState, helpers = {}) {
 const { linkRod, poseArm, posePhone, V3, t = 0, u = 0.5, phoneRoot = null, phoneYaw = 0, phonePitch, armOverrides = null } = helpers
 if (!actor || !poseState || !linkRod || !V3) return

 // 1. Pernas plantadas em y = 0
 for (let i = 0; i < 2; i++) {
  const leg = actor.legs?.[i]
  const lp = poseState.legs[i]
  if (!leg || !lp) continue
  linkRod(leg.l1, new V3(...lp.hip), new V3(...lp.knee))
  linkRod(leg.l2, new V3(...lp.knee), new V3(...lp.ankle))
  if (leg.shoe) {
   leg.shoe.position.set(lp.ankle[0], 0.072, lp.ankle[2] + 0.066)
   leg.shoe.rotation.y = lp.shoeYaw || 0
  }
 }

 // 2. Tronco / pelve (usa actor.body se existir para manter roupas/crachá/cabeça unidos)
 if (actor.body) {
  actor.body.position.set(poseState.pelvis.x, poseState.pelvis.y, poseState.pelvis.z)
  actor.body.rotation.set(poseState.torso.pitch, poseState.torso.yaw, poseState.torso.roll, 'YXZ')
 } else if (actor.torso) {
  actor.torso.position.x = poseState.pelvis.x
  actor.torso.position.y = 1.01 + poseState.pelvis.y
  actor.torso.rotation.set(poseState.torso.pitch, poseState.torso.yaw, poseState.torso.roll, 'YXZ')
 }

 // 3. Cabeça
 if (actor.h) {
  if (actor.body) {
   actor.h.position.set(0, 1.52, 0)
  } else {
   actor.h.position.set(poseState.pelvis.x, 1.52 + poseState.pelvis.y, poseState.pelvis.z)
  }
  actor.h.rotation.set(poseState.head.pitch, poseState.head.yaw, poseState.head.roll, 'YXZ')
 }

 // 4. Braços e smartphone vertical opcional
 for (let i = 0; i < 2; i++) {
  const ov = armOverrides?.[i]
  const spec = ov ? { ...poseState.arms[i], ...ov } : poseState.arms[i]
  const hp = new V3(...spec.hand)
  const ep = new V3(...spec.elbow)
  if (spec.phoneMode && phoneRoot && posePhone) {
   posePhone(actor, i, hp, ep, phoneRoot, spec.phoneMode, { yaw: phoneYaw, pitch: phonePitch, t, u })
  } else if (poseArm) {
   poseArm(actor, i, hp, ep, spec.action || 'rest', u, t, spec.aim || null)
  }
 }
}
