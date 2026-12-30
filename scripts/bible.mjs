import {faces,moves,duration} from '../src/digital/acting.mjs'
import {portrait,motionSVG} from '../src/digital/bible.mjs'
import {buildSync} from 'esbuild'
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
const dir='design/acting/'
mkdirSync(dir,{recursive:true})
const js=buildSync({stdin:{contents:"import {gallery} from './src/digital/bible.mjs';gallery()",resolveDir:process.cwd()},bundle:true,minify:true,write:false}).outputFiles[0].text
const css=`*{box-sizing:border-box}body{margin:0;background:#f7f1df;color:#151b20;font-family:Arial,sans-serif}h1,h2,p{margin:0}h1{font:700 46px Georgia;letter-spacing:-1px}h2{font:bold 28px Georgia}small,label,.mono,b{font:700 14px Consolas,monospace;letter-spacing:1px}b{color:#bb2b23}svg{display:block;width:100%;height:100%}p{font-size:17px;line-height:1.4}header,footer{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #151b20;padding-bottom:12px}footer{border-top:1px solid #151b20;border-bottom:0;padding:10px 0 0}button,select{font:600 16px Arial;border:1px solid #1c2527;border-radius:7px;padding:10px 15px;background:#fffaf0;color:#151b20}button{background:#151b20;color:#fffbea;cursor:pointer}input,select{width:100%;accent-color:#cf3228}label{display:block;margin:17px 0 7px}button:hover{background:#bd3025}`
const start=(title,style)=>`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>${css}${style}</style><body>`
writeFileSync(dir+'Galeria.html',start('Digital Crimes • Atuação',`
main{max-width:1160px;padding:30px;margin:auto}.panel{display:grid;grid-template-columns:1.3fr 1fr;gap:32px;margin-top:22px}
#movie{height:465px;background:#eee1c8;border-radius:16px;padding:15px}#face{height:180px}#scrub{margin:14px 0}#phase{float:right;margin-top:12px}pre{font:14px Consolas,monospace;background:#e9deca;padding:13px;border-radius:8px}#shot{display:block;margin:14px 0}h1{margin:15px 0} @media(max-width:750px){.panel{grid-template-columns:1fr}#movie{height:340px}h1{font-size:34px}main{padding:16px}}`)+`
<main><header><b>DIGITAL CRIMES</b><small>ATUAÇÃO • 30 FPS</small></header><h1>Expressões e movimentos</h1>
<p>Escolha um gesto e ajuste a emoção. O retrato mostra o ápice da expressão. Arraste a barra para examinar a atuação quadro a quadro.</p>
<div class="panel"><div><div id="movie"></div><input id="scrub" aria-label="Quadro" type="range" min="0"><button id="toggle">Pausar</button><small id="phase"></small>
<label for="motion">MOVIMENTO</label><select id="motion"></select></div><div>
<div id="face"></div><label for="emotion">EXPRESSÃO</label><select id="emotion"></select>
<label for="power">INTENSIDADE · <span id="pct"></span></label><input id="power" type="range" value="100" min="0" max="100">
<label for="speech">BOCA</label><select id="speech"><option value="rest">Expressão original</option><option value="closed">Fechada • M, B, P</option><option value="wide">Aberta • A, É</option><option value="round">Arredondada • O, U</option></select>
<p style="margin-top:16px" id="note"></p><b id="shot"></b><details><summary>Parâmetros do roteiro</summary><pre id="code"></pre></details><button style="margin-top:14px" id="save">Salvar configuração JSON</button></div></div></main><script>${js}</script></body></html>`)
writeFileSync(dir+'catalog.json',JSON.stringify({fps:30,version:1,faces,moves},null,2)+'\n')
const style=`@page{size:1280px 900px;margin:0}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}section{width:1280px;height:900px;padding:44px 55px;position:relative;background:#f7f1df;break-after:page}section:last-child{break-after:auto}footer{position:absolute;bottom:34px;left:55px;right:55px}h1{margin:21px 0 20px}.intro{display:grid;grid-template-columns:53% 47%;align-items:center;height:685px}.hero{height:635px}.intro h1{font-family:Arial;font-weight:900;font-size:73px;line-height:.98;letter-spacing:-4px}.intro p{font-size:21px;margin:22px 32px 0 0;max-width:580px}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.cell{display:flex;align-items:center;gap:5px;border-top:1px solid #cdbfa8;height:195px}.icon{width:49%;height:165px}.cell h2{font-size:20px;margin:8px 0}.pairs{display:grid;grid-template-columns:1fr 1fr;gap:31px}.card{border-top:4px solid #151b20;padding-top:14px}.art{display:flex;align-items:center;justify-content:center;height:286px;background:#eee3cb;border-radius:8px;margin:14px 0}.art figure{width:33%;height:95%;margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center}.art svg{height:225px}.art small{margin-top:12px}.card p{margin:9px 0}.card h2{margin-top:8px}.how{min-height:76px}.timing{display:flex;gap:4px;height:8px;margin:13px 0 9px}.timing i{background:#b8a58b}.timing i:nth-child(2){background:#307266}.timing i:first-child{background:#d7362b}.tag{color:#31685c}.cols{display:grid;grid-template-columns:1fr 1fr;gap:36px}.cols h2{margin:24px 0 10px}.cols p{font-size:19px}.cols code{font-size:16px}em{color:#c83024;font-style:normal}`
function book(isFace){
 const name=isFace?'Expressões':'Movimentos',list=Object.values(isFace?faces:moves),title=isFace?'Rosto e emoção':'Corpo e gesto'
 let page=0
 const wrap=(body)=>`<section><header><b>DIGITAL CRIMES &nbsp; / &nbsp; BÍBLIA DO PERSONAGEM</b><small>${title.toUpperCase()} &nbsp; • &nbsp; V1</small></header>${body}<footer><small>LAST PERSPECTIVE &nbsp; / &nbsp; 2D + 3D</small><small>30 FPS &nbsp; • &nbsp; ${String(++page).padStart(2,'0')}</small></footer></section>`
 let html=start(name,style)+wrap(`<div class="intro"><div><b>GUIA DE ATUAÇÃO &nbsp; / &nbsp; ${isFace?'01':'02'}</b><h1>${name}<br><em>${isFace?'do rosto':'em cena'}</em></h1>
 <p>${isFace?'O investigador fala com calma. Sua curiosidade aparece antes na direção do olhar e só depois na boca. Diante de uma vítima, o rosto cede espaço à história.':'O investigador observa, testa uma hipótese e só então apresenta o resultado. As mãos conduzem a atenção do público entre a tela, o documento e o mapa.'}</p>
 <p>${isFace?'Mantenha o rosto creme, os olhos ovais pretos, a aba curva, a fivela dourada e o lenço. A surpresa muda o olhar. O chapéu mantém o desenho.':'Fixe os pés e preserve o peso do corpo. Em cena sentada, mantenha o assento, os cotovelos e o teclado como referências. Use um gesto principal por ideia.'}</p>
 <p class="mono">12 FICHAS &nbsp; / &nbsp; ${isFace?'INTENSIDADE E FALA':'POSES E TEMPO'}</p></div><div class="hero">${isFace?portrait('curious'):motionSVG('inspect',29)}</div></div>`)
 html+=wrap(`<h1>${name} em um olhar</h1><div class="grid">${list.map(p=>`<div class="cell"><div class="icon">${isFace?portrait(p.id):motionSVG(p.id,Math.floor(duration(p)*.55))}</div><div><b>${p.code}</b><h2>${p.name}</h2><small class="tag">${p.id}</small></div></div>`).join('')}</div>`)
 for(let i=0;i<12;i+=2){
 const pair=list.slice(i,i+2)
 html+=wrap(`<h1>${isFace?'Intensidade da expressão':'Trajetória do gesto'}</h1><div class="pairs">${pair.map(p=>{
 const [a,h,b]=p.frames,n=duration(p)
 const sequence=isFace?[.25,.6,1]:[Math.floor(a*.32),a+Math.floor(h*.57),a+h+Math.floor(b*.78)]
 return `<div class="card"><b>${p.code} &nbsp; / &nbsp; ${p.id}</b><h2>${p.name}</h2><div class="art">${sequence.map(v=>`<figure>${isFace?portrait(p.id,v):motionSVG(p.id,v)}<small>${isFace?v*100+'%':'Q '+v}</small></figure>`).join('')}</div>
 <p><b>QUANDO</b> &nbsp; ${p.when}</p><p class="how">${p.how}</p>
 <small class="tag">${isFace?'GESTO &nbsp; '+(Object.values(moves).filter(m=>m.emotion===p.id).map(m=>m.code).join(' / ')||'M09 • pausa após falha'):faces[p.emotion].code+' &nbsp; '+p.shot}</small>
 <div class="timing">${p.frames.map(f=>`<i style="flex:${f}"></i>`).join('')}</div><small>ENTRADA ${a}q &nbsp; SUSTENTAÇÃO ${h}q &nbsp; SAÍDA ${b}q &nbsp; / &nbsp; ${(n/30).toFixed(2).replace('.',',')} s</small></div>`
 }).join('')}</div>`)
 }
 return {html,wrap}
}
const browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'})
try{
 for(const isFace of [true,false]){
 const {html,wrap}=book(isFace)
 const page=await browser.newPage()
 const closing=isFace?`<h1>A fala acompanha a voz</h1><div class="grid">${['rest','closed','wide','round'].map((p,i)=>`<div style="height:238px;text-align:center">${portrait('neutral',1,p)}<small>${p} · ${['repouso','M B P','A É','O U'][i]}</small></div>`).join('')}</div>
 <div class="cols" style="margin-top:31px"><div><h2>Diálogo e silêncio</h2><p>Marque a sílaba audível no áudio aprovado. Feche os lábios para M, B e P. Abra nas vogais tônicas e volte ao repouso nas pausas. Evite trocar a forma a cada letra. Com voz em off, deixe a boca em repouso.</p><h2>Ordem da reação</h2><p>Antecipe a cabeça com o olhar por 3 a 5 quadros. Pisque na mudança de ideia. Preserve os olhos abertos quando a pista aparecer.</p></div>
 <div><h2>Do desenho para o escritório</h2><p>Use as mesmas sobrancelhas, pálpebras e curva da boca. Mantenha os contornos escuros e os olhos legíveis em contraluz. Em perfil, confira se a boca fica abaixo dos olhos.</p><h2>Revisão da expressão</h2><p>Comece em 60%. Reserve 100% para a reação decisiva. Ao cortar, mantenha a expressão e a linha de olhar. Os tempos das fichas são sugestões para uma emoção isolada.</p></div></div>`:
 `<h1>Uma investigação em 12 segundos</h1><div class="grid">${[['inspect',26,'00–02 s'],['compare',47,'02–05 s'],['type',39,'05–08 s'],['link',46,'08–12 s']].map(([m,f,label])=>`<div style="height:261px;text-align:center">${motionSVG(m,f)}<small>${label} · ${moves[m].code}</small></div>`).join('')}</div>
 <div class="cols" style="margin-top:36px"><div><h2>Sincronia a 30 fps</h2><p>Q0–59. Examine o comprovante. Q60–149. Compare os horários, deixando 18 quadros extras de leitura. Q150–239. Digite a referência e aguarde a resposta. Q240–359. Una os registros e mantenha a conexão visível.</p><h2>Montagem</h2><p>Amplie a sustentação para acomodar a fala. Nos planos informativos, mantenha dados legíveis por pelo menos cinco segundos quando a voz permitir.</p></div>
 <div><h2>Contato e continuidade</h2><p>O dedo toca a tecla no quadro do som. A letra entra nesse momento. A mão que segura o telefone acompanha o objeto. Preserve o lado da tela e a direção do olhar entre cortes.</p><h2>Revisão do plano</h2><p>Confira a silhueta sem som. Reveja em velocidade normal, depois quadro a quadro. Verifique se a aba, a mão e os objetos deixam a evidência visível.</p></div></div>`
 await page.setContent(html+wrap(closing)+'</body></html>')
 const overflow=await page.evaluate(()=>[...document.querySelectorAll('section')].map(s=>Math.max(...[...s.children].slice(0,-1).map(c=>c.getBoundingClientRect().bottom))-s.lastElementChild.getBoundingClientRect().top))
 if(overflow.some(v=>v>=0))throw Error('Page overlap '+overflow)
 await page.pdf({path:dir+(isFace?'Expressoes':'Movimentos')+'.pdf',printBackground:true,preferCSSPageSize:true})
 await page.close()
 }
}finally{await browser.close()}
