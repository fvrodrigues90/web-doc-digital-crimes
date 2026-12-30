import {readFileSync,existsSync,realpathSync} from 'node:fs';
import {resolve,join,sep} from 'node:path';
export function videoFallbackErrors(root,id,search,{minimumSearches=2}={}){
 const errors=[];
 if(!search||!Array.isArray(search.searchFiles)||search.searchFiles.length<minimumSearches||!search.reason?.trim()||search.reason.trim().length<30)return [`image fallback requires at least ${minimumSearches} reviewed video searches and a contextual reason`];
 const base=resolve(root,'projects',id);
 const unique=[...new Set(search.searchFiles)];if(unique.length<minimumSearches)errors.push('video search evidence must contain distinct files');
 for(const path of unique){
  try{
   if(typeof path!=='string'||path.includes('\\'))throw new Error('invalid video search evidence path');
   const file=resolve(base,path);
   if(!file.startsWith(base+sep)||!existsSync(file)||!realpathSync(file).startsWith(realpathSync(base)+sep))throw new Error('video search evidence missing or outside project');
   const log=JSON.parse(readFileSync(file,'utf8'));
   if(log.type!=='video'||!log.query?.trim()||!log.provider?.trim()||!Number.isFinite(Date.parse(log.checkedAt))||!Array.isArray(log.results))throw new Error('evidence must be an actual dated video search');
   const review=log.review;
   if(review?.outcome!=='no-eligible-footage'||!review.reviewedBy?.trim()||!Number.isFinite(Date.parse(review.reviewedAt))||!review.notes||review.notes.trim().length<30)throw new Error('video candidates must be reviewed for context and commercial rights; eligible footage takes priority');
   if(log.results.length){
    if(!Array.isArray(review.decisions)||review.decisions.length!==log.results.length||review.decisions.some((d,i)=>d.index!==i||d.decision!=='reject'||!d.reason||d.reason.length<15))throw new Error('record one contextual/rights rejection per candidate before selecting an image');
   }
  }catch(e){errors.push(`${path}: ${e.message}`)}
 }
 return errors;
}
export function assertImageFallback(root,id,search,settings){
 if(!settings.mediaSelection?.footageFirst)return;
 const config=JSON.parse(readFileSync(join(root,'projects',id,'video.json'),'utf8'));if(config.productionProfile==='technical-test')return;
 const errors=videoFallbackErrors(root,id,search,{minimumSearches:settings.mediaSelection.minimumVideoSearches});
 if(errors.length)throw new Error(errors.join('; '));
}
