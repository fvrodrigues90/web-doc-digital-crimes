import { handPoses, handMotions, handAimFor, JOINT_LIMITS, HAND_FPS, HAND_VERSION } from '../src/digital/hands.mjs'
import { buildSync } from 'esbuild'
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'

const dir = 'design/hands/'
mkdirSync(dir, { recursive: true })

// 1. Canonical JSON catalog (V2: objetos + expressões + orientação aim + regras evitar)
writeFileSync(dir + 'catalog.json', JSON.stringify({
 version: HAND_VERSION,
 fps: HAND_FPS,
 convention: '+Z wrist-to-fingertips, +Y dorsal, -Y palm, -side thumb, +side pinky; aim mirrors X for side=+1',
 limits: JOINT_LIMITS,
 poses: handPoses,
 motions: handMotions
}, null, 2) + '\n')

// 2. Standalone interactive 3D WebGL gallery bundle
const viewerSource = `
import * as T from 'three'
import { handPoses, handMotions, handAimFor, sampleHandPose, sampleHandMotion } from './src/digital/hands.mjs'
import { buildArticulatedHand, orientArticulatedHand, poseArticulatedHand } from './src/digital/hand-rig.mjs'

const stage = document.getElementById('stage')
const W = 720, H = 500
const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true })
renderer.setSize(W, H)
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
stage.appendChild(renderer.domElement)

const scene = new T.Scene()
scene.background = new T.Color(0xefe3ca)
const camera = new T.PerspectiveCamera(34, W / H, 0.02, 20)

scene.add(new T.HemisphereLight(0xfffaf0, 0xc8b295, 1.55))
const key = new T.DirectionalLight(0xfff0d4, 1.35)
key.position.set(1.5, 2.2, 2.0)
scene.add(key)
const rim = new T.DirectionalLight(0x8fd6e8, 0.55)
rim.position.set(-1.6, 0.8, -1.8)
scene.add(rim)

const skinMat = new T.MeshStandardMaterial({ color: 0xfff3d7, roughness: 0.72 })
const sleeveMat = new T.MeshStandardMaterial({ color: 0x1e2c36, roughness: 0.85 })
const outlineMat = new T.MeshBasicMaterial({ color: 0x151b20, side: T.BackSide })

const rigGroup = new T.Group()
scene.add(rigGroup)
const propRoot = new T.Group()
scene.add(propRoot)
let activeSide = -1
let rig = null
let forearm = null
let propType = 'none'

function addOutline(mesh, edge = 0.05) {
 const s = new T.Mesh(mesh.geometry, outlineMat)
 s.scale.setScalar(1 + edge)
 mesh.add(s)
 return mesh
}

function buildHand(side) {
 if (rig) rigGroup.remove(rig.root)
 activeSide = side
 rig = buildArticulatedHand({ T, parent: rigGroup, skinMat, outlineMat, side, scale: 1.45 })
 forearm = new T.Mesh(new T.CylinderGeometry(0.030, 0.034, 0.24, 12), sleeveMat)
 forearm.rotation.x = Math.PI / 2
 forearm.position.set(0, 0, -0.12)
 addOutline(forearm, 0.06)
 rig.root.add(forearm)
 rebuildProp(propType)
}

function clearProp() {
 while (propRoot.children.length) propRoot.remove(propRoot.children[0])
}

function makePhoneMesh(showScreenFront) {
 const ph = new T.Group()
 const body = new T.Mesh(new T.BoxGeometry(0.095, 0.184, 0.016), new T.MeshStandardMaterial({ color: 0x141f29, roughness: 0.5 }))
 ph.add(body)
 // Rear camera island on -Z
 const camPad = new T.Mesh(new T.BoxGeometry(0.030, 0.046, 0.006), new T.MeshStandardMaterial({ color: 0x0b1116 }))
 camPad.position.set(0.02, 0.052, -0.010)
 ph.add(camPad)
 for (const dy of [0.063, 0.042]) {
  const lens = new T.Mesh(new T.SphereGeometry(0.008, 10, 8), new T.MeshBasicMaterial({ color: 0x456078 }))
  lens.position.set(0.02, dy, -0.014)
  ph.add(lens)
 }
 // Front glass screen on +Z
 const cv = document.createElement('canvas'); cv.width = 128; cv.height = 240
 const ctx = cv.getContext('2d')
 ctx.fillStyle = '#0e2431'; ctx.fillRect(0, 0, 128, 240)
 ctx.fillStyle = '#146e77'; ctx.fillRect(0, 0, 128, 44)
 ctx.fillStyle = '#fff5dc'; ctx.font = 'bold 18px Arial'; ctx.textAlign = 'center'
 ctx.fillText('HORIZON', 64, 29)
 ctx.fillStyle = '#72dfcb'; ctx.font = 'bold 17px Arial'; ctx.fillText('ONLINE', 64, 128)
 ctx.fillStyle = '#ffbf64'; ctx.font = 'bold 20px Consolas'; ctx.fillText('19:00', 64, 185)
 const tx = new T.CanvasTexture(cv)
 const scr = new T.Mesh(new T.PlaneGeometry(0.084, 0.164), new T.MeshBasicMaterial({ map: tx }))
 scr.position.set(0, 0, 0.009)
 ph.add(scr)
 if (!showScreenFront) ph.rotation.y = Math.PI
 return ph
}

function rebuildProp(type) {
 propType = type
 clearProp()
 const sd = activeSide
 if (type === 'mic' || type === 'wrongMic') {
  // Stylized cheek + earcup + curved headset boom passing RIGHT BETWEEN thumb & index fingertips!
  const cheek = new T.Mesh(new T.SphereGeometry(0.18, 20, 16), new T.MeshStandardMaterial({ color: 0xf4e3be, roughness: 0.85, transparent: true, opacity: 0.50 }))
  cheek.position.set(-sd * 0.24, 0.16, 0.02)
  propRoot.add(cheek)
  const cup = new T.Mesh(new T.SphereGeometry(0.055, 14, 12), new T.MeshStandardMaterial({ color: 0x16222c }))
  cup.scale.set(0.65, 1.0, 0.9)
  cup.position.set(sd * 0.04, 0.21, -0.10)
  propRoot.add(cup)
  const pts = [
   new T.Vector3(sd * 0.04, 0.20, -0.09),
   new T.Vector3(sd * 0.03, 0.17, 0.02),
   new T.Vector3(-sd * 0.04, 0.145, 0.115),
   new T.Vector3(-sd * 0.11, 0.135, 0.18)
  ]
  const boom = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 20, 0.0085, 10, false), new T.MeshStandardMaterial({ color: 0x131b22 }))
  propRoot.add(boom)
  const foam = new T.Mesh(new T.SphereGeometry(0.019, 12, 10), new T.MeshStandardMaterial({ color: 0x151a1f }))
  foam.scale.set(1.25, 0.88, 0.88)
  foam.position.set(-sd * 0.125, 0.135, 0.19)
  propRoot.add(foam)
 } else if (type === 'phone') {
  const ph = makePhoneMesh(false)
  ph.position.set(-sd * 0.02, 0.13, 0.10)
  propRoot.add(ph)
 } else if (type === 'phoneShow') {
  const ph = makePhoneMesh(true)
  ph.position.set(sd * 0.02, 0.13, 0.088)
  propRoot.add(ph)
 } else if (type === 'phoneEar') {
  const ph = makePhoneMesh(false)
  ph.position.set(sd * 0.01, 0.14, 0.04)
  ph.rotation.y = Math.PI * 0.55 * -sd
  propRoot.add(ph)
 } else if (type === 'key') {
  const kb = new T.Mesh(new T.BoxGeometry(0.32, 0.024, 0.14), new T.MeshStandardMaterial({ color: 0x182530 }))
  kb.position.set(0, -0.068, 0.12)
  propRoot.add(kb)
  for (let r = 0; r < 3; r++) for (let k = -2; k <= 2; k++) {
   const cap = new T.Mesh(new T.BoxGeometry(0.044, 0.016, 0.036), new T.MeshStandardMaterial({ color: r === 0 ? 0x3b4d5a : 0xd2d9cb }))
   cap.position.set(k * 0.052, -0.048, 0.075 + r * 0.042)
   propRoot.add(cap)
  }
 } else if (type === 'box') {
  const bx = new T.Mesh(new T.BoxGeometry(0.28, 0.11, 0.19), new T.MeshStandardMaterial({ color: 0xe6b676 }))
  bx.position.set(0, 0.105, 0.11)
  propRoot.add(bx)
  const lid = new T.Mesh(new T.BoxGeometry(0.295, 0.024, 0.205), new T.MeshStandardMaterial({ color: 0xffe8c3 }))
  lid.position.set(0, 0.165, 0.11)
  propRoot.add(lid)
  const rib = new T.Mesh(new T.BoxGeometry(0.026, 0.135, 0.208), new T.MeshStandardMaterial({ color: 0xd1362a }))
  rib.position.set(0, 0.105, 0.11)
  propRoot.add(rib)
 } else if (type === 'chin') {
  const jaw = new T.Mesh(new T.SphereGeometry(0.15, 18, 14), new T.MeshStandardMaterial({ color: 0xf4e3be, roughness: 0.85, transparent: true, opacity: 0.65 }))
  jaw.scale.set(1.0, 0.9, 0.9)
  jaw.position.set(-sd * 0.08, 0.21, 0.05)
  propRoot.add(jaw)
 }
}

buildHand(-1)

let mode = 'pose', currentId = 'pinchMic', frame = 0, playing = true
let yaw = 0.72, pitch = 0.24, dist = 0.66

function updateCam() {
 camera.position.set(
  Math.sin(yaw) * Math.cos(pitch) * dist,
  Math.sin(pitch) * dist + 0.09,
  Math.cos(yaw) * Math.cos(pitch) * dist + 0.08
 )
 camera.lookAt(0, 0.08, 0.07)
}

const selMode = document.getElementById('mode')
const selItem = document.getElementById('item')
const selSide = document.getElementById('side')
const selProp = document.getElementById('prop')
const scrub = document.getElementById('scrub')
const btnPlay = document.getElementById('toggle')
const metaTitle = document.getElementById('meta-title')
const metaCat = document.getElementById('meta-cat')
const metaWhen = document.getElementById('meta-when')
const metaHow = document.getElementById('meta-how')
const metaContact = document.getElementById('meta-contact')
const metaAvoid = document.getElementById('meta-avoid')
const jsonOut = document.getElementById('json-out')
const phaseEl = document.getElementById('phase')

function fillItems() {
 const list = mode === 'pose' ? Object.values(handPoses) : Object.values(handMotions)
 selItem.innerHTML = list.map(p => '<option value="' + p.id + '">' + p.code + ' · ' + p.name + '</option>').join('')
 currentId = list.some(x => x.id === currentId) ? currentId : list[0].id
 selItem.value = currentId
 syncMeta()
}

function totalFrames() {
 if (mode === 'pose') return 60
 return handMotions[currentId].frames.reduce((a, b) => a + b, 0)
}

function syncMeta() {
 const tf = totalFrames()
 scrub.max = String(tf - 1)
 const p = mode === 'pose' ? handPoses[currentId] : handPoses[handMotions[currentId].pose]
 if (mode === 'pose') {
  metaTitle.textContent = p.code + ' — ' + p.name
  metaWhen.textContent = p.when
  metaHow.textContent = p.how
 } else {
  const m = handMotions[currentId]
  metaTitle.textContent = m.code + ' — ' + m.name
  metaWhen.textContent = m.note
  metaHow.textContent = p.how
 }
 metaCat.textContent = p.category === 'object' ? 'OBJETO' : 'EXPRESSÃO'
 metaContact.textContent = p.contact
 metaAvoid.textContent = p.avoid
}

function renderOnce(opts = {}) {
 const tf = totalFrames()
 const fIdx = frame % tf
 const u = fIdx / Math.max(1, tf - 1)
 const t = fIdx / 30
 const id = opts.id || currentId
 const m = opts.mode || mode
 const state = m === 'pose'
  ? sampleHandPose(id)
  : sampleHandMotion(id, u, t, activeSide, { finger: fIdx % 4, press: Math.abs(Math.sin(t * 7)) })
 if (opts.wrongMode === 'wrongMic') {
  // Reproduz propositalmente o erro antigo: punho dobrado 90° à frente como garra perto da orelha
  rig.root.rotation.set(0.32, 0.2, 0.3)
  poseArticulatedHand(rig, {
   wrist: { pitch: 0.45, roll: 0.6, yaw: 0.1 },
   fingers: [0, 1, 2, 3].map(i => ({ mcp: 0.68 + i * 0.08, pip: 0.92 + i * 0.06, dip: 0.62, spread: 0.08 })),
   thumb: { oppose: 0.35, mcp: 0.2, ip: 0.2, pitch: 0.1 }
  })
  rig.root.position.set(activeSide * -0.02, 0.14, 0.0)
 } else if (opts.wrongMode === 'wrongPhone') {
  rig.root.rotation.set(0.0, 0.0, 0.0)
  orientArticulatedHand(rig, { forward: [-1, 0, 0], up: [0, 0, -1] })
  poseArticulatedHand(rig, {
   wrist: { pitch: 0, roll: 0, yaw: 0 },
   fingers: [0, 1, 2, 3].map(() => ({ mcp: 0.05, pip: 0.08, dip: 0.05, spread: 0.14 })),
   thumb: { oppose: 0.9, mcp: 0.3, ip: 0.2, pitch: 0.3 }
  })
  rig.root.position.set(0.0, 0.12, 0.02)
  if (propRoot.children[0]) propRoot.children[0].rotation.z = Math.PI / 2
 } else if (opts.wrongMode === 'wrongHands') {
  if (propRoot.children[0] && propType === 'phoneShow') propRoot.children[0].rotation.z = 0
  orientArticulatedHand(rig, { forward: [0, -0.55, 0.84], up: [0, 0.84, 0.55] })
  poseArticulatedHand(rig, sampleHandPose('rest'))
  rig.root.position.set(0, 0.08, 0)
 } else {
  if (propRoot.children[0] && propType === 'phoneShow') propRoot.children[0].rotation.z = 0
  const aim = handAimFor(id, activeSide)
  orientArticulatedHand(rig, aim, 1)
  poseArticulatedHand(rig, state)
  rig.root.position.set(0, 0, 0)
 }
 updateCam()
 renderer.render(scene, camera)
 scrub.value = String(fIdx)
 phaseEl.textContent = 'Q ' + fIdx + ' / ' + tf + ' (' + t.toFixed(2) + 's)'
 jsonOut.textContent = JSON.stringify({ aim: handAimFor(id, activeSide), joints: state }, (k, v) => typeof v === 'number' ? Number(v.toFixed(3)) : v, 2)
}

let dragging = false, lx = 0, ly = 0
renderer.domElement.addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; ly = e.clientY })
window.addEventListener('pointerup', () => dragging = false)
window.addEventListener('pointermove', e => {
 if (!dragging) return
 yaw -= (e.clientX - lx) * 0.01
 pitch = Math.max(-0.9, Math.min(1.2, pitch + (e.clientY - ly) * 0.01))
 lx = e.clientX; ly = e.clientY
 renderOnce()
})

selMode.onchange = () => { mode = selMode.value; frame = 0; fillItems(); renderOnce() }
selItem.onchange = () => { currentId = selItem.value; frame = 0; syncMeta(); renderOnce() }
selSide.onchange = () => { buildHand(Number(selSide.value)); renderOnce() }
selProp.onchange = () => { rebuildProp(selProp.value); renderOnce() }
scrub.oninput = () => { playing = false; btnPlay.textContent = 'Reproduzir'; frame = Number(scrub.value); renderOnce() }
btnPlay.onclick = () => { playing = !playing; btnPlay.textContent = playing ? 'Pausar' : 'Reproduzir' }
document.getElementById('save').onclick = () => {
 const a = document.createElement('a')
 a.href = URL.createObjectURL(new Blob([jsonOut.textContent], { type: 'application/json' }))
 a.download = currentId + '.json'; a.click()
}

window.renderHandShot = (m, id, u, t, side, viewYaw, viewPitch, viewDist, prop = 'none', wrongMode = null) => {
 mode = m; currentId = id
 if (activeSide !== side) buildHand(side)
 if (propType !== prop) rebuildProp(prop)
 yaw = viewYaw; pitch = viewPitch; dist = viewDist
 frame = Math.round(u * 59)
 renderOnce({ mode: m, id, wrongMode })
 return renderer.domElement.toDataURL('image/png')
}

fillItems()
renderOnce()
let last = 0
function loop(ts) {
 requestAnimationFrame(loop)
 if (playing && ts - last > 33) { last = ts; frame++; renderOnce() }
}
requestAnimationFrame(loop)
`

const bundleJs = buildSync({
 stdin: { contents: viewerSource, resolveDir: process.cwd() },
 bundle: true,
 minify: true,
 write: false,
 format: 'iife'
}).outputFiles[0].text

const css = `*{box-sizing:border-box}body{margin:0;background:#f7f1df;color:#151b20;font-family:Arial,sans-serif}h1,h2,p{margin:0}h1{font:900 40px Georgia;letter-spacing:-1px}h2{font:bold 22px Georgia}small,label,b{font:700 12px Consolas,monospace;letter-spacing:1px}b{color:#bb2b23}header{display:flex;justify-content:space-between;border-bottom:2px solid #151b20;padding-bottom:12px}main{max-width:1180px;margin:auto;padding:26px}.grid{display:grid;grid-template-columns:1.45fr 1fr;gap:26px;margin-top:18px}#stage{background:#efe3ca;border-radius:14px;overflow:hidden;border:2px solid #151b20}#stage canvas{display:block;width:100%;height:auto;cursor:grab}select,button,input{font:600 15px Arial;border:1px solid #151b20;border-radius:7px;padding:9px 12px;width:100%;background:#fffaf0;color:#151b20}button{background:#151b20;color:#fffbea;cursor:pointer;margin-top:10px}button:hover{background:#bd3025}label{display:block;margin:12px 0 4px}pre{font:12px Consolas,monospace;background:#e9deca;padding:10px;border-radius:8px;max-height:175px;overflow:auto}.row{display:grid;grid-template-columns:1fr 1fr;gap:10px}#phase{float:right;margin-top:12px}.meta{background:#fff8e8;border-left:4px solid #cf3228;padding:12px 14px;border-radius:6px;margin-top:12px;font-size:14px;line-height:1.42}.badge{display:inline-block;padding:2px 7px;border-radius:4px;font:700 11px Consolas,monospace;background:#1d4e4f;color:#fff;margin-bottom:4px}input[type=range]{accent-color:#cf3228}`

const galleryHtml = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Digital Crimes • Bíblia de Mãos V2</title><style>${css}</style><body><main><header><b>DIGITAL CRIMES &nbsp; / &nbsp; BÍBLIA DE MÃOS V2</b><small>OBJETOS &amp; EXPRESSÕES • 30 FPS</small></header><h1>Galeria interativa de mãos V2</h1><p style="margin-top:6px">Arraste sobre o modelo 3D para girar 360°. Cada pose agora inclui orientação real do antebraço, contato com objeto e regras do que evitar.</p><div class="grid"><div><div id="stage"></div><input id="scrub" type="range" min="0" value="0" style="margin-top:10px"><div style="display:flex;justify-content:space-between;align-items:center"><button id="toggle" style="width:auto;padding:9px 22px">Pausar</button><small id="phase"></small></div></div><div><div class="row"><div><label for="mode">MODO</label><select id="mode"><option value="pose">Poses (H01–H14)</option><option value="motion">Movimentos (HM01–HM14)</option></select></div><div><label for="side">LADO</label><select id="side"><option value="-1">Mão direita</option><option value="1">Mão esquerda</option></select></div></div><label for="item">POSE / MOVIMENTO</label><select id="item"></select><label for="prop">ADEREÇO DE REFERÊNCIA</label><select id="prop"><option value="none">Nenhum</option><option value="mic">Microfone headset</option><option value="phone">Smartphone (ler)</option><option value="phoneShow">Smartphone (mostrar)</option><option value="phoneEar">Smartphone (ouvido)</option><option value="key">Teclado</option><option value="box">Caixa do bolo</option><option value="chin">Contorno do queixo</option></select><div class="meta"><span id="meta-cat" class="badge"></span><h2 id="meta-title" style="font-size:19px"></h2><p style="margin-top:6px"><b>QUANDO:</b> <span id="meta-when"></span></p><p style="margin-top:5px"><b>COMO:</b> <span id="meta-how"></span></p><p style="margin-top:5px;color:#1d594e"><b>CONTATO:</b> <span id="meta-contact"></span></p><p style="margin-top:5px;color:#a8241b"><b>EVITAR:</b> <span id="meta-avoid"></span></p></div><details style="margin-top:10px"><summary>Ângulos e orientação (JSON)</summary><pre id="json-out"></pre></details><button id="save">Salvar pose JSON</button></div></div></main><script>${bundleJs}</script></body></html>`

writeFileSync(dir + 'Galeria-Maos.html', galleryHtml)
console.log('Wrote design/hands/catalog.json & Galeria-Maos.html')

function propForPose(id) {
 if (id === 'pinchMic' || id === 'micAdjust') return 'mic'
 if (id === 'phoneGrip' || id === 'phoneCheck') return 'phone'
 if (id === 'phoneShow') return 'phoneShow'
 if (id === 'phoneCall' || id === 'phoneEar') return 'phoneEar'
 if (id === 'typeArch' || id === 'typeFlow') return 'key'
 if (id === 'carrySupport' || id === 'carryBox') return 'box'
 if (id === 'chinRest' || id === 'chinThink') return 'chin'
 return 'none'
}

// 3. Render real 3D snapshots and compile Biblia-Maos.pdf V2
const browser = await chromium.launch({
 channel: 'chrome',
 args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-angle=d3d11']
})

try {
 const page = await browser.newPage()
 await page.setContent(galleryHtml)
 await page.waitForFunction(() => typeof window.renderHandShot === 'function')

 const poseImgs = {}
 for (const p of Object.values(handPoses)) {
  const prop = propForPose(p.id)
  const frontYaw = p.id === 'pinchMic' ? -0.78 : 0.52
  const viewA = await page.evaluate(args => window.renderHandShot(...args), ['pose', p.id, 0.5, 0.5, -1, frontYaw, 0.16, 0.64, prop])
  const viewB = await page.evaluate(args => window.renderHandShot(...args), ['pose', p.id, 0.5, 0.5, -1, p.id === 'pinchMic' ? 0.45 : -0.82, 0.18, 0.64, prop])
  poseImgs[p.id] = [viewA, viewB]
 }

 const motionImgs = {}
 for (const m of Object.values(handMotions)) {
  const prop = propForPose(m.id)
  const frames = []
  const mYaw = m.id === 'micAdjust' ? -0.78 : 0.55
  for (const u of [0.15, 0.52, 0.88]) {
   frames.push(await page.evaluate(args => window.renderHandShot(...args), ['motion', m.id, u, u * 1.6, -1, mYaw, 0.18, 0.66, prop]))
  }
  motionImgs[m.id] = frames
 }

 const heroImg = await page.evaluate(args => window.renderHandShot(...args), ['pose', 'pinchMic', 0.5, 0.5, -1, -0.76, 0.16, 0.58, 'mic'])
 const badMic = await page.evaluate(args => window.renderHandShot(...args), ['pose', 'pinchMic', 0.5, 0.5, -1, 0.45, 0.12, 0.62, 'mic', 'wrongMic'])
 const goodMic = await page.evaluate(args => window.renderHandShot(...args), ['pose', 'pinchMic', 0.5, 0.5, -1, -0.76, 0.14, 0.60, 'mic'])
 const badPhone = await page.evaluate(args => window.renderHandShot(...args), ['pose', 'phoneShow', 0.5, 0.5, -1, 0.25, 0.08, 0.66, 'phoneShow', 'wrongPhone'])
 const goodPhone = await page.evaluate(args => window.renderHandShot(...args), ['pose', 'phoneShow', 0.5, 0.5, -1, 0.25, 0.08, 0.66, 'phoneShow'])
 const badHands = await page.evaluate(args => window.renderHandShot(...args), ['pose', 'handsUp', 0.5, 0.5, -1, 0.55, 0.16, 0.64, 'none', 'wrongHands'])
 const goodHands = await page.evaluate(args => window.renderHandShot(...args), ['pose', 'handsUp', 0.5, 0.5, -1, 0.55, 0.16, 0.64, 'none'])
 const goodBox = await page.evaluate(args => window.renderHandShot(...args), ['pose', 'carrySupport', 0.5, 0.5, -1, 0.72, 0.22, 0.68, 'box'])
 const goodChin = await page.evaluate(args => window.renderHandShot(...args), ['pose', 'chinRest', 0.5, 0.5, -1, 0.58, 0.16, 0.66, 'chin'])

 const pdfStyle = `@page{size:1280px 900px;margin:0}*{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}body{margin:0;background:#f7f1df;color:#151b20;font-family:Arial,sans-serif}section{width:1280px;height:900px;padding:38px 52px;position:relative;background:#f7f1df;break-after:page}section:last-child{break-after:auto}header,footer{display:flex;justify-content:space-between;align-items:center}header{border-bottom:2px solid #151b20;padding-bottom:9px}footer{position:absolute;bottom:26px;left:52px;right:52px;border-top:1px solid #151b20;padding-top:8px}b{color:#bb2b23;font:700 12px Consolas,monospace;letter-spacing:1px}small{font:700 12px Consolas,monospace;letter-spacing:1px;color:#33464b}h1{font:900 40px Georgia;margin:14px 0 12px;letter-spacing:-1px}h2{font:700 20px Georgia;margin:5px 0}p{font-size:14px;line-height:1.38}.hero{display:grid;grid-template-columns:52% 48%;gap:26px;align-items:center;height:690px}.hero h1{font:900 66px Arial;line-height:.98;letter-spacing:-3px}.hero img{width:100%;border-radius:14px;border:2px solid #151b20}.grid5{display:grid;grid-template-columns:repeat(5,1fr);gap:11px}.mini{border-top:3px solid #151b20;padding-top:5px}.mini img{width:100%;height:112px;object-fit:cover;border-radius:7px;background:#efe3ca;display:block;margin-bottom:4px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:24px}.card{border-top:4px solid #151b20;padding-top:10px}.shots{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0}.shots3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin:10px 0}.shots img,.shots3 img{width:100%;height:185px;object-fit:cover;border-radius:8px;border:1px solid #cabaa0;background:#efe3ca}.cmp-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.cmp{background:#fff8e8;border:2px solid #151b20;border-radius:10px;padding:12px}.cmp-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px}.cmp img{width:100%;height:178px;object-fit:cover;border-radius:7px;border:1px solid #cabaa0}.tag{display:inline-block;padding:2px 7px;border-radius:4px;font:700 10px Consolas,monospace;letter-spacing:.5px;color:#fff;margin-right:4px}.tag-obj{background:#18555b}.tag-exp{background:#8b4a1e}.tag-bad{background:#c22d22}.tag-ok{background:#1b734f}figure{margin:0;text-align:center}figure small{display:block;margin-top:4px;font-size:10px}.rule{background:#eee3cb;padding:10px 12px;border-left:4px solid #18555b;border-radius:5px;margin-top:8px;font-size:13px}.avoid{background:#faeae8;padding:10px 12px;border-left:4px solid #c22d22;border-radius:5px;margin-top:8px;font-size:13px}.cols{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:14px}table{width:100%;border-collapse:collapse;font-size:13px;margin-top:10px}th,td{border-bottom:1px solid #cabaa0;padding:6px 8px;text-align:left}th{font:700 11px Consolas,monospace;color:#bb2b23}`

 let pageNum = 0
 const wrap = body => `<section><header><b>DIGITAL CRIMES &nbsp; / &nbsp; BÍBLIA DE MÃOS V2</b><small>OBJETOS &amp; EXPRESSÕES &nbsp; • &nbsp; 30 FPS &nbsp; • &nbsp; ANATOMIA REAL</small></header>${body}<footer><small>WEB-DOC-DIGITAL-CRIMES &nbsp; / &nbsp; RIG 3D ARTICULADO + ORIENTAÇÃO DE ANTEBRAÇO</small><small>PÁGINA ${String(++pageNum).padStart(2, '0')}</small></footer></section>`

 let html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Bíblia de Mãos V2</title><style>${pdfStyle}</style><body>`

 // Page 1: Cover
 html += wrap(`<div class="hero"><div><b>GUIA OFICIAL &nbsp; / &nbsp; MÃOS 3D V2</b><h1>Bíblia de<br><span style="color:#c83024">Mãos V2</span></h1><p style="font-size:18px;margin-top:16px">Referência de anatomia, orientação do antebraço, contato real com objetos e expressões humanas para todos os personagens da série Digital Crimes.</p><div class="rule"><p><b>Novidade V2:</b> Cada pose define vetor de antebraço (<code>aim</code>), regra de contato físico e erro proibido (<i>Certo × Errado</i>), inspirados em referências reais de headset, smartphone e atuação.</p></div><div class="avoid"><p><b>Corrigido:</b> O microfone do headset agora é pinçado vindo de baixo do queixo (polegar + indicador na haste atrás da espuma), nunca como garra dobrada 90° diante da orelha.</p></div></div><div><img src="${heroImg}" alt="H06 Pinça no microfone"><small style="display:block;text-align:center;margin-top:8px">H06 · PINÇA NO MICROFONE (ANTEBRAÇO ERGUIDO + HASTE REAL)</small></div></div>`)

 // Page 2: Certo x Errado visual references
 html += wrap(`<h1>Referências: Certo × Errado (Objetos &amp; Expressões)</h1><div class="cmp-grid">
  <div class="cmp"><span class="tag tag-obj">OBJETO</span><b style="color:#151b20">1. Microfone do headset (H06)</b><div class="cmp-row"><figure><img src="${badMic}"><small><span class="tag tag-bad">ERRADO</span>Garra 90° na orelha</small></figure><figure><img src="${goodMic}"><small><span class="tag tag-ok">CERTO</span>Pinça sob o queixo na haste</small></figure></div><p style="margin-top:7px;font-size:12px">Antebraço sobe de baixo; palma voltada ao rosto, polegar + indicador pinçam logo atrás da espuma.</p></div>
  <div class="cmp"><span class="tag tag-obj">OBJETO</span><b style="color:#151b20">2. Mostrar smartphone (H13)</b><div class="cmp-row"><figure><img src="${badPhone}"><small><span class="tag tag-bad">ERRADO</span>Celular na horizontal / mão plana</small></figure><figure><img src="${goodPhone}"><small><span class="tag tag-ok">CERTO</span>Celular vertical (retrato) via posePhoneHand()</small></figure></div><p style="margin-top:7px;font-size:12px">Use <code>posePhoneHand(rig, phone, 'show'|'read'|'call')</code>: eixo +Y sempre vertical, zero rotação dupla e tela 100% livre para leitura.</p></div>
  <div class="cmp"><span class="tag tag-exp">EXPRESSÃO</span><b style="color:#151b20">3. Mãos levantadas / pausa (H14)</b><div class="cmp-row"><figure><img src="${badHands}"><small><span class="tag tag-bad">ERRADO</span>Palmas caídas para baixo</small></figure><figure><img src="${goodHands}"><small><span class="tag tag-ok">CERTO</span>Palmas abertas para frente</small></figure></div><p style="margin-top:7px;font-size:12px">Para surpresa, pausa ou "sem tocar no teclado", antebraços sobem exibindo as palmas ao público.</p></div>
  <div class="cmp"><span class="tag tag-obj">OBJETO</span><span class="tag tag-exp">EXPRESSÃO</span><b style="color:#151b20">4. Apoio de caixa (H12) e queixo (H09)</b><div class="cmp-row"><figure><img src="${goodBox}"><small><span class="tag tag-ok">H12</span>Palma supinada sob a caixa</small></figure><figure><img src="${goodChin}"><small><span class="tag tag-ok">H09</span>Apoio em V sob o queixo</small></figure></div><p style="margin-top:7px;font-size:12px">Em apoio de peso a palma aponta para cima; na reflexão o indicador sobe firme sob o maxilar.</p></div>
 </div>`)

 // Page 3: 14-pose overview grid
 html += wrap(`<h1>14 Poses Canônicas (H01–H14)</h1><div class="grid5">${Object.values(handPoses).map(p => `<div class="mini"><img src="${poseImgs[p.id][0]}"><span class="tag ${p.category === 'object' ? 'tag-obj' : 'tag-exp'}">${p.code} · ${p.category === 'object' ? 'OBJ' : 'EXP'}</span><h2 style="font-size:14px">${p.name}</h2></div>`).join('')}</div>`)

 // Detail 2-up pose sheets (7 pages for 14 poses)
 const plist = Object.values(handPoses)
 for (let i = 0; i < plist.length; i += 2) {
  html += wrap(`<h1>Fichas de Poses &nbsp; (${plist[i].code}–${plist[i + 1].code})</h1><div class="pair">${plist.slice(i, i + 2).map(p => `<div class="card"><span class="tag ${p.category === 'object' ? 'tag-obj' : 'tag-exp'}">${p.category === 'object' ? 'OBJETO' : 'EXPRESSÃO'}</span><b>${p.code} &nbsp; / &nbsp; ${p.id}</b><h2>${p.name}</h2><div class="shots"><figure><img src="${poseImgs[p.id][0]}"><small>VISTA 3/4 FRONTAL</small></figure><figure><img src="${poseImgs[p.id][1]}"><small>VISTA LATERAL</small></figure></div><p><b>QUANDO:</b> ${p.when}</p><p style="margin-top:6px"><b>EXECUÇÃO:</b> ${p.how}</p><div class="rule"><b>CONTATO &amp; REFERÊNCIA:</b> ${p.contact} <i>(${p.reference})</i></div><div class="avoid"><b>EVITAR:</b> ${p.avoid}</div></div>`).join('')}</div>`)
 }

 // Motion trajectory sheets (7 pages for 14 motions)
 const mlist = Object.values(handMotions)
 for (let i = 0; i < mlist.length; i += 2) {
  html += wrap(`<h1>Trajetórias de Movimento &nbsp; (${mlist[i].code}–${mlist[i + 1].code})</h1><div class="pair">${mlist.slice(i, i + 2).map(m => `<div class="card"><b>${m.code} &nbsp; / &nbsp; ${m.id}</b><h2>${m.name}</h2><div class="shots3">${motionImgs[m.id].map((src, idx) => `<figure><img src="${src}"><small>${['ANTECIPAÇÃO', 'ÁPICE', 'ACOMODAÇÃO'][idx]}</small></figure>`).join('')}</div><p><b>TEMPOS (30 FPS):</b> Entrada ${m.frames[0]}q · Sustentação ${m.frames[1]}q · Saída ${m.frames[2]}q</p><p style="margin-top:7px"><b>NOTAS:</b> ${m.note}</p><div class="rule"><b>POSE BASE:</b> ${handPoses[m.pose].code} — ${handPoses[m.pose].name}</div></div>`).join('')}</div>`)
 }

 // Final page: joint limits & QA checklist
 html += wrap(`<h1>Limites Anatômicos &amp; Checklist de Qualidade V2</h1><div class="cols"><div><h2>Limites articulares (radianos)</h2><table><thead><tr><th>Articulação</th><th>Mín.</th><th>Máx.</th></tr></thead><tbody>${Object.entries(JOINT_LIMITS).map(([k, [a, b]]) => `<tr><td>${k}</td><td>${a.toFixed(2)}</td><td>${b.toFixed(2)}</td></tr>`).join('')}</tbody></table></div><div><h2>Checklist obrigatório de revisão</h2><div class="rule"><b>1. Fluxo antebraço → pulso → dedos</b><p>A orientação da mão deve continuar naturalmente o eixo do antebraço, sem dobras de 90° tipo garra.</p></div><div class="rule"><b>2. Contato físico real com objetos</b><p>Headset pinçado atrás da espuma; celular apoiado na borda sem tampar texto nem lentes; caixa apoiada sobre palma para cima.</p></div><div class="rule"><b>3. Clareza das expressões</b><p>Palmas abertas, mãos levantadas e apontar devem ser legíveis pela silhueta mesmo em planos médios.</p></div><div class="avoid"><b>4. Checagem Certo × Errado</b><p>Comparar sempre S05/S58/S79 (headset), S10/S60/S63/S67 (celulares), S76/S82 (ligação) e S72 (mãos levantadas) com as referências da página 02.</p></div></div></div>`)
 html += '</body></html>'

 const pdfPage = await browser.newPage()
 await pdfPage.setContent(html)
 await pdfPage.pdf({ path: dir + 'Biblia-Maos.pdf', printBackground: true, preferCSSPageSize: true })
 await pdfPage.setViewportSize({ width: 1280, height: 900 })
 await pdfPage.screenshot({ path: dir + 'preview-capa.png' })
 await pdfPage.evaluate(() => window.scrollTo(0, 900))
 await pdfPage.screenshot({ path: dir + 'preview-certo-errado.png' })
 await pdfPage.evaluate(() => window.scrollTo(0, 1800))
 await pdfPage.screenshot({ path: dir + 'preview-poses.png' })
 await pdfPage.close()
 console.log('Wrote design/hands/Biblia-Maos.pdf V2 + preview PNGs')
} finally {
 await browser.close()
}
