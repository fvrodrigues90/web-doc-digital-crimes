"""Compare real rendered pixels, measured typography and render costs."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,statistics
root=Path(__file__).resolve().parents[1];folder=root/'out/presentation-v9-review'
audit=json.loads((folder/'dom-audit.json').read_text());nodes=[n for a in audit['audits'] for n in a['nodes']]
assert all(not n['overflow'] for n in nodes)
assert all(n['contrast']>=4.5 for n in nodes if n.get('contrast'))
for a in audit['audits']:
 for f in a['fonts']:assert f['status']=='loaded'
 for n in a['nodes']:
  if n['safeX'] is not None:
   assert n['x']>=n['safeX']-1 and n['x']+n['width']<=a['width']-n['safeX']+1,(n,a['width'])
   assert n['y']>=n['safeY']-1 and n['y']+n['height']<=a['height']-n['safeY']+1,(n,a['height'])
assert len(set(n['role'] for n in nodes))==6
assert len(set(n['font'] for n in nodes))==4
assert not audit['browserLogs'],audit['browserLogs']
repeat=[]
for frame in [140,320,500,680]:
 a=Image.open(folder/f'{frame}.png').convert('RGB');b=Image.open(folder/f'repeat-{frame}.png').convert('RGB')
 equal=a.tobytes()==b.tobytes();repeat.append({'frame':frame,'identicalPixels':equal,'sha256RGB':hashlib.sha256(a.tobytes()).hexdigest()});assert equal,f'Non-deterministic pixels in {frame}'
perf=json.loads((folder/'performance.json').read_text());bench=[]
for name,before,after in [('POV image',50,140),('Scientific background',230,320),('Globe map',410,500),('Three.js',590,680)]:
 x=statistics.median(s['seconds'] for s in perf['performanceSamples'] if s['frame']==before);y=statistics.median(s['seconds'] for s in perf['performanceSamples'] if s['frame']==after);bench.append({'subject':name,'baselineMedianSec':x,'enhancedMedianSec':y,'ratio':y/x})
report={'scope':'Technical 2004 tsunami documentary presentation comparison; existing approved movie unchanged','roles':sorted(set(n['role'] for n in nodes)),'families':sorted(set(n['font'] for n in nodes)),'typography':'All observed loaded faces, measured boxes, safe margins, contrast and overflow checks passed','repeatFrames':repeat,'performance':bench,'performanceCaveat':perf['scope'],'videos':[]}
for name in ['presentation-directors-v9.mp4','presentation-directors-v9-portrait.mp4']:
 p=folder/(name+'.performance.json')
 if p.exists():
  value=json.loads(p.read_text());value['file']=name;value['renderFps']=value['frames']/value['seconds'];report['videos'].append(value)
source=root/'out/tsunami-introducao-realista.mp4';assert hashlib.sha256(source.read_bytes()).hexdigest()=='4e66554788cc6dbcc42df656f0c2b9913dc1cbe0ccada03539aff14a79c04924';report['sourceVideoSha256']=hashlib.sha256(source.read_bytes()).hexdigest()
(folder/'qa-report.json').write_text(json.dumps(report,indent=2)+'\n')
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',24);sheet=Image.new('RGB',(1920,4*586+48),'#071c28');draw=ImageDraw.Draw(sheet)
for x,label in [(20,'ANTES'),(980,'DEPOIS')]:draw.text((x,10),label,font=font,fill='#eff5ef')
for i,(before,after) in enumerate([(50,140),(230,320),(410,500),(590,680)]):
 for col,frame in enumerate([before,after]):
  im=Image.open(folder/f'{frame}.png').convert('RGB').resize((960,540));sheet.paste(im,(col*960,48+i*586))
sheet.save(root/'out/presentation-v9-comparison.jpg',quality=91)
print(json.dumps(report,indent=2))
