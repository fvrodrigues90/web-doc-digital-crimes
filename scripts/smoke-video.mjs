import {mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {loadProject} from './config-core.mjs';
import {verifyOutput} from './verify-output.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const run=(command,args)=>{const r=spawnSync(command,args,{cwd:root,stdio:'inherit'});if(r.status!==0)throw new Error(`${command} failed: ${r.status}, ${r.error?.message||''}`)};
const fixtures=join(root,'public/media/.tests');mkdirSync(fixtures,{recursive:true});mkdirSync(join(root,'.cache'),{recursive:true});mkdirSync(join(root,'out'),{recursive:true});
try {
 // Generated test pattern with audio: no third-party media or licenses involved.
 run('ffmpeg',['-v','error','-y','-f','lavfi','-i','testsrc2=size=1920x1080:rate=30:duration=3','-f','lavfi','-i','sine=frequency=440:duration=3','-shortest','-c:v','libx264','-preset','ultrafast','-pix_fmt','yuv420p','-c:a','aac',join(fixtures,'fixture.mp4')]);
 const {config,storyboard}=loadProject(root,'flood-30');
 const testConfig={...config,id:'smoke-video',durationSec:3,textOverlay:false};
 const props={config:testConfig,storyboard:{scenes:[{...storyboard.scenes[0],id:'archive-test',kind:'archive',assetId:'fixture',startSec:0,durationSec:3}]},assets:[{id:'fixture',path:'media/.tests/fixture.mp4',type:'video',mediaKind:'simulation',title:'Generated test pattern'}]};
 const file=join(root,'.cache/smoke-video.props.json');writeFileSync(file,JSON.stringify(props));
 const output=join(root,'out/smoke-video.mp4');
 run(process.execPath,[join(root,'node_modules/@remotion/cli/remotion-cli.js'),'render','src/index.ts','LastPerspective',output,'--props',file,'--codec','h264','--concurrency','1']);
 verifyOutput({file:output,config:testConfig});
 const audio=spawnSync('ffprobe',['-v','error','-select_streams','a','-show_entries','stream=codec_type','-of','csv=p=0',output],{encoding:'utf8'});
 if(audio.status!==0||audio.stdout.trim())throw new Error('Video archive unexpectedly preserved source audio');
 console.log('VIDEO INTEGRATION PASSED: 1920x1080, 90 frames, no audio');
} finally {rmSync(fixtures,{recursive:true,force:true})}
