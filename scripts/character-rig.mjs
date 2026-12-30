import {host} from '../src/digital/host.mjs'
import {expression} from '../src/digital/performance.mjs'
import {facial} from '../src/digital/acting.mjs'
const full=host(0,'present'),cut=(a,b)=>full.slice(full.indexOf(a),full.indexOf(b,full.indexOf(a)+1))
const ink='#151b20',style='stroke="#151b20" fill="#151b20" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"'
const hat=cut('<g transform="rotate(-6','</g></g>')+'</g>'
const cap=cut('<path d="M132 225','<g transform="translate(')
const jacket=cut('<path d="M229 395','<path d="M237 478')
const scarf=cut('<path d="M208 365','<path d="M132 225')
const boots=cut('<path d="M246 552','<path d="M220 429')
const sleeve=cut('<path d="M220 429','<path d="M303 439')
const left='<g transform="translate(528 0) scale(-1 1)">'+sleeve+'</g>'
const parts={Boots:boots,Jacket:jacket,RightArm:sleeve,LeftArm:left,Scarf:scarf,Head:cap,Expression:expression(facial('neutral')),Hat:hat}
export const wrap=content=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 800"><g '+style+'>'+content+'</g></svg>'
export const views={
 front:wrap(Object.values(parts).join('')),
 back:wrap(boots+jacket+left+sleeve+scarf+cap+hat.replace(/<path d="M293 158[^>]*>/,'')),
 side:wrap('<path d="M253 532L242 711" stroke-width="42"/><path d="M220 692L266 692Q270 711 323 710Q351 716 348 738H217Z"/>'+jacket+scarf+'<g transform="translate(40 5)">'+sleeve+'</g>'+cap+'<ellipse cx="348" cy="306" rx="9" ry="22"/><path d="M318 267l43 6M348 350q13 5 21-3" fill="none" stroke-width="7"/>'+hat)
}
// Unlit, alpha-cut planes with local pivots. GLTFExporter embeds the PNG maps.
export async function buildRig(page,raster){
 const layers=[]
 const pivots={Boots:[264,746],Jacket:[264,554],RightArm:[219,433],LeftArm:[309,433],Scarf:[260,394],Head:[260,377],Expression:[260,310],Hat:[260,216]}
 for(const [name,part] of Object.entries(parts)){
 const png=await raster(wrap(part),810,1200)
 layers.push({name,pivot:pivots[name],png:png.toString('base64')})
 }
 return Buffer.from(await page.evaluate(async layers=>{
 const T=window.rigTools.THREE,scene=new T.Scene(),root=new T.Group(),nodes={}
 root.name='DigitalCrimes';scene.add(root)
 for(const [i,{name,pivot:[x,y],png}] of layers.entries()){
 const map=await new T.TextureLoader().loadAsync('data:image/png;base64,'+png)
 map.colorSpace=T.SRGBColorSpace
 const node=new T.Group();node.name=name;nodes[name]=node
 node.position.set((x-264)/400,(746-y)/400,.002*i)
 const plane=new T.PlaneGeometry(1.35,2)
 plane.translate((270-x)/400,(y-400)/400,0)
 node.add(new T.Mesh(plane,new T.MeshBasicMaterial({map,transparent:false,alphaTest:.46,side:T.DoubleSide})))
 root.add(node)
 }
 root.updateMatrixWorld(true)
 for(const id of ['LeftArm','RightArm','Head','Scarf'])nodes.Jacket.attach(nodes[id])
 for(const id of ['Hat','Expression'])nodes.Head.attach(nodes[id])
 const keys=[0,.75,1.5,2.25,3],tracks=[]
 for(const [id,values] of [['Head',[0,.085,.068,-.024,0]],['LeftArm',[0,.61,.56,.14,0]],['Jacket',[0,-.017,0,.017,0]]])
 tracks.push(new T.QuaternionKeyframeTrack(id+'.quaternion',keys,values.flatMap(a=>[0,0,Math.sin(a/2),Math.cos(a/2)])))
 const bytes=await new window.rigTools.GLTFExporter().parseAsync(scene,{binary:true,animations:[new T.AnimationClip('Present',3,tracks)]})
 const data=new Uint8Array(bytes);let str=''
 for(let i=0;i<data.length;i+=8192)str+=String.fromCharCode(...data.subarray(i,i+8192))
 return btoa(str)
 },layers),'base64')
}
