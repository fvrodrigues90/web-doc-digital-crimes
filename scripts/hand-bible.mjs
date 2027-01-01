import { handPoses, handMotions, JOINT_LIMITS, HAND_FPS, HAND_VERSION } from '../src/digital/hands.mjs'
import { buildSync } from 'esbuild'
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'

const dir = 'design/hands/'
mkdirSync(dir, { recursive: true })

// 1. Canonical JSON catalog
writeFileSync(dir + 'catalog.json', JSON.stringify({
 version: HAND_VERSION,
 fps: HAND_FPS,
 convention: '+Z wrist-to-fingertips, +Y dorsal, -Y palm, -side thumb, +side pinky',
 limits: JOINT_LIMITS,
 poses: handPoses,
 motions: handMotions
}, null, 2) + '\n')

// 2. Build standalone interactive 3D WebGL viewer bundle for Galeria-Maos.html
const viewerSource = `
import * as T from 'three'
import { handPoses, handMotions, sampleHandPose, sampleHandMotion } from './src/digital/hands.mjs'
import { buildArticulatedHand, poseArticulatedHand } from './src/digital/hand-rig.mjs'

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
const outlineMat = new T.MeshBasicMaterial({ color: 0x151b20, side: T.BackSide })

const rigGroup = new T.Group()
scene.add(rigGroup)
let activeSide = -1
let rig = null
let propGroup = null
let propType = 'none'

function buildHand(side) {
 if (rig) rigGroup.remove(rig.root)
 activeSide = side
 rig = buildArticulatedHand({ T, parent: rigGroup, skinMat, outlineMat, side, scale: 1.55 })
 rebuildProp(propType)
}

function rebuildProp(type) {
 propType = type
 if (propGroup && rig) rig.gripMount.remove(propGroup)
 propGroup = null
 if (!rig || type === 'none') return
 propGroup = new T.Group()
 if (type === 'phone') {
  const body = new T.Mesh(new T.BoxGeometry(0.088, 0.172, 0.014), new T.MeshStandardMaterial({ color: 0x182530, roughness: 0.55 }))
  body.position.set(0, -0.01, 0.01)
  body.rotation.x = Math.PI / 2
  propGroup.add(body)
  const scr = new T.Mesh(new T.PlaneGeometry(0.076, 0.148), new T.MeshBasicMaterial({ color: 0x3b9e95 }))
  scr.position.set(0, -0.02, 0.01)
  scr.rotation.x = Math.PI / 2
  propGroup.add(scr)
 } else if (type === 'mic') {
  const tip = new T.Mesh(new T.SphereGeometry(0.014, 10, 8), new T.MeshStandardMaterial({ color: 0x1a2228 }))
  tip.scale.set(1.2, 0.9, 1.8)
  tip.position.set(-activeSide * 0.01, 0.018, 0.025)
  propGroup.add(tip)
 } else if (type === 'key') {
  const kb = new T.Mesh(new T.BoxGeometry(0.22, 0.018, 0.11), new T.MeshStandardMaterial({ color: 0x182530 }))
  kb.position.set(0, -0.045, 0.03)
  propGroup.add(kb)
 }
 rig.gripMount.add(propGroup)
}

buildHand(-1)

let mode = 'pose', currentId = 'rest', frame = 0, playing = true
let yaw = 0.65, pitch = 0.36, dist = 0.62

function updateCam() {
 camera.position.set(
  Math.sin(yaw) * Math.cos(pitch) * dist,
  Math.sin(pitch) * dist + 0.04,
  Math.cos(yaw) * Math.cos(pitch) * dist + 0.08
 )
 camera.lookAt(0, 0.0, 0.11)
}

const selMode = document.getElementById('mode')
const selItem = document.getElementById('item')
const selSide = document.getElementById('side')
const selProp = document.getElementById('prop')
const scrub = document.getElementById('scrub')
const btnPlay = document.getElementById('toggle')
const metaTitle = document.getElementById('meta-title')
const metaWhen = document.getElementById('meta-when')
const metaHow = document.getElementById('meta-how')
const metaAnat = document.getElementById('meta-anat')
const jsonOut = document.getElementById('json-out')
const phaseEl = document.getElementById('phase')

function fillItems() {
 const list = mode === 'pose' ? Object.values(handPoses) : Object.values(handMotions)
 selItem.innerHTML = list.map(p => '<option value="' + p.id + '">' + p.code + ' · ' + p.name + '</option>').join('')
 currentId = list[0].id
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
 if (mode === 'pose') {
  const p = handPoses[currentId]
  metaTitle.textContent = p.code + ' — ' + p.name
  metaWhen.textContent = p.when
  metaHow.textContent = p.how
  metaAnat.textContent = p.anatomy
 } else {
  const m = handMotions[currentId]
  const p = handPoses[m.pose]
  metaTitle.textContent = m.code + ' — ' + m.name
  metaWhen.textContent = m.note
  metaHow.textContent = p.how
  metaAnat.textContent = 'Tempos: ' + m.frames.join(' / ') + ' q (30 fps)'
 }
}

function renderOnce() {
 const tf = totalFrames()
 const fIdx = frame % tf
 const u = fIdx / Math.max(1, tf - 1)
 const t = fIdx / 30
 const state = mode === 'pose'
  ? sampleHandPose(currentId)
  : sampleHandMotion(currentId, u, t, activeSide, { finger: fIdx % 4, press: Math.abs(Math.sin(t * 7)) })
 poseArticulatedHand(rig, state)
 updateCam()
 renderer.render(scene, camera)
 scrub.value = String(fIdx)
 phaseEl.textContent = 'Q ' + fIdx + ' / ' + tf + ' (' + t.toFixed(2) + 's)'
 jsonOut.textContent = JSON.stringify(state, (k, v) => typeof v === 'number' ? Number(v.toFixed(3)) : v, 2)
}

// Orbit drag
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

// Hook for PDF generator snapshot capture
window.renderHandShot = (m, id, u, t, side, viewYaw, viewPitch, viewDist, prop = 'none') => {
 mode = m; currentId = id
 if (activeSide !== side) buildHand(side)
 if (propType !== prop) rebuildProp(prop)
 yaw = viewYaw; pitch = viewPitch; dist = viewDist
 const state = m === 'pose'
  ? sampleHandPose(id)
  : sampleHandMotion(id, u, t, side, { finger: Math.floor(u * 4) % 4, press: 0.9 })
 poseArticulatedHand(rig, state)
 updateCam()
 renderer.render(scene, camera)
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

const css = `*{box-sizing:border-box}body{margin:0;background:#f7f1df;color:#151b20;font-family:Arial,sans-serif}h1,h2,p{margin:0}h1{font:900 42px Georgia;letter-spacing:-1px}h2{font:bold 24px Georgia}small,label,b{font:700 13px Consolas,monospace;letter-spacing:1px}b{color:#bb2b23}header{display:flex;justify-content:space-between;border-bottom:2px solid #151b20;padding-bottom:12px}main{max-width:1180px;margin:auto;padding:28px}.grid{display:grid;grid-template-columns:1.45fr 1fr;gap:28px;margin-top:20px}#stage{background:#efe3ca;border-radius:14px;overflow:hidden;border:2px solid #151b20}#stage canvas{display:block;width:100%;height:auto;cursor:grab}select,button,input{font:600 15px Arial;border:1px solid #151b20;border-radius:7px;padding:9px 12px;width:100%;background:#fffaf0;color:#151b20}button{background:#151b20;color:#fffbea;cursor:pointer;margin-top:10px}button:hover{background:#bd3025}label{display:block;margin:13px 0 5px}pre{font:12px Consolas,monospace;background:#e9deca;padding:10px;border-radius:8px;max-height:190px;overflow:auto}.row{display:grid;grid-template-columns:1fr 1fr;gap:10px}#phase{float:right;margin-top:12px}.meta{background:#fff8e8;border-left:4px solid #cf3228;padding:12px 14px;border-radius:6px;margin-top:12px;font-size:15px;line-height:1.42}input[type=range]{accent-color:#cf3228}`

const galleryHtml = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Digital Crimes • Bíblia de Mãos</title><style>${css}</style><body><main><header><b>DIGITAL CRIMES &nbsp; / &nbsp; BÍBLIA DE MÃOS</b><small>RIG 3D ARTICULADO • 30 FPS</small></header><h1>Galeria interativa de mãos</h1><p style="margin-top:6px">Arraste sobre o modelo 3D para girar 360°. Use os controles para inspecionar cada articulação (pulso, MCP, PIP, DIP e polegar opositor).</p><div class="grid"><div><div id="stage"></div><input id="scrub" type="range" min="0" value="0" style="margin-top:10px"><div style="display:flex;justify-content:space-between;align-items:center"><button id="toggle" style="width:auto;padding:9px 22px">Pausar</button><small id="phase"></small></div></div><div><div class="row"><div><label for="mode">MODO</label><select id="mode"><option value="pose">Poses (H01–H12)</option><option value="motion">Movimentos (HM01–HM12)</option></select></div><div><label for="side">LADO</label><select id="side"><option value="-1">Mão direita</option><option value="1">Mão esquerda</option></select></div></div><label for="item">POSE / MOVIMENTO</label><select id="item"></select><label for="prop">ADEREÇO DE REFERÊNCIA</label><select id="prop"><option value="none">Nenhum</option><option value="phone">Smartphone</option><option value="mic">Microfone headset</option><option value="key">Teclado</option></select><div class="meta"><h2 id="meta-title" style="font-size:19px"></h2><p style="margin-top:6px"><b>QUANDO:</b> <span id="meta-when"></span></p><p style="margin-top:5px"><b>COMO:</b> <span id="meta-how"></span></p><p style="margin-top:5px;color:#2b6659"><b>ANATOMIA:</b> <span id="meta-anat"></span></p></div><details style="margin-top:12px"><summary>Ângulos articulares (JSON)</summary><pre id="json-out"></pre></details><button id="save">Salvar pose JSON</button></div></div></main><script>${bundleJs}</script></body></html>`

writeFileSync(dir + 'Galeria-Maos.html', galleryHtml)
console.log('Wrote design/hands/catalog.json & Galeria-Maos.html')

// 3. Render real 3D snapshots and compile Biblia-Maos.pdf via Playwright Chrome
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
  const prop = p.id === 'phoneGrip' || p.id === 'phoneCall' ? 'phone' : p.id === 'pinchMic' ? 'mic' : p.id === 'typeArch' ? 'key' : 'none'
  const viewA = await page.evaluate(args => window.renderHandShot(...args), ['pose', p.id, 0.5, 0.5, -1, 0.72, 0.38, 0.56, prop])
  const viewB = await page.evaluate(args => window.renderHandShot(...args), ['pose', p.id, 0.5, 0.5, -1, -1.05, 0.24, 0.56, prop])
  poseImgs[p.id] = [viewA, viewB]
 }

 const motionImgs = {}
 for (const m of Object.values(handMotions)) {
  const prop = m.id === 'phoneCheck' || m.id === 'phoneShow' || m.id === 'phoneEar' ? 'phone' : m.id === 'micAdjust' ? 'mic' : m.id === 'typeFlow' ? 'key' : 'none'
  const frames = []
  for (const u of [0.15, 0.52, 0.88]) {
   frames.push(await page.evaluate(args => window.renderHandShot(...args), ['motion', m.id, u, u * 1.6, -1, 0.70, 0.38, 0.58, prop]))
  }
  motionImgs[m.id] = frames
 }

 const heroImg = await page.evaluate(args => window.renderHandShot(...args), ['pose', 'pinchMic', 0.5, 0.5, -1, 0.85, 0.32, 0.48, 'mic'])

 const pdfStyle = `@page{size:1280px 900px;margin:0}*{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}body{margin:0;background:#f7f1df;color:#151b20;font-family:Arial,sans-serif}section{width:1280px;height:900px;padding:42px 54px;position:relative;background:#f7f1df;break-after:page}section:last-child{break-after:auto}header,footer{display:flex;justify-content:space-between;align-items:center}header{border-bottom:2px solid #151b20;padding-bottom:10px}footer{position:absolute;bottom:30px;left:54px;right:54px;border-top:1px solid #151b20;padding-top:9px}b{color:#bb2b23;font:700 13px Consolas,monospace;letter-spacing:1px}small{font:700 13px Consolas,monospace;letter-spacing:1px;color:#33464b}h1{font:900 44px Georgia;margin:18px 0 14px;letter-spacing:-1px}h2{font:700 22px Georgia;margin:6px 0}p{font-size:15px;line-height:1.4}.hero{display:grid;grid-template-columns:52% 48%;gap:26px;align-items:center;height:690px}.hero h1{font:900 68px Arial;line-height:.98;letter-spacing:-3px}.hero img{width:100%;border-radius:14px;border:2px solid #151b20}.grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.mini{border-top:3px solid #151b20;padding-top:6px}.mini img{width:100%;height:142px;object-fit:cover;border-radius:8px;background:#efe3ca;display:block;margin-bottom:4px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:28px}.card{border-top:4px solid #151b20;padding-top:12px}.shots{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}.shots3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin:12px 0}.shots img,.shots3 img{width:100%;border-radius:8px;border:1px solid #cabaa0;background:#efe3ca}figure{margin:0;text-align:center}figure small{display:block;margin-top:4px;font-size:11px}.rule{background:#eee3cb;padding:14px;border-left:4px solid #cf3228;border-radius:6px;margin-top:12px}.cols{display:grid;grid-template-columns:1fr 1fr;gap:26px;margin-top:18px}table{width:100%;border-collapse:collapse;font-size:14px;margin-top:12px}th,td{border-bottom:1px solid #cabaa0;padding:7px 9px;text-align:left}th{font:700 12px Consolas,monospace;color:#bb2b23}`

 let pageNum = 0
 const wrap = body => `<section><header><b>DIGITAL CRIMES &nbsp; / &nbsp; BÍBLIA DE MÃOS</b><small>ANATOMIA &amp; BIOMECÂNICA &nbsp; • &nbsp; 30 FPS &nbsp; • &nbsp; V1</small></header>${body}<footer><small>WEB-DOC-DIGITAL-CRIMES &nbsp; / &nbsp; RIG 3D ARTICULADO</small><small>PÁGINA ${String(++pageNum).padStart(2, '0')}</small></footer></section>`

 let html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Bíblia de Mãos</title><style>${pdfStyle}</style><body>`
 html += wrap(`<div class="hero"><div><b>GUIA DE ANIMAÇÃO &nbsp; / &nbsp; MÃOS 3D</b><h1>Bíblia de<br><span style="color:#c83024">Mãos</span></h1><p style="font-size:19px;margin-top:18px">Referência oficial de anatomia, articulação, pegada de objetos e ritmo de movimento para todos os personagens da série Digital Crimes.</p><div class="rule"><p><b>Hierarquia real:</b> Punho → Palma afilada → 4 dedos (MCP → PIP → DIP) → Polegar opositor (CMC → MCP → IP).</p><p style="margin-top:6px"><b>Regras de ouro:</b> Nunca alinhar dedos 100% retos. Respeitar a cascata natural do repouso. O pulso sempre lidera o movimento e as pontas seguem com atraso inercial.</p></div></div><div><img src="${heroImg}" alt="Pinça no microfone"><small style="display:block;text-align:center;margin-top:8px">H06 · PINÇA NO MICROFONE (RIG 3D ARTICULADO)</small></div></div>`)

 // Overview grid of all 12 poses
 html += wrap(`<h1>12 Poses Canônicas (H01–H12)</h1><div class="grid4">${Object.values(handPoses).map(p => `<div class="mini"><img src="${poseImgs[p.id][0]}"><b>${p.code}</b><h2 style="font-size:17px">${p.name}</h2></div>`).join('')}</div>`)

 // Detailed 2-up pose sheets
 const plist = Object.values(handPoses)
 for (let i = 0; i < plist.length; i += 2) {
  html += wrap(`<h1>Fichas de Poses &nbsp; (${plist[i].code}–${plist[i + 1].code})</h1><div class="pair">${plist.slice(i, i + 2).map(p => `<div class="card"><b>${p.code} &nbsp; / &nbsp; ${p.id}</b><h2>${p.name}</h2><div class="shots"><figure><img src="${poseImgs[p.id][0]}"><small>VISTA 3/4 FRONTAL</small></figure><figure><img src="${poseImgs[p.id][1]}"><small>VISTA LATERAL</small></figure></div><p><b>QUANDO:</b> ${p.when}</p><p style="margin-top:8px"><b>EXECUÇÃO:</b> ${p.how}</p><p class="rule" style="font-size:14px"><b>ANATOMIA:</b> ${p.anatomy}</p></div>`).join('')}</div>`)
 }

 // Motion trajectory sheets (2-up, 3 frames each)
 const mlist = Object.values(handMotions)
 for (let i = 0; i < mlist.length; i += 2) {
  html += wrap(`<h1>Trajetórias de Movimento &nbsp; (${mlist[i].code}–${mlist[i + 1].code})</h1><div class="pair">${mlist.slice(i, i + 2).map(m => `<div class="card"><b>${m.code} &nbsp; / &nbsp; ${m.id}</b><h2>${m.name}</h2><div class="shots3">${motionImgs[m.id].map((src, idx) => `<figure><img src="${src}"><small>${['ANTECIPAÇÃO', 'ÁPICE', 'ACOMODAÇÃO'][idx]}</small></figure>`).join('')}</div><p><b>TEMPOS (30 FPS):</b> Entrada ${m.frames[0]}q · Sustentação ${m.frames[1]}q · Saída ${m.frames[2]}q</p><p style="margin-top:8px"><b>NOTAS:</b> ${m.note}</p><p class="rule" style="font-size:14px"><b>POSE BASE:</b> ${handPoses[m.pose].code} — ${handPoses[m.pose].name}</p></div>`).join('')}</div>`)
 }

 // Final page: joint limits & checklist
 html += wrap(`<h1>Limites Anatômicos &amp; Checklist de Qualidade</h1><div class="cols"><div><h2>Limites articulares (radianos)</h2><table><thead><tr><th>Articulação</th><th>Mín.</th><th>Máx.</th></tr></thead><tbody>${Object.entries(JOINT_LIMITS).map(([k, [a, b]]) => `<tr><td>${k}</td><td>${a.toFixed(2)}</td><td>${b.toFixed(2)}</td></tr>`).join('')}</tbody></table></div><div><h2>Princípios biomecânicos</h2><div class="rule"><b>1. Cascata natural</b><p>No repouso, o indicador curva menos e o mindinho curva mais. Nunca use 4 dedos na mesma altura.</p></div><div class="rule"><b>2. Pulso lidera, ponta segue</b><p>Inicie cada alcance pelo pulso; deixe as falanges terminarem 2 a 4 quadros depois (overlap).</p></div><div class="rule"><b>3. Oposição do polegar</b><p>Ao segurar celular, caneta ou microfone, o polegar trava sempre a borda oposta aos demais dedos.</p></div><div class="rule"><b>4. Contato sem travessia</b><p>Ao exibir a tela de um celular, os dedos envolvem a lateral/verso. Em ligação, a tela fica voltada ao ouvido.</p></div></div></div>`)
 html += '</body></html>'

 const pdfPage = await browser.newPage()
 await pdfPage.setContent(html)
 await pdfPage.pdf({ path: dir + 'Biblia-Maos.pdf', printBackground: true, preferCSSPageSize: true })
 // Also save 2 PNG preview pages of the PDF content for visual inspection
 await pdfPage.setViewportSize({ width: 1280, height: 900 })
 await pdfPage.screenshot({ path: dir + 'preview-capa.png' })
 await pdfPage.evaluate(() => window.scrollTo(0, 900))
 await pdfPage.screenshot({ path: dir + 'preview-poses.png' })
 await pdfPage.close()
 console.log('Wrote design/hands/Biblia-Maos.pdf + preview PNGs')
} finally {
 await browser.close()
}
