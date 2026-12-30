import {checkRenderSource} from './visual-priority.mjs';
import {typographyEnabled} from '../src/directors/TypographyDirector.mjs';
import {atmosphereEnabled} from '../src/directors/AtmosphereDirector.mjs';
import {preparedPresentationEvents} from './presentation-events.mjs';
import {directPresentation} from '../src/directors/presentation-core.mjs';
// Prepare numbered silent visual clips before the narration timestamp master.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {openBrowser,selectComposition,renderMedia} from '@remotion/renderer';
import {requireCreationLookup} from './scene-library.mjs';
import {assertVisualStageReady} from './stage-gates.mjs';
import {settingsFor} from './workflow-core.mjs';
import {validateSceneMedia,sha256,probe} from './media-core.mjs';
import {digestObject} from './narration-core.mjs';
const root=fileURLToPath(new URL('..',import.meta.url)),arg=(k,d)=>{let i=process.argv.indexOf(k);return i<0?d:process.argv[i+1]},id=arg('--project'),dir=join(root,'projects',id),recipes=JSON.parse(readFileSync(arg('--recipes'),'utf8'));
try{
const config=JSON.parse(readFileSync(join(dir,'video.json'))),settings=settingsFor(root,id);assertVisualStageReady(root,id,config,'prepare numbered visual clips','plan');
const presentationDigest=(typographyEnabled(config,settings)||atmosphereEnabled(config,settings))?digestObject({typography:{...settings.typography,...config.typography},atmosphere:{...settings.atmosphere,...config.atmosphere},implementation:['src/directors/contrast-core.mjs','src/maps/indicator-projection.mjs','src/overlays/ProjectedIndicators.tsx','src/scenes/TsunamiScene3D.tsx','src/directors/TypographyDirector.mjs','src/directors/AtmosphereDirector.mjs','src/typography/TypographyText.tsx','src/typography/motion.mjs','src/atmosphere/AtmosphereLayer.tsx','src/atmosphere/Atmosphere3D.tsx','src/atmosphere/effects.ts'].map(p=>sha256(join(root,p))),fontManifest:JSON.parse(readFileSync(join(root,'public/fonts/manifest.json'),'utf8'))}):null;
 const folder=join(root,'public/prepared',id);mkdirSync(folder,{recursive:true});
const serveUrl=await bundle({entryPoint:join(root,'src/index.ts')}),browser=await openBrowser('chrome',{browserExecutable:process.env.CHROME_BIN||'/usr/bin/chromium',chromiumOptions:{gl:'angle-egl'}});
try{for(const {slotId,recipe,embeddedEvents} of recipes){
 const {slot}=requireCreationLookup(root,id,slotId),frames=slot.toFrame-slot.fromFrame,path=join(folder,slot.fileName);
 checkRenderSource(slot,recipe,[]);
 if(!['graphic','map'].includes(recipe.kind))throw new Error('Batch prepares scientific diagrams/maps only; use footage or generated images for humans');
 if(existsSync(path)){
  const old=JSON.parse(readFileSync(path+'.json'));if((old.presentationDigest??null)===presentationDigest&&old.requirementsHash===slot.requirementsHash&&old.sha256===sha256(path)&&digestObject(old.recipe)===digestObject(recipe)){console.log('Reused '+slotId);continue;}throw new Error('Scene differs: create a new version');
 }
 const scene={headline:'',detail:'',intensityStart:0,intensityEnd:0,cameraStart:[0,1.65,8],cameraEnd:[0,1.65,6],lookAt:[0,0,0],...recipe,id:slot.id.toLowerCase(),perspective:'scientific',narrationText:slot.brief.narration,startSec:0,durationSec:frames/config.fps,timelineControlled:true};
 const errors=validateSceneMedia({root,sc:scene,config,assets:[],label:slotId});if(errors.length)throw new Error(errors.join('; '));
 const props={config:{...config,durationSec:frames/config.fps,durationFrames:frames,audio:{narrationPath:null,musicPath:null}},storyboard:directPresentation({config:{...config,durationMode:'fixed'},prompt:readFileSync(join(root,'projects',id,'prompt.md'),'utf8'),storyboard:{scenes:[scene]},settings,assets:[],sceneIndexOffset:slot.number-1}),assets:[],settings:{...settings,soundEffects:{...settings.soundEffects,enabled:false}}};
 const composition=await selectComposition({serveUrl,id:'LastPerspective',inputProps:props,puppeteerInstance:browser});
 await renderMedia({serveUrl,composition,inputProps:props,puppeteerInstance:browser,concurrency:2,codec:'h264',crf:18,jpegQuality:95,outputLocation:path});
 writeFileSync(path+'.json',JSON.stringify({slotId,requirementsHash:slot.requirementsHash,presentationDigest,recipe,embeddedEvents:preparedPresentationEvents(props.storyboard.scenes[0],config.fps,embeddedEvents),presentationBaked:Boolean(typographyEnabled(config,settings)||atmosphereEnabled(config,settings)),directedScene:props.storyboard.scenes[0],sha256:sha256(path),probe:probe(path),contextType:'illustration',baseSceneKey:digestObject(recipe)},null,2)+'\n');console.log('Prepared '+slotId+' '+frames+' frames');
}}finally{await browser.close({silent:true});}
}catch(e){console.error(e.message);process.exitCode=1;}
