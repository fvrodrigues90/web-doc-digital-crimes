import React from 'react';
import * as THREE from 'three';
import type {ModelDetailMarker, Scene, Vector3} from '../types';

type Props = {
  markers: ModelDetailMarker[];
  instances: NonNullable<Scene['modelInstances']>;
  position: Vector3;
  target: Vector3;
  fov: number;
  width: number;
  height: number;
  frame: number;
};

export const ModelDetailMarkers: React.FC<Props> = ({markers, instances, position, target, fov, width, height, frame}) => {
  const camera = new THREE.PerspectiveCamera(fov, width / height, .05, 500);
  camera.position.set(...position);
  camera.lookAt(...target);
  camera.updateMatrixWorld();
  const unit = height / 1080;
  const radius = 21 * unit;

  return <svg width={width} height={height} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
    {markers.filter(marker => frame >= marker.fromFrame && frame < marker.toFrame).map(marker => {
      const point = new THREE.Vector3(...marker.point);
      const instance = instances.find(model => model.id === marker.modelId);
      if (instance) {
        point.multiplyScalar(instance.scale ?? 1);
        point.applyEuler(new THREE.Euler(...(instance.rotation ?? [0, 0, 0])));
        point.add(new THREE.Vector3(...instance.position));
      }
      const p = point.project(camera);
      if (Math.abs(p.x) >= 1 || Math.abs(p.y) >= 1 || Math.abs(p.z) >= 1) return null;
      const x = (1 + p.x) * width / 2, y = (1 - p.y) * height / 2;
      const lx = x + marker.offset[0] * unit, ly = y + marker.offset[1] * unit;
      const progress = Math.min(1, (frame - marker.fromFrame + 1) / 14);
      const anchor = marker.offset[0] >= 0 ? 'start' : 'end';
      const lineLength = Math.max(1, Math.hypot(lx - x, ly - y));
      const startX = x + (lx - x) * Math.min(1, radius / lineLength);
      const startY = y + (ly - y) * Math.min(1, radius / lineLength);
      return <g key={marker.id} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <g transform={`rotate(-90 ${x} ${y})`} strokeDasharray={`${progress} 1`}>
          <circle cx={x} cy={y} r={radius} pathLength={1} stroke="#111d25" strokeWidth={8 * unit}/>
          <circle cx={x} cy={y} r={radius} pathLength={1} stroke="#e5b470" strokeWidth={3 * unit}/>
        </g>
        <path d={`M ${startX} ${startY} L ${lx} ${ly}`} pathLength={1} strokeDasharray={`${progress} 1`} stroke="#111d25" strokeWidth={7 * unit}/>
        <path d={`M ${startX} ${startY} L ${lx} ${ly}`} pathLength={1} strokeDasharray={`${progress} 1`} stroke="#e5b470" strokeWidth={3 * unit}/>
        <text x={lx} y={ly - 8 * unit} textAnchor={anchor} opacity={progress} fill="#f4ead5" stroke="#111d25"
          strokeWidth={6 * unit} paintOrder="stroke" fontSize={30 * unit} fontWeight={600} fontFamily="sans-serif">{marker.label}</text>
      </g>;
    })}
  </svg>;
};
