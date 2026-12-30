import type {ModelCameraKey, Vector3} from '../types';

export const interpolatePoint = (a: Vector3, b: Vector3, t: number): Vector3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export const keyframeCamera = (keys: ModelCameraKey[], frame: number) => {
  const next = keys.findIndex(key => key.frame > frame);
  if (next === 0) return keys[0];
  if (next === -1) return keys[keys.length - 1];
  const a = keys[next - 1], b = keys[next];
  const t = (frame - a.frame) / (b.frame - a.frame);
  const ease = t ** 3 * (10 - 15 * t + 6 * t * t);
  return {position: interpolatePoint(a.position, b.position, ease), target: interpolatePoint(a.target, b.target, ease)};
};
