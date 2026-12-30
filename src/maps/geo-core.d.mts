import type {MapPlateCalibration} from '../types';
export const EARTH_RADIUS_KM:number;
export function clamp01(x:number):number;
export function lonLatToWorld(coordinate:number[],radius?:number,altitudeKm?:number):[number,number,number];
export function geographicLerp(from:number[],to:number[],progress:number):[number,number];
export function routeSamples(points:number[][],count?:number):[number,number][];
export function projectToPlate(coordinate:number[],plate:MapPlateCalibration):[number,number];
export function plateTransform(camera:number[],zoom:number,plate:MapPlateCalibration,width:number,height:number):{scale:number;x:number;y:number};
export function applyPlateTransform(point:number[],transform:{scale:number;x:number;y:number}):[number,number];

export function routePositionAt(samples:number[][],progress:number):[number,number];
export function partialRouteSamples(samples:[number,number][],progress:number):[number,number][];
