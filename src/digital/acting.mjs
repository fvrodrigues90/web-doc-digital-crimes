// Digital Crimes • performance timing at 30 fps. All intervals are half-open.
const expressions=[
 ['neutral','Atenção neutra','Ao abrir um caso ou ouvir um depoimento.','Olhos abertos, sobrancelhas niveladas e lábios em repouso.',[8,36,8],[1,0,0,0,0,0,0,0,0,0]],
 ['curious','Curiosidade','Surge um remetente inesperado.','Levante uma sobrancelha e incline a cabeça em direção à pista.',[9,28,10],[1.09,-7,1,2,-6,10,2,0,6,-5]],
 ['focus','Concentração','O personagem lê um registro ou digita um código de caso.','Baixe os olhos. Incline as sobrancelhas para o centro e mantenha os lábios juntos.',[8,50,10],[.86,3,3,11,-11,6,7,0,-4,1]],
 ['doubt','Desconfiança','A hora de um recibo diverge do extrato.','Estreite os olhos. Levante uma sobrancelha e desloque a boca para o lado.',[8,26,9],[.62,5,-6,10,5,-13,1,0,-5,6]],
 ['surprise','Surpresa','Um novo vínculo aparece na tela.','Abra os olhos, eleve as duas sobrancelhas e forme uma boca pequena e redonda.',[4,12,9],[1.24,-6,-6,-3,3,0,0,10,0,-2]],
 ['alarm','Alerta','Um aviso interrompe a leitura.','Olhe de lado antes de virar a cabeça. Abra a boca e aproxime as pontas internas das sobrancelhas.',[4,18,8],[1.12,0,0,13,-13,19,1,7,-7,3]],
 ['worry','Preocupação','O relato aponta perda financeira.','Erga o centro das sobrancelhas e curve a boca para baixo. O olhar cai um pouco.',[11,38,12],[.94,2,2,-13,13,3,6,0,-12,3]],
 ['frustration','Frustração','Uma hipótese falha depois de várias tentativas.','Comprima as pálpebras, franza a testa e aperte os lábios. Solte a tensão antes de voltar à busca.',[6,19,13],[.46,7,7,15,-15,-6,7,0,-10,-4]],
 ['empathy','Empatia','Uma vítima descreve o impacto do crime.','Suavize as sobrancelhas e incline a cabeça. Dê tempo à fala e evite sorrisos.',[14,48,14],[.72,1,2,-8,8,-7,5,0,-4,-7]],
 ['insight','Descoberta','Duas referências finalmente coincidem.','Abra o olhar, levante uma sobrancelha e esboce um sorriso curto.',[6,22,10],[1.11,-6,-3,3,-4,12,-2,4,12,4]],
 ['resolve','Determinação','O narrador decide conferir a fonte original.','Olhe para a frente. Aproxime as sobrancelhas no centro e firme a boca.',[8,32,9],[.95,4,4,15,-15,0,0,0,3,0]],
 ['relief','Alívio','O acesso é recuperado e a pessoa confirma que está segura.','Relaxe as pálpebras e abra um sorriso discreto. Volte ao neutro ao retomar os fatos.',[12,28,16],[.35,0,0,-4,4,1,2,2,17,-3]]
]
const actions=[
 ['inspect','Examinar com a lupa','curious','Aparece um detalhe em um comprovante.','Erga a lupa, percorra a linha e recue. A lente fica fora do rosto.','Plano médio • papel leve',[13,33,14]],
 ['scan','Ler um registro','focus','O narrador cita uma data ou um identificador.','Mantenha o documento estável. Leia duas linhas com os olhos antes de mover o queixo.','Plano médio • papel',[10,49,13]],
 ['compare','Comparar duas fontes','doubt','Dois documentos apresentam versões diferentes.','Mostre os dois recibos. Olhe à esquerda, depois à direita e segure a segunda leitura.','Plano de cintura • dois toques',[15,45,12]],
 ['point','Apontar uma pista','resolve','Uma palavra ou valor merece destaque.','Olhe para o alvo, estenda o indicador e recolha o braço após a leitura.','Plano médio • clique breve',[11,32,12]],
 ['present','Apresentar um dado','neutral','Um gráfico revela a escala do caso.','Abra a palma sob o gráfico, mantenha o espaço para o rótulo e baixe a mão.','Plano aberto • entrada do dado',[15,45,15]],
 ['link','Conectar os fatos','insight','Duas transações compartilham uma referência.','Acompanhe a ligação com o indicador. Fixe os olhos no destino quando a linha terminar.','Plano conjunto • confirmação',[12,36,12]],
 ['type','Digitar uma busca','focus','Começa uma consulta na interface fictícia.','Alterne as mãos sobre o teclado. Termine com uma pausa antes de ler a resposta.','Detalhe das mãos • teclas',[10,54,14]],
 ['phone','Conferir o celular','alarm','Chega uma notificação de segurança.','Erga o aparelho, leia e interrompa a mão. O rosto reage depois do aviso.','Plano médio • vibração única',[10,30,14]],
 ['pause','Pensar antes de concluir','doubt','Falta uma peça para explicar a sequência.','Apoie a luva no queixo e desvie o olhar. Solte a mão quando a hipótese mudar.','Close • ambiente baixo',[15,37,14]],
 ['recoil','Recuar ao alerta','surprise','Surge um evento inesperado.','Puxe a mão e recue a cabeça uma vez. Recupere a postura sem quicar.','Close • alerta curto',[5,12,16]],
 ['listen','Ouvir uma vítima','empathy','Uma pessoa explica o que perdeu.','Relaxe as mãos e faça uma inclinação curta. Deixe a pessoa terminar.','Plano médio • preservar a voz',[16,58,16]],
 ['confirm','Confirmar uma evidência','relief','A checagem confirma a recuperação da conta.','Faça um único aceno de cabeça e marque a conclusão. Termine com a mão em repouso.','Plano médio • toque discreto',[12,30,15]]
]
export const faces=Object.fromEntries(expressions.map(([id,name,when,how,frames,rig],i)=>[id,{id,code:'E'+String(i+1).padStart(2,'0'),name,when,how,frames,rig}]))
export const moves=Object.fromEntries(actions.map(([id,name,emotion,when,how,shot,frames],i)=>[id,{id,code:'M'+String(i+1).padStart(2,'0'),name,when,how,shot,frames,emotion}]))
export const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*x*(10+x*(-15+6*x))}
export const duration=p=>p.frames.reduce((a,b)=>a+b,0)
export function facial(id,weight=1){
 if(!Object.hasOwn(faces,id)||!Number.isFinite(weight)||weight<0||weight>1)throw Error('Invalid expression or intensity')
 const [lid,left,right,slopeL,slopeR,x,y,open,curve,tilt]=faces[id].rig.map((v,i)=>faces.neutral.rig[i]*(1-weight)+v*weight)
 return {lid,left,right,slopeL,slopeR,x,y,open,curve,tilt}
}
export function cue(frame,{motion='present',emotion=moves[motion]?.emotion,intensity=1,start=0,hold}={}){
 if(!Object.hasOwn(moves,motion)||![frame,start,hold??0].every(Number.isInteger)||start<0||(hold??0)<0)throw Error('Invalid motion or timing')
 const m=moves[motion],[a,h,b]=m.frames,end=a+(hold??h),f=frame-start
 const at=(p,n)=>ease((f-p)/n)
 const envelope=(offset=0)=>at(offset,a)*(1-at(end,b))
 const amount=envelope(),phase=at(a,Math.max(1,end-a))
 const e=faces[emotion]
 if(!Object.hasOwn(faces,emotion))throw Error('Invalid emotion')
 const react=motion==='phone'?a+3:motion==='link'?Math.floor(end*.62):0
 const face=facial(emotion,intensity*at(react,e.frames[0])*(1-at(end,b)))
 const look=at(0,Math.min(4,a))*(1-at(end,b))
 const wave=Math.sin(Math.PI*phase)
 let X=435,Y=545,lean=0,gaze=0,dy=0
 switch(motion){
  case 'inspect': X=481+35*phase;Y=400-14*wave;gaze=16;break
  case 'scan':X=469;Y=471;dy=6+5*ease((phase-.46)/.09);gaze=6+14*(ease(phase/.45)-ease((phase-.45)/.1)+ease((phase-.55)/.45));break
  case 'compare':X=462;Y=453;gaze=18*(2*at(a+10,9)-1);dy=7;break
  case 'point':X=551;Y=348;gaze=20;break
  case 'present':X=518;Y=424;gaze=13;break
  case 'link':X=424+124*phase;Y=442-66*phase;gaze=8+13*phase;break
  case 'type':X=404;Y=534-12*Math.sin((f-a)*.65);gaze=12;dy=8;break
  case 'phone':X=457;Y=421;gaze=14;dy=5;break
  case 'pause':X=299;Y=399;gaze=13;dy=-7;break
  case 'recoil':X=386;Y=463;lean=-28;gaze=12;break
  case 'listen':X=372;Y=553;lean=7*wave;dy=5*wave;break
  case 'confirm':X=409+76*phase;Y=437-58*phase+33*wave;dy=5*wave;gaze=9;break
 }
 face.x=Math.max(-24,Math.min(24,face.x+look*gaze))
 face.y=Math.max(-8,Math.min(12,face.y+look*dy))
 return {motion,face,phase,amount,x:380+amount*(X-380),y:550+amount*(Y-550),lean:amount*lean,nod:amount*wave*({listen:10,confirm:18}[motion]??0),active:f>=0&&f<end+b}
}

// Office close-ups share the expression rig. Crossfade without a neutral flash at a cut.
export const officeCues=[
 {frame:0,id:'focus',strength:.9,blend:0},
 {frame:490,id:'surprise',strength:.86,blend:7},
 {frame:516,id:'insight',strength:.85,blend:13},
 {frame:603,id:'resolve',strength:.68,blend:17}
]
export function officeExpression(frame,keys=officeCues){
 let state=facial(keys[0].id,keys[0].strength)
 for(const k of keys.slice(1)){
  if(frame<k.frame)break
  const b=facial(k.id,k.strength),r=k.blend?ease((frame-k.frame)/k.blend):1
  for(const name in state)state[name]+=(b[name]-state[name])*r
 }
 return state
}
