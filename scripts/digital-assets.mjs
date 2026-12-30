import {writeFileSync,mkdirSync} from 'node:fs'
import {demo,frameSVG} from '../src/digital/story.mjs'
import {host} from '../src/digital/host.mjs'
mkdirSync('design',{recursive:true})
writeFileSync('design/demo.json',JSON.stringify(demo,null,2)+'\n')
writeFileSync('design/cover.svg',frameSVG(3))
for(const pose of ['inspect','point','present'])writeFileSync('design/'+pose+'.svg','<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 640 800">'+host(1,pose)+'</svg>')
