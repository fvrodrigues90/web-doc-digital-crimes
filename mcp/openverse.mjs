import {assertVisualStageReady} from '../scripts/stage-gates.mjs';
import {Server} from '@modelcontextprotocol/sdk/server/index.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {ListToolsRequestSchema,CallToolRequestSchema} from '@modelcontextprotocol/sdk/types.js';
import {request} from '../scripts/http.mjs';
import {assertApproved} from '../scripts/workflow-core.mjs';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('..',import.meta.url));
const server=new Server({name:'last-perspective-openverse',version:'1.0.0'},{capabilities:{tools:{}}});
const tools=[{name:'search_images',description:'Search primary Openverse API for historical image candidates; restrict PD/CC0, verify source/date/rights before adopting.',inputSchema:{type:'object',properties:{projectId:{type:'string'},query:{type:'string'},page:{type:'integer',minimum:1}},required:['projectId','query']}},{name:'get_image',description:'Get provenance and license metadata for an Openverse image.',inputSchema:{type:'object',properties:{projectId:{type:'string'},id:{type:'string'}},required:['projectId','id']}}];
server.setRequestHandler(ListToolsRequestSchema,async()=>({tools}));
server.setRequestHandler(CallToolRequestSchema,async req=>{
 try {
  const a=req.params.arguments||{};
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.projectId))throw new Error('Valid projectId required');
  const c=JSON.parse(readFileSync(new URL(`../projects/${a.projectId}/video.json`,import.meta.url),'utf8'));assertVisualStageReady(root,a.projectId,c,'Openverse');
  let url;
  if(req.params.name==='search_images') {
   if(typeof a.query!=='string'||!a.query.trim())throw new Error('query required');
   url=`https://api.openverse.org/v1/images/?${new URLSearchParams({q:a.query,license:'cc0,pdm',page_size:'10',page:String(a.page||1)})}`;
  } else if(req.params.name==='get_image') {
   if(!/^[a-f0-9-]{36}$/i.test(a.id))throw new Error('Valid image UUID required');url=`https://api.openverse.org/v1/images/${a.id}/`;
  } else throw new Error('Unknown tool');
  const data=JSON.parse(request(url));
  return {content:[{type:'text',text:JSON.stringify({reviewed:false,source:'Openverse API',data})}]};
 }catch(e){return {isError:true,content:[{type:'text',text:e.message}]}}
});
await server.connect(new StdioServerTransport());
