import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {checkShots} from '../src/digital/shot-design.mjs'
import {CharacterPerformanceManager} from '../src/digital/CharacterPerformanceManager.mjs'
const root=fileURLToPath(new URL('..',import.meta.url))
export function planPerformance(script){
 const manager=new CharacterPerformanceManager(script.beats)
 const shotReview=checkShots(script.beats.map(b=>b.direction??{}))
 for(const issue of shotReview)manager.cues[issue.index].review.push('Repeated '+issue.key+' from beat '+(issue.previous+1)+': '+issue.value)
 const beats=script.beats.map((b,i)=>{
  const p=manager.cues[i]
  for(const refs of Object.values(p.refs))for(const path of Object.values(refs)){
   if(!existsSync(join(root,'character-bible',path)))throw Error('Missing reference '+path)
  }
  const {motion,emotion,intensity,start,hold,look}=p
  return {...b,direction:p.direction,actionDirection:{...b.actionDirection,automatic:!(b.acting||(!b.actionDirection?.automatic&&b.actionDirection?.acting)),pose:motion,acting:{motion,emotion,intensity,start,hold,look},camera:b.actionDirection?.automatic?p.camera:(b.actionDirection?.camera??p.camera),refs:p.refs,actingReview:p.review}}
 })
 return {fps:30,beats,cues:manager.cues,shotReview}
}
export function savePlan(script,file){
 const result=planPerformance(script)
 mkdirSync(resolve(file,'..'),{recursive:true})
 writeFileSync(file,JSON.stringify(result,null,2)+'\n')
 return result
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [input='design/acting/example.json',file='out/performance.json']=process.argv.slice(2)
 if(resolve(input)===resolve(file))throw Error('Choose a separate plan file')
 const plan=savePlan(JSON.parse(readFileSync(input,'utf8')),file)
 for(const c of plan.cues)console.log(c.from,c.to,c.motion,c.emotion,c.review.join(' '))
}
