"""Deterministic original editorial sound; no recordings of an actual disaster."""
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt
import wave,json,hashlib
root=Path(__file__).resolve().parent.parent;folder=root/'public/audio/cinematic';folder.mkdir(parents=True,exist_ok=True)
sr=48000;rng=np.random.default_rng(20041226)
def filtered(n,lo,hi):
 x=rng.normal(size=n);sos=butter(3,[lo,hi],btype='bandpass',fs=sr,output='sos');x=sosfilt(sos,x);return x/(np.max(np.abs(x))+1e-9)
def save(id,duration,kind):
 n=int(sr*duration);t=np.arange(n)/sr
 if kind=='earth':x=filtered(n,45,160)*(.55+.15*np.sin(t*2.7))+.035*np.sin(2*np.pi*61*t)
 elif kind=='water':x=filtered(n,170,3800)*(.65+.12*np.sin(t*3.3)+.08*np.sin(t*7.1))
 elif kind=='grains':
  x=np.zeros(n)
  for at in [.02,.09,.18,.29]:
   k=int(sr*at);m=min(n-k,int(sr*.12));x[k:k+m]+=filtered(m,650,7000)*np.exp(-np.arange(m)/sr*55)*.6
 elif kind=='steps':
  x=np.zeros(n)
  for at in [.08,.64,1.20,1.77,2.36]:
   k=int(sr*at);m=min(n-k,int(sr*.23));u=np.arange(m)/sr;x[k:k+m]+=(filtered(m,80,900)*.5+np.sin(2*np.pi*112*u)*.22)*np.exp(-u*27)
 fade=np.minimum(1,np.minimum(t/.07,(duration-t)/.12));x=x*fade
 x=x/(max(1,np.max(np.abs(x))/.65));stereo=np.stack([x,np.roll(x,13)*.97],axis=1);pcm=(stereo*32767).astype('<i2');file=folder/(id+'.wav')
 with wave.open(str(file),'wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes(pcm.tobytes())
 evidence={'id':id,'license':'Project-Original','source':'project://scripts/generate-cinematic-sfx.py','seed':20041226,'method':kind,'description':'Original synthesized editorial audio, not a historical recording or third-party stock. Reproducible commercial production asset.','sha256':hashlib.sha256(file.read_bytes()).hexdigest()};(folder/(id+'.json')).write_text(json.dumps(evidence,indent=2)+'\n')
for data in [('ground-motion',8,'earth'),('rushing-current',8,'water'),('plaster-grains',.5,'grains'),('steps-to-safety',3,'steps')]:save(*data)
print('4 original contextual audio assets generated')
