import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {sha256,probe} from './media-core.mjs';
export function effectiveQuality({asset,config,scene={},settings}){
 const p=asset.probe||{},w=Math.min(p.width,asset.nativeProbe?.width||p.width),h=Math.min(p.height,asset.nativeProbe?.height||p.height);
 if(!w||!h)return {errors:['Native image dimensions required'],upscale:Infinity};
 const defaultMotion=asset.type==='image'&&settings.cinematicDirector?.visualPriority?{scaleStart:1,scaleEnd:1.025}:settings.broll;
 const box=scene.displayBox||{width:config.width,height:config.height},zoom=scene.cameraEnabled===false?1:Math.max((scene.motion||defaultMotion)?.scaleStart||1,(scene.motion||defaultMotion)?.scaleEnd||1);
 const base=(scene.fit==='contain'?Math.min:Math.max)(box.width/w,box.height/h),upscale=base*zoom*(settings.screenEffects?.enabled?1.008:1);
 const inset=Boolean(scene.displayBox)&&box.width*box.height<=config.width*config.height*.35;
 const errors=[];
 const reviewedGeneratedNearHD=settings.mediaQuality.allowGeneratedNearHD===true&&asset.sourceType==='generated'&&asset.qualityReview?.visualStyle==='photorealistic'&&h>=900&&upscale<=settings.mediaQuality.maxUpscale;
 if(!inset&&!reviewedGeneratedNearHD&&h<settings.mediaQuality.minimumFullFrameHeight)errors.push(`Native ${w}x${h} is below the full-frame quality minimum; replace it rather than upscale it`);
 if(upscale>settings.mediaQuality.maxUpscale)errors.push(`Effective enlargement ${upscale.toFixed(2)}x exceeds ${settings.mediaQuality.maxUpscale}x after crop/B-roll`);
 const q=asset.qualityReview;
 if(settings.mediaQuality.requireVisualReview&&(!q?.visualChecked||!q.notes?.trim()||q.sourceSha256!==asset.sha256))errors.push('Inspect source frames and bind a visual quality review to this exact asset hash');
 return {errors,upscale,nativeWidth:w,nativeHeight:h,inset};
}
export function inspectQuality(file,outputDir,type='video'){
 mkdirSync(outputDir,{recursive:true});const p=probe(file),samples=[],fingerprints=[];
 for(const [i,fraction] of (type==='image'?[0]:[.1,.5,.9]).entries()){
  const time=type==='image'?0:(p.durationSec||0)*fraction,path=join(outputDir,`sample-${i+1}.jpg`);
  const args=['-v','error',...(type==='image'?[]:['-ss',String(time)]),'-i',file,'-frames:v','1','-y',path];const r=spawnSync('ffmpeg',args,{encoding:'utf8'});if(r.status!==0)throw new Error('Could not inspect visual media');
  const raw=spawnSync('ffmpeg',['-v','error','-i',path,'-vf','scale=9:8,format=gray','-frames:v','1','-f','rawvideo','-'],{maxBuffer:1024*1024});if(raw.status!==0)throw new Error('Could not fingerprint source frame');
  let bits='';for(let y=0;y<8;y++)for(let x=0;x<8;x++)bits+=raw.stdout[y*9+x]>raw.stdout[y*9+x+1]?'1':'0';fingerprints.push(BigInt('0b'+bits).toString(16).padStart(16,'0'));
  samples.push({timeSec:time,path});
 }
 const report={sourceSha256:sha256(file),probe:p,samples,contentFingerprint:fingerprints,visualChecked:false,notes:'',warning:'Resolution and fingerprints do not prove sharpness. Inspect the saved frames before marking this source reviewed.'};writeFileSync(join(outputDir,'quality.json'),JSON.stringify(report,null,2)+'\n');return report;
}
