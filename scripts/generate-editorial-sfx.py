"""Deterministic original editorial sounds. No sampled or historical recordings."""
from pathlib import Path
import math,random,wave,struct,json,hashlib
root=Path(__file__).resolve().parents[1];out=root/'public/audio/editorial';out.mkdir(parents=True,exist_ok=True)
rate=48000
specs={'map-ping':(.48,1),'soft-impact':(.7,2),'camera-sweep':(1.4,3),'ocean-wash':(3.2,4),'low-rumble':(2.4,5),'text-tick':(.22,6)}
manifest=[]
for name,(duration,seed) in specs.items():
 rng=random.Random(seed);buf=[];lp=0;slow=0
 for i in range(round(rate*duration)):
  t=i/rate;p=t/duration;n=rng.uniform(-1,1);lp+=.025*(n-lp);slow+=.002*(n-slow)
  env=min(1,t/.018,(duration-t)/.07)
  if name=='map-ping':v=(math.sin(2*math.pi*660*t)+.25*math.sin(2*math.pi*990*t))*math.exp(-9*t)*env
  elif name=='soft-impact':v=(.8*math.sin(2*math.pi*(65*t-14*t*t))+.7*lp)*math.exp(-9*t)*env
  elif name=='camera-sweep':v=(n-lp)*math.sin(math.pi*p)**3*.45
  elif name=='ocean-wash':v=(lp-slow)*math.sin(math.pi*p)**1.3*3.2
  elif name=='low-rumble':v=(math.sin(2*math.pi*39*t)+.4*math.sin(2*math.pi*54*t)+slow*4)*math.sin(math.pi*p)**2*.4
  else:v=math.sin(2*math.pi*1800*t)*math.exp(-55*t)*env*.55
  buf.append(v)
 peak=max(abs(v) for v in buf) or 1;scale=.35/peak
 pcm=b''.join(struct.pack('<hh',round(v*scale*32767),round(v*scale*32767)) for v in buf)
 path=out/(name+'.wav')
 with wave.open(str(path),'wb') as f:f.setnchannels(2);f.setsampwidth(2);f.setframerate(rate);f.writeframes(pcm)
 manifest.append({'id':'editorial-'+name,'path':'audio/editorial/'+name+'.wav','durationSec':duration,'sampleRate':rate,'channels':2,'seed':seed,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
(out/'generation.json').write_text(json.dumps({'generator':'scripts/generate-editorial-sfx.py','generatorSha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),'sourceType':'original','license':'Project-Original','description':'Original synthesized editorial effects; no historical recordings or third-party samples; not declared public domain.','assets':manifest},indent=2)+'\n')
print('Generated',len(manifest),'original editorial effects')
