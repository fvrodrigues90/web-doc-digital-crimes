import {Easing} from 'remotion';
import {cameraPresets} from '../../camera-presets.js';
export type CurveName=keyof typeof cameraPresets;
export const curve=(name:CurveName='cinematic')=>Easing.bezier(...cameraPresets[name]);
