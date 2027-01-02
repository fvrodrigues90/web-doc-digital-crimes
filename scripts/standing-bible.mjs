import { standingPoses, standingMotions, STANDING_FPS, STANDING_VERSION } from '../src/digital/standing.mjs'
import { buildSync } from 'esbuild'
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'

const dir = 'design/standing/'
mkdirSync(dir, { recursive: true })

// 1. Canonical JSON catalog
writeFileSync(dir + 'catalog.json', JSON.stringify({
 version: STANDING_VERSION,
 fps: STANDING_FPS,
 convention: '+Z front, +Y up, -X right (idx 0, side=-1), +X left (idx 1, side=+1); feet planted on y=0',
 poses: standingPoses,
 motions: standingMotions
}, null, 2) + '\n')

// 2. Standalone interactive 3D WebGL gallery bundle
const viewerSource = `
import * as T from 'three'
import { standingPoses, standingMotions, sampleStandingPose, applyStandingPose } from './src/digital/standing.mjs'
import { buildArticulatedHand, orientArticulatedHand, poseArticulatedHand, posePhoneHand } from './src/digital/hand-rig.mjs'
import { sampleHandMotion, handAimFor } from './src/digital/hands.mjs'

const V = T.Vector3
const stage = document.getElementById('stage')
const W = 720, H = 500
const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true })
renderer.setSize(W, H)
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
renderer.shadowMap.enabled = true
stage.appendChild(renderer.domElement)

const scene = new T.Scene()
scene.background = new T.Color(0xebe0c8)
const camera = new T.PerspectiveCamera(36, W / H, 0.05, 40)

scene.add(new T.HemisphereLight(0xfffaf0, 0xc0ae90, 1.55))
const key = new T.DirectionalLight(0xfff1d4, 1.45)
key.position.set(2.5, 4.0, 3.2)
key.castShadow = true
scene.add(key)
const rim = new T.DirectionalLight(0x8cd0e4, 0.55)
rim.position.set(-2.5, 2.0, -2.5)
scene.add(rim)

// Subtle ground disk with grid cross
const floor = new T.Mesh(new T.CylinderGeometry(1.4, 1.4, 0.02, 48), new T.MeshStandardMaterial({ color: 0xd8ccb2, roughness: 0.92 }))
floor.position.y = -0.01
floor.receiveShadow = true
scene.add(floor)

const ink = 0x151b20
const outMat = new T.MeshBasicMaterial({ color: ink, side: T.BackSide })
const flat = c => new T.MeshBasicMaterial({ color: c })
const skin = flat(0xfff3d7)
const shirt = flat(0x2e5c8a)
const pants = flat(0x1d2933)
const hair = flat(0x452f24)
const solid = flat(ink)

function addMesh(geo, mat, x, y, z, parent, edge = 0) {
 const m = new T.Mesh(geo, mat)
 m.position.set(x, y, z)
 m.castShadow = m.receiveShadow = true
 if (edge > 0) {
  const s = new T.Mesh(geo, outMat)
  s.scale.setScalar(1 + edge)
  m.add(s)
 }
 parent.add(m)
 return m
}
function egg(x, y, z, sx, sy, sz, mat, parent, edge = 0.04) {
 const m = addMesh(new T.SphereGeometry(1, 20, 16), mat, x, y, z, parent, edge)
 m.scale.set(sx, sy, sz)
 return m
}
function linkRod(o, a, b) {
 const len = Math.max(0.001, a.distanceTo(b))
 o.scale.y = len
 o.position.lerpVectors(a, b, 0.5)
 o.quaternion.setFromUnitVectors(new V(0, 1, 0), b.clone().sub(a).normalize())
}

// Build cel-shaded standing character
const g = new T.Group()
scene.add(g)

const legs = [-1, 1].map(s => {
 const l1 = addMesh(new T.CylinderGeometry(0.068, 0.066, 1, 14), pants, 0, 0, 0, g, 0.04)
 const l2 = addMesh(new T.CylinderGeometry(0.062, 0.060, 1, 14), pants, 0, 0, 0, g, 0.04)
 const shoe = egg(s * 0.11, 0.072, 0.066, 0.09, 0.068, 0.16, solid, g, 0.03)
 return { s, l1, l2, shoe }
})

const body = new T.Group()
g.add(body)
const torso = egg(0, 1.01, 0, 0.195, 0.31, 0.156, shirt, body, 0.05)
const hipBlock = addMesh(new T.BoxGeometry(0.31, 0.15, 0.22), pants, 0, 0.72, 0, body, 0.04)
const tri = addMesh(new T.ConeGeometry(0.085, 0.14, 3), skin, 0, 1.245, 0.132, body, 0)
tri.rotation.x = Math.PI; tri.scale.set(1, 1, 0.25)

const h = new T.Group()
h.position.set(0, 1.52, 0)
body.add(h)
egg(0, 0, 0, 0.265, 0.252, 0.244, skin, h, 0.048)
for (const s of [-1, 1]) egg(s * 0.262, -0.008, 0.01, 0.042, 0.059, 0.038, skin, h, 0.06)
egg(0, 0.08, -0.055, 0.278, 0.242, 0.226, hair, h, 0.042)
for (const s of [-1, 1]) {
 const b = egg(0.105 * s, 0.195, 0.122, 0.162, 0.074, 0.095, hair, h, 0.038)
 b.rotation.z = -s * 0.28
 egg(s * 0.091, 0.004, 0.232, 0.024, 0.046, 0.014, solid, h, 0)
 egg(s * 0.090, 0.088, 0.231, 0.047, 0.009, 0.012, solid, h, 0)
}
egg(0, -0.103, 0.252, 0.038, 0.007, 0.010, solid, h, 0)

const arms = [-1, 1].map(s => {
 const a1 = addMesh(new T.CylinderGeometry(0.056, 0.056, 1, 14), shirt, 0, 0, 0, body, 0.04)
 const a2 = addMesh(new T.CylinderGeometry(0.050, 0.050, 1, 14), shirt, 0, 0, 0, body, 0.035)
 const elbow = egg(0, 0, 0, 0.054, 0.054, 0.054, shirt, body, 0.03)
 const fist = new T.Group()
 body.add(fist)
 const handRig = buildArticulatedHand({ T, parent: fist, skinMat: skin, outlineMat: outMat, side: s, scale: 1.12 })
 return { s, a1, a2, fist, handRig, elbow }
})

function makePhone(parent) {
 const ph = new T.Group()
 addMesh(new T.BoxGeometry(0.094, 0.182, 0.016), flat(0x141f29), 0, 0, 0, ph, 0.05)
 const cv = document.createElement('canvas'); cv.width = 128; cv.height = 240
 const ctx = cv.getContext('2d')
 ctx.fillStyle = '#0e2431'; ctx.fillRect(0, 0, 128, 240)
 ctx.fillStyle = '#146e77'; ctx.fillRect(0, 0, 128, 46)
 ctx.fillStyle = '#fff5dc'; ctx.font = 'bold 17px Arial'; ctx.textAlign = 'center'
 ctx.fillText('LOT 47', 64, 30)
 ctx.fillStyle = '#72dfcb'; ctx.font = 'bold 16px Arial'; ctx.fillText('VERTICAL', 64, 128)
 ctx.fillStyle = '#f0b238'; ctx.font = 'bold 16px Consolas'; ctx.fillText('9:16 OK', 64, 178)
 const tx = new T.CanvasTexture(cv)
 const scr = new T.Mesh(new T.PlaneGeometry(0.084, 0.164), new T.MeshBasicMaterial({ map: tx, side: T.DoubleSide }))
 scr.position.set(0, 0, 0.0095)
 ph.add(scr)
 // Rear camera island on -Z
 addMesh(new T.BoxGeometry(0.028, 0.046, 0.006), flat(0x090e13), 0.02, 0.05, -0.010, ph, 0)
 parent.add(ph)
 return ph
}

const phoneR = makePhone(arms[0].handRig.gripMount)
const phoneL = makePhone(arms[1].handRig.gripMount)
phoneR.visible = false; phoneL.visible = false

const actor = { g, body, torso, hipBlock, h, legs, arms }

function poseArm(act, idx, handPos, elbowPos, action = 'rest', u = 0.5, t = 0, aimOverride = null) {
 const arm = act.arms[idx]
 const sh = new V(arm.s * 0.145, 1.16, 0.0)
 linkRod(arm.a1, sh, elbowPos)
 linkRod(arm.a2, elbowPos, handPos)
 arm.elbow.position.copy(elbowPos)
 arm.fist.position.copy(handPos)
 arm.fist.quaternion.identity()
 if (aimOverride) orientArticulatedHand(arm.handRig, aimOverride, 1)
 else orientArticulatedHand(arm.handRig, handAimFor(action, arm.s), 1)
 poseArticulatedHand(arm.handRig, sampleHandMotion(action, u, t, arm.s))
 return arm
}

function posePhone(act, idx, handPos, elbowPos, phRoot, mode, opts = {}) {
 const arm = act.arms[idx]
 const sh = new V(arm.s * 0.145, 1.16, 0.0)
 linkRod(arm.a1, sh, elbowPos)
 linkRod(arm.a2, elbowPos, handPos)
 arm.elbow.position.copy(elbowPos)
 arm.fist.position.copy(handPos)
 posePhoneHand(arm.handRig, phRoot, mode, { ...opts, armFist: arm.fist })
 return arm
}

let currentId = 'relaxedIdle', mirror = false, playing = true, frame = 0
let yaw = 0.48, pitch = 0.10, dist = 3.45

function updateCam() {
 camera.position.set(
  Math.sin(yaw) * Math.cos(pitch) * dist,
  Math.sin(pitch) * dist + 1.02,
  Math.cos(yaw) * Math.cos(pitch) * dist
 )
 camera.lookAt(0, 0.96, 0)
}

function applyWrongZombie() {
 const st = sampleStandingPose('relaxedIdle', 0)
 st.pelvis = { x: 0, y: 0, z: 0, roll: 0 }
 st.torso = { pitch: 0, roll: 0, yaw: 0 }
 st.head = { pitch: 0, roll: 0, yaw: 0 }
 st.legs = [
  { hip: [-0.09, 0.78, 0], knee: [-0.09, 0.44, 0], ankle: [-0.09, 0.09, 0], shoeYaw: 0 },
  { hip: [0.09, 0.78, 0], knee: [0.09, 0.44, 0], ankle: [0.09, 0.09, 0], shoeYaw: 0 }
 ]
 st.arms = [
  { elbow: [-0.26, 0.98, 0.22], hand: [-0.24, 0.94, 0.46], action: 'rest', aim: { forward: [0, 0, 1], up: [0, 1, 0] } },
  { elbow: [0.26, 0.98, 0.22], hand: [0.24, 0.94, 0.46], action: 'rest', aim: { forward: [0, 0, 1], up: [0, 1, 0] } }
 ]
 applyStandingPose(actor, st, { linkRod, poseArm, posePhone, V3: V, t: 0, u: 0.5 })
}

function renderOnce(opts = {}) {
 const id = opts.id || currentId
 const mir = opts.mirror !== undefined ? opts.mirror : mirror
 const t = opts.t !== undefined ? opts.t : (frame / 30)
 const u = opts.u !== undefined ? opts.u : ((frame % 60) / 59)
 phoneR.visible = false; phoneL.visible = false

 if (opts.wrongMode === 'zombie') {
  applyWrongZombie()
 } else if (opts.wrongMode === 'horizPhone') {
  const st = sampleStandingPose('phoneShowStand', t, { mirror: mir })
  const ph = st.phoneArmIndex === 1 ? phoneL : phoneR
  ph.visible = true
  applyStandingPose(actor, st, { linkRod, poseArm, posePhone, V3: V, t, u, phoneRoot: ph })
  ph.rotateZ(Math.PI / 2)
 } else {
  const st = sampleStandingPose(id, t, { mirror: mir, talking: id === 'talkExplain', crouch: id === 'leanInspect' ? 0.35 : 0 })
  const ph = st.phoneArmIndex === 1 ? phoneL : (st.phoneArmIndex === 0 ? phoneR : null)
  if (ph) ph.visible = true
  applyStandingPose(actor, st, { linkRod, poseArm, posePhone, V3: V, t, u, phoneRoot: ph })
 }

 updateCam()
 renderer.render(scene, camera)
}

const selItem = document.getElementById('item')
const btnMirror = document.getElementById('mirror')
const btnPlay = document.getElementById('toggle')
const metaTitle = document.getElementById('meta-title')
const metaCat = document.getElementById('meta-cat')
const metaWhen = document.getElementById('meta-when')
const metaHow = document.getElementById('meta-how')
const metaAnat = document.getElementById('meta-anat')
const metaAvoid = document.getElementById('meta-avoid')

selItem.innerHTML = Object.values(standingPoses).map(p => '<option value="' + p.id + '">' + p.code + ' · ' + p.name + '</option>').join('')
function syncMeta() {
 const p = standingPoses[currentId]
 metaTitle.textContent = p.code + ' — ' + p.name
 metaCat.textContent = p.category.toUpperCase()
 metaWhen.textContent = p.when
 metaHow.textContent = p.how
 metaAnat.textContent = p.anatomy
 metaAvoid.textContent = p.avoid
}
syncMeta()

let dragging = false, lx = 0, ly = 0
renderer.domElement.addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; ly = e.clientY })
window.addEventListener('pointerup', () => dragging = false)
window.addEventListener('pointermove', e => {
 if (!dragging) return
 yaw -= (e.clientX - lx) * 0.01
 pitch = Math.max(-0.4, Math.min(0.8, pitch + (e.clientY - ly) * 0.008))
 lx = e.clientX; ly = e.clientY
 renderOnce()
})

selItem.onchange = () => { currentId = selItem.value; syncMeta(); renderOnce() }
btnMirror.onclick = () => { mirror = !mirror; btnMirror.textContent = 'Espelhar: ' + (mirror ? 'ON' : 'OFF'); renderOnce() }
btnPlay.onclick = () => { playing = !playing; btnPlay.textContent = playing ? 'Pausar' : 'Reproduzir' }

window.renderStandingShot = (id, t, mir, viewYaw, viewPitch, viewDist, wrongMode = null) => {
 yaw = viewYaw; pitch = viewPitch; dist = viewDist
 renderOnce({ id, t, mirror: mir, wrongMode })
 return renderer.domElement.toDataURL('image/png')
}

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

const css = `*{box-sizing:border-box}body{margin:0;background:#f7f1df;color:#151b20;font-family:Arial,sans-serif}h1,h2,p{margin:0}h1{font:900 40px Georgia;letter-spacing:-1px}h2{font:bold 22px Georgia}small,label,b{font:700 12px Consolas,monospace;letter-spacing:1px}b{color:#bb2b23}header{display:flex;justify-content:space-between;border-bottom:2px solid #151b20;padding-bottom:12px}main{max-width:1180px;margin:auto;padding:26px}.grid{display:grid;grid-template-columns:1.45fr 1fr;gap:26px;margin-top:18px}#stage{background:#ebe0c8;border-radius:14px;overflow:hidden;border:2px solid #151b20}#stage canvas{display:block;width:100%;height:auto;cursor:grab}select,button{font:600 15px Arial;border:1px solid #151b20;border-radius:7px;padding:9px 12px;width:100%;background:#fffaf0;color:#151b20}button{background:#151b20;color:#fffbea;cursor:pointer;margin-top:10px}button:hover{background:#bd3025}label{display:block;margin:12px 0 4px}.meta{background:#fff8e8;border-left:4px solid #cf3228;padding:12px 14px;border-radius:6px;margin-top:12px;font-size:14px;line-height:1.42}.badge{display:inline-block;padding:2px 7px;border-radius:4px;font:700 11px Consolas,monospace;background:#1d4e4f;color:#fff;margin-bottom:4px}`

const galleryHtml = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Digital Crimes • Bíblia de Posturas em Pé V1</title><style>${css}</style><body><main><header><b>DIGITAL CRIMES &nbsp; / &nbsp; BÍBLIA DE POSTURAS EM PÉ V1</b><small>CORPO INTEIRO • 30 FPS</small></header><h1>Galeria interativa em pé</h1><p style="margin-top:6px">Arraste sobre o personagem 3D para girar 360°. Todas as posturas mantêm pés em <code>y = 0</code>, braços naturais ao lado das coxas e celular vertical (retrato).</p><div class="grid"><div><div id="stage"></div><div style="display:flex;gap:10px"><button id="toggle" style="width:auto;padding:9px 22px">Pausar</button><button id="mirror" style="width:auto;padding:9px 22px">Espelhar: OFF</button></div></div><div><label for="item">POSTURA (ST01–ST12)</label><select id="item"></select><div class="meta"><span id="meta-cat" class="badge"></span><h2 id="meta-title" style="font-size:19px"></h2><p style="margin-top:6px"><b>QUANDO:</b> <span id="meta-when"></span></p><p style="margin-top:5px"><b>COMO:</b> <span id="meta-how"></span></p><p style="margin-top:5px;color:#1d594e"><b>ANATOMIA:</b> <span id="meta-anat"></span></p><p style="margin-top:5px;color:#a8241b"><b>EVITAR:</b> <span id="meta-avoid"></span></p></div></div></div></main><script>${bundleJs}</script></body></html>`

writeFileSync(dir + 'Galeria-Em-Pe.html', galleryHtml)
console.log('Wrote design/standing/catalog.json & Galeria-Em-Pe.html')

// 3. Render real 3D snapshots and compile Biblia-Em-Pe.pdf
const browser = await chromium.launch({
 channel: 'chrome',
 args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-angle=d3d11']
})

try {
 const page = await browser.newPage()
 await page.setContent(galleryHtml)
 await page.waitForFunction(() => typeof window.renderStandingShot === 'function')

 const poseImgs = {}
 for (const p of Object.values(standingPoses)) {
  const a = await page.evaluate(args => window.renderStandingShot(...args), [p.id, 0.4, false, 0.45, 0.10, 3.35])
  const b = await page.evaluate(args => window.renderStandingShot(...args), [p.id, 0.4, false, -0.88, 0.12, 3.35])
  poseImgs[p.id] = [a, b]
 }

 const heroImg = await page.evaluate(args => window.renderStandingShot(...args), ['relaxedIdle', 0.4, false, 0.42, 0.08, 3.25])
 const badZombie = await page.evaluate(args => window.renderStandingShot(...args), ['relaxedIdle', 0, false, 0.72, 0.10, 3.25, 'zombie'])
 const goodIdle = await page.evaluate(args => window.renderStandingShot(...args), ['relaxedIdle', 0.4, false, 0.72, 0.10, 3.25])
 const badPhone = await page.evaluate(args => window.renderStandingShot(...args), ['phoneShowStand', 0.4, false, 0.22, 0.10, 2.35, 'horizPhone'])
 const goodPhone = await page.evaluate(args => window.renderStandingShot(...args), ['phoneShowStand', 0.4, false, 0.22, 0.10, 2.35])
 const imgTalk = await page.evaluate(args => window.renderStandingShot(...args), ['talkExplain', 0.4, false, 0.40, 0.08, 3.15])
 const imgPoint = await page.evaluate(args => window.renderStandingShot(...args), ['pointFar', 0.4, false, 0.55, 0.08, 3.25])
 const imgHips = await page.evaluate(args => window.renderStandingShot(...args), ['handsOnHips', 0.4, false, 0.32, 0.08, 3.25])
 const imgCross = await page.evaluate(args => window.renderStandingShot(...args), ['armsCrossed', 0.4, false, 0.36, 0.08, 3.25])

 const pdfStyle = `@page{size:1280px 900px;margin:0}*{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}body{margin:0;background:#f7f1df;color:#151b20;font-family:Arial,sans-serif}section{width:1280px;height:900px;padding:38px 52px;position:relative;background:#f7f1df;break-after:page}section:last-child{break-after:auto}header,footer{display:flex;justify-content:space-between;align-items:center}header{border-bottom:2px solid #151b20;padding-bottom:9px}footer{position:absolute;bottom:26px;left:52px;right:52px;border-top:1px solid #151b20;padding-top:8px}b{color:#bb2b23;font:700 12px Consolas,monospace;letter-spacing:1px}small{font:700 12px Consolas,monospace;letter-spacing:1px;color:#33464b}h1{font:900 40px Georgia;margin:14px 0 12px;letter-spacing:-1px}h2{font:700 20px Georgia;margin:5px 0}p{font-size:14px;line-height:1.38}.hero{display:grid;grid-template-columns:52% 48%;gap:26px;align-items:center;height:690px}.hero h1{font:900 60px Arial;line-height:.98;letter-spacing:-2.5px}.hero img{width:100%;border-radius:14px;border:2px solid #151b20}.grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:11px}.mini{border-top:3px solid #151b20;padding-top:5px}.mini img{width:100%;height:150px;object-fit:cover;border-radius:7px;background:#ebe0c8;display:block;margin-bottom:4px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:24px}.card{border-top:4px solid #151b20;padding-top:10px}.shots{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0}.shots img{width:100%;height:300px;object-fit:cover;border-radius:8px;border:1px solid #cabaa0;background:#ebe0c8}.cmp-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.cmp{background:#fff8e8;border:2px solid #151b20;border-radius:10px;padding:12px}.cmp-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px}.cmp img{width:100%;height:185px;object-fit:cover;border-radius:7px;border:1px solid #cabaa0}.tag{display:inline-block;padding:2px 7px;border-radius:4px;font:700 10px Consolas,monospace;letter-spacing:.5px;color:#fff;margin-right:4px}.tag-idle{background:#18555b}.tag-stance{background:#475469}.tag-gesture{background:#8b4a1e}.tag-phone{background:#235789}.tag-action{background:#5d466d}.tag-bad{background:#c22d22}.tag-ok{background:#1b734f}figure{margin:0;text-align:center}figure small{display:block;margin-top:4px;font-size:10px}.rule{background:#eee3cb;padding:10px 12px;border-left:4px solid #18555b;border-radius:5px;margin-top:8px;font-size:13px}.avoid{background:#faeae8;padding:10px 12px;border-left:4px solid #c22d22;border-radius:5px;margin-top:8px;font-size:13px}.cols{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:14px}code{font:600 12px Consolas,monospace;background:#e4d9c0;padding:1px 5px;border-radius:4px}`

 let pageNum = 0
 const wrap = body => `<section><header><b>DIGITAL CRIMES &nbsp; / &nbsp; BÍBLIA DE POSTURAS EM PÉ V1</b><small>CORPO INTEIRO &nbsp; • &nbsp; 30 FPS &nbsp; • &nbsp; BIOMECÂNICA</small></header>${body}<footer><small>WEB-DOC-DIGITAL-CRIMES &nbsp; / &nbsp; SRC/DIGITAL/STANDING.MJS + POSEPHONEHAND()</small><small>PÁGINA ${String(++pageNum).padStart(2, '0')}</small></footer></section>`

 let html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Bíblia de Posturas em Pé V1</title><style>${pdfStyle}</style><body>`

 // Page 1: Cover
 html += wrap(`<div class="hero"><div><b>GUIA OFICIAL &nbsp; / &nbsp; CORPO EM PÉ V1</b><h1>Bíblia de<br><span style="color:#c83024">Posturas em Pé</span></h1><p style="font-size:18px;margin-top:16px">12 posturas canônicas em pé (<code>ST01–ST12</code>) para todos os personagens da série Digital Crimes: braços relaxados, contrapposto, gestos assimétricos e celular sempre vertical.</p><div class="rule"><p><b>Regra central:</b> Em repouso (<code>ST01</code>), os braços pendem naturalmente ao lado das coxas (<code>hand.y ≈ 0.67</code>) com palmas voltadas para dentro e respiração contínua.</p></div><div class="avoid"><p><b>Corrigido:</b> Eliminada a postura rígida de braços erguidos à frente tipo zumbi/T-Rex e o smartphone segurado na horizontal.</p></div></div><div><img src="${heroImg}" alt="ST01 Repouso relaxado"><small style="display:block;text-align:center;margin-top:8px">ST01 · REPOUSO RELAXADO (CONTRAPPOSTO + BRAÇOS SOLTOS)</small></div></div>`)

 // Page 2: Certo x Errado
 html += wrap(`<h1>Referências: Certo × Errado (Corpo em Pé &amp; Celular)</h1><div class="cmp-grid">
  <div class="cmp"><span class="tag tag-idle">IDLE</span><b style="color:#151b20">1. Repouso em pé (ST01)</b><div class="cmp-row"><figure><img src="${badZombie}"><small><span class="tag tag-bad">ERRADO</span>Braços travados à frente</small></figure><figure><img src="${goodIdle}"><small><span class="tag tag-ok">CERTO</span>Braços soltos ao lado das coxas</small></figure></div><p style="margin-top:7px;font-size:12px">Quadril em contrapposto, joelhos soltos e mãos abaixo da linha do quadril com palma para dentro.</p></div>
  <div class="cmp"><span class="tag tag-phone">PHONE</span><b style="color:#151b20">2. Smartphone em pé (ST10)</b><div class="cmp-row"><figure><img src="${badPhone}"><small><span class="tag tag-bad">ERRADO</span>Celular na horizontal</small></figure><figure><img src="${goodPhone}"><small><span class="tag tag-ok">CERTO</span>Retrato vertical via posePhoneHand()</small></figure></div><p style="margin-top:7px;font-size:12px">Use sempre <code>posePhoneHand(rig, phone, 'show'|'read'|'call')</code> com reset de <code>root</code> e <code>wristPivot</code>.</p></div>
  <div class="cmp"><span class="tag tag-gesture">GESTO</span><b style="color:#151b20">3. Conversa &amp; apontar (ST06 / ST07)</b><div class="cmp-row"><figure><img src="${imgTalk}"><small><span class="tag tag-ok">ST06</span>Explicação natural</small></figure><figure><img src="${imgPoint}"><small><span class="tag tag-ok">ST07</span>Apontar com braço livre baixo</small></figure></div><p style="margin-top:7px;font-size:12px">Enquanto um braço aponta à distância, o oposto pende relaxado mantendo silhueta clara.</p></div>
  <div class="cmp"><span class="tag tag-stance">STANCE</span><b style="color:#151b20">4. Autoridade &amp; ceticismo (ST03 / ST04)</b><div class="cmp-row"><figure><img src="${imgHips}"><small><span class="tag tag-ok">ST03</span>Mãos na cintura</small></figure><figure><img src="${imgCross}"><small><span class="tag tag-ok">ST04</span>Braços cruzados sem clipping</small></figure></div><p style="margin-top:7px;font-size:12px">Variação de postura comunica emoção instantaneamente sem exigir fala extra.</p></div>
 </div>`)

 // Page 3: 12-pose overview grid
 html += wrap(`<h1>12 Posturas Canônicas (ST01–ST12)</h1><div class="grid4">${Object.values(standingPoses).map(p => `<div class="mini"><img src="${poseImgs[p.id][0]}"><span class="tag tag-${p.category}">${p.code} · ${p.category.toUpperCase()}</span><h2 style="font-size:14px">${p.name}</h2></div>`).join('')}</div>`)

 // Detail 2-up pose sheets (6 pages for 12 poses)
 const plist = Object.values(standingPoses)
 for (let i = 0; i < plist.length; i += 2) {
  html += wrap(`<h1>Fichas de Posturas &nbsp; (${plist[i].code}–${plist[i + 1].code})</h1><div class="pair">${plist.slice(i, i + 2).map(p => `<div class="card"><span class="tag tag-${p.category}">${p.category.toUpperCase()}</span><b>${p.code} &nbsp; / &nbsp; ${p.id}</b><h2>${p.name}</h2><div class="shots"><figure><img src="${poseImgs[p.id][0]}"><small>VISTA 3/4 FRONTAL</small></figure><figure><img src="${poseImgs[p.id][1]}"><small>VISTA LATERAL</small></figure></div><p><b>QUANDO:</b> ${p.when}</p><p style="margin-top:6px"><b>EXECUÇÃO:</b> ${p.how}</p><div class="rule"><b>ANATOMIA:</b> ${p.anatomy}</div><div class="avoid"><b>EVITAR:</b> ${p.avoid}</div></div>`).join('')}</div>`)
 }

 // Final page: QA Checklist & API
 html += wrap(`<h1>Checklist de Qualidade &amp; API Reutilizável</h1><div class="cols"><div><h2>Uso em episódios</h2><div class="rule"><code>import { sampleStandingPose, blendStandingPose, applyStandingPose } from './standing.mjs'</code><p style="margin-top:8px">Use <code>mirror: true</code> para alternar lado ativo, <code>crouch: 0..1</code> para abaixar até a altura de uma criança mantendo pés em <code>y = 0</code> e <code>talking: true</code> para leve cadência durante falas.</p></div><div class="rule"><code>import { posePhoneHand } from './hand-rig.mjs'</code><p style="margin-top:8px">Modos oficiais: <code>'show'</code>, <code>'read'</code> e <code>'call'</code>. Sempre zera <code>root.quaternion</code>, <code>wristPivot</code> e <code>armFist</code>.</p></div></div><div><h2>Checklist obrigatório de revisão</h2><div class="rule"><b>1. Braços relaxados em repouso</b><p>Sem braços travados à frente; mãos pendem naturalmente junto às coxas.</p></div><div class="rule"><b>2. Celular 100% vertical</b><p>Confirmar eixo +Y em pé em todos os close-ups de celular (zero tela deitada).</p></div><div class="rule"><b>3. Pés firmes no chão</b><p>Verificar contato de ambos os sapatos em <code>y = 0</code>, inclusive em <code>leanInspect</code>.</p></div><div class="avoid"><b>4. Regra Certo × Errado</b><p>Comparar cada sequência externa com a página 02 antes da renderização final.</p></div></div></div>`)
 html += '</body></html>'

 const pdfPage = await browser.newPage()
 await pdfPage.setContent(html)
 await pdfPage.pdf({ path: dir + 'Biblia-Em-Pe.pdf', printBackground: true, preferCSSPageSize: true })
 if (process.env.STANDING_PREVIEW_DIR) {
  mkdirSync(process.env.STANDING_PREVIEW_DIR, { recursive: true })
  await pdfPage.setViewportSize({ width: 1280, height: 900 })
  await pdfPage.screenshot({ path: process.env.STANDING_PREVIEW_DIR + '/standing-capa.png' })
  await pdfPage.evaluate(() => window.scrollTo(0, 900))
  await pdfPage.screenshot({ path: process.env.STANDING_PREVIEW_DIR + '/standing-certo-errado.png' })
  await pdfPage.evaluate(() => window.scrollTo(0, 1800))
  await pdfPage.screenshot({ path: process.env.STANDING_PREVIEW_DIR + '/standing-grid.png' })
 }
 await pdfPage.close()
 console.log('Wrote design/standing/catalog.json, Galeria-Em-Pe.html & Biblia-Em-Pe.pdf')
} finally {
 await browser.close()
}
