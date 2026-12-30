import {faces,moves} from './acting.mjs'
// Ordered by editorial priority. Phrases are matched as words after accent folding.
export const rules=[
 ['listen','empathy','victim|victims|vítima|vítimas|lost her savings|perdeu suas economias|relato|testimony|depoimento'],
 ['confirm','relief','recovered access|access restored|recuperou o acesso|account restored|conta recuperada|recovered the money|dinheiro recuperado'],
 ['phone','alarm','phone|mobile|celular|smartphone|notification|notificação|sms'],
 ['recoil','surprise','suddenly|unexpected|alarm|unexpected alert|alerta|de repente|inesperado|surprised|surpresa'],
 ['pause','frustration','failed again|falhou de novo|false lead|pista falsa|frustrated|frustração|another dead end'],
 ['pause','worry','losses|prejuízo|perda financeira|risk|risco|worried|preocupado'],
 ['compare','doubt','compare|compared|comparing|comparou|comparar|confrontou|mismatch|divergência|dois recibos|different dates|duas fontes'],
 ['link','insight','connection|ligação|conexão|matched|coincidem|same reference|mesma referência|linked|vínculo|coincidência'],
 ['pause','doubt','unusual|strange|suspicious|suspeito|suspeita|incomum|estranho|something was wrong|algo errado'],
 ['type','focus','typed|typing|type|digitar|digitou|digitando|teclado|keyboard|entering|search box|campo de busca'],
 ['scan','focus','reading|read|leu|lendo|registro|registros|extrato|transaction history|histórico de transações|email|e mail|records|invoice'],
 ['point','resolve','map|mapa|arrow|destino|destination|localização|location|apontou|pointed|marked'],
 ['confirm','resolve','verified|confirmou|confirmed|validou|verificou'],
 ['inspect','curious','opened|abriu|investigate|investigou|examine|examined|detective|evidence|clue|pista|evidência|analisar|analyzed'],
 ['present','neutral','total|dados|data|chart|gráfico|estatística|percent|milhões|million|statistics']
].map(([motion,emotion,words])=>({motion,emotion,terms:words.split('|')}))
export function refs(item){
 const face=!!item.rig
 const dir=(face?'expressions':'movements')+'/'+item.code+'-'+item.id+'/'
 return {json:dir+(face?'expression':'movement')+'.json',svg:dir+'reference.svg',png:dir+'reference.png',clip:dir+'animation.webm'}
}
export function references(motion,emotion){
 return {movement:refs(moves[motion]),expression:refs(faces[emotion])}
}
