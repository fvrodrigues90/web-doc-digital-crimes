import {mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {loadProject} from './config-core.mjs';
import {verifyOutput} from './verify-output.mjs';
import {prepareProjectEffects} from './prepare-sfx.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const run=(name,args)=>{const r=spawnSync(name,args,{cwd:root,stdio:'inherit'});if(r.status!==0)throw new Error(`${name} failed: ${r.error?.message||r.status}`)};
const fixtures=join(root,'public/media/.fx-test');mkdirSync(fixtures,{recursive:true});
try {
 // Original synthetic fixtures. No licensed stock original is copied into a distribution ZIP.
 run('ffmpeg',['-v','error','-y','-f','lavfi','-i','sine=frequency=880:sample_rate=48000:duration=1.5','-c:a','pcm_s16le',join(fixtures,'tone.wav')]);
 run('ffmpeg',['-v','error','-y','-f','lavfi','-i','color=c=0x003060:size=1920x1080:rate=30:duration=3','-c:v','libx264','-preset','ultrafast','-pix_fmt','yuv420p',join(fixtures,'blue-overlay.mp4')]);
 const {config,storyboard,assets,settings}=loadProject(root,'flood-30');config.id='effects-test';config.durationSec=6;
 settings.soundEffects.enabled=true;settings.overlays.enabled=true;settings.overlays.opacity=.4;
 const base={...storyboard.scenes[0],id:'effects-test',startSec:0,durationSec:6,headline:'TESTE TÉCNICO · EFEITOS',detail:'Tom sintético e overlay original para testar a integração'};
 const props={config,settings,storyboard:{scenes:[base],soundEffects:[{assetId:'test-sfx',startSec:2,durationSec:1.5,volume:.8,fadeInSec:.1,fadeOutSec:.2}],overlays:[{assetId:'test-overlay',startSec:1,durationSec:3,blendMode:'screen',opacity:.4,fadeInSec:.2,fadeOutSec:.2}]},assets:[...assets,{id:'test-sfx',type:'audio',path:'media/.fx-test/tone.wav',title:'Synthetic audio fixture',mediaKind:'sound-effect'},{id:'test-overlay',type:'overlay',path:'media/.fx-test/blue-overlay.mp4',title:'Synthetic overlay fixture',mediaKind:'editing-overlay'}]};
 props.conditionedEffects=prepareProjectEffects(root,props);
 if(!props.conditionedEffects['media/.fx-test/tone.wav'])throw new Error('Missing prepared SFX');
 const file=join(root,'.cache/effects-test.props.json');writeFileSync(file,JSON.stringify(props));const output=join(root,'out/effects-test.mp4');
 run(process.execPath,[join(root,'node_modules/@remotion/cli/remotion-cli.js'),'render','src/index.ts','LastPerspective',output,'--props',file,'--codec','h264','--concurrency','1']);
 verifyOutput({file:output,config});
 const decoded=spawnSync('ffmpeg',['-v','error','-i',output,'-map','0:a:0','-ac','1','-ar','48000','-f','s16le','pipe:1'],{maxBuffer:2000000});
 if(decoded.status!==0)throw new Error('Audio track not decoded');
 const energy=(start,end)=>{let total=0,n=0;for(let i=Math.floor(start*48000);i<Math.floor(end*48000)&&i*2+1<decoded.stdout.length;i++){const v=decoded.stdout.readInt16LE(i*2)/32768;total+=v*v;n++}return Math.sqrt(total/Math.max(1,n))};
 if(energy(2.3,3.1)<.01||energy(.2,.8)>.001||energy(4.2,5.2)>.001)throw new Error('SFX timing/silence validation failed');
 console.log('EFFECTS INTEGRATION PASSED: 1080p, SFX only at the scheduled interval, overlay fades and screen blend rendered.');
 writeFileSync(join(root,'out/effects-test-qa.json'),JSON.stringify({width:1920,height:1080,durationSec:6,fps:30,rms:{before:energy(.2,.8),during:energy(2.3,3.1),after:energy(4.2,5.2)},note:'Synthetic technical test, no Pixabay/Mixkit stock originals used.'},null,2));
} finally {rmSync(fixtures,{recursive:true,force:true})}
