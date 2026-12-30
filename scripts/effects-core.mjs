import {readFileSync} from 'node:fs';
import {resolve,sep} from 'node:path';
export const blendModes=['normal','screen','multiply','overlay','lighten','soft-light'];
export function effectProviderErrors(a) {
 const errors=[];
 const url=(value)=>{try{return new URL(value)}catch{return null}};
 const page=url(a.sourcePage),license=url(a.licenseEvidenceUrl),download=url(a.downloadUrl);
 if(a.provider==='pixabay') {
  if(a.type!=='audio'||a.mediaKind!=='sound-effect'||a.license!=='Pixabay-Content-License')errors.push('Pixabay integration accepts licensed sound effects only');
  if(page?.hostname!=='pixabay.com'||!page.pathname.startsWith('/sound-effects/')||license?.hostname!=='pixabay.com')errors.push('Pixabay primary source and license required');
  if(download&&!['pixabay.com','cdn.pixabay.com'].includes(download.hostname))errors.push('Use an official Pixabay download');
  if(!['not-registered','registered','unknown'].includes(a.contentIdStatus))errors.push('Record the Pixabay Content ID status');
  if(a.contentIdStatus==='registered'&&!a.certificatePath)errors.push('Save the download/license certificate for a Content ID registered sound');
 } else if(a.provider==='mixkit') {
  if(a.type!=='overlay'||a.mediaKind!=='editing-overlay'||a.license!=='Mixkit-Video-Free-License')errors.push('Mixkit commercial overlay requires the Video Free License; Restricted is blocked');
  if(page?.hostname!=='mixkit.co'||!page.pathname.startsWith('/free-stock-video/')||license?.hostname!=='mixkit.co')errors.push('Mixkit primary item and license required');
  if(download&&!['mixkit.co','assets.mixkit.co'].includes(download.hostname))errors.push('Use an official Mixkit download');
  if(a.itemLicenseEvidence!=='Mixkit Stock Video Free License'&&a.itemLicenseEvidence!=='Mixkit Free License')errors.push('Record explicit Free License evidence from this item, not only the catalog');
 } else errors.push('Unknown effects provider');
 if(a.redistribution!=='incorporated-only')errors.push('Effects originals may only be delivered incorporated into an edited work');
 return errors;
}
export function verifyEffectItemEvidence(root,a) {
 if(!['pixabay','mixkit'].includes(a.provider))return;
 if(!a.itemEvidencePath)throw new Error('Save the primary item page evidence separately from the general license');
 const base=resolve(root,'public'),file=resolve(base,a.itemEvidencePath);
 if(!file.startsWith(base+sep))throw new Error('Item evidence path outside public');
 const text=readFileSync(file,'utf8');
 if(!text.includes(a.sourcePage))throw new Error('Item evidence must identify the exact primary source page');
 if(a.provider==='mixkit') {
  const result=classifyMixkitPage(text);
  if(result.status!=='free-license-candidate')throw new Error('Mixkit item evidence is Restricted or lacks the Free License');
 } else if(!/Pixabay Content License/i.test(text))throw new Error('Pixabay item license evidence missing');
}
export function classifyMixkitPage(html) {
 // Ignore JSON-LD marketing metadata: its generic license link can disagree with the actual download offer.
 const text=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|amp|quot|#39);/g,' ').replace(/\s+/g,' ').trim();
 if(/personal use only|mixkit restricted license|video restricted license/i.test(text))return {status:'restricted',commercialUse:false,reason:'The item download offer is personal-use/Restricted.'};
 if(/mixkit (?:stock video )?free license/i.test(text))return {status:'free-license-candidate',commercialUse:null,reason:'Free License label found; verify the exact item version and terms before adoption.'};
 return {status:'unverified',commercialUse:null,reason:'No explicit eligible item license found.'};
}
const aligned=(t,fps)=>Number.isFinite(t)&&Math.abs(t*fps-Math.round(t*fps))<1e-7;
export function validateEffectCues({config,storyboard,assets,settings}) {
 const errors=[];
 for(const [key,type] of [['soundEffects','audio'],['overlays','overlay']]) {
  const cues=storyboard[key]||[];
  if(!Array.isArray(cues)){errors.push(`${key} must be an array`);continue;}
  if(cues.length&&!settings?.[key]?.enabled)errors.push(`${key} cues require enabled initial production settings`);
  for(const cue of cues) {
   if(!cue||typeof cue!=='object'){errors.push(`${key}: invalid cue`);continue;}
   const label=`${key}/${cue.assetId}`,asset=assets.find(a=>a.id===cue.assetId);
   if(!asset||asset.type!==type)errors.push(`${label}: unknown or wrong asset type`);
   if(!aligned(cue.startSec,config.fps)||!aligned(cue.durationSec,config.fps)||cue.startSec<0||cue.durationSec<=0||cue.startSec+cue.durationSec>config.durationSec)errors.push(`${label}: cue must fit the video and align to frames`);
   const trim=cue.trimStartSec??0;
   if(!aligned(trim,config.fps)||trim<0||!asset?.probe?.durationSec||trim+cue.durationSec>asset.probe.durationSec+1/config.fps)errors.push(`${label}: source trim exceeds duration or is not frame aligned`);
   const fadeIn=cue.fadeInSec??settings?.[key]?.fadeInSec??0,fadeOut=cue.fadeOutSec??settings?.[key]?.fadeOutSec??0;
   if(!Number.isFinite(fadeIn)||!Number.isFinite(fadeOut)||fadeIn<0||fadeOut<0||fadeIn+fadeOut>cue.durationSec)errors.push(`${label}: invalid fade duration`);
   if(cue.purpose!==undefined&&!['transition','marker','graphic','movement','ambience','map-camera','foley'].includes(cue.purpose))errors.push(`${label}: invalid effect purpose`);
   if(cue.syncTo){
    const sync=cue.syncTo,scene=storyboard.scenes?.find(s=>s.id===sync.sceneId),point=scene?.map?.points?.[sync.markerIndex];
    if(key!=='soundEffects'||!Number.isInteger(sync.markerIndex)||sync.markerIndex<0||!point)errors.push(`${label}: marker synchronization target missing`);
    else if(Math.round(cue.startSec*config.fps)!==Math.round(scene.startSec*config.fps)+Math.round((point.revealSec??sync.markerIndex*.3)*config.fps))errors.push(`${label}: sound is not synchronized with marker reveal`);
   }
   if(key==='soundEffects') {
    const v=cue.volume??1;
    if(!Number.isFinite(v)||v<0||v>1)errors.push(`${label}: volume must be 0..1`);
   }else {
    const opacity=cue.opacity??settings?.overlays?.opacity;
    if(!Number.isFinite(opacity)||opacity<0||opacity>1||!blendModes.includes(cue.blendMode??settings?.overlays?.blendMode))errors.push(`${label}: invalid opacity/blend mode`);
   }
  }
  if(key==='soundEffects'&&settings?.soundEffects?.enabled) {
   // Conservative bound: simultaneous cue gains must fit master gain; narration/music require separate mix review.
   const times=[...new Set(cues.flatMap(c=>c?[c.startSec,c.startSec+c.durationSec]:[]))];
   for(const t of times) {
    const gain=cues.filter(c=>c&&t>=c.startSec&&t<c.startSec+c.durationSec).reduce((s,c)=>s+(c.volume??1),0)*settings.soundEffects.masterVolume;
    if(gain>1.000001){errors.push('soundEffects: overlapping gains exceed 1; reduce cue/master volume');break;}
   }
  }
 }
 return errors;
}
export function effectDiscovery(provider,query) {
 if(typeof query!=='string'||!query.trim())throw new Error('query required');
 if(provider==='mixkit')return {provider,query,catalogUrl:'https://mixkit.co/free-stock-video/overlay/',webQuery:`site:mixkit.co/free-stock-video/ ${query} overlay`,licenseUrl:'https://mixkit.co/license/',mode:'catalog-links-and-authorized-file-import',reviewed:false};
 throw new Error('Choose mixkit');
}
