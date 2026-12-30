export function windowProgress(frame:number,fps:number,durationSec:number,window?:[number,number]){
 const start=(window?.[0]??0)*fps,end=(window?.[1]??durationSec)*fps;
 return Math.max(0,Math.min(1,(frame-start)/Math.max(1,end-start-1)));
}
