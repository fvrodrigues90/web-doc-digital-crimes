import {Server} from '@modelcontextprotocol/sdk/server/index.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {ListToolsRequestSchema,CallToolRequestSchema} from '@modelcontextprotocol/sdk/types.js';
import {repositories,searchCommonsImages,searchVideos} from '../scripts/video-repositories.mjs';
import {assertVisualStageReady} from '../scripts/stage-gates.mjs';
import {projectDir} from '../scripts/config-core.mjs';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('..',import.meta.url));
const server=new Server({name:'documentary-video-archives',version:'1.0.0'},{capabilities:{tools:{}}});
const search={name:'search_videos',description:'Discover contextual video candidates. Review rights and context before adoption.',inputSchema:{
 type:'object',required:['project','provider','query'],properties:{project:{type:'string'},provider:{type:'string',enum:repositories},
 query:{type:'string'},orientation:{type:'string',enum:['landscape','portrait','any']},minHeight:{type:'integer',minimum:0},page:{type:'integer',minimum:1}}}};
const images={name:'search_commons_images',description:'Discover Wikimedia Commons still images or GIF candidates. Verify license, context and animation before adoption.',inputSchema:{
 type:'object',required:['project','query'],properties:{project:{type:'string'},query:{type:'string'},animated:{type:'boolean'},page:{type:'integer',minimum:1}}}};
server.setRequestHandler(ListToolsRequestSchema,async()=>({tools:[search,images]}));
server.setRequestHandler(CallToolRequestSchema,async ({params})=>{
 try {
  if(params.name!==search.name&&params.name!==images.name)throw new Error('Unknown archive tool');
  const a=params.arguments,dir=projectDir(root,a.project);
  assertVisualStageReady(root,a.project,JSON.parse(readFileSync(join(dir,'video.json'),'utf8')),'pesquisa de acervo');
  const results=params.name===images.name
   ? searchCommonsImages(a.query,{animated:a.animated,page:a.page})
   : searchVideos(a.provider,a.query,{orientation:a.orientation,minHeight:a.minHeight,page:a.page});
  return {content:[{type:'text',text:JSON.stringify({results,reviewed:false})}]};
 } catch(error) {return {isError:true,content:[{type:'text',text:error.message}]};}
});
await server.connect(new StdioServerTransport());
