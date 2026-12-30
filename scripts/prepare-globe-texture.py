from pathlib import Path
import json,hashlib
from PIL import Image,ImageDraw
root=Path(__file__).resolve().parents[1];src=root/'public/data/land-50m.geojson';data=json.loads(src.read_text());w,h=4096,2048
im=Image.new('RGB',(w,h),'#0b2433');draw=ImageDraw.Draw(im)
def project(ring):return [((lon+180)/360*w,(90-lat)/180*h) for lon,lat,*_ in ring]
for feature in data['features']:
 g=feature['geometry'];polys=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
 for poly in polys:
  draw.polygon(project(poly[0]),fill='#39666b')
  for hole in poly[1:]:draw.polygon(project(hole),fill='#0b2433')
  for ring in poly:draw.line(project(ring),fill='#78c2b5',width=1)
out=root/'public/data/globe-natural-earth.png';im.save(out,optimize=True)
(root/'public/data/globe-natural-earth.json').write_text(json.dumps({'projection':'equirectangular','width':w,'height':h,'longitudeRange':[-180,180],'latitudeTopToBottom':[90,-90],'source':'https://www.naturalearthdata.com/about/terms-of-use/','sourceSha256':hashlib.sha256(src.read_bytes()).hexdigest(),'sourceLicense':'Public-Domain','outputRights':'Project-Original cartographic rendering of public-domain geography','textureSha256':hashlib.sha256(out.read_bytes()).hexdigest()},indent=2)+'\n')
print(out,out.stat().st_size)
