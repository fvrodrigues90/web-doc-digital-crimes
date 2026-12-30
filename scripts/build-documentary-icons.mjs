import {access, mkdir, readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';

const root = new URL('../public/vendor/documentary-icons/', import.meta.url);
const file = (name) => fileURLToPath(new URL(name, root));
const cache = new URL('../.cache/documentary-icons/', import.meta.url);
const catalog = JSON.parse(await readFile(file('catalog.json'), 'utf8'));
const mode = process.argv[2] || 'build';
const sourceInfo = {
  lucide: ['ISC', 'Lucide Contributors', 'https://lucide.dev/license'],
  tabler: ['MIT', 'Paweł Kuna and Tabler Icons contributors', 'https://github.com/tabler/tabler-icons/blob/main/LICENSE'],
  'game-icons': ['CC-BY-3.0', 'Game-icons.net contributors, see individual asset', 'https://game-icons.net/about.html'],
  milsymbol: ['MIT', 'Måns Beckman / Spatial Illusions', 'https://github.com/spatialillusions/milsymbol/blob/master/LICENSE'],
  custom: ['Project original', 'Last Perspective', 'docs/DOCUMENTARY-ICONS.md'],
};

const game = {
  'battle-tank': ['https://game-icons.net/1x1/lorc/battle-tank.html', 'Lorc'],
  submarine: ['https://game-icons.net/1x1/delapouite/submarine.html', 'Delapouite'],
  battleship: ['https://game-icons.net/1x1/cathelineau/battleship.html', 'Cathelineau'],
};
const sources = new URL('svg/', root);
const maskDir = new URL('mask/', root);
for (const dir of [sources, maskDir, cache]) await mkdir(dir, {recursive:true});

async function loadRemote(url) {
  const response = await fetch(url, {signal: AbortSignal.timeout(18000)});
  if (!response.ok) throw Error(`${response.status} ${url}`);
  return response.text();
}

function vetSvg(svg) {
  if (!/<svg[\s>]/i.test(svg) || /<!DOCTYPE|<script|<foreignObject|\bon\w+\s*=|\bhref\s*=|url\(/i.test(svg))
    throw Error('Expected a self-contained SVG');
}

async function acquire(icon, getMilsymbol) {
  const path = file(`svg/${icon.id}.svg`);
  if (icon.source === 'custom') return access(path);
  // Rebuilds use the exact imported assets. Updating a locked asset is explicit.
  if (!process.argv.includes('--refresh')) {
    try { await access(path); return; } catch(error) { if (error.code!=='ENOENT') throw error; }
  }
  let svg;
  if (icon.source === 'milsymbol') {
    const ms=await getMilsymbol();
    const symbol = new ms.Symbol(icon.upstream, {size:128, monochrome:true, monoColor:'#ffffff', outlineWidth:0});
    if (!symbol.isValid()) throw Error(`Invalid SIDC for ${icon.id}`);
    svg = symbol.asSVG();
  } else {
    const uri = `https://api.iconify.design/${icon.source}/${icon.upstream}.svg`;
    svg = await loadRemote(uri);
  }
  vetSvg(svg);
  await writeFile(path, svg);
}

// Accept an already downloaded official pinned npm module for offline reproduction.
async function loadMilsymbol() {
  const {createRequire} = await import('node:module');
  const vendor = new URL('milsymbol-3.0.3.cjs', cache);
  try { await access(vendor); }
  catch (err) {
    if (err.code!=='ENOENT') throw err;
    const js = await loadRemote('https://cdn.jsdelivr.net/npm/milsymbol@3.0.3/dist/milsymbol.js');
    await writeFile(vendor, js);
  }
  return createRequire(import.meta.url)(fileURLToPath(vendor));
}

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
if (mode === 'fetch' || mode === 'refresh-units') {
  let modulePromise;
  const entries = mode === 'fetch' ? catalog.icons : catalog.icons.filter(icon => icon.source==='milsymbol');
  if (mode==='refresh-units') process.argv.push('--refresh');
  const results = await Promise.allSettled(entries.map(icon => acquire(icon, () => (modulePromise ??= loadMilsymbol()))));
  const failed=results.flatMap((r,i)=>r.status==='rejected'?[entries[i].id+': '+r.reason.message]:[]);
  if (failed.length) throw Error(failed.join('\n'));
}
if (!['fetch','build','refresh-units','png'].includes(mode))
  throw Error('Use fetch, build, refresh-units, or png.');

async function rasterize(icon, raw, dimensions, color='#ffffff') {
  vetSvg(raw);
  // Keep the original SVG unchanged. Normalize the foreground for color-independent alpha.
  const normalized = raw.replace(/currentColor/g, '#ffffff');
  const view = normalized.match(/viewBox=["']([^"']+)/i)?.[1].trim().split(/[ ,]+/).map(Number);
  const reference = view?.length===4 ? Math.max(view[2],view[3]) : 128;
  const density = Math.max(144, Math.min(12000, Math.ceil(dimensions*72/reference*1.2)));
  const source = await sharp(Buffer.from(normalized), {density}).resize(dimensions,dimensions,{fit:'inside'}).ensureAlpha().png().toBuffer();
  const {data,info} = await sharp(source).raw().toBuffer({resolveWithObject:true});
  let left=info.width, right=-1, top=info.height, bottom=-1;
  for(let y=0;y<info.height;y++) for(let x=0;x<info.width;x++){
    const a=data[(y*info.width+x)*4+3];
    if(a<12) continue;
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  if(right<left) throw Error('Empty SVG: '+icon.id);
  const cropped = await sharp(source).extract({left,top,width:right-left+1,height:bottom-top+1}).png().toBuffer();
  const size = Math.floor(dimensions*(1-2*icon.padding));
  const raster = await sharp(cropped).resize(size,size,{fit:'contain',background:'#00000000'}).png().toBuffer();
  const alpha = await sharp(raster).extractChannel('alpha').raw().toBuffer();
  const colored = await sharp({create:{width:size,height:size,channels:3,background:color}})
    .joinChannel(alpha,{raw:{width:size,height:size,channels:1}}).png().toBuffer();
  return sharp({create:{width:dimensions,height:dimensions,channels:4,background:'#00000000'}})
    .composite([{input:colored}]).png().toBuffer();
}

if (mode === 'png') {
  const [, , , id, filename, size='1024', color='#eee8d9'] = process.argv;
  const icon = catalog.icons.find(entry => entry.id === id);
  const dimension = Number(size);
  if (!icon || !filename || !Number.isInteger(dimension) || dimension<24 || dimension>2048 || !/^#[0-9a-f]{6}$/i.test(color))
    throw Error('Usage: png <id> <output> [24–2048] [#RRGGBB]');
  const raw = await readFile(file(`svg/${icon.id}.svg`), 'utf8');
  await writeFile(filename,await rasterize(icon,raw,dimension,color));
  console.log(`${filename} · ${dimension} × ${dimension} RGBA`);
  process.exit(0);
}

const published = [];
for (const icon of catalog.icons) {
  const raw = await readFile(file(`svg/${icon.id}.svg`), 'utf8');
  const normal = await rasterize(icon,raw,512);
  await writeFile(file(`mask/${icon.id}.png`), normal);
  const [license,defaultAuthor,licenseUrl] = sourceInfo[icon.source];
  const lookup = icon.source==='game-icons' ? game[icon.upstream] : null;
  const url=lookup?.[0] ?? (
    icon.source==='lucide'? `https://lucide.dev/icons/${icon.upstream}` :
    icon.source==='tabler'? `https://tabler.io/icons/icon/${icon.upstream}` :
    icon.source==='milsymbol'?'https://github.com/spatialillusions/milsymbol/tree/v3.0.3':licenseUrl);
  published.push({...icon, authoredBy:lookup?.[1]??defaultAuthor, license,url,licenseUrl, svgSha256:hash(raw), pngSha256:hash(normal)});
}
await writeFile(file('assets.json'),JSON.stringify({version:catalog.version,icons:published},null,2)+'\n');
console.log(`${published.length} SVG assets and 512 × 512 alpha rasters ready`);

