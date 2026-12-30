import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const catalogUrl = new URL('../config/sound-effects-library.json',import.meta.url);
const normalized = text => String(text).normalize('NFD').replace(/\p{M}/gu,'')
  .toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();

export function libraryMatches(catalog,query,{mapCamera=false}={}) {
  const phrase=normalized(query);
  if (!phrase) throw new Error('Descreva o som pedido pelo roteiro.');
  const matches=catalog.files.flatMap(item=>{
    const terms=[...item.tags,item.fileName.replace(/\.[^.]+$/,'')].map(normalized);
    const score=Math.max(0,...terms.map(term=>(' '+phrase+' ').includes(' '+term+' ')?term.length:0));
    return score ? [{item,score}] : [];
  });
  const ordered=matches.sort((a,b)=>b.score-a.score).map(({item})=>item);
  const permitted=item=>!item.exclude||(mapCamera&&item.exclude==='camera-movement');
  return {candidates:ordered.filter(permitted), excluded:ordered.filter(item=>!permitted(item))};
}

export function isDriveLibraryEffect(asset) {
  // Adopted assets link to the exact file; keep link parameters out of comparisons.
  return /^https:\/\/drive\.google\.com\/file\/d\/[\w-]+(?:\/|\?|$)/.test(asset.sourcePage||'')
    && asset.provider==='google-drive'
    && ['sound-effect','ambience'].includes(asset.mediaKind);
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const catalog=JSON.parse(readFileSync(catalogUrl,'utf8'));
  const args=process.argv.slice(2);
  const query=args.filter(arg=>arg!=='--map-camera').join(' ');
  const {candidates,excluded}=libraryMatches(catalog,query,{mapCamera:args.includes('--map-camera')});
  console.log(JSON.stringify({
    folder:catalog.folder, checkedOn:catalog.snapshotDate, query, candidates, excluded,
    next:candidates.length?'Escutar os candidatos e verificar a origem do áudio escolhido.'
      :excluded.length?'Manter o movimento de câmera sem efeito sonoro dedicado.'
        :'Consultar a pasta no Drive e revisar títulos semelhantes antes de criar um efeito.'
  },null,2));
}
