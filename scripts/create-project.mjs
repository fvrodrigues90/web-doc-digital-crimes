import {openingPolicy} from './action-opening.mjs';
import {modelPolicy,terrainPolicy} from './documentary-detail.mjs';
import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {projectDir} from './config-core.mjs';
const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const json=value=>JSON.stringify(value,null,2)+'\n';

export function starterFiles({id,duration,simulation,format='16:9',silent=false,driveFolders,digital=true}={}) {
  if (!Number.isInteger(duration) || duration<3 || duration>1800) throw new Error('duration must be 3..1800 integer seconds');
  if (!['flood','earthquake','documentary'].includes(simulation)) throw new Error('--simulation must be flood, earthquake or documentary');
  if(!['16:9','9:16'].includes(format)) throw new Error('--format must be 16:9 or 9:16');
  const documentary=simulation==='documentary';
  const template=JSON.parse(readFileSync(join(root,'projects/flood-30/video.json'),'utf8'));
  const video={...template,width:format==='9:16'?1080:1920,height:format==='9:16'?1920:1080,
    aspectRatio:format,productionProfile:'episode',durationMode:silent?'fixed':'narration',id,
    title:documentary?'Novo documentário':'NEW VIDEO — RENAME ME',durationSec:duration,simulation,
    ...(documentary?{style:'documentary',disclaimer:'Reconstruções e diagramas são identificados quando usados.'}:{})};
  const defaults=JSON.parse(readFileSync(join(root,'config/production-settings.json'),'utf8')),v7=JSON.parse(readFileSync(join(root,'config/production-v7.json'),'utf8'));
  const settings={...defaults,...v7,soundDirector:{...v7.soundDirector,gainMode:'fixed',musicGain:.04,ambienceGain:.06,impactGain:.10}};
  settings.opening3D={...openingPolicy};
  if(silent){settings.soundEffects={...settings.soundEffects,enabled:false};}
  if(documentary){
    if(digital){
      settings.visualIdentity=JSON.parse(readFileSync(join(root,'config/digital-crimes.json'),'utf8'));
      settings.opening3D={mode:'manual',profile:'digital-crimes',maxSeconds:60};
    }
    settings.stationaryMapStrokes=true;
    settings.cinematicDirector={...settings.cinematicDirector,humanOpening:false,actionBasedPOV:true};
    settings.soundDirector={...settings.soundDirector,musicGain:10**(-22/20),duckMusicTo:0,
      continuousScore:true,reviewEffectWindows:true};
    settings.modelPolicy={...modelPolicy};
    settings.mapPolicy={...settings.mapPolicy,...terrainPolicy,reviewMarkers:true,historicalAtlas:true,
      atlasProfiles:{flat:'topographic-2d',relief:'terrain-3d'}};
    const driveConfig=join(root,'config/drive-folders.json');
    const localStarter=join(root,'projects/novo-tema/production-settings.json');
    const local=!driveFolders&&!existsSync(driveConfig)&&existsSync(localStarter)
      ?JSON.parse(readFileSync(localStarter,'utf8')):{};
    const folders=driveFolders??(existsSync(driveConfig)?JSON.parse(readFileSync(driveConfig,'utf8')):{
      narration:local.narrationSync?.folderId,sceneVideos:local.sceneLibrary?.videosFolderId,
      sceneImages:local.sceneLibrary?.imagesFolderId,soundtrack:local.soundtrack?.folderId});
    settings.narrationSync={...settings.narrationSync,folderId:'INSIRA_ID_DA_PASTA_NARRATION',
      textFileName:'narration.txt',audioFileName:'narration.mp3'};
    delete settings.narrationSync.textFileId;
    delete settings.narrationSync.audioFileId;
    settings.sceneLibrary={...settings.sceneLibrary,videosFolderId:'INSIRA_ID_DA_PASTA_SCENEVIDEOS',
      imagesFolderId:'INSIRA_ID_DA_PASTA_SCENEIMAGES'};
    settings.narrationSync.folderId=folders.narration??settings.narrationSync.folderId;
    settings.sceneLibrary.videosFolderId=folders.sceneVideos??settings.sceneLibrary.videosFolderId;
    settings.sceneLibrary.imagesFolderId=folders.sceneImages??settings.sceneLibrary.imagesFolderId;
    settings.soundtrack.folderId=folders.soundtrack??settings.soundtrack.folderId;
    const seriesPath=join(root,'projects/moon-falling-series.json');
    if(/^moon-falling-part-[2-5]$/.test(id) && existsSync(seriesPath)){
      const soundtrack=JSON.parse(readFileSync(seriesPath,'utf8')).soundtrack;
      settings.soundDirector.musicGain=soundtrack.referenceGain * 10**(soundtrack.offsetDb/20);
      settings.soundtrack={...settings.soundtrack,selectedFileName:soundtrack.selectedFileName};
    }
  }
  const prompt=readFileSync(join(root,'docs',documentary&&digital?'BRIEFING-DIGITAL.md':documentary?'BRIEFING-NOVO-TEMA.md':'BRIEFING-PRE-PRODUCAO.md'),'utf8');
  const files={'video.json':json(video),'production-settings.json':json(settings),'prompt.md':prompt};
  return files;
}

function main() {
  const arg=(flag,fallback)=>{const i=process.argv.indexOf(flag);return i>=0?process.argv[i+1]:fallback;};
  const id=arg('--id',null);
  if (!id) throw new Error('Example: npm run new:project -- --id meu-tema --duration 60 --simulation documentary');
  const dir=projectDir(root,id);
  if (existsSync(dir)) throw new Error(`Project already exists: ${id}`);
  const files=starterFiles({id,duration:Number(arg('--duration','30')),simulation:arg('--simulation','documentary'),digital:!process.argv.includes('--opening-3d'),
    format:arg('--format','16:9'),silent:process.argv.includes('--silent')});
  mkdirSync(dir,{recursive:true});
  for(const [name,contents] of Object.entries(files)) writeFileSync(join(dir,name),contents);
  console.log(`Created ${dir}. Complete the briefing, video.json and the episode production settings. Then ask Codex to write and present the script for approval before creating a storyboard.`);
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {main();} catch(e) {console.error(e.message);process.exitCode=1;}
}
