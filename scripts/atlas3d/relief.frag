#version 330
in vec2 world;
out vec4 outColor;
uniform float exaggeration;
uniform vec4 region0,region1,region2;
uniform sampler2D dem0,dem1,dem2;
vec4 sampleDetails(sampler2D tex,vec4 region,vec4 previous){
    vec2 uv=(world-region.xy)/region.zw+.5;
    vec2 edge=min(uv,1.-uv);
    float w=smoothstep(.0,.035,min(edge.x,edge.y));
    vec2 size=vec2(textureSize(tex,0));
    vec2 texelUV=(uv*(size-1.)+.5)/size;
    return mix(previous,texture(tex,clamp(texelUV,0.,1.)),w);
}
float line(float p){
    float d=abs(fract(p+.5)-.5);
    return 1.-smoothstep(0.,max(.0001,fwidth(p)),d);
}
void main(){
    vec4 d=sampleDetails(dem0,region0,vec4(-3.,0.,0.,0.));
    d=sampleDetails(dem1,region1,d);
    d=sampleDetails(dem2,region2,d);
    float h=d.x;
    vec3 normal=normalize(vec3(-d.yz*max(2.,exaggeration),1.));
    float sun=dot(normal,normalize(vec3(-.72,.53,.63)));
    vec3 low=vec3(.58,.64,.47),mid=vec3(.30,.43,.32),tops=vec3(.78,.68,.51);
    vec3 land=mix(mix(low,mid,smoothstep(.035,.65,h)),tops,smoothstep(.65,2.5,h));
    land=mix(land,vec3(.91,.88,.76),smoothstep(2.3,3.6,h));
    land*=.68+.50*sun;
    float contour=line(h/.24)*(1.-smoothstep(.15,.6,fwidth(h/.24)));
    land*=1.-.105*contour;
    vec3 sea=mix(vec3(.105,.285,.34),vec3(.057,.146,.214),smoothstep(0.,2.1,-h));
    sea+=vec3(.01,.021,.023)*line(h/.32)*(1.-smoothstep(.15,.7,fwidth(h/.32)));
    float coastWidth=max(.004,fwidth(h)*.9);
    float coverage=mix(d.w,smoothstep(-coastWidth,coastWidth,h),smoothstep(.018,.17,abs(h)));
    vec3 color=mix(sea,land,coverage);
    float shore=1.-smoothstep(0.,coastWidth*1.6+0.003,abs(h));
    color=mix(color,vec3(.79,.82,.65),shore*.19*coverage);
    color=mix(color,vec3(.42,.66,.65),.25*(1.-smoothstep(.01,.12,abs(d.w-.32)))*coverage);
    float grid=0.;
    for(float cell=1.;cell<=100.;cell*=10.){
        vec2 p=world/cell;
        vec2 visibility=1.-smoothstep(vec2(.012),vec2(.045),fwidth(p));
        grid=max(grid,max(line(p.x)*visibility.x,line(p.y)*visibility.y));
    }
    color=mix(color,vec3(.56,.74,.72),grid*.095);
    outColor=vec4(color,1.);
}
