import {existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {bundle} from '@remotion/bundler';
import {openBrowser, renderMedia, selectComposition} from '@remotion/renderer';
import {mediaPath, sha256} from './media-core.mjs';
import {verifyOutput} from './verify-output.mjs';

const fingerprint = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const frame = (sec, fps) => Math.round(sec * fps);

function treeHashes(directory) {
  return readdirSync(directory, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))
    .map(entry => [entry.name, entry.isDirectory()
      ? treeHashes(join(directory, entry.name))
      : sha256(join(directory, entry.name))]);
}

function run(command, args) {
  const result = spawnSync(command, args, {encoding: 'utf8'});
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(command + ': ' + result.stderr.trim());
  return result.stdout;
}

function assetDependencies(assets, ids) {
  const wanted = new Set(ids.filter(Boolean));
  return assets.filter(asset => wanted.has(asset.id));
}

export function sceneSegments({props, engine, publicHash}) {
  const {config, storyboard, assets, settings, prompt} = props;
  const {audio, ...videoConfig} = config;
  const {soundEffects, soundDirector, narrationSync, ...visualSettings} = settings;
  const global = fingerprint({engine, videoConfig, visualSettings, prompt});
  let cursor = 0;
  const segments = storyboard.scenes.map((scene, index) => {
    const {fps} = config;
    const start = frame(scene.startSec, fps);
    const length = frame(scene.durationSec, fps);
    const end = start + length;
    if (!/^[a-z0-9][a-z0-9-]*$/i.test(scene.id) || start !== cursor || length < 1) {
      throw new Error('Segment invalid or not contiguous: ' + scene.id);
    }
    cursor = end;
    const overlaps = (from, to) => from < end && to > start;
    const overlays = settings.overlays?.enabled ? (storyboard.overlays || []).filter(cue => {
      const from = frame(cue.startSec, fps);
      return overlaps(from, from + frame(cue.durationSec, fps));
    }) : [];
    const transitions = (storyboard.transitions || []).filter(cue => overlaps(cue.fromFrame, cue.toFrame));
    const dependencies = assetDependencies(assets, [
      scene.assetId, scene.textureAssetId, scene.modelAssetId, scene.environmentAssetId,
      ...(scene.modelInstances || []).map(model => model.assetId),
      ...overlays.map(cue => cue.assetId),
    ]);
    const mapPaths = [scene.map?.platePath];
    if (scene.map?.renderMode === 'globe-3d') {
      mapPaths.push(scene.map.globeTexturePath || 'data/blue-marble-v2.jpg');
    }
    if (scene.kind === 'map' && !scene.map?.platePath && scene.map?.renderMode !== 'globe-3d') {
      mapPaths.push(scene.documentary ? 'data/land-50m.geojson' : 'data/land.geojson');
    }
    const mapSources = mapPaths.filter(Boolean).map(publicHash);
    const key = fingerprint({global, index, scene, overlays, transitions, dependencies, mapSources});
    return {id:scene.id, start, end, length, key, fileName: scene.id + '-' + key + '.mp4'};
  });
  if (!segments.length || cursor !== videoConfig.durationFrames) {
    throw new Error('Scene segments must cover the entire timeline in frames.');
  }
  return segments;
}

function mixInputs(props) {
  const {config, storyboard, assets, settings, speechIntervals} = props;
  const {soundPlan, preserveAuthoredSfx} = storyboard;
  const authoredEffects = storyboard.soundEffects || [];
  const activeEffects = settings.soundEffects?.enabled && (!soundPlan || preserveAuthoredSfx)
    ? authoredEffects : [];
  const activePlan = settings.soundDirector ? soundPlan?.cues || [] : [];
  const cfgPaths = soundPlan ? [] : [config.audio.narrationPath, config.audio.musicPath].filter(Boolean);
  const paths = [...new Set([...cfgPaths, ...activePlan.map(cue => cue.path).filter(Boolean)])];
  const dependencies = assetDependencies(assets, [...activeEffects, ...activePlan].map(c => c.assetId));
  const annotations = settings.soundEffects?.enabled ? storyboard.scenes.flatMap(scene =>
    (scene.annotations || []).filter(cue => cue.sound).map(cue => [scene.id,scene.startSec,scene.durationSec,cue])) : [];
  const conditionedEffects = props.conditionedEffects || {};
  if (!paths.length && !dependencies.length && !activePlan.length && !activeEffects.length && !annotations.length) return null;
  return {
    configAudio:config.audio, fps:config.fps, durationFrames:config.durationFrames,
    speechIntervals, soundEffects:activeEffects, soundPlan, annotations, conditionedEffects, settings:{
      soundEffects:settings.soundEffects, soundDirector:settings.soundDirector, narrationSync:settings.narrationSync,
    }, paths, dependencies,
  };
}

function reusable(file) {
  return existsSync(file) && statSync(file).size > 0;
}

function verifySegment(file, segment, config) {
  const {streams} = JSON.parse(run('ffprobe', ['-v','error','-show_streams','-of','json',file]));
  const video = streams[0];
  if (streams.length !== 1 || video?.codec_name !== 'h264' || video.width !== config.width ||
    video.height !== config.height || Number(video.nb_frames) !== segment.length ||
    video.avg_frame_rate !== config.fps + '/1' || Number(video.start_time) !== 0) {
    throw new Error('Invalid video segment: ' + file);
  }
}

export async function renderIncremental({root, output, id, props, gl, concurrency}) {
  const config = {...props.config, durationFrames:props.config.durationFrames ?? frame(props.config.durationSec, props.config.fps)};
  props = {...props, config};
  const quality = props.settings.cinematicDirector?.humanStyle === 'photorealistic' ? 18 : 21;
  const publicHash = path => sha256(mediaPath(root, path));
  const engine = fingerprint({
    src:treeHashes(join(root,'src')),
    fonts:treeHashes(join(root,'public','fonts')),
    defaults:['config/production-settings.json','camera-presets.js','package-lock.json',
      'projects/flood-30/video.json','projects/flood-30/storyboard.json','scripts/render-incremental.mjs'].map(path => sha256(join(root,path))),
    mapWorker:publicHash('vendor/maplibre-gl-worker.mjs'),
    browser:process.env.CHROME_BIN || null, gl, quality,
  });
  const segments = sceneSegments({props, engine, publicHash});
  const mix = mixInputs(props);
  const audioKey = mix && fingerprint({engine, mix, files:mix.paths.map(publicHash)});
  const store = join(output, id + '-cenas');
  mkdirSync(store,{recursive:true});
  const audioFile = mix ? join(store,'audio-' + audioKey + '.wav') : null;
  const version = fingerprint({clips:segments.map(s => s.key), audioKey});
  const finalFile = join(output,id + '-montagem-' + version.slice(0,16) + '.mp4');
  const scratch = mkdtempSync(join(store,'.montagem-'));
  let browser;
  try {
    const rendered = [];
    const reused = [];
    const needed = [];
    for (const segment of segments) {
      const path = join(store,segment.fileName);
      try {
        if (!reusable(path)) throw new Error('Missing segment');
        verifySegment(path,segment,config);
        reused.push(segment.id);
      } catch {
        needed.push(segment);
      }
    }
    const needsAudio = audioFile && !reusable(audioFile);
    if (needed.length || needsAudio) {
      const serveUrl = await bundle({entryPoint:join(root,'src','index.ts'), outDir:join(scratch,'remotion')});
      const browserExecutable = process.env.CHROME_BIN || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
      browser = await openBrowser('chrome',{browserExecutable,chromiumOptions:{gl}});
      const composition = await selectComposition({serveUrl,id:'LastPerspective',inputProps:props,puppeteerInstance:browser});
      const options = {serveUrl,composition,concurrency,puppeteerInstance:browser};
      const videoProps = {...props, config:{...config,audio:{narrationPath:null,musicPath:null}},
        storyboard:{...props.storyboard,soundPlan:undefined,soundEffects:[]}};
      for (const segment of needed) {
        console.log('Renderizando ' + segment.id + ' · ' + segment.length + ' quadros');
        const clip = join(scratch,segment.fileName);
        await renderMedia({...options,inputProps:videoProps,frameRange:[segment.start,segment.end-1],
          outputLocation:clip,codec:'h264',muted:true,crf:quality,jpegQuality:quality===18?95:90});
        verifySegment(clip,segment,config);
        renameSync(clip,join(store,segment.fileName));
        rendered.push(segment.id);
      }
      if (needsAudio) {
        console.log('Mixando áudio contínuo…');
        const wave = join(scratch,'audio.wav');
        const audioProps = {...props,audioOnly:true,storyboard:{...props.storyboard,overlays:[],transitions:[]}};
        await renderMedia({...options,inputProps:audioProps,outputLocation:wave,codec:'wav'});
        if (!reusable(wave)) throw new Error('Missing mixed audio');
        renameSync(wave,audioFile);
      }
    }
    if (needed.length || needsAudio || !reusable(finalFile)) {
      const list = join(scratch,'timeline.ffconcat');
      const entries = segments.flatMap(segment => ['file ../' + segment.fileName,
        'duration ' + (segment.length/config.fps).toFixed(9)]);
      writeFileSync(list,['ffconcat version 1.0',...entries].join('\n')+'\n');
      const assembled = join(scratch,'result.mp4');
      run('ffmpeg',['-v','error','-f','concat','-safe','0','-i',list,
        ...(audioFile ? ['-i',audioFile,'-map','1:a:0','-c:a','aac','-b:a','192k'] : []),
        '-map','0:v:0','-c:v','copy','-movflags','+faststart',assembled]);
      verifyOutput({file:assembled,config});
      renameSync(assembled,finalFile);
    } else verifyOutput({file:finalFile,config});
    console.log('Cenas renderizadas: ' + rendered.length + ' | reaproveitadas: ' + reused.length);
    return {finalFile, rendered, reused, audioFile, segments};
  } finally {
    try {
      await browser?.close({silent:true});
    } finally {
      rmSync(scratch,{force:true,recursive:true});
    }
  }
}
