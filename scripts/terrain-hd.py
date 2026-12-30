from pathlib import Path
import math,subprocess,concurrent.futures,json
from PIL import Image,ImageFilter
import numpy as np
def xy(a,b,z):return ((180+a)/360*2**z,(1-math.asinh(math.tan(math.radians(b)))/math.pi)*2**(z-1))
import argparse,re,shutil,tempfile
parser=argparse.ArgumentParser(description='Build fixed Mercator terrain and high resolution texture per shot.')
parser.add_argument('plan',type=Path)
parser.add_argument('--output',type=Path,required=True)
parser.add_argument('--cache',type=Path,default=Path('.cache/terrain-hd'))
parser.add_argument('--offline',action='store_true')
parser.add_argument('--dry-run',action='store_true')
args=parser.parse_args()
plan=json.loads(args.plan.read_text(encoding='utf-8-sig'))
regions={}
for key,item in plan['regions'].items():
 if not re.fullmatch('[a-zA-Z0-9_-]+',key):raise ValueError(key)
 z,l,b,w,h=item['crop']
 tight=item['minimumVisibleWidth']
 if not (0<tight<=w and 0<w<=8192 and 0<h<=8192 and -180<=l<=180 and -85<b<85 and 0<=z<=15):raise ValueError(key)
 extra=max(0,math.ceil(math.log2(plan.get('outputWidth',1920)/tight)))
 if z+extra>15 or w*h*4**extra>16000000:raise ValueError(key+' needs a separate, tighter crop')
 regions[key]=(z,l,b,w,h,extra)
 print(key,'zoom',z+extra,'size',w*2**extra,h*2**extra,'visible',tight*2**extra)
if args.dry_run:raise SystemExit(0)
args.output.mkdir(exist_ok=True,parents=True)
args.cache.mkdir(exist_ok=True,parents=True)
def get(t):
 z,x,y=t
 if not 0<=y<2**z:raise ValueError('Crop crosses Mercator limit')
 x=x%(2**z)
 file=args.cache/f'{z}-{x}-{y}.png'
 if not file.exists():
  if args.offline:raise FileNotFoundError(file)
  with tempfile.TemporaryDirectory(dir=args.cache) as td:
   tmp=Path(td)/'tile.png'
   subprocess.run([shutil.which('curl.exe') or 'curl','--retry','2','-fsSL','--max-time','25','-o',str(tmp),f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],check=True)
   with Image.open(tmp) as pic:pic.verify()
   tmp.replace(file)
 a=np.asarray(Image.open(file).convert('RGB'),dtype='f')
 return a[:,:,0]*256+a[:,:,1]-32768+a[:,:,2]/256
bounds={}
for k,(z,l,b,w,h,r) in regions.items():
 X,Y=xy(l,b,z);X-=w/512;Y-=h/512
 def grid(d):
  m=2**d;i0,j0=math.floor(X*m),math.floor(Y*m);u,v=round((X*m-i0)*256),round((Y*m-j0)*256)
  nx,ny=math.ceil((w*m+u)/256),math.ceil((h*m+v)/256)
  with concurrent.futures.ThreadPoolExecutor(6) as pool:
   a=np.array(list(pool.map(get,[(z+d,i,j) for j in range(j0,j0+ny) for i in range(i0,i0+nx)]))).reshape(ny,nx,256,256).transpose(0,2,1,3).reshape(ny*256,nx*256)
  return a[v:v+h*m,u:u+w*m]
 H=grid(r);base=np.asarray(Image.fromarray(grid(0)).resize((w*2**r,h*2**r),Image.Resampling.BILINEAR))
 H=np.where(base<-.2,base,np.maximum(H,.1)).astype('f')
 d=40075000/256/2**(z+r);gy,gx=np.gradient(H);s=np.clip((gx*.8+gy*.53)/d*1.63,-.56,.48)
 rng=np.random.default_rng(42)
 s+=np.where(H>0,rng.normal(0,.034,H.shape),rng.normal(0,.006,H.shape))
 color=np.stack([np.interp(H,[-3000,-100,-1,0,60,480,1400,2600,4000],c) for c in [[13,21,41,161,113,76,96,163,229],[42,67,103,173,147,112,125,155,211],[60,85,120,127,99,85,87,109,167]]],axis=-1).astype('f')
 color*=1+np.where(H>0,s,s*.08)[:,:,None]
 Image.fromarray(np.clip(color,0,255).astype('uint8')).save(args.output/(k+'.jpg'),quality=96,subsampling=0)
 Image.fromarray((np.maximum(H,0)/18).clip(0,255).astype('uint8')).resize((w,h)).save(args.output/(k+'.png'))
 bounds[k]=[X,Y,z,w/256,h/256]
 print(k,H.shape,flush=True)
 (args.output/'bounds.json').write_text(json.dumps(bounds))
