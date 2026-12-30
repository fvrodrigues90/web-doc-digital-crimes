import {checkOpeningSlot} from './action-opening.mjs';
import {checkRenderSource} from './visual-priority.mjs';
import {typographyEnabled} from '../src/directors/TypographyDirector.mjs';
import {atmosphereEnabled} from '../src/directors/AtmosphereDirector.mjs';
import {preparedPresentationEvents} from './presentation-events.mjs';
import {directPresentation} from '../src/directors/presentation-core.mjs';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {bundle} from '@remotion/bundler';
import {openBrowser,selectComposition,renderMedia} from '@remotion/renderer';
import {assertVisualStageReady} from './stage-gates.mjs';
import {readScenePlan,requireCreationLookup} from './scene-library.mjs';
import {settingsFor} from './workflow-core.mjs';
import {validateMedia,validateSceneMedia,sha256,probe} from './media-core.mjs';
import {digestObject,safeProjectFile} from './narration-core.mjs';
import {cinematicErrors} from './CinematicDirector.mjs';
const root=fileURLToPath(new URL('..',import.meta.url)),arg=(n,d)=>{const i=process.argv.indexOf(n);return i<0?d:process.argv[i+1]};
try{
 const id=arg('--project'),slotId=arg('--slot'),settings=settingsFor(root,id),config=JSON.parse(readFileSync(safeProjectFile(root,id,'video.json'),'utf8'));assertVisualStageReady(root,id,config,'render de cena antes dos timestamps','plan');
 const {slot}=requireCreationLookup(root,id,slotId),recipe=JSON.parse(readFileSync(arg('--recipe'),'utf8')),assets=JSON.parse(readFileSync(safeProjectFile(root,id,'media.json'),'utf8')).assets;
 checkOpeningSlot(slot,recipe,settings.opening3D);
 checkRenderSource(slot,recipe,assets);
 const frames=slot.toFrame-slot.fromFrame,scene={headline:'',detail:'',intensityStart:0,intensityEnd:0,cameraStart:[0,1.65,8],cameraEnd:[0,1.65,6],lookAt:[0,1.65,-10],...recipe,id:slot.id.toLowerCase(),perspective:slot.perspective,narrationText:slot.brief.narration,startSec:0,durationSec:frames/config.fps,timelineControlled:true};
 const errors=[...validateMedia(root,assets),...validateSceneMedia({root,sc:scene,config,assets,label:slot.id}),...cinematicErrors({plan:{fps:config.fps,scenes:[{...scene,narration:{text:slot.brief.narration},visual:scene}],events:[]},assets,settings:{...settings,cinematicDirector:{...settings.cinematicDirector,humanOpening:false}}})];if(errors.length)throw new Error(errors.join('; '));
 const props={config:{...config,durationSec:frames/config.fps,durationFrames:frames,audio:{narrationPath:null,musicPath:null}},storyboard:directPresentation({config:{...config,durationMode:'fixed'},prompt:readFileSync(join(root,'projects',id,'prompt.md'),'utf8'),storyboard:{scenes:[scene]},settings,assets:assets,sceneIndexOffset:slot.number-1}),assets,settings:{...settings,soundEffects:{...settings.soundEffects,enabled:false}}};
 const presentationDigest=(typographyEnabled(config,settings)||atmosphereEnabled(config,settings))?digestObject({typography:{...settings.typography,...config.typography},atmosphere:{...settings.atmosphere,...config.atmosphere},implementation:['src/directors/contrast-core.mjs','src/maps/indicator-projection.mjs','src/overlays/ProjectedIndicators.tsx','src/scenes/TsunamiScene3D.tsx','src/directors/TypographyDirector.mjs','src/directors/AtmosphereDirector.mjs','src/typography/TypographyText.tsx','src/typography/motion.mjs','src/atmosphere/AtmosphereLayer.tsx','src/atmosphere/Atmosphere3D.tsx','src/atmosphere/effects.ts'].map(p=>sha256(join(root,p))),fontManifest:JSON.parse(readFileSync(join(root,'public/fonts/manifest.json'),'utf8'))}):null;
 const folder=join(root,'public/prepared',id);mkdirSync(folder,{recursive:true});const path=join(folder,slot.fileName);
 if(existsSync(path)){const old=existsSync(path+'.json')?JSON.parse(readFileSync(path+'.json','utf8')):null;if(old&&(old.presentationDigest??null)===presentationDigest&&old.requirementsHash===slot.requirementsHash&&old.sha256===sha256(path)&&digestObject(old.recipe)===digestObject(recipe)){console.log('Reused cached numbered scene: '+path);process.exit(0);}throw new Error('Existing local scene differs; create a new numbered revision instead of overwriting it');}
 const serveUrl=await bundle({entryPoint:join(root,'src/index.ts')}),browser=await openBrowser('chrome',{browserExecutable:process.env.CHROME_BIN||'/usr/bin/chromium',chromiumOptions:{gl:'angle-egl'}});
 try{const composition=await selectComposition({serveUrl,id:'LastPerspective',inputProps:props,puppeteerInstance:browser});await renderMedia({serveUrl,composition,inputProps:props,puppeteerInstance:browser,concurrency:1,codec:'h264',crf:18,jpegQuality:95,outputLocation:path});}finally{await browser.close({silent:true});}
 writeFileSync(path+'.json',JSON.stringify({slotId,requirementsHash:slot.requirementsHash,presentationDigest,recipe,embeddedEvents:preparedPresentationEvents(props.storyboard.scenes[0],config.fps),presentationBaked:Boolean(typographyEnabled(config,settings)||atmosphereEnabled(config,settings)),directedScene:props.storyboard.scenes[0],baseSceneKey:digestObject({instances:recipe.modelInstances,documentary:recipe.documentary,kind:recipe.kind,graphics:recipe.timedGraphics}),sha256:sha256(path),probe:probe(path),derivedAssets:assets.filter(a=>a.type==='model').map(a=>({id:a.id,sha256:a.sha256,license:a.license})),contextType:'illustration'},null,2)+'\n');
 console.log(`Prepared numbered scene before timestamps: ${path}. Inspect quality, recheck Drive, then upload and bind.`);
}catch(e){console.error(e.message);process.exitCode=1}
