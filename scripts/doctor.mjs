import {spawnSync} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
let failed = false;
for (const [name, args] of [['node',['--version']],['npm',['--version']],['ffmpeg',['-version']],['ffprobe',['-version']],['curl',['--version']]]) {
 const result = spawnSync(name,args,{encoding:'utf8',shell:process.platform==='win32'});
 const ok = result.status===0 && (name!=='node' || Number(process.versions.node.split('.')[0])>=22);
 console.log(`${ok?'OK':'FAIL'} ${name}: ${(result.stdout || result.error?.message || result.stderr || '').split('\n')[0]}`);
 failed ||= !ok;
}
const installed = existsSync(new URL('../node_modules/@remotion/cli/package.json',import.meta.url));
console.log(`${installed?'OK':'FAIL'} Remotion dependencies`);
failed ||= !installed;
try{const manifest=JSON.parse(readFileSync(new URL('../public/fonts/manifest.json',import.meta.url)));for(const f of manifest.faces)if(createHash('sha256').update(readFileSync(new URL('../public/'+f.path,import.meta.url))).digest('hex')!==f.sha256)throw new Error(f.path);console.log('OK local Fontsource fonts: '+manifest.faces.length+' verified faces');}catch(e){failed=true;console.log('FAIL fonts: run npm run sync:fonts; '+e.message);}
console.log('Browser: CHROME_BIN, system Chromium on Linux, or Remotion browser download.');
console.log('Run npm run smoke to verify actual WebGL and MP4 encoding.');
process.exitCode = failed ? 1 : 0;
