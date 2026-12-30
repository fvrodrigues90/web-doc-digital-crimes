export function shoreline(x){return Math.min(.68, .105*x)}
export function waterHeight(x,z,t){
 const phase=.94*x-2.56*t+.55*Math.sin(.75*z+t*.53)
 return .32*Math.sin(phase)+.098*Math.sin(phase*2-.6)+.135*Math.cos(.37*x+.69*z-1.75*t)+.065*Math.sin(2.28*x-1.48*z-3.12*t)
}
export function landingPose(t,x,z,draft=1.06){
 const wave=waterHeight(x,z,t),floor=shoreline(x),seaY=wave-draft
 const wet=Math.min(1,Math.max(0,(seaY-floor+.4)/.75))
 const keel=Math.max(seaY,floor)
 return {wet,keel,pitch:.105*(x<6.4?1:0)*(1-wet)+wet*.095*Math.cos(.94*x-2.56*t),roll:.077*wet*Math.sin(t*2.23+.4*z)}
}
export function checkLanding(b,fps,seconds){
 const ok=arr=>arr.every((n,i)=>Number.isFinite(n)&&n>=0&&n<=seconds&&(!i||arr[i-1]<n))
 if(!ok(b.shots)||b.shots[0]!==0||b.shots.at(-1)!==seconds||!ok([b.smoke,b.door,...b.run])||!ok(b.fire)||!ok(b.traces))throw Error('Check timing and smoke / door / exit order')
 return b.shots.slice(1).map((v,i)=>[Math.round(b.shots[i]*fps),Math.round(v*fps)])
}
export function surfMesh(T){
 const geo=new T.PlaneGeometry(240,180,520,310);geo.rotateX(-Math.PI/2)
 const uniforms={tm:{value:0},pos:{value:new T.Vector2()}}
 const src=`
 uniform float tm;uniform vec2 pos; varying vec3 wp;
 float surf(vec2 p){float x=p.x,z=p.y;float q=.94*x-2.56*tm+.55*sin(.75*z+tm*.53);
 return .32*sin(q)+.098*sin(q*2.-.6)+.135*cos(.37*x+.69*z-1.75*tm)+.065*sin(2.28*x-1.48*z-3.12*tm);}
 `
 const vertexShader=src+`void main(){wp=position;wp.y=surf(wp.xz);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`
 const fragmentShader=src+`
 float rand(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);}
 void main(){
 vec2 p=wp.xz;float d=length(wp-cameraPosition);
 vec2 q=p-vec2(tm,tm*.21);
 float detail=n(q*5.)*.52+n(q*12.)*.33+n(q*31.)*.15;
 float h=wp.y;
 vec3 v=normalize(cameraPosition-wp);
 vec3 norm=normalize(vec3(h-surf(p+vec2(.09,0.))+.035*(detail-.5),.09,h-surf(p+vec2(0.,.09))+.024*(n(q*8.)-.5)));
 float rim=pow(1.-max(0.,dot(v,norm)),3.);
 float spec=pow(max(0.,dot(normalize(vec3(-.38,.7,.42)),reflect(-v,norm))),62.);
 vec3 col=mix(vec3(.035,.177,.22),vec3(.145,.447,.46),clamp(.35+h*.79+.32*norm.x,0.,1.));
 col=mix(col,vec3(.74,.825,.84),.75*rim);col+=vec3(.93,.79,.57)*spec;
 vec2 diff=p-pos;float wake=(1.-smoothstep(.1,1.44,abs(abs(diff.y)-1.26+min(diff.x,0.)*.19)))*(1.-smoothstep(1.8,4.1,diff.x))*smoothstep(-12.,-3.,diff.x);
 float white=smoothstep(.80,1.04,detail+.62*h+max(wake*.64,.46*smoothstep(-4.,1.,p.x)));
 col=mix(col,vec3(.84,.91,.89),white);
 if(cameraPosition.y<-.4)col=vec3(.33,.6,.59)*(.53+.38*detail);
 gl_FragColor=vec4(mix(col,vec3(.71,.765,.76),smoothstep(28.,95.,d)),1.);}
 `
 const mesh=new T.Mesh(geo,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide}))
 mesh.frustumCulled=false;mesh.update=(t,x,z)=>{uniforms.tm.value=t;uniforms.pos.value.set(x,z)}
 return mesh
}

export function makeDisembarkationTrack({release,side,delay=0,exitX,reach=11,duration=5.5}){
 if(![-1,1].includes(side)||duration<=2||!Number.isFinite(release+exitX+delay+reach))throw Error('Invalid exit track')
 const sat=v=>Math.max(0,Math.min(1,v)),smooth=v=>sat(v)**2*(3-2*sat(v))
 return time=>{
   const age=time-release-delay,q=Math.min(duration,Math.max(0,age)),turn=smooth((q-.4)/1.7),run=sat((q-1.37)/(duration-1.37))
   const x=exitX-.98*Math.min(q*2,1.27)+reach*run,z=side*(.17+turn*4.84+run*.47)
   return {visible:age>=0,x,z,foot:shoreline(x)+.65*(1-smooth(q*2.2))+.035,turn,run,stride:q*10.9,rate:1.35*(1-smooth((age-duration+.4)/.45))}
 }
}
export function emissionAge(time,start,end){
 if(!(end>start)) throw Error('Empty event')
 return time<start||time>=end?null:(time-start)/(end-start)
}

export function checkHeroVehicle({model,meshNames,wheels,firstFrame,source}){
 if(!source?.trim()||!model?.trim()) throw Error('Identify the chosen model and source')
 if(firstFrame!=='3D')throw Error('The first frame must use the approved 3D vehicle')
 if(!Array.isArray(meshNames)||!meshNames.includes('Chassis')||!meshNames.includes('Turret'))throw Error('Missing chassis or turret')
 const tires=meshNames.filter(n=>/^Tyre[0-9]+[LR]$/.test(n))
 if(new Set(tires).size!==wheels||tires.length!==wheels)throw Error('Verify independent wheel pivots')
 return true
}
export function axleSupport(x,terrain,axles=[-1.884,1.651]){
 const [a,b]=axles
 if(!(a<0&&b>0))throw Error('Wheelbase must bracket the origin')
 const rear=terrain(x+a),front=terrain(x+b)
 const slope=(front-rear)/(b-a)
 return {pitch:Math.atan(slope),base:rear-a*slope}
}
