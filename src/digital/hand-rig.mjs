// Digital Crimes • Rig 3D articulado de mão humana V2 (root orientado → wristPivot → palma esférica → 4 dedos → polegar).
import { clampHandJoints, sampleHandPose, sampleHandMotion } from './hands.mjs'

// Proporções humanas relativas (médio > indicador ≈ anelar > mindinho)
const FINGER_SPECS = [
 { id: 'index',  x: -0.029, z: 0.088, r: 0.0112, len: [0.042, 0.029, 0.022] },
 { id: 'middle', x: -0.009, z: 0.092, r: 0.0118, len: [0.047, 0.033, 0.024] },
 { id: 'ring',   x:  0.011, z: 0.089, r: 0.0112, len: [0.043, 0.030, 0.022] },
 { id: 'pinky',  x:  0.030, z: 0.082, r: 0.0098, len: [0.034, 0.023, 0.019] }
]

export function buildArticulatedHand({ T, parent, skinMat, outlineMat, side = -1, scale = 1 }) {
 const root = new T.Group()
 root.name = 'hand'
 root.scale.setScalar(scale)
 if (parent) parent.add(root)

 // Pivô de micro-flexão do pulso desacoplado da orientação base do antebraço (root)
 const wristPivot = new T.Group()
 wristPivot.name = 'hand'
 root.add(wristPivot)

 const cyl = (rTop, rBot, h) => new T.CylinderGeometry(rTop, rBot, h, 10)
 const sph = r => new T.SphereGeometry(r, 10, 8)
 const addPart = (geo, x, y, z, rx = 0, ry = 0, rz = 0, p = wristPivot, edge = 0.052) => {
  const m = new T.Mesh(geo, skinMat)
  m.position.set(x, y, z)
  m.rotation.set(rx, ry, rz)
  m.castShadow = m.receiveShadow = true
  m.name = 'hand'
  if (outlineMat && edge > 0) {
   const s = new T.Mesh(geo, outlineMat)
   s.scale.setScalar(1 + edge)
   s.name = 'hand'
   m.add(s)
  }
  p.add(m)
  return m
 }

 // Punho arredondado conectando suavemente ao antebraço
 addPart(sph(0.029), 0, 0, 0.008, 0, 0, 0, wristPivot, 0.06).scale.set(1.12, 0.72, 1.0)

 // Palma anatômica afilada sem tampas planas (esfera achatada evita linha de corte nos nós dos dedos)
 const palm = addPart(sph(0.044), 0, 0, 0.049, 0, 0, 0, wristPivot, 0.055)
 palm.scale.set(0.95, 0.43, 1.08)

 // Arcada suave dos nós (MCP ridge) para unir os 4 dedos organicamente (sem contorno interno)
 const ridge = addPart(sph(0.038), 0, 0.001, 0.084, 0, 0, 0, wristPivot, 0.0)
 ridge.scale.set(1.06, 0.42, 0.36)

 // Eminência tenar (almofada muscular da base do polegar no lado -side)
 const thenar = addPart(sph(0.024), -side * 0.028, -0.007, 0.036, 0, 0, 0, wristPivot, 0.05)
 thenar.scale.set(0.95, 0.78, 1.25)

 // 4 Dedos articulados com hierarquia MCP → PIP → DIP
 const fingers = FINGER_SPECS.map(spec => {
  const mcp = new T.Group()
  mcp.position.set(side * spec.x, 0.001, spec.z)
  mcp.name = 'finger'
  wristPivot.add(mcp)

  const [l1, l2, l3] = spec.len
  addPart(sph(spec.r * 1.00), 0, 0, 0, 0, 0, 0, mcp, 0.0)
  addPart(cyl(spec.r * 0.91, spec.r * 1.01, l1), 0, 0, l1 * 0.5, Math.PI / 2, 0, 0, mcp, 0.055)

  const pip = new T.Group()
  pip.position.set(0, 0, l1)
  pip.name = 'finger'
  mcp.add(pip)
  addPart(sph(spec.r * 0.90), 0, 0, 0, 0, 0, 0, pip, 0.0)
  addPart(cyl(spec.r * 0.79, spec.r * 0.90, l2), 0, 0, l2 * 0.5, Math.PI / 2, 0, 0, pip, 0.055)

  const dip = new T.Group()
  dip.position.set(0, 0, l2)
  dip.name = 'finger'
  pip.add(dip)
  addPart(sph(spec.r * 0.78), 0, 0, 0, 0, 0, 0, dip, 0.0)
  addPart(cyl(spec.r * 0.64, spec.r * 0.79, l3), 0, 0, l3 * 0.5, Math.PI / 2, 0, 0, dip, 0.055)
  addPart(sph(spec.r * 0.64), 0, 0, l3, 0, 0, 0, dip, 0.05)

  return { mcp, pip, dip, spec }
 })

 // Polegar opositor articulado (CMC → MCP → IP) refinado para pinça precisa no microfone
 const thumbBase = new T.Group()
 thumbBase.position.set(-side * 0.035, -0.008, 0.036)
 thumbBase.name = 'thumb'
 wristPivot.add(thumbBase)

 const thumbOpp = new T.Group()
 thumbOpp.name = 'thumb'
 thumbBase.add(thumbOpp)

 const tL1 = 0.038, tL2 = 0.030, tR = 0.0132
 addPart(cyl(tR * 0.92, tR * 1.08, tL1), 0, 0, tL1 * 0.5, Math.PI / 2, 0, 0, thumbOpp, 0.065)

 const thumbIp = new T.Group()
 thumbIp.position.set(0, 0, tL1)
 thumbIp.name = 'thumb'
 thumbOpp.add(thumbIp)
 addPart(sph(tR * 0.92), 0, 0, 0, 0, 0, 0, thumbIp, 0.055)
 addPart(cyl(tR * 0.74, tR * 0.92, tL2), 0, 0, tL2 * 0.5, Math.PI / 2, 0, 0, thumbIp, 0.065)
 addPart(sph(tR * 0.75), 0, 0, tL2, 0, 0, 0, thumbIp, 0.055)

 // Berço palmar onde celulares/adereços ficam apoiados dentro da mão
 const gripMount = new T.Group()
 gripMount.position.set(-side * 0.004, -0.044, 0.068)
 gripMount.name = 'phone-hand'
 wristPivot.add(gripMount)

 const rig = { T, root, wristPivot, fingers, thumbBase, thumbOpp, thumbIp, gripMount, side }
 poseArticulatedHand(rig, sampleHandPose('rest'))
 return rig
}

// Orienta o eixo base (root) da mão usando base ortonormal de Gram-Schmidt (forward = +Z, up = +Y dorsal).
export function orientArticulatedHand(rig, aim, alpha = 1) {
 if (!aim || !rig?.root) return
 const T = rig.T || rig.root.position.constructor
 const V3 = rig.root.position.constructor
 const z = new V3(aim.forward[0], aim.forward[1], aim.forward[2]).normalize()
 const rawUp = new V3(aim.up[0], aim.up[1], aim.up[2]).normalize()
 const x = new V3().crossVectors(rawUp, z)
 if (x.lengthSq() < 1e-6) x.set(1, 0, 0)
 x.normalize()
 const y = new V3().crossVectors(z, x).normalize()
 const qTarget = rig.root.quaternion.clone()
 const Mat4 = rig.root.matrix.constructor
 const m = new Mat4().makeBasis(x, y, z)
 qTarget.setFromRotationMatrix(m)
 if (alpha >= 1) {
  rig.root.quaternion.copy(qTarget)
 } else {
  const qId = qTarget.clone().identity()
  rig.root.quaternion.copy(qId).slerp(qTarget, Math.max(0, Math.min(1, alpha)))
 }
}

 export const PHONE_MODES = ['show', 'read', 'call']

// Orienta mão + smartphone SEMPRE na vertical (retrato, eixo +Y para cima) sem rotação dupla.
export function posePhoneHand(rig, phoneRoot, mode = 'show', opts = {}) {
 if (!rig?.root) throw new Error('posePhoneHand requires an articulated hand rig')
 const norm = mode === 'ear' ? 'call' : mode === 'self' ? 'read' : mode
 if (!PHONE_MODES.includes(norm)) throw new Error('Unknown phone mode: ' + mode)

 const T = rig.T
 const V = T.Vector3, M4 = T.Matrix4, Q = T.Quaternion, E = T.Euler
 const sd = rig.side < 0 ? -1 : 1
 const yaw = opts.yaw ?? 0
 const pitch = Math.max(-0.30, Math.min(0.30, opts.pitch ?? 0))
 const t = opts.t ?? 0
 const u = opts.u ?? 0.5
 const action = norm === 'call' ? 'phoneCall' : norm === 'read' ? 'phoneGrip' : 'phoneShow'

 poseArticulatedHand(rig, sampleHandMotion(action, u, t, sd))
 rig.root.quaternion.identity()
 if (rig.wristPivot) rig.wristPivot.rotation.set(0, 0, 0)
 if (opts.armFist) opts.armFist.quaternion.identity()

 if (norm === 'show' || norm === 'read') {
  rig.root.quaternion.setFromRotationMatrix(
   new M4().makeBasis(new V(0, -sd, 0), new V(0, 0, -1), new V(sd, 0, 0))
  )
  if (norm === 'show') {
   rig.root.quaternion.premultiply(new Q().setFromEuler(new E(opts.pitch !== undefined ? pitch : -0.06, yaw, 0, 'YXZ')))
  } else {
   rig.root.quaternion.premultiply(new Q().setFromEuler(new E(opts.pitch !== undefined ? pitch : 0.14, Math.PI + yaw, 0, 'YXZ')))
  }
  rig.gripMount.position.set(-sd * 0.028, -0.056, 0.046)
  if (phoneRoot) {
   phoneRoot.position.set(0, 0, 0)
   phoneRoot.quaternion.setFromRotationMatrix(
    new M4().makeBasis(new V(0, 0, sd), new V(-sd, 0, 0), new V(0, -1, 0))
   )
  }
 } else {
  rig.root.quaternion.setFromRotationMatrix(
   new M4().makeBasis(new V(0, 0, sd), new V(sd, 0, 0), new V(0, 1, 0))
  )
  rig.root.quaternion.premultiply(new Q().setFromEuler(new E(pitch, sd * -0.35 + yaw, sd * 0.12, 'YXZ')))
  rig.gripMount.position.set(-sd * 0.01, -0.018, 0.082)
  if (phoneRoot) {
   phoneRoot.position.set(0, 0, 0)
   phoneRoot.quaternion.setFromRotationMatrix(
    new M4().makeBasis(new V(1, 0, 0), new V(0, 0, 1), new V(0, -1, 0))
   )
  }
 }
 return norm
}

export function poseArticulatedHand(rig, jointState) {
 const s = clampHandJoints(jointState)
 const sd = rig.side
 const pivot = rig.wristPivot || rig.root

 // Micro-flexão do pulso no wristPivot para não brigar com a orientação base do antebraço
 pivot.rotation.set(s.wrist.pitch, sd * s.wrist.yaw, sd * s.wrist.roll, 'YXZ')

 // 4 dedos: flexão positiva em X curva suavemente para -Y (palma)
 for (let i = 0; i < 4; i++) {
  const fg = rig.fingers[i]
  const j = s.fingers[i]
  fg.mcp.rotation.set(j.mcp, sd * j.spread, 0, 'YXZ')
  fg.pip.rotation.x = j.pip
  fg.dip.rotation.x = j.dip
 }

 // Polegar opositor
 rig.thumbBase.rotation.set(0.28 + s.thumb.pitch * 0.55, -sd * (0.62 - s.thumb.oppose * 0.52), -sd * s.thumb.oppose * 0.42, 'YXZ')
 rig.thumbOpp.rotation.x = s.thumb.mcp
 rig.thumbIp.rotation.x = s.thumb.ip
}
