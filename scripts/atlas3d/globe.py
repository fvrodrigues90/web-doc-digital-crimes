import numpy as np
from PIL import Image
from engine import ROOT,camera,write_matrix,gl

def sphere(lon,lat):
    u,v=np.radians([lon,lat])
    return np.array([np.cos(v)*np.cos(u),np.cos(v)*np.sin(u),np.sin(v)])

class Globe:
    def __init__(self,e):
        self.e=e
        self.sh=e.ctx.program(vertex_shader='''#version 330
in vec3 p;in vec2 coord;out vec2 uv;out vec3 n;uniform mat4 vp;
void main(){n=p;uv=coord;gl_Position=vp*vec4(p,1.);}''',fragment_shader='''#version 330
in vec2 uv;in vec3 n;out vec4 color;uniform sampler2D atlas;uniform vec3 eye;
void main(){vec3 N=normalize(n);float land=smoothstep(.112,.23,texture(atlas,uv).r);
vec3 base=mix(vec3(.075,.244,.33),vec3(.60,.65,.46),land);
vec2 cell=uv*vec2(36.,18.); vec2 edge=abs(fract(cell+.5)-.5);
float line=1.-min(smoothstep(0.,fwidth(cell.x)*1.25,edge.x),smoothstep(0.,fwidth(cell.y)*1.25,edge.y));
vec3 light=normalize(normalize(eye)+vec3(.15,.14,.9));
float d=max(dot(N,light),.0);float rim=pow(1.-max(0.,dot(normalize(eye-N),N)),3.);
color=vec4(base*(.63+.46*d)+line*.075+rim*vec3(.10,.22,.23),1.);}''')
        u,v=np.meshgrid(np.linspace(-180,180,241),np.linspace(-90,90,121))
        a,b=np.radians(u),np.radians(v)
        vs=np.stack([np.cos(b)*np.cos(a),np.cos(b)*np.sin(a),np.sin(b),(u+180)/360,(90-v)/180],-1)
        i=np.arange(u.size).reshape(u.shape)[:-1,:-1].ravel()
        idx=np.stack([i,i+1,i+241,i+1,i+242,i+241],-1)
        self.mesh=e.ctx.vertex_array(self.sh,[(e.ctx.buffer(vs.astype('f4')),'3f 2f','p','coord')],e.ctx.buffer(idx.astype('i4')))
        im=Image.open(ROOT/'public/data/globe-natural-earth.png').convert('RGB')
        self.tex=e.ctx.texture(im.size,3,im.tobytes());self.tex.build_mipmaps()
    def draw(self,lon,lat,d,horizontal_offset=0):
        e=self.e; e.vp=camera([0,0,0],d,lat,lon+90)
        e.vp[0]+=horizontal_offset*e.vp[3]
        self.eye=d*sphere(lon,lat)
        write_matrix(self.sh,'vp',e.vp);self.sh['eye'].value=tuple(self.eye)
        self.tex.use(0);self.sh['atlas'].value=0
        e.ctx.enable(gl.DEPTH_TEST);e.ctx.disable(gl.BLEND)
        self.mesh.render()
    def anchor(self,lon,lat):
        p=sphere(lon,lat)
        if np.dot(self.eye-p,p)<.07:return -9999,-9999
        return self.e.project(p*1.001)
