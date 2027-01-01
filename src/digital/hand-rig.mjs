// Digital Crimes • Rig 3D articulado de mão humana (punho → palma afilada → 4 dedos MCP/PIP/DIP → polegar opositor).
import { clampHandJoints, sampleHandPose } from './hands.mjs'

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

 const cyl = (rTop, rBot, h) => new T.CylinderGeometry(rTop, rBot, h, 10)
 const sph = r => new T.SphereGeometry(r, 10, 8)
 const addPart = (geo, x, y, z, rx = 0, ry = 0, rz = 0, p = root, edge = 0.052) => {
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
 addPart(sph(0.029), 0, 0, 0.008, 0, 0, 0, root, 0.06).scale.set(1.12, 0.72, 1.0)

 // Palma anatômica afilada (estreita no punho, mais larga na arcada dos nós dos dedos)
 const palmGeo = cyl(0.039, 0.029, 0.082)
 const palm = addPart(palmGeo, 0, 0, 0.050, Math.PI / 2, 0, 0, root, 0.065)
 palm.scale.set(1.06, 1.0, 0.48)

 // Arcada suave dos nós (MCP ridge) para unir os 4 dedos organicamente
 const ridge = addPart(sph(0.038), 0, 0.002, 0.084, 0, 0, 0, root, 0.055)
 ridge.scale.set(1.08, 0.44, 0.36)

 // Eminência tenar (almofada muscular da base do polegar no lado -side)
 const thenar = addPart(sph(0.024), -side * 0.028, -0.007, 0.036, 0, 0, 0, root, 0.05)
 thenar.scale.set(0.95, 0.78, 1.25)

 // 4 Dedos articulados com hierarquia MCP → PIP → DIP
 const fingers = FINGER_SPECS.map(spec => {
  const mcp = new T.Group()
  mcp.position.set(side * spec.x, 0.001, spec.z)
  mcp.name = 'finger'
  root.add(mcp)

  const [l1, l2, l3] = spec.len
  // Falange proximal
  addPart(sph(spec.r * 1.00), 0, 0, 0, 0, 0, 0, mcp, 0.0)
  addPart(cyl(spec.r * 0.91, spec.r * 1.01, l1), 0, 0, l1 * 0.5, Math.PI / 2, 0, 0, mcp, 0.055)

  // Pivô PIP (medial)
  const pip = new T.Group()
  pip.position.set(0, 0, l1)
  pip.name = 'finger'
  mcp.add(pip)
  addPart(sph(spec.r * 0.90), 0, 0, 0, 0, 0, 0, pip, 0.0)
  addPart(cyl(spec.r * 0.79, spec.r * 0.90, l2), 0, 0, l2 * 0.5, Math.PI / 2, 0, 0, pip, 0.055)

  // Pivô DIP (distal + ponta arredondada afilada)
  const dip = new T.Group()
  dip.position.set(0, 0, l2)
  dip.name = 'finger'
  pip.add(dip)
  addPart(sph(spec.r * 0.78), 0, 0, 0, 0, 0, 0, dip, 0.0)
  addPart(cyl(spec.r * 0.64, spec.r * 0.79, l3), 0, 0, l3 * 0.5, Math.PI / 2, 0, 0, dip, 0.055)
  addPart(sph(spec.r * 0.64), 0, 0, l3, 0, 0, 0, dip, 0.05)

  return { mcp, pip, dip, spec }
 })

 // Polegar opositor articulado (CMC → MCP → IP) posicionado no lado interno (-side)
 const thumbBase = new T.Group()
 thumbBase.position.set(-side * 0.036, -0.008, 0.032)
 thumbBase.name = 'thumb'
 root.add(thumbBase)

 const thumbOpp = new T.Group()
 thumbOpp.name = 'thumb'
 thumbBase.add(thumbOpp)

 const tL1 = 0.036, tL2 = 0.028, tR = 0.0132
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
 root.add(gripMount)

 const rig = { root, fingers, thumbBase, thumbOpp, thumbIp, gripMount, side }
 poseArticulatedHand(rig, sampleHandPose('rest'))
 return rig
}

export function poseArticulatedHand(rig, jointState) {
 const s = clampHandJoints(jointState)
 const sd = rig.side

 // Rotação do pulso
 rig.root.rotation.set(s.wrist.pitch, sd * s.wrist.yaw, sd * s.wrist.roll, 'YXZ')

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
