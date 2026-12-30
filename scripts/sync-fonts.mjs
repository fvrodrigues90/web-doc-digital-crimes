import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('..',import.meta.url)),out=join(root,'public/fonts');mkdirSync(out,{recursive:true});
const choices={'barlow-condensed':[[600,'normal'],[700,'normal']],'newsreader':[[400,'normal'],[400,'italic']],'source-sans-3':[[400,'normal'],[600,'normal']],'ibm-plex-mono':[[500,'normal']]};const faces=[],licenses=[];
for(const [id,variants] of Object.entries(choices)){
 const base=join(root,'node_modules/@fontsource',id),metadata=JSON.parse(readFileSync(join(base,'metadata.json'))),pkg=JSON.parse(readFileSync(join(base,'package.json')));
 if(metadata.license.type!=='OFL-1.1')throw new Error('Review font license '+id);
 copyFileSync(join(base,'LICENSE'),join(out,id+'-OFL.txt'));licenses.push({id,family:metadata.family,package:pkg.name,version:pkg.version,license:metadata.license,source:metadata.source,googleFontsUrl:'https://fonts.google.com/specimen/'+metadata.family.replaceAll(' ','+')});
 for(const [weight,style] of variants){const filename=`${id}-latin-${weight}-${style}.woff2`;copyFileSync(join(base,'files',filename),join(out,filename));faces.push({family:metadata.family,weight,style,path:'fonts/'+filename,sha256:createHash('sha256').update(readFileSync(join(out,filename))).digest('hex')});}
}
writeFileSync(join(out,'manifest.json'),JSON.stringify({faces,licenses},null,2)+'\n');console.log('Copied '+faces.length+' local OFL font faces from Fontsource');
