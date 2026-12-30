import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

export const modelPolicy = {
  repositoryFirst: ['carrier','aircraft','crew','ship','boat'],
  allowManualUrl: true, requireScratchApproval: true, selectByDownload: true, requireAttribution: true,
  aircraftWings: {storage:'folded',ready:'deployed',flight:'deployed'}
};
export const terrainPolicy = {fixedMesh:true, autoBroll:false, prepareAtMaxZoom:true, script:'scripts/terrain-hd.py'};

export function sketchfabId(value) {
  if (/^[a-f0-9]{32}$/i.test(value)) return value.toLowerCase();
  const url = new URL(value);
  const match = url.pathname.match(/^\/3d-models\/(?:[^/]+-)?([a-f0-9]{32})\/?$/i);
  if (!match || url.protocol!=='https:' || !['sketchfab.com','www.sketchfab.com'].includes(url.host) || url.username || url.password)
    throw Error('Expected a Sketchfab model URL or UID');
  return match[1].toLowerCase();
}

export function principalModelQuestion(role,context) {
  if(context)return modelBrief({...context,role});
  return {
    title: `Qual modelo usar para ${role}? Você pode colar outro link no campo de resposta livre.`,
    allowFreeText: true,
    manualUrl: {type:'url',name:'manualUrl',label:'Outro modelo — cole o link'},
    options: ['Usar o modelo indicado', 'Autorizar criação do zero', 'Buscar outras opções', 'Enviar outro link no campo livre']
  };
}

export function reviewDetail(scene, width=1920) {
  const issues=[];
  for (const m of scene.principalModels??[]) {
    if (m.downloadable === false || m.downloadFailed === true)
      issues.push(m.role+' / download unavailable, request a different URL or permission to model');
    if ((!m.source || ['custom','procedural','original'].includes(m.source)) && m.approvedFromScratch !== true)
      issues.push(m.role+' / creation from scratch requires explicit approval');
    if (!m.source && !(m.searches?.length && m.fallbackReason)) issues.push(m.role+' / document repository search');

    if (m.role==='aircraft' && (!Object.hasOwn(modelPolicy.aircraftWings,m.state) || m.wings!==modelPolicy.aircraftWings[m.state])) issues.push('aircraft / check wings');
  }
  const a=scene.map3D;
  if (a) {
    if (!(a.lockFrame>=scene.fromFrame && a.firstGraphicFrame>=a.lockFrame && a.firstGraphicFrame<scene.toFrame && a.holdUntilExclusive===scene.toFrame)) issues.push('map / drawing during camera movement');
    if (a.autoBroll!==false || a.terrainLod!=='fixed') issues.push('map / unstable geometry');
    if (!(a.textureWidth>0 && a.visibleFraction>0 && a.visibleFraction<=1 && a.textureWidth*a.visibleFraction>=width)) issues.push('map / insufficient native pixels at maximum zoom');
  }
  return issues;
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const doc=JSON.parse(readFileSync(process.argv[2],'utf8'));
  if(!doc.scenes?.length) throw Error('No scenes');
  const issues=doc.scenes.flatMap(s=>reviewDetail(s,doc.width).map(message=>[s.id,message]));
  console.log(JSON.stringify({scenes:doc.scenes.length,issues},null,2));
  if(issues.length) process.exitCode=1;
}

export function modelChoice(role, failedId, candidates = []) {
  const terms=role.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const choices=new Map();
  for(const a of candidates){
    if(!a.downloadable || a.id===failedId || !a.sourcePage) continue;
    const words=a.title.toLowerCase().split(/[^a-z0-9]+/);
    if(!terms.length || !terms.every(t=>words.includes(t)))continue;
    try{if(sketchfabId(a.sourcePage)!==a.id)continue;}catch{continue;}
    choices.set(a.id,a);
    if(choices.size===4)break;
  }
  const alternatives=[...choices.values()];
  return {title:`Qual opção usar para ${role}? Cole outro link no campo de texto livre.`,
    alternatives, allowFreeText:true, options:[...alternatives.map(a=>a.title+' — '+a.creator+' '+a.sourcePage),'Buscar outras opções','Autorizar criação do zero','Enviar outro link no campo livre']};
}

export function modelBrief({role,query,scene,time,action,camera,details,failedId,candidates=[]}){
  for(const [key,value] of Object.entries({role,scene,time,action,camera,details}))
    if(typeof value!=='string'||!value.trim()) throw Error('Falta preencher '+key);
  const choice=modelChoice(query||role,failedId,candidates);
  const title=[role,scene,time,action,camera,details,'Cole outro link no campo livre se preferir.'].join(' · ');
  const options=choice.alternatives.map(a=>{
    if(!a.fit?.trim()||!a.creator?.trim())throw Error('Informe autoria e adequação do modelo '+a.title);
    return [a.title,a.creator,a.license,a.fit,a.sourcePage].filter(Boolean).join(' — ');
  }).concat(choice.options.slice(-3));
  return {questions:[{title,options}],allowFreeText:true,manualUrl:{type:'url',name:'manualUrl',label:'Outro modelo — cole o link do Sketchfab ou de outro repositório'}};
}

export function modelForm(brief){
  const {questions:[{title,options}],manualUrl}=modelBrief(brief);
  const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(brief.role)}</title><style>body{background:#0c202b;color:#fff4da;font:18px/1.55 system-ui;margin:5vh auto;padding:0 5%;max-width:800px}a,small{color:#92dedb}section{border-top:1px solid #54717c;padding:18px 0}input,button{padding:12px;font:inherit}input{width:96%;margin:10px 0}button{cursor:pointer;background:#f6c486;border:0}output{display:block;overflow-wrap:anywhere}</style>
<small>${esc(brief.scene)} · ${esc(brief.time)}</small><h1>${esc(brief.role)}</h1>
<p>${esc(brief.action)} ${esc(brief.camera)} ${esc(brief.details)}</p>
<form><label>${esc(manualUrl.label)}<input name="manualUrl" type="url" required pattern="https://.+" placeholder="https://…"></label><button>Copiar link para responder no chat</button><output></output></form>
<p>Envie sua escolha no chat. O link será verificado antes da importação.</p>
${options.slice(0,-3).map((s,i)=>{const link=s.slice(s.lastIndexOf(' — ')+3);return '<section><a target="_blank" rel="noopener noreferrer" href="'+esc(link)+'">Ver opção '+(i+1)+'</a><p>'+esc(s.slice(0,-link.length-3))+'</p></section>'}).join('')}
<section>Você também pode pedir outra busca ou autorizar a criação do zero.</section>
<script>document.querySelector('form').onsubmit=async function(e){e.preventDefault();const u=this.elements.manualUrl,o=this.querySelector('output');try{await navigator.clipboard.writeText(u.value);o.textContent='Link copiado. Cole no chat.'}catch{u.select();o.textContent='Copie o link selecionado e cole no chat.'}}</script></html>`;
}

export function checkMixMetadata(timeline,settings,qa){
  const issues=[], music=settings.soundtrack,actual=timeline.audio;
  if(!music?.track?.title||actual?.score!==music.track.title)issues.push('score');
  if([actual?.gainDb,qa.musicDb].some(db=>db!==music?.gainDb))issues.push('gain');
  if([actual?.ducking,qa.ducking].some(value=>value!==music?.ducking))issues.push('ducking');
  if(music?.extension?.mode==='internal-crossfade'){
    const {fromFrame,toFrame,sourceReentrySample}=music.extension;
    for(const pair of [actual?.scoreCrossfadeFrames,qa.crossfadeFrames])
      if(pair?.[0]!==fromFrame||pair?.[1]!==toFrame){issues.push('crossfade');break}
    if(actual?.scoreReentrySample!==sourceReentrySample||qa.returnSample!==sourceReentrySample)issues.push('reentry');
  }
  return issues;
}
