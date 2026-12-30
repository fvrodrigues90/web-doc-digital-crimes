import {spawnSync} from 'node:child_process';
// curl honors the Cloud environment's inherited proxy and CA configuration.
export function request(url,{output,timeout=45,maxBytes=10*1024*1024,header}={}) {
 if(new URL(url).protocol!=='https:') throw new Error('HTTPS source required');
 const args=['--fail','--location','--silent','--show-error','--proto','=https','--proto-redir','=https','--max-time',String(timeout),'--max-filesize',String(maxBytes),'--user-agent','LastPerspectiveVideoStudio/2.0'];
 if(header) {
  if(/[\r\n]/.test(header)) throw new Error('Invalid request header');
  // An authenticated API request must never forward a key to a redirect target.
  args.push('--max-redirs','0','--header','@-');
 }
 if(output)args.push('--output',output);
 args.push(url);
 const r=spawnSync('curl',args,{input:header ? header+'\n' : undefined,encoding:'utf8',maxBuffer:maxBytes+1024,timeout:(timeout+5)*1000});
 if(r.status!==0)throw new Error(`Download failed: ${r.stderr||r.error?.message||url}`);
 return r.stdout;
}
