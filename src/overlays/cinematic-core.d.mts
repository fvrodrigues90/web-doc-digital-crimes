export const cinematicEffectTypes:string[];
export function cinematicState(cues:unknown[],frame:number):Record<string,number>;
export function effectEnvelope(cue:unknown,frame:number):number;
export function cinematicCueErrors(cue:unknown):string[];
