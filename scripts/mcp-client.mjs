import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
const root=fileURLToPath(new URL('..',import.meta.url));
const arg=(key,fallback)=>{const i=process.argv.indexOf(key);return i<0?fallback:process.argv[i+1]};
const provider=arg('--provider','openverse');
if(!['3dassets','openverse','threenative','video-archives','coverr'].includes(provider))throw new Error('Unknown provider');
const args=['threenative'].includes(provider)?[join(root,'mcp/provider-bridge.mjs'),provider]:[join(root,'mcp',provider+'.mjs')];
const client=new Client({name:'last-perspective-cli',version:'1.0.0'});
try {
 const transport=provider==='3dassets'
  ? new StreamableHTTPClientTransport(new URL('https://3dassets.dev/mcp'))
  : new StdioClientTransport({command:process.execPath,args,cwd:root,env:{...process.env,NODE_USE_ENV_PROXY:'1',...(provider==='coverr'?{NODE_USE_SYSTEM_CA:'1'}:{})},stderr:'inherit'});
 await client.connect(transport);
 const list=(await client.listTools()).tools;
 const tool=arg('--tool',null);
 let result;
 if(!tool)result=list;
 else {
  const file=arg('--args-file',null);if(!file)throw new Error('--args-file required');
  result=await client.callTool({name:tool,arguments:JSON.parse(readFileSync(file,'utf8'))});
 }
 const save=arg('--save',null);
 if(save){writeFileSync(save,JSON.stringify(result,null,2)+'\n');console.log(`Saved ${save}`)}else console.log(JSON.stringify(result,null,2));
 if(result.isError)process.exitCode=1;
} finally {await client.close();}
