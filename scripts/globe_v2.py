"""North-up, supersampled documentary globe. Camera tuple: lon, lat, radius, x, y in output pixels."""
from functools import lru_cache
from pathlib import Path
import sys,math,json,hashlib
ROOT=Path(__file__).resolve().parents[1]
sys.path.extend([str(ROOT/'.cache/atlas-gl'),str(ROOT/'.cache/part1-motion/python')])
import cv2 as cv, numpy as np, moderngl as gl
PROFILE=json.loads((ROOT/'config/globe-v2.json').read_text(encoding='utf8'))
TEXTURE=ROOT/'public'/PROFILE['texture']
def project(point,cam):
 lon,lat,r,x,y=cam
 d,b,p=map(math.radians,[point[0]-lon,point[1],lat])
 if math.sin(b)*math.sin(p)+math.cos(b)*math.cos(p)*math.cos(d)<=0:return None
 return (x+r*math.cos(b)*math.sin(d),y-r*(math.cos(p)*math.sin(b)-math.sin(p)*math.cos(b)*math.cos(d)))
def ease(q):
 q=max(0,min(1,q));return q*q*q*(10+q*(6*q-15))
def camera(start,end,q):
 t=ease(q)
 delta=(end[0]-start[0]+180)%360-180
 return (start[0]+delta*t,)+tuple(a+(b-a)*t for a,b in zip(start[1:],end[1:]))
V='''#version 330
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(p*2.-1.,0.,1.);
}'''
F='''#version 330
uniform sampler2D world;
uniform vec2 pos;
uniform vec2 center;
uniform float radius;
out vec4 outc;
void main(){
 vec2 px=gl_FragCoord.xy*.5;
 vec2 uv=(px-center)/radius;
 uv.y=-uv.y;
 float d=length(uv);
 vec3 bg=vec3(.018,.053,.097)+vec3(.025,.060,.092)*exp(-1.8*max(0.,d-1.));
 bg+=vec3(.055,.22,.32)*exp(-31.*max(0.,d-1.));
 if(d>=1.){outc=vec4(bg,1.);return;}
 float z=sqrt(max(0.,1.-d*d));
 float c=cos(pos.y),s=sin(pos.y);
 float lon=atan(uv.x,z*c-uv.y*s)+pos.x;
 float lat=asin(clamp(uv.y*c+z*s,-1.,1.));
 vec2 coord=vec2(.5+lon/6.2831853,.5-lat/3.14159265);
 vec3 texel=texture(world,coord,-.23).bgr;
 float ocean=smoothstep(.02,.20,texel.b-texel.r);
 vec3 land=texel*vec3(1.10,1.12,1.04)+vec3(.029,.065,.045);
 vec3 sea=vec3(.035,.112,.177)+texel*vec3(.63,.64,.57);
 vec3 a=mix(land,sea,ocean);
 float shade=dot(vec3(uv,z),normalize(vec3(-.44,.48,.86)));
 float rim=pow(1.-z,3.15);
 float gloss=pow(max(0.,dot(vec3(uv,z),normalize(vec3(-.48,.24,1.)))),26.);
 vec3 value=a*(.52+.61*max(0.,shade))+ocean*gloss*vec3(.075,.115,.13);
 value+=rim*vec3(.13,.39,.59)+pow(1.-z,11.)*vec3(.27,.36,.37);
 outc=vec4(value,1.);
}'''
@lru_cache(1)
def setup():
 ctx=gl.create_standalone_context(require=330)
 mat=ctx.program(vertex_shader=V,fragment_shader=F)
 vao=ctx.vertex_array(mat,[])
 if hashlib.sha256(TEXTURE.read_bytes()).hexdigest()!=PROFILE['sha256']:raise ValueError('Invalid Blue Marble texture')
 src=cv.imread(str(TEXTURE))
 assert src.shape[:2]==(10800,21600)
 size=min(PROFILE['gpuWidth'],ctx.info['GL_MAX_TEXTURE_SIZE'])
 img=cv.resize(src,(size,size//2),interpolation=cv.INTER_AREA);del src
 tex=ctx.texture((size,size//2),3,img,alignment=1)
 tex.repeat_y=False;tex.build_mipmaps();tex.filter=(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR);tex.anisotropy=min(8.,ctx.max_anisotropy)
 buf=ctx.simple_framebuffer((3840,2160),components=3)
 return ctx,mat,vao,tex,buf
@lru_cache(3)
def sphere(cam):
 ctx,mat,vao,tex,buf=setup()
 lon,lat,rad,x,y=cam
 mat['pos'].value=tuple(map(math.radians,(lon,lat)));mat['radius'].value=rad;mat['center'].value=(x,y)
 tex.use(0);buf.use();vao.render(vertices=3)
 a=np.frombuffer(buf.read(components=3,alignment=1),np.uint8).reshape(2160,3840,3)
 return cv.resize(a,(1920,1080),interpolation=cv.INTER_AREA)[:,:,::-1].copy()

def render(cam):
 return sphere(tuple(cam)).copy()
if __name__=='__main__':
 import argparse
 p=argparse.ArgumentParser()
 p.add_argument('--camera',nargs=5,type=float,required=True)
 p.add_argument('--output',required=True)
 a=p.parse_args()
 if not cv.imwrite(a.output,render(a.camera)):raise OSError(a.output)
