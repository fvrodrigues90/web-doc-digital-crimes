import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';

const provider = 'OpenAI image generation';
export function imageGenerationPolicy(root,projectId){
 const local=join(root,'projects',projectId,'image-generation.json');
 const file=existsSync(local)?local:join(root,'config','image-generation.json');
 if(!existsSync(file))return {provider,enabled:false};
 const policy=JSON.parse(readFileSync(file,'utf8'));
 if(typeof policy.enabled!=='boolean')throw Error('Invalid image generation configuration');
 return {provider,enabled:policy.provider===provider && policy.enabled};
}

export function assertImageGenerator(asset,policy={provider,enabled:false}){
 if(asset.sourceType!=='generated')return;
 if(asset.type!=='image'||!policy.enabled||policy.provider!==provider||asset.generator!==provider)
  throw Error('This project authorizes generated images through ImageGen when enabled.');
}
