"""Flag similar compositions in neighboring sections of a decoded video."""

import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess

import numpy as np


def timecode(frame, fps):
    milliseconds=round(1000*frame/fps)
    return f'{milliseconds//60000:02d}:{milliseconds//1000%60:02d}.{milliseconds%1000:03d}'


def select_samples(video, shots):
    width,height=64,36
    slots={}
    for shot in shots:
        start,end=shot['fromFrame'],shot['toFrame']
        for portion in (.18,.5,.83):
            frame=start+min(end-start-1,round((end-start-1)*portion))
            slots[frame]=shot['id']
    frames=sorted(slots)
    command=['ffmpeg','-v','error','-threads','3','-filter_threads','1','-i',str(video),'-map','0:v:0',
             '-vf',f'scale={width}:{height}:flags=area,format=rgb24',
             '-an','-fps_mode','passthrough','-c:v','rawvideo','-threads:v','1','-f','rawvideo','-']
    decoded=subprocess.run(command,capture_output=True)
    if decoded.returncode: raise RuntimeError(decoded.stderr.decode('utf-8',errors='replace').strip())
    output=decoded.stdout
    pixels=np.frombuffer(output,dtype=np.uint8).reshape(-1,height,width,3)
    expected=max(shot['toFrame'] for shot in shots)
    if len(pixels)!=expected:
        raise ValueError(f'Expected {expected} frames, decoded {len(pixels)}')
    result={shot['id']:[] for shot in shots}
    for frame in frames: result[slots[frame]].append((frame,pixels[frame]))
    return result


def compare(a,b):
    scores=[]
    for f,first in a:
        for g,second in b:
            # Exclude the shared heading and border. Keep the picture composition and colors.
            a_crop=first[9:34,4:60].astype(np.float32)
            b_crop=second[9:34,4:60].astype(np.float32)
            difference=float(np.mean(np.abs(a_crop-b_crop)))
            x=a_crop.mean(axis=2); y=b_crop.mean(axis=2)
            x-=x.mean(); y-=y.mean()
            norm=float(np.linalg.norm(x)*np.linalg.norm(y))
            similarity=float(np.sum(x*y)/norm) if norm>1e-9 else 0
            scores.append((difference,similarity,f,g))
    return min(scores,key=lambda row:row[0])


def audit(video, data, window, layouts):
    shots=data.get('shots') or data['scenes']
    fps=data['fps']
    if window<=0 or fps<=0 or any(s['fromFrame']>=s['toFrame'] for s in shots):
        raise ValueError('Invalid time window or frame interval')
    if any(not re.fullmatch(r'[A-Za-z0-9_-]+',s['id']) for s in shots):
        raise ValueError('Invalid scene identifier')
    shots=sorted(shots,key=lambda s:s['fromFrame'])
    samples=select_samples(video,shots)
    results=[]
    for index,first in enumerate(shots):
        for second in shots[index+1:]:
            separation=(second['fromFrame']-first['fromFrame'])/fps
            if separation>window: break
            la=layouts.get(first['id'],first.get('layout'))
            lb=layouts.get(second['id'],second.get('layout'))
            diff,corr,f,g=compare(samples[first['id']],samples[second['id']])
            same_layout=bool(la and la==lb)
            similar_frame=diff<=6.0 and corr>=.87
            results.append(dict(first=first['id'],second=second['id'],firstFrame=f,secondFrame=g,
                                firstStart=timecode(first['fromFrame'],fps),secondStart=timecode(second['fromFrame'],fps),
                                firstSample=timecode(f,fps),secondSample=timecode(g,fps),
                                startGapSec=round(separation,3),layouts=[la,lb],rgbMeanError=round(diff,3),
                                lumaCorrelation=round(corr,3),review=same_layout or similar_frame,
                                repeatedLayout=same_layout,similarFrame=similar_frame))
    with video.open('rb') as source:
        checksum=sha256()
        for part in iter(lambda:source.read(1024*1024),b''): checksum.update(part)
    return dict(video=video.name,videoSha256=checksum.hexdigest(),fps=fps,startWindowSec=window,framesPerShot=3,
                nearPairs=len(results),flaggedPairs=sum(item['review'] for item in results),
                repeatedLayouts=sum(item['repeatedLayout'] for item in results),
                thresholds={'rgbMeanErrorMax':6.0,'lumaCorrelationMin':.87},pairs=results)


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('video',type=Path)
    cli.add_argument('timeline',type=Path)
    cli.add_argument('--window-sec',type=float,default=30)
    cli.add_argument('--layouts',type=Path,help='Optional scene ID to layout mapping for legacy editions')
    cli.add_argument('--output',type=Path)
    args=cli.parse_args()
    data=json.loads(args.timeline.read_text(encoding='utf-8-sig'))
    layouts=json.loads(args.layouts.read_text(encoding='utf-8-sig')) if args.layouts else {}
    report=audit(args.video,data,args.window_sec,layouts)
    payload=json.dumps(report,ensure_ascii=False,indent=2)+'\n'
    if args.output:
        args.output.write_text(payload,encoding='utf-8')
        print(f'{report["nearPairs"]} nearby pairs · {report["flaggedPairs"]} flagged · {args.output}')
    else: print(payload,end='')


if __name__=='__main__': main()
