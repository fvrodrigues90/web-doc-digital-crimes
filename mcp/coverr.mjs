import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {Server} from '@modelcontextprotocol/sdk/server/index.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {CallToolRequestSchema,ListToolsRequestSchema} from '@modelcontextprotocol/sdk/types.js';
import {coverrQuota,providerKey} from '../scripts/provider-access.mjs';

const endpoint=new URL('https://mcp.coverr.co/mcp');
const key=providerKey('COVERR_API_KEY');
const readTools=new Set(['get_videos','get_video']);
let connection;
const upstream=new Client({name:'last-perspective',version:'1.0.0'});

async function connect() {
 if (!key) throw new Error('Configure COVERR_API_KEY');
 if (!connection) {
  const transport=new StreamableHTTPClientTransport(endpoint,{
   fetch:async (url,options)=>{
    if(new URL(url).href!==endpoint.href) throw new Error('Unexpected Coverr MCP endpoint');
    coverrQuota(key);
    const headers=new Headers(options?.headers);
    headers.set('x-api-key',key);
    const response=await fetch(url,{...options,headers,redirect:'error'});
    if(response.status===429) {
     const retry=response.headers.get('retry-after');
     const milliseconds=retry && /^\d+$/.test(retry) ? Number(retry)*1000 : Date.parse(retry)-Date.now();
     coverrQuota(key,{retryAfterMs:milliseconds>0 ? milliseconds : 3600000});
    }
    return response;
   }
  });
  connection=upstream.connect(transport).catch(e=>{connection=undefined;throw e;});
 }
 return connection;
}

const server=new Server({name:'coverr-directory',version:'1.0.0'},{capabilities:{tools:{}}});
server.setRequestHandler(ListToolsRequestSchema,async()=>{
 await connect();
 const {tools}=await upstream.listTools();
 return {tools:tools.filter(t=>readTools.has(t.name))};
});
server.setRequestHandler(CallToolRequestSchema,async({params})=>{
 if(!readTools.has(params.name))throw new Error('Unknown catalog tool');
 await connect();
 return upstream.callTool(params);
});
await server.connect(new StdioServerTransport());
process.stdin.once('end',()=>upstream.close().catch(()=>{}));
