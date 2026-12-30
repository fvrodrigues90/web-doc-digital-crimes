import {spawnSync} from 'node:child_process';
import {existsSync,statSync} from 'node:fs';

export const verifyOutput = ({file,config}) => {
  if (!existsSync(file) || statSync(file).size===0) throw new Error(`Output MP4 not found or empty: ${file}`);
  const command=spawnSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height,avg_frame_rate,nb_frames','-show_entries','format=duration','-of','json',file],{encoding:'utf8'});
  if (command.error) throw new Error(`ffprobe unavailable: ${command.error.message}`);
  if (command.status!==0) throw new Error(`ffprobe failed: ${command.stderr}`);
  const data=JSON.parse(command.stdout);
  const stream=data.streams?.[0];
  if (!stream) throw new Error('Missing MP4 video stream');
  const errors=[];
  if (stream.width!==config.width || stream.height!==config.height) errors.push(`dimensions ${stream.width}x${stream.height}, expected ${config.width}x${config.height}`);
  const [num,den]=String(stream.avg_frame_rate).split('/').map(Number);
  const fps=num/den;
  if (!Number.isFinite(fps) || Math.abs(fps-config.fps)>0.02) errors.push(`FPS ${fps}, expected ${config.fps}`);
  const duration=Number(data.format?.duration);
  if (!Number.isFinite(duration) || Math.abs(duration-config.durationSec)>0.15) errors.push(`duration ${duration}s, expected ${config.durationSec}s`);
  if (stream.nb_frames && Number(stream.nb_frames)!==(config.durationFrames??Math.round(config.durationSec*config.fps))) errors.push(`frame count ${stream.nb_frames}, expected ${config.durationFrames??Math.round(config.durationSec*config.fps)}`);
  if (errors.length) throw new Error(`MP4 QA failed: ${errors.join('; ')}`);
  console.log(`MP4 QA PASSED: ${stream.width}x${stream.height} | ${fps} fps | ${duration.toFixed(3)} sec | ${statSync(file).size} bytes`);
};
