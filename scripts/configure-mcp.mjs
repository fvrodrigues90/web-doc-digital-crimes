import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('..',import.meta.url));
const definitions={
 openverse:['mcp/openverse.mjs'],
 threenative:['mcp/provider-bridge.mjs','threenative'],
 'video-archives':['mcp/video-archives.mjs'],
 coverr:['mcp/coverr.mjs']
};
const mcpServers=Object.fromEntries(Object.entries(definitions).map(([id,[script,...args]])=>
 [id,{command:process.execPath,args:[join(root,script),...args],env:{NODE_USE_ENV_PROXY:'1',...(id==='coverr'?{NODE_USE_SYSTEM_CA:'1'}:{})}}]));
mcpServers['3dassets']={url:'https://3dassets.dev/mcp'};
const mcpFile=join(root,'.mcp.json');
const existingMcp=existsSync(mcpFile)?JSON.parse(readFileSync(mcpFile,'utf8')):{};
if(existingMcp.mcpServers) delete existingMcp.mcpServers['google-flow-scenes'];
const mcpContents=JSON.stringify({...existingMcp,mcpServers:{...existingMcp.mcpServers,...mcpServers}},null,2)+'\n';
const inherit={'video-archives':['COVERR_API_KEY'],coverr:['COVERR_API_KEY']};
const blocks=Object.entries(mcpServers).map(([id,v])=>{
 const name='mcp_servers.'+JSON.stringify(id);
 if(v.url)return '['+name+']\nurl = '+JSON.stringify(v.url)+'\n';
 const lines=['['+name+']','command = '+JSON.stringify(v.command),'args = '+JSON.stringify(v.args)];
 if(inherit[id])lines.push('env_vars = '+JSON.stringify(inherit[id]));
 lines.push('['+name+'.env]',...Object.entries(v.env).map(([k,value])=>k+' = '+JSON.stringify(value)));
 return lines.join('\n')+'\n';
});
mkdirSync(join(root,'.codex'),{recursive:true});
const codexFile=join(root,'.codex/config.toml');
const existingCodex=existsSync(codexFile)?readFileSync(codexFile,'utf8'):'';
const managedBlock=/# BEGIN LAST PERSPECTIVE MCP\r?\n[\s\S]*?\r?\n# END LAST PERSPECTIVE MCP/;
const withoutManaged=existingCodex.replace(managedBlock,'').trimEnd();
const conflicts=Object.keys(mcpServers).filter(name => {
 const escaped=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 return new RegExp('^\\s*\\[mcp_servers\\.(?:"'+escaped+'"|'+escaped+')(?:\\]|\\.)','m').test(withoutManaged);
});
if(conflicts.length)throw new Error('Configuração MCP já existente em .codex/config.toml: '+conflicts.join(', '));
const managed='# BEGIN LAST PERSPECTIVE MCP\n'+blocks.join('\n').trimEnd()+'\n# END LAST PERSPECTIVE MCP\n';
writeFileSync(codexFile,(withoutManaged?withoutManaged+'\n\n':'')+managed);
writeFileSync(mcpFile,mcpContents);
console.log('Project MCP configuration updated. Verify with npm run mcp:call.');
