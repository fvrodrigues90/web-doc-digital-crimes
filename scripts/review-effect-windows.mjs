import {spawnSync} from 'node:child_process';
import {existsSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {mediaPath,sha256} from './media-core.mjs';
import {soundGain} from '../src/audio/sound-core.mjs';

// Analyze the conditioned segment, including its authored trim, gain and fades.
// A peak is a triage signal. Masking by speech still requires listening to the MP4.
export function reviewEffectWindows(root,props,reportFile){
 const {config,storyboard,assets,settings,conditionedEffects}=props;
 if(!settings.soundDirector?.reviewEffectWindows||!settings.soundEffects?.enabled)return;
 const bundled=join(root,'.cache/bin/ffmpeg.exe'),fps=config.fps,rate=48000;
 const rows=[],silent=[],hashes=new Map();
 for(const cue of storyboard.soundPlan?.cues??[]){
  if(!['ambience','impact'].includes(cue.layer))continue;
  const asset=assets.find(a=>a.id===cue.assetId);
  const path=cue.path||asset?.path,source=mediaPath(root,conditionedEffects[path]||path);
  const trim=cue.trimFrames??0,span=cue.toFrame-cue.fromFrame;
  if(!Number.isInteger(trim)||trim<0||cue.loop&&trim)throw Error(cue.id+' invalid effect trim');
  const frames=cue.loop?Math.min(span,Math.floor(asset.probe.durationSec*fps)):span;
  const result=spawnSync(existsSync(bundled)?bundled:'ffmpeg',['-nostdin','-v','error','-ss',String(trim/fps),
   '-i',source,'-t',String(frames/fps),'-map','0:a:0','-ar',String(rate),'-ac','2','-f','f32le','pipe:1'],
   {maxBuffer:Math.ceil(rate*8*(1+frames/fps))});
  if(result.error||result.status!==0)throw Error(cue.id+' '+(result.error||result.stderr.toString()));
  const data=new Float32Array(result.stdout.buffer,result.stdout.byteOffset,result.stdout.length/4);
  let peak=0,first=null;
  for(let f=0;f<frames;f++){
   const gain=soundGain(cue,cue.fromFrame+f,[],settings.soundDirector);
   let high=0;
   const end=Math.min(data.length,2*Math.round((f+1)*rate/fps));
   for(let i=2*Math.round(f*rate/fps);i<end;i++)high=Math.max(high,Math.abs(data[i]));
   peak=Math.max(peak,high*gain);
   if(first===null&&high*gain>=10**(-50/20))first=f;
  }
  if(!hashes.has(source))hashes.set(source,sha256(source));
  const peakDbfs=peak?+(20*Math.log10(peak)).toFixed(2):null;
  const flags=[];
  if(!peak){silent.push(cue.id);flags.push('silent');}
  if(cue.layer==='impact'&&(peakDbfs===null||peakDbfs< -34))flags.push('low-peak');
  if(cue.layer==='impact'&&(first===null||first>Math.ceil(.15*fps)))flags.push('check-onset');
  rows.push({id:cue.id,visualEventId:cue.visualEventId,assetId:cue.assetId,conditionedSha256:hashes.get(source),
   fromFrame:cue.fromFrame,toFrame:cue.toFrame,trimFrames:trim,analyzedFrames:frames,
   firstFrameAboveMinus50:first===null?null:cue.fromFrame+first,peakDbfs,flags});
 }
 writeFileSync(reportFile,JSON.stringify({fps,stage:'isolated before master, first pass for loops',rows},null,2)+'\n');
 if(silent.length)throw Error('Silent effect windows: '+silent.join(', ')+'. Check trimFrames in '+reportFile);
 if(rows.some(r=>r.flags.length))console.warn('Review effect onsets and levels in '+reportFile);
}
