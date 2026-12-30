import {spawnSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {mediaPath,sha256} from './media-core.mjs';

const rate=8000;
// Decode both channels to avoid hiding a wide stereo bed in a mono downmix.
function samples(file) {
 const r=spawnSync('ffmpeg',['-v','error','-i',file,'-map','0:a:0','-ac','2','-ar',String(rate),
  '-f','f32le','pipe:1'],{maxBuffer:128*1024*1024});
 if(r.status!==0 || !r.stdout.length)throw Error('FFmpeg could not decode the audio for mix review.');
 return new Float32Array(r.stdout.buffer,r.stdout.byteOffset,r.stdout.length/4);
}
export function compareVoice(voice,mix,intervals=[]) {
 const windows=[],failures=[];
 const block=rate; // 0.5 s of interleaved stereo
 for(let start=0;start<voice.length;start+=block){
  const time=start/(2*rate);
  if(intervals.length && !intervals.some(([a,b])=>a<time+.5 && b>time))continue;
  const stop=Math.min(voice.length,start+block);
  let power=0,other=0,cross=0;
  for(let i=start;i<stop;i++){
   const v=voice[i],m=mix[i]||0;
   power+=v*v;cross+=v*m;other+=m*m;
  }
  if(power/(stop-start)<10**(-45/10))continue;
  const gain=cross/power, residual=Math.max(1e-12,other-2*gain*cross+gain*gain*power);
  const gainDb=20*Math.log10(Math.max(1e-9,gain));
  const marginDb=10*Math.log10(Math.max(1e-12,gain*gain*power)/residual);
  const row={atSec:time,voiceGainDb:+gainDb.toFixed(1),voiceMarginDb:+marginDb.toFixed(1)};
  windows.push(row);
  if(Math.abs(gainDb)>4 || marginDb<12)failures.push(row);
 }
 return {windowsMeasured:windows.length,minimumMarginDb:windows.length?Math.min(...windows.map(w=>w.voiceMarginDb)):null,
  failures,passed:windows.length>0 && failures.length===0};
}
export function reviewSoundtrack({root,file,config,speechIntervals}) {
 if(!config.audio.narrationPath || !config.audio.musicPath)return;
 const voice=mediaPath(root,config.audio.narrationPath);
 const report=compareVoice(samples(voice),samples(file),speechIntervals);
 const meter=spawnSync('ffmpeg',['-hide_banner','-nostats','-i',file,'-map','0:a:0','-af','ebur128=peak=true','-f','null','-'],{encoding:'utf8',maxBuffer:12*1024*1024});
 const peak=meter.stderr?.match(/True peak:\s*Peak:\s*([-\d.]+) dBFS/);
 if(meter.status!==0 || !peak)throw Error('Unable to measure the true peak of the final mix.');
 report.truePeakDbtp=Number(peak[1]);report.passed &&= report.truePeakDbtp<=-1;
 report.candidateSha256=sha256(file);report.voiceSha256=sha256(voice);
 const path=file+'.soundtrack-review.json';
 writeFileSync(path,JSON.stringify(report,null,2)+'\n');
 if(!report.passed)throw Error('Review the narration, background levels and timecodes in '+path);
 return report;
}
