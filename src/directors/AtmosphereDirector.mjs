export const ATMOSPHERE_PRESETS=Object.freeze({
 'portrait-context':{background:true,fog:.1,grain:.018,vignette:.1,contrast:1.02,saturation:.98,temperature:0,bloom:0,chromatic:0,grid:false,topography:false,particles:0,lightVariation:.02},
 'human-danger':{background:false,fog:0,grain:.024,vignette:.19,contrast:1.035,saturation:.96,temperature:-.025,bloom:0,chromatic:.18,grid:false,topography:false,particles:0,lightVariation:.025},
 'archival-matte':{background:false,fog:0,grain:.012,vignette:.12,contrast:1.025,saturation:.97,temperature:0,bloom:0,chromatic:0,grid:false,topography:false,particles:0,lightVariation:.01},
 'scientific-ocean':{background:true,fog:.18,grain:.018,vignette:.12,contrast:1,saturation:1,temperature:0,bloom:0,chromatic:0,grid:true,topography:false,particles:12,lightVariation:.035},
 'scientific-topography':{background:true,fog:.11,grain:.016,vignette:.10,contrast:1,saturation:1,temperature:0,bloom:0,chromatic:0,grid:true,topography:true,particles:6,lightVariation:.025},
 'geographic':{background:false,fog:0,grain:.009,vignette:.07,contrast:1,saturation:1,temperature:0,bloom:0,chromatic:0,grid:false,topography:false,particles:0,lightVariation:.012},
 'cinematic-depth':{background:false,fog:0,grain:.016,vignette:.13,contrast:1.02,saturation:.98,temperature:0,bloom:.12,chromatic:.12,grid:false,topography:false,particles:0,lightVariation:.04},
 'memorial':{background:false,fog:0,grain:.008,vignette:.09,contrast:1.015,saturation:.97,temperature:0,bloom:0,chromatic:0,grid:false,topography:false,particles:0,lightVariation:.008}
});
export const atmosphereEnabled=(config,settings)=>config?.atmosphere?.enabled??settings?.atmosphere?.enabled??false;
export const hashSeed=text=>[...String(text)].reduce((n,c)=>Math.imul(n^c.codePointAt(0),16777619)>>>0,2166136261);
export function cueEnvelope(cue,frame){if(!cue||frame<cue.fromFrame||frame>=cue.toFrame)return 0;const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};return Math.min(smooth((frame-cue.fromFrame+1)/Math.max(1,cue.fadeInFrames??12)),smooth((cue.toFrame-frame)/Math.max(1,cue.fadeOutFrames??12)))*(cue.intensity??.2)/.2;}
export function atmosphereErrors(cue,durationFrames){const e=[];if(!ATMOSPHERE_PRESETS[cue?.preset])e.push('Unknown atmospheric preset');if(![cue?.fromFrame,cue?.toFrame].every(Number.isInteger)||cue.fromFrame<0||cue.toFrame<=cue.fromFrame||cue.toFrame>durationFrames)e.push('Atmosphere interval outside scene');if(!Number.isFinite(cue?.intensity)||cue.intensity<0||cue.intensity>.35)e.push('Atmosphere intensity must be 0..0.35');if(!Number.isInteger(cue?.seed)||cue.seed<0)e.push('Atmosphere needs a deterministic unsigned seed');if(['fadeInFrames','fadeOutFrames'].some(k=>!Number.isInteger(cue?.[k])||cue[k]<1))e.push('Atmosphere requires bounded smooth fades');return e;}
export class AtmosphereDirector{
 select({scene,config,prompt='',narration='',durationFrames,options={}}){
  const kind=scene.kind||scene.visual?.kind,text=narration+' '+(scene.description||''),lowpoly=kind==='low-poly';let preset;
  if(/killed|dead|missing|mortes|vítimas|mortos/i.test(narration))preset='memorial';
  else if(kind==='map')preset='geographic';else if(lowpoly)preset='cinematic-depth';
  else if(kind==='graphic')preset=/plate|seafloor|rupture|placas|tect[oô]nic|fundo oce[aâ]nico/i.test(text)?'scientific-topography':'scientific-ocean';
  else preset=scene.perspective==='human-pov'||/danger|flood|shake|perigo|inunda/i.test(text)?'human-danger':'archival-matte';
  const setting={...options,...(config.atmosphere||{})};const directive=prompt.match(/(?:^|\n)\s*(?:atmosphere|atmosfera)\s*:\s*([a-z-]+)/i);if(directive&&!setting.preset&&directive[1] in ATMOSPHERE_PRESETS)setting.preset=directive[1];if(directive&&setting.preset==='auto'&&directive[1] in ATMOSPHERE_PRESETS)setting.preset=directive[1];if(setting.preset&&setting.preset!=='auto')preset=setting.preset;
  const cue={preset,fromFrame:0,toFrame:durationFrames,intensity:setting.intensity??.2,seed:hashSeed((config.id||config.title||'documentary')+'|'+scene.id+'|'+preset),fadeInFrames:Math.min(15,Math.max(1,Math.floor(durationFrames/4))),fadeOutFrames:Math.min(15,Math.max(1,Math.floor(durationFrames/4))),quality:setting.quality||'balanced',reason:`Automatic ${preset} atmosphere for ${scene.perspective||kind}: restrained stable ocean palette; text and scientific labels stay outside filters.`};
  const errors=atmosphereErrors(cue,durationFrames);if(errors.length)throw new Error(errors.join('; '));return cue;
 }
}
export function atmosphereState(cue,frame,fps){const p=ATMOSPHERE_PRESETS[cue.preset],a=cueEnvelope(cue,frame),time=frame/fps;return {preset:cue.preset,active:a>0,opacity:a,background:p.background,fog:p.fog*a,grain:p.grain*a,vignette:p.vignette*a,contrast:1+(p.contrast-1)*a,saturation:1+(p.saturation-1)*a,temperature:p.temperature*a,bloom:p.bloom*a,chromatic:p.chromatic*a,grid:p.grid,topography:p.topography,particles:p.particles,gradientX:62+5*Math.sin(time*.21),gradientY:44+4*Math.cos(time*.17),evolution:time*8,offsetX:time*1.2,offsetY:time*.7,seed:cue.seed,grainSeed:(cue.seed+Math.floor(frame/3))>>>0,light:1+p.lightVariation*a*Math.sin(time*.25),noiseResolution:cue.quality==='high'?720:480};}
