import {assertVisualStageReady} from '../scripts/stage-gates.mjs';
import {Server} from '@modelcontextprotocol/sdk/server/index.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {ListToolsRequestSchema,CallToolRequestSchema} from '@modelcontextprotocol/sdk/types.js';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('..',import.meta.url));
const provider=process.argv[2];
if(provider!=='threenative')throw Error('Choose threenative');
const entry='threenative-asset-mcp/dist/index.js';
const client=new Client({name:'last-perspective-provider-bridge',version:'1.0.0'});
await client.connect(new StdioClientTransport({command:process.execPath,args:[join(root,'node_modules',entry)],cwd:root,env:{...process.env,NODE_USE_ENV_PROXY:'1'},stderr:'inherit'}));
const upstream=(await client.listTools()).tools;
const freePrefixes=['polyhaven_','ambientcg_','smithsonian_','kenney_'];
const tools=upstream.filter(t=>(freePrefixes.some(p=>t.name.startsWith(p))||['asset_search_sources','asset_inspect_gltf','asset_download_file'].includes(t.name))).map(t=>({...t,inputSchema:{...t.inputSchema,properties:{...t.inputSchema.properties,projectId:{type:'string',description:'Approved video project id'}},required:[...new Set([...(t.inputSchema.required||[]),'projectId'])]}}));
const server=new Server({name:`last-perspective-${provider}`,version:'1.0.0'},{capabilities:{tools:{}}});
server.setRequestHandler(ListToolsRequestSchema,async()=>({tools}));
server.setRequestHandler(CallToolRequestSchema,async req=>{
 try {
  const a={...req.params.arguments};const id=a.projectId;delete a.projectId;
  if(!tools.some(t=>t.name===req.params.name))throw new Error('Tool is not available in this free-assets integration');
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))throw new Error('Valid projectId required');
  const config=JSON.parse(readFileSync(join(root,'projects',id,'video.json'),'utf8'));
  assertVisualStageReady(root,id,config,provider);
  return await client.callTool({name:req.params.name,arguments:a});
 }catch(e){return {isError:true,content:[{type:'text',text:e.message}]}}
});
await server.connect(new StdioServerTransport());
const shutdown=async()=>{await client.close();await server.close();process.exit(0)};
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
