"""Deterministic, metre-derived relief and a perspective camera. OpenGL 3.3."""
import math, sys
from pathlib import Path
import numpy as np
from PIL import Image

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
sys.path.insert(0,str(ROOT/'.cache/atlas-gl'))
import moderngl as gl

def unit(v):
    return v/np.linalg.norm(v)

def camera(target, distance, pitch, bearing, aspect=16/9):
    pitch,bearing=np.radians([pitch,bearing])
    eye=np.array(target)+distance*np.array([math.sin(bearing)*math.cos(pitch),-math.cos(bearing)*math.cos(pitch),math.sin(pitch)])
    f=unit(np.array(target)-eye)
    s=unit(np.cross(f,[0.,0.,1.]))
    up=np.cross(s,f)
    view=np.eye(4); view[:3,:3]=np.array([s,up,-f]); view[:3,3]=-view[:3,:3]@eye
    near,far=distance*.012,distance*20
    cot=1/math.tan(math.radians(39)/2)
    proj=np.array([[cot/aspect,0,0,0],[0,cot,0,0],[0,0,-(far+near)/(far-near),-2*far*near/(far-near)],[0,0,-1,0]])
    return proj@view

def write_matrix(shader,key,matrix):
    shader[key].write(matrix.T.astype('f4').tobytes())

VERTICAL_SCALE=4.0

class TerrainSurface:
    """One continuous triangulation, registered to the source grid of each inset."""
    def __init__(self,ctx,shader,layers):
        def axis(dimension):
            outer_width=layers[0][1][2+dimension]
            samples=np.array([-8*outer_width,8*outer_width])
            for grid,rect in layers:
                center,width=rect[dimension],rect[2+dimension]
                lower,upper=center-width/2,center+width/2
                n=grid.shape[1-dimension]
                # Bound fixed geometry density without reducing the texture resolution.
                stride=max(2,math.ceil((n-1)/480))
                new=np.linspace(lower,upper,n)[::stride]
                samples=np.concatenate((samples[samples<lower],new,[upper] if new[-1]<upper else [],samples[samples>upper]))
            return np.unique(samples.astype('f4'))
        self.x,self.y=axis(0),axis(1)
        x,y=np.meshgrid(self.x,self.y)
        h=np.full(x.shape,-3.,dtype='f4')
        for raw,(cx,cy,width,height) in layers:
            u=(x-cx)/width+.5;v=(y-cy)/height+.5
            fx=np.clip(u,0,1)*(raw.shape[1]-1);fy=np.clip(v,0,1)*(raw.shape[0]-1)
            ix=np.minimum(fx.astype(int),raw.shape[1]-2);iy=np.minimum(fy.astype(int),raw.shape[0]-2)
            tx=fx-ix;ty=fy-iy
            low=raw[iy,ix]*(1-tx)+raw[iy,ix+1]*tx
            high=raw[iy+1,ix]*(1-tx)+raw[iy+1,ix+1]*tx
            w=np.clip(np.minimum.reduce([u,v,1-u,1-v])/.035,0,1)
            h+=w*w*(3-2*w)*(low*(1-ty)+high*ty-h)
        self.z=np.maximum(h,0)*VERTICAL_SCALE
        cols=len(self.x)
        i=np.arange(x.size,dtype='i4').reshape(x.shape)[:-1,:-1].ravel()
        indices=np.stack([i,i+1,i+cols,i+1,i+cols+1,i+cols],axis=1)
        vertices=np.stack([x,y,self.z],axis=-1).astype('f4')
        self.vao=ctx.vertex_array(shader,[(ctx.buffer(vertices),'3f','position')],ctx.buffer(indices))

    def height(self,x,y):
        # Intersect the same two triangles rendered by OpenGL.
        i=int(np.clip(np.searchsorted(self.x,x)-1,0,len(self.x)-2))
        j=int(np.clip(np.searchsorted(self.y,y)-1,0,len(self.y)-2))
        u=np.clip((x-self.x[i])/(self.x[i+1]-self.x[i]),0,1)
        v=np.clip((y-self.y[j])/(self.y[j+1]-self.y[j]),0,1)
        z=self.z
        if u+v<=1:
            return (1-u-v)*z[j,i]+u*z[j,i+1]+v*z[j+1,i]
        return (u+v-1)*z[j+1,i+1]+(1-v)*z[j,i+1]+(1-u)*z[j+1,i]

SCREEN_VERTEX='''#version 330
in vec2 point; out vec2 uv; uniform vec4 rect;
void main(){uv=point;gl_Position=vec4(rect.xy+point*rect.zw,0.,1.);}'''
SCREEN_FRAGMENT='''#version 330
in vec2 uv; out vec4 color; uniform sampler2D picture;uniform float opacity;
void main(){color=texture(picture,vec2(uv.x,1.-uv.y));color.a*=opacity;}'''

class Engine:
    def __init__(self, size, regions, cachedir):
        self.ctx=c=gl.create_standalone_context()
        self.w,self.h=size
        self.fb=c.simple_framebuffer(size,components=3)
        self.fb.use()
        self.relief=c.program(vertex_shader=(HERE/'relief.vert').read_text(),fragment_shader=(HERE/'relief.frag').read_text())
        self.surfaces={}
        self.regions=regions
        self.textures={}
        self.grids={}
        for name,(_,_,width,_,_) in regions.items():
            raw=np.load(cachedir/(name+'.npy'))/1000.
            mask=np.asarray(Image.open(cachedir/(name+'-water.png')).resize(raw.shape[::-1],Image.Resampling.BILINEAR))/255.
            if name=='bay':
                # Isolated high DEM returns on the industrial waterfront do not
                # describe the underlying relief. Keep highlands and broad ridges.
                window=np.lib.stride_tricks.sliding_window_view(np.pad(raw,4,mode='edge'),(9,9))
                local=np.median(window,axis=(-2,-1))
                raw=np.where((local<.09)&(raw>local+.008),local+.008,raw)
            if name in ('pearl','oahu'):
                raw=np.where((mask<.08)&(raw<.035),np.minimum(raw,-.003),raw)
            dy,dx=np.gradient(raw,width/(len(raw)-1))
            rgba=np.dstack([raw,dx,dy,mask]).astype('f4')
            tex=c.texture(raw.shape[::-1],4,rgba.tobytes(),dtype='f4')
            tex.repeat_x=tex.repeat_y=False
            tex.build_mipmaps(); tex.filter=(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR)
            tex.anisotropy=4
            self.textures[name]=tex
            self.grids[name]=raw
        self.overlay=c.program(vertex_shader=SCREEN_VERTEX,fragment_shader=SCREEN_FRAGMENT)
        self.quad=c.vertex_array(self.overlay,[(c.buffer(np.array([[0,0],[1,0],[0,1],[1,1]],'f4')),'2f','point')])
        self.cards={}
        c.blend_func=gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA

    def xy(self,lon,lat):
        x,y=self.regions[self.base][:2]
        return np.array([(lon-x)*111.32*math.cos(math.radians(y)),(lat-y)*111.32])

    def paint_terrain(self,names,focus,distance,pitch,bearing,look_height=0):
        self.base=names[0]
        self.focus=self.xy(*focus)
        self.vp=camera([*self.focus,look_height],distance,pitch,bearing)
        self.distance=distance
        self.ctx.enable(gl.DEPTH_TEST)
        self.ctx.disable(gl.BLEND)
        sh=self.relief
        write_matrix(sh,'vp',self.vp)
        sh['exaggeration'].value=VERTICAL_SCALE
        layers=[]
        for i,name in enumerate(names):
            lon,lat,width,_,_=self.regions[name]
            center=self.xy(lon,lat); ratio=math.cos(math.radians(self.regions[self.base][1]))/math.cos(math.radians(lat))
            rect=(*center,width*ratio,width)
            layers.append((self.grids[name],rect))
            sh[f'region{i}'].value=rect
            self.textures[name].use(i); sh[f'dem{i}'].value=i
        for i in range(len(names),3):
            sh[f'region{i}'].value=(1e7,1e7,1,1)
            sh[f'dem{i}'].value=0
        key=tuple(names)
        if key not in self.surfaces:
            self.surfaces[key]=TerrainSurface(self.ctx,sh,layers)
        self.surface=self.surfaces[key]
        self.surface.vao.render()

    def project(self,xyz):
        p=self.vp@np.array([*xyz,1])
        if p[3]<=0:return -9999,-9999
        return ((p[0]/p[3]+1)*960,(1-p[1]/p[3])*540)

    def sprite(self,key,img,x,y,opacity=1):
        if opacity<=0:return
        if key not in self.cards:
            tex=self.ctx.texture(img.size,4,img.tobytes())
            tex.filter=(gl.LINEAR,gl.LINEAR)
            self.cards[key]=(tex,img.size)
        tex,(w,h)=self.cards[key]
        self.ctx.disable(gl.DEPTH_TEST); self.ctx.enable(gl.BLEND)
        self.overlay['rect'].value=(x/960-1,1-(y+h)/540,w/960,h/540)
        self.overlay['opacity'].value=opacity
        tex.use(0); self.overlay['picture'].value=0
        self.quad.render(gl.TRIANGLE_STRIP)
