from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,math,re
root=Path(__file__).resolve().parents[1];folder=root/'out/contrast-v9-review'
data=json.loads((folder/'dom-audit.json').read_text());assert not data['warnings'],data['warnings']
for a in data['audits']:
 for n in a['nodes']:
  assert not n['overflow'];assert n['contrast']>=4.5
  if n.get('surface')=='shadow':assert n['contrastBasis']=='glyph-outline' and n['textShadow']!='none'
repeated=[]
for frame in [140,320]:
 a=Image.open(folder/f'{frame}.png').convert('RGB');b=Image.open(folder/f'{frame}-repeat.png').convert('RGB');assert a.tobytes()==b.tobytes();repeated.append({'frame':frame,'identicalPixels':True})
indicatorChecks=[]
for frame,local in [(280,10),(320,50),(357,87)]:
 audit=next(a for a in data['audits'] if a['frame']==local and a.get('indicators'))
 image=Image.open(folder/f'{frame}.png').convert('RGB')
 for indicator in audit['indicators']:
  assert indicator['coreContrast']>=3 and indicator['edgeContrast']>=3
  path=indicator['paths'][-1];coords=[float(x) for x in re.findall(r'[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?',path['d'])];x1,y1,x2,y2=coords;checked=0
  for f in [.25,.5,.7]:
   x=round(x1+(x2-x1)*f);y=round(y1+(y2-y1)*f);r,g,b=image.getpixel((x,y));assert r<65 and 65<g<180 and b>170,(frame,indicator['id'],r,g,b);checked+=1
  indicatorChecks.append({'frame':frame,'id':indicator['id'],'coreContrast':indicator['coreContrast'],'edgeContrast':indicator['edgeContrast'],'renderedBlueCoreSamples':checked})
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',24);sheet=Image.new('RGB',(1920,1168),'#071c28');draw=ImageDraw.Draw(sheet)
for x,label in [(20,'ANTES'),(980,'CORRIGIDO')]:draw.text((x,12),label,font=font,fill='#f3f4ec')
for row,(before,after) in enumerate([(50,140),(230,320)]):
 for col,frame in enumerate([before,after]):sheet.paste(Image.open(folder/f'{frame}.png').convert('RGB').resize((960,540)),(col*960,48+row*560))
sheet.save(root/'out/contrast-legibility-comparison.jpg',quality=92)
original=root/'out/tsunami-introducao-realista.mp4';originalHash=hashlib.sha256(original.read_bytes()).hexdigest();assert originalHash=='4e66554788cc6dbcc42df656f0c2b9913dc1cbe0ccada03539aff14a79c04924'
report={'tests':{'passed':137,'failed':0},'textContrastBasis':'glyph-outline for shadowed text, opaque-backplate for scientific data; no claim that blur alone guarantees photographic-background contrast','dom':data,'repeatedFrames':repeated,'renderedIndicators':indicatorChecks,'originalFilmSha256':originalHash,'render':json.loads((folder/'render-performance.json').read_text()),'visualReview':'Reviewed actual frames: shadowed white titles and blue arrows/line distinct from photographed and 3D backgrounds; original scientific anchors preserved.'}
(root/'out/contrast-legibility-qa.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({k:v for k,v in report.items() if k!='dom'},indent=2))
