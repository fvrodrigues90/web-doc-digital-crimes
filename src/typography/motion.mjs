import {gsap} from 'gsap';
import {Easing} from 'remotion';
import {cameraPresets} from '../../camera-presets.js';
// Paused GSAP object timeline: the caller seeks from Remotion frame/fps only.
export function createTypographyTimeline(target,{duration=.55,animation='fade-rise'}={}){
 const timeline=gsap.timeline({paused:true});timeline.fromTo(target,{opacity:0,y:animation==='data-reveal'?8:18,reveal:0},{opacity:1,y:0,reveal:1,duration,ease:Easing.bezier(...cameraPresets.cinematic),immediateRender:true});return timeline;
}
export function seekTypography(timeline,target,frame,fps,durationFrames){timeline.seek(Math.max(0,frame/fps),true);const fade=Math.min(1,Math.max(0,(durationFrames-frame)/Math.max(1,fps*.2)));return {opacity:target.opacity*fade,y:target.y,reveal:target.reveal};}
