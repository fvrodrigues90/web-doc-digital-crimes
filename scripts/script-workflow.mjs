import {openingNotes} from './action-opening.mjs';
import {savePlan} from './character-plan.mjs'
import {readFileSync,writeFileSync,existsSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {projectDir} from './config-core.mjs';
import {assertApproved,settingsFor,scriptErrors,recordApproval} from './workflow-core.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const arg=(key,fallback)=>{const i=process.argv.indexOf(key);return i<0?fallback:process.argv[i+1]};
try {
 const id=arg('--project',null),mode=arg('--mode','status');const dir=projectDir(root,id);
 const c=JSON.parse(readFileSync(join(dir,'video.json'),'utf8'));
 if(mode==='draft') {
  if(existsSync(join(dir,'script.json')))throw new Error('Roteiro já existe; revise a versão existente.');
  if(!existsSync(join(dir,'production-settings.json')))copyFileSync(join(root,'config/production-settings.json'),join(dir,'production-settings.json'));
  const n=Math.ceil(c.durationSec/10),total=c.durationSec*c.fps;
  const beats=Array.from({length:n},(_,i)=>{const start=Math.round(i*total/n)/c.fps,end=Math.round((i+1)*total/n)/c.fps;return {startSec:start,durationSec:end-start,narration:'',screenText:'[PREENCHER]',visual:'[PREENCHER]',factsToVerify:[]}});
  const settings=settingsFor(root,id);
  const script={title:c.title,summary:'[PREENCHER]',sourceIdea:readFileSync(join(dir,'prompt.md'),'utf8'),beats:openingNotes(beats,settings.opening3D,c.fps,settings.soundEffects?.enabled===false)};
  writeFileSync(join(dir,'script.json'),JSON.stringify(script,null,2)+'\n');
  console.log('Estrutura criada. O agente deve escrever um roteiro completo a partir do prompt e apresentá-lo ao usuário. Nenhuma produção foi iniciada.');
 } else if(mode==='acting') {
  const script=JSON.parse(readFileSync(join(dir,'script.json'),'utf8'))
  savePlan(script,join(dir,'performance.json'))
  console.log('Plano de atuação salvo em performance.json')
 } else if(mode==='approve') {
  const file=arg('--message-file',null);if(!file)throw new Error('Após resposta explícita do usuário, passe --message-file com a mensagem exata. O agente não pode aprovar o próprio roteiro.');
  console.log(recordApproval(root,id,readFileSync(file,'utf8'),{includeNarration:process.argv.includes('--include-narration')}));
 } else if(mode==='approve-narration') {
  assertApproved(root,id,c);const file=arg('--message-file',null);if(!file)throw new Error('Exact user narration approval message required');const message=readFileSync(file,'utf8');if(!message.trim())throw new Error('Empty narration approval');
  const path=join(dir,'approval.json'),a=JSON.parse(readFileSync(path,'utf8'));a.approvals={script:true,narration:true};a.narrationUserMessage=message;a.narrationApprovedAt=new Date().toISOString();writeFileSync(path,JSON.stringify(a,null,2)+'\n');console.log('Narration approval recorded for the existing approved script.');
 } else if(mode==='status') {
  assertApproved(root,id,c);console.log('Aprovado para os inputs atuais.');
 } else if(mode==='view') {
  const s=JSON.parse(readFileSync(join(dir,'script.json'),'utf8'));
  if(settingsFor(root,id).visualIdentity?.id==='digital-crimes'){
   const plan=savePlan(s,join(dir,'performance.json'))
   for(const p of plan.cues)console.log(p.from,p.to,p.visible?p.motion:'offscreen',p.emotion,p.review.join(' '))
  }
  console.log(`# ${s.title}\n\n${s.summary}\n`);
  for(const b of s.beats)console.log(`${b.startSec}s–${b.startSec+b.durationSec}s | TEXTO: ${b.screenText}\nVISUAL: ${b.visual}\nNARRAÇÃO: ${b.narration||'(sem narração)'}\n`);
  console.log('Configurações a aprovar junto com o roteiro:',JSON.stringify(settingsFor(root,id),null,2));
 } else throw new Error('Use draft, acting, view, status ou approve');
} catch(e){console.error(e.message);process.exitCode=1}
