import type {SoundCue,SoundSettings} from '../types';
export function automationGain(points:{frame:number;gain:number}[]|undefined,frame:number):number;
export function speechDuck(frame:number,intervals:[number,number][],amount:number,attack:number,release:number):number;
export function soundGain(cue:SoundCue,frame:number,intervals:[number,number][],settings:SoundSettings):number;
export function loopSegments(cue:SoundCue,sourceFrames:number,crossfadeFrames:number):{fromFrame:number;toFrame:number;trimFrames:number;fadeInFrames:number;fadeOutFrames:number}[];
