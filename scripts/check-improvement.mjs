import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
export function checkChange(paths){
 if(paths.some(p=>p!=='character-bible/identity/host.glb'&&/^(projects|out|\.cache|exportacoes)\/|\.(mp3|mp4|blend|glb)$/i.test(p)))throw Error('Remova materiais do episódio da atualização do kit.');
 if(!paths.some(p=>/^(scripts|src|config|mcp)\/.*\.(js|mjs|ts|tsx|py|json|ps1)$/.test(p)))throw Error('Falta implementar a melhoria no código reutilizável.');
 if(!paths.some(p=>/^tests\//.test(p)))throw Error('Inclua um teste da melhoria.');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
 const sha=git('rev-parse','--verify','--end-of-options',(process.argv[2]||'HEAD')+'^{commit}');
 checkChange(git('diff-tree','--no-commit-id','--name-only','-r',sha).split('\n'));
 const url='https://github.com/fvrodrigues90/web-doc-digital-crimes';
 const remote=git('ls-remote',url+'.git','refs/heads/main').split(/\s/)[0];
 if(!remote)throw Error('Não foi possível confirmar main');
 git('merge-base','--is-ancestor',sha,remote);
 console.log(url+'/commit/'+sha);
}
