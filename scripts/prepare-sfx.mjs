import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, renameSync, rmSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {mediaPath, sha256} from './media-core.mjs';

const filter = 'aformat=sample_fmts=fltp,highpass=f=22,aresample=48000:osf=flt';
const ceiling = -6;

export function cameraEffect({assets,events=[],cue}) {
  if (cue.layer==='narration'||cue.layer==='music') return false;
  if (cue.visualEventId && events.some(e=>e.id===cue.visualEventId && e.kind==='camera')) return true;
  const asset=assets.find(a=>a.id===cue.assetId);
  const descriptors=[cue.assetId,cue.path,asset?.path,asset?.title,...(asset?.soundTags||[])];
  return descriptors.some(value => typeof value==='string' && /(?:^|[^a-z])(?:camera[-_ ]+(?:sweep|push|pull|pan|zoom|move(?:ment)?|whoosh)|cam[-_ ]+moviment)(?:[^a-z]|$)/i.test(value));
}

export function cameraEffectAllowed(cue,events,settings) {
  return Boolean(settings?.soundEffects?.enabled && settings.soundEffects.mapCameraAssetId
    && cue.purpose==='map-camera' && cue.assetId===settings.soundEffects.mapCameraAssetId
    && events?.some(event=>event.id===cue.visualEventId && event.kind==='camera'));
}

export function omitCameraEffects({assets,storyboard,settings}) {
  const events=storyboard.visualEvents;
  const keep=cue=>cameraEffectAllowed(cue,events,settings)||!cameraEffect({assets,events,cue});
  const soundPlan=storyboard.soundPlan;
  return {...storyboard,soundEffects:storyboard.soundEffects?.filter(keep),
    soundPlan:soundPlan&&{...soundPlan,cues:soundPlan.cues.filter(keep)},
    scenes:storyboard.scenes.map(scene=>({...scene,annotations:scene.annotations?.map(annotation=>{
      if (!annotation.sound||keep(annotation.sound)) return annotation;
      const {sound,...visual}=annotation;
      return visual;
    })}))};
}

function ffmpeg(root, args) {
  const bundled = join(root, '.cache', 'bin', 'ffmpeg.exe');
  const cmd = existsSync(bundled) ? bundled : 'ffmpeg';
  const result = spawnSync(cmd, ['-hide_banner','-nostdin',...args], {encoding:'utf8'});
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr.trim());
  return result.stderr;
}

export function prepareEffect(root, path) {
  const master = mediaPath(root,path);
  const key = createHash('sha256').update(JSON.stringify([sha256(master),filter,ceiling,'48k-pcm24-v2'])).digest('hex');
  const relative = 'audio/.cache/conditioned/' + key + '.wav';
  const output = mediaPath(root,relative);
  if (existsSync(output)) return relative;
  mkdirSync(join(root,'public','audio','.cache','conditioned'),{recursive:true});
  const stats = ffmpeg(root,['-i',master,'-map','0:a:0','-af',filter+',astats=metadata=0:reset=0','-f','null','-']);
  const peak = [...stats.matchAll(/Peak level dB:\s*(-inf|[-\d.]+)/g)].at(-1)?.[1];
  if (peak === undefined) throw new Error('Could not measure SFX peak: ' + path);
  const gain = peak === '-inf' ? 0 : Math.min(0, ceiling - Number(peak));
  const temp = output + '.' + process.pid + '.wav';
  try {
    ffmpeg(root,['-v','error','-y','-i',master,'-map','0:a:0','-af',filter+',volume='+gain+'dB',
      '-c:a','pcm_s24le',temp]);
    try {
      renameSync(temp,output);
    } catch (error) {
      if (!existsSync(output)) throw error;
    }
  } finally {
    rmSync(temp,{force:true});
  }
  return relative;
}

export function prepareProjectEffects(root,{assets,storyboard,settings}) {
  if (!settings.soundEffects?.enabled) return {};
  const paths = new Set();
  const assetPath = id => assets.find(asset => asset.id === id)?.path;
  if (!storyboard.soundPlan || storyboard.preserveAuthoredSfx) {
    for (const cue of storyboard.soundEffects || []) paths.add(assetPath(cue.assetId));
  }
  if (settings.soundDirector) {
    for (const cue of storyboard.soundPlan?.cues || []) {
      if (cue.layer === 'ambience' || cue.layer === 'impact') paths.add(cue.path || assetPath(cue.assetId));
    }
  }
  for (const scene of storyboard.scenes) {
    for (const cue of scene.annotations || []) paths.add(cue.sound?.path);
  }
  return Object.fromEntries([...paths].filter(Boolean).map(path => [path,prepareEffect(root,path)]));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('..',import.meta.url));
  const input = JSON.parse(readFileSync(process.argv[2],'utf8'));
  console.log(JSON.stringify(Object.fromEntries(input.map(path => [path,prepareEffect(root,path)]))));
}
