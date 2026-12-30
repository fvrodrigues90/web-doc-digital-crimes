import {colorCorrection} from '@remotion/effects/color-correction';
import {chromaticAberration} from '@remotion/effects/chromatic-aberration';
import {glow} from '@remotion/effects/glow';
import {atmosphereState} from '../directors/AtmosphereDirector.mjs';
import type {AtmosphereCue} from '../types';
export function mediaAtmosphereEffects(cue:AtmosphereCue|undefined,frame:number,fps:number){
 if(!cue)return [];const s=atmosphereState(cue,frame,fps);if(!s.active)return [];
 const effects=[];
 if(Math.abs(s.contrast-1)>.001||Math.abs(s.saturation-1)>.001)effects.push(colorCorrection({contrast:s.contrast,saturation:s.saturation,temperature:s.temperature}));
 if(s.chromatic>.025)effects.push(chromaticAberration({amount:s.chromatic,angle:0}));
 if(s.bloom>.03)effects.push(glow({intensity:s.bloom,radius:4,threshold:.85}));
 return effects;
}
