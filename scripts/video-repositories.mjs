import {providerKey,coverrQuota} from './provider-access.mjs';
import {request} from './http.mjs';

export const repositories = ['commons', 'nasa', 'coverr'];
const apiKeys = {coverr:'COVERR_API_KEY'};
const readJson = (url, options) => JSON.parse(request(url, options));
const secure = url => typeof url === 'string' ? url.replace(/^http:/, 'https:') : undefined;
function coverrJson(url,key,json) {
  if(json===readJson)coverrQuota(key);
  try {return json(url,{header:'x-api-key: '+key});}
  catch(error) {
    if(json===readJson && /returned error: 429/.test(error.message))coverrQuota(key,{retryAfterMs:3600000});
    throw error;
  }
}
const queryUrl = (url, fields) => url + '?' + new URLSearchParams(fields);

export function searchCommonsImages(query, {animated=false, page=1, json=readJson}={}) {
  if (typeof query !== 'string' || !query.trim() || typeof animated !== 'boolean' ||
      !Number.isInteger(page) || page < 1) throw new Error('Invalid image search');
  const data = json(queryUrl('https://commons.wikimedia.org/w/api.php', {
    action:'query', format:'json', generator:'search', gsrnamespace:'6',
    gsrsearch:query + (animated ? ' filemime:gif' : ' filetype:bitmap -filemime:gif'),
    gsrlimit:'20', gsroffset:String((page-1)*20), prop:'imageinfo', iiprop:'url|extmetadata|size|mime'
  }));
  if (data.error) throw new Error(data.error.info);
  return Object.values(data.query?.pages || {}).flatMap(entry => {
    const file = entry.imageinfo?.[0];
    if (!file?.url || !file.mime?.startsWith('image/') || (file.mime==='image/gif')!==animated) return [];
    const metadata = file.extmetadata || {};
    return [{id:String(entry.pageid),title:entry.title,page:file.descriptionurl,downloadUrl:secure(file.url),
      width:file.width,height:file.height,mimeType:file.mime,license:metadata.LicenseShortName?.value,
      licensePage:metadata.LicenseUrl?.value,creator:metadata.Artist?.value,provider:'commons',reviewed:false}];
  });
}

export function searchVideos(provider, query, {orientation='landscape', minHeight=0, page=1,
    json=readJson, env=process.env}={}) {
  if (!repositories.includes(provider) || !query?.trim()) throw new Error('Unknown provider or empty query');
  if (!['landscape','portrait','any'].includes(orientation) || !Number.isInteger(minHeight) || minHeight<0 ||
      !Number.isInteger(page) || page<1) throw new Error('Invalid orientation, minimum height or page number');
  const matches = (w,h) => (!h || h>=minHeight) && (!w || !h || orientation==='any' ||
    (orientation==='landscape' ? w>=h : h>=w));
  let key;
  if (apiKeys[provider]) {
    key=providerKey(apiKeys[provider],env);
    if (!key) throw new Error(provider+' requires '+apiKeys[provider]+' for authenticated search');
  }
  let rows;
  if (provider==='coverr') {
    const data=coverrJson(queryUrl('https://api.coverr.co/videos',{query,page:String(page-1),page_size:'20'}),key,json);
    if (!Array.isArray(data.hits)) throw new Error('Unexpected Coverr search response');
    rows=data.hits.filter(v=>matches(v.max_width,v.max_height)).map(v=>({
      id:String(v.id),title:v.title,page:v.slug?'https://coverr.co/videos/'+encodeURIComponent(v.slug):'https://api.coverr.co/videos/'+encodeURIComponent(v.id),
      width:v.max_width,height:v.max_height,duration:v.duration,licensePage:'https://coverr.co/license',
      assetRef:String(v.id),productionTermsReviewRequired:true
    }));
  } else if (provider==='commons') {
    const data=json(queryUrl('https://commons.wikimedia.org/w/api.php',{action:'query',format:'json',generator:'search',
      gsrsearch:query+' filetype:video',gsrnamespace:'6',gsrlimit:'20',gsroffset:String((page-1)*20),
      prop:'imageinfo',iiprop:'url|extmetadata|size|mime',origin:'*'}));
    if (data.error) throw new Error(data.error.info);
    rows=Object.values(data.query?.pages||{}).flatMap(p=>{
      const f=p.imageinfo?.[0]; if (!f?.url || !matches(f.width,f.height)) return [];
      const m=f.extmetadata||{};
      return [{id:String(p.pageid),title:p.title,page:f.descriptionurl,downloadUrl:secure(f.url),
        width:f.width,height:f.height,creator:m.Artist?.value,license:m.LicenseShortName?.value,
        licensePage:m.LicenseUrl?.value,metadata:m}];
    });
  } else {
    const data=json(queryUrl('https://images-api.nasa.gov/search',{q:query,media_type:'video',page:String(page),page_size:'20'}));
    if (!Array.isArray(data.collection?.items)) throw new Error('Unexpected NASA search response');
    rows=data.collection.items.flatMap(i=>{
      const m=i.data?.[0]; if (!m?.nasa_id) return [];
      return [{id:m.nasa_id,title:m.title,page:'https://images.nasa.gov/details/'+encodeURIComponent(m.nasa_id),
        assetRef:m.nasa_id,metadata:m,preview:secure(i.links?.[0]?.href),dimensionsPending:true,
        licensePage:'https://www.nasa.gov/nasa-brand-center/images-and-media/'}];
    });
  }
  return rows.map(r=>({...r,provider,reviewed:false}));
}

// Resolve signed delivery URLs only while downloading an already reviewed asset.
// Never store a Coverr token in candidate logs, media.json or exported credits.
export function videoDownloadUrl(asset,{json=readJson,env=process.env}={}) {
  if (!asset.assetRef) return asset.downloadUrl;
  const id=encodeURIComponent(asset.assetRef);
  if (asset.provider==='coverr') {
    const key=providerKey('COVERR_API_KEY',env);
    if (!key) throw new Error('Coverr requires COVERR_API_KEY');
    const data=coverrJson('https://api.coverr.co/videos/'+id,key,json);
    if (!data.urls?.mp4_download) throw new Error('Coverr supplied no downloadable original');
    return data.urls.mp4_download;
  }
  if (asset.provider==='nasa') {
    const data=json('https://images-api.nasa.gov/asset/'+id);
    const urls=(data.collection?.items||[]).map(i=>secure(i.href)).filter(u=>u && /\.(mp4|mov|webm)(?:\?|$)/i.test(u));
    const choose=u=> /~orig\./i.test(u)?0:/~large\./i.test(u)?1:/~medium\./i.test(u)?3:/~(preview|small|mobile)\./i.test(u)?5:2;
    if (!urls.length) throw new Error('NASA asset has no downloadable video representation');
    return urls.sort((a,b)=>choose(a)-choose(b))[0];
  }
  return asset.downloadUrl;
}
