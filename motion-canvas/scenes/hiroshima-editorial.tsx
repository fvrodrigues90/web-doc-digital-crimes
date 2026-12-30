import {makeScene2D, Circle, Line, Node, Rect,type ComponentChildren} from '@motion-canvas/2d';
import {createSignal, usePlayback} from '@motion-canvas/core';
import {
  cream,paper,ink,teal,gold,rust,dark,light,plate,lettering,title,line,dot,step,reveal,track,figure,datedRecord,
  type Time
} from '../editorial';

// Frame intervals correspond to the independently reviewed Part 3 master.
// Offsets are local to each shot, while the production timeline stays at 30 fps.
import editorialShots from './hiroshima-timing.json';

function area(blocks=34,palette=['#a1b1a0','#67958d','#8babb4']) {
  return Array.from({length:blocks},(_,i)=>{
    const x=(i%7)*65-204, y=Math.floor(i/7)*58-119;
    return <Rect x={x+((i*17)%15)} y={y} width={27+(i%5)*4} height={19+((i*9)%17)}
      rotation={-7+(i%5)} fill={palette[i%palette.length]}/>;
  });
}
function glyphs(count:number,size:number,cols:number,color:string) {
  return Array.from({length:count},(_,i)=>figure((i%cols)*size,Math.floor(i/cols)*size,color,size/260));
}
function hillProfile(color:string) {
  return line([[-788,172],[-695,98],[-555,117],[-385,69],[-255,153],[-117,200],
    [32,208],[242,145],[399,80],[560,142],[739,72],[819,101]],color,7);
}

type Layout = (t:Time,a:readonly number[])=>ComponentChildren;
const layouts:Record<number,Layout>={
 62:(t,a)=><>
   {plate(dark)}
   {title('Beyond the aerial view','What the visible damage could show')}
   <Node x={-390} y={94}>
     <Rect width={750} height={418} fill={'#334b4d'} stroke={'#75928e'} lineWidth={2}/>
     <Node rotation={-9}>{area(34)}</Node>
     {line([[-291,126],[-146,88],[-82,26],[33,7],[87,-38],[278,-110]],'#a4c5cb',10)}
   </Node>
   {lettering('Illustration of visible city blocks',-759,338,32,teal)}
   {reveal(t,a[1],<>{figure(244,2,cream,.95)}{lettering('People outside the frame',338,-58,45)}</>)}
   {track(t,a[2],[[219,240],[771,240]],gold)}
   {['Days','Weeks','Months'].map((label,i)=>reveal(t,a[i+2],<>
     {dot(240+i*235,240,26,gold)}{lettering(label,222+i*235,278,34,gold)}
   </>))}
 </>,
 63:(t,a)=><>
   {plate(dark)}{title('The toll in Hiroshima','Historical estimate · City of Hiroshima')}
   {reveal(t,a[1],lettering('≈140,000',-804,-202,151,gold,'Newsreader',600))}
   {reveal(t,a[2],<>{track(t,a[2],[[-780,69],[690,69]],'#d6ccb4')}{dot(-780,69,24,gold)}{lettering('6 August',-798,100,37)}</>)}
   {reveal(t,a[3],<>{dot(690,69,24,gold)}{lettering('31 December 1945',400,100,38)}</>)}
   {reveal(t,a[4],<>{line([[222,-107],[222,-165],[770,-165],[770,-107]],gold,5)}{lettering('±10,000',372,-147,58,gold)}</>)}
   {reveal(t,a[5],<>{line([[-774,255],[-774,199],[687,199],[687,255]],'#d6ccb4',4)}{lettering('Deaths counted within this period',-393,218,39)}</>)}
   {reveal(t,a[6],<Node x={-704} y={364}>{glyphs(3,70,3,teal)}{lettering('Initial injuries',245,-35,38,teal)}</Node>)}
   {reveal(t,a[7],<Node x={61} y={364}>{glyphs(3,70,3,gold)}{lettering('Later deaths',244,-35,38,gold)}</Node>)}
 </>,
 66:(t,a)=><>
   {plate(dark)}{title('What black rain could carry','Atmosphere and ground · qualitative illustration')}
   {hillProfile(teal)}
   {dot(-601,-54,129,'#8ba9ab')}{dot(-507,-68,147,'#8ba9ab')}{dot(-407,-50,112,'#8ba9ab')}
   {lettering('Material in the air',-685,271,38,cream)}
   {reveal(t,a[1],<>{line([[-606,18],[-653,112]],cream,7)}{line([[-543,22],[-594,127]],cream,7)}
     {line([[-474,12],[-514,119]],cream,7)}{lettering('Rain and soot',-635,-192,35)}</>)}
   {reveal(t,a[2],<>{[[-504,133],[-374,102],[-228,171]].map(([x,y])=>dot(x,y,17,gold))}
     {lettering('Different places, different exposure',-452,338,40,gold)}</>)}
   {reveal(t,a[3],<>{line([[-173,270],[-173,199],[61,199],[61,270]],teal)}{dot(18,208,19,gold)}</>)}
   {reveal(t,a[4],<>{line([[227,-25],[227,130]],cream,4)}{dot(227,-25,23,gold)}{lettering('Release in the air',255,-55,37)}</>)}
   {reveal(t,a[5],<>{[[366,-8],[419,31],[518,53],[618,95]].map(([x,y])=>dot(x,y,18,cream))}
     {line([[350,-18],[440,14],[520,67],[626,120]],'#d2bb9577',5)}</>)}
   {reveal(t,a[6],<>{line([[251,333],[802,333]],teal)}{lettering('Rain reports alone cannot establish dose',250,350,31,cream)}</>)}
   {reveal(t,a[7],<>{[[411,116],[476,133],[674,124],[727,102]].map(([x,y])=>dot(x,y,13,gold))}</>)}
 </>,
 67:(t,a)=><>
   {plate(dark)}{title('Three different timescales','Exposure and later health',cream)}
   {line([[-706,131],[764,131]],'#80897f',4)}
   {line([[-666,128],[-630,60],[-599,156],[-570,97],[-540,131]],gold,8)}
   {lettering('At the time',-696,235,45,cream)}{lettering('Initial radiation',-694,306,35,gold)}
   {reveal(t,a[1],<>{[[-160,139],[-108,115],[-47,142],[18,114],[62,140]].map(([x,y])=>dot(x,y,22,teal))}
     {lettering('Afterward',-184,235,45,cream)}{lettering('Residual material',-182,306,35,teal)}</>)}
   {reveal(t,a[2],<>{line([[443,145],[443,-68],[680,-68],[680,145],[443,145]],cream,4)}
     {line([[474,31],[641,31]],gold,6)}{lettering('Over time',434,235,45,cream)}{lettering('Health outcomes',436,306,35,gold)}</>)}
 </>,
 70:(t,a)=><>
   {plate(dark)}{title('Days and weeks later','Editorial chronology · Hiroshima, 1945')}
   {datedRecord(t,a[0],-431,98,-4,'EDITORIAL SUMMARY · U.S. SURVEY','Health and care','Published 1947 · NLM 45730570R',
     ['The study documented damage to health','and disruption of medical services.'],620)}
   {track(t,a[1],[[102,-65],[102,288]],gold)}
   {['Initial survival','Symptoms after days','Symptoms after weeks','Clinical observation'].slice(1).map((item,i)=>reveal(t,a[i+1],<>
     {dot(102,-65+i*154,28,gold)}{lettering(item,159,-100+i*154,51)}
   </>))}
 </>,
 71:(t,a)=><>
   {plate(dark)}{title('Symptoms doctors observed','Clinical illustration · reports of acute radiation illness')}
   {figure(-232,68,'#8ca49d',2.18)}
   {line([[-224,-56],[28,-56],[98,-103]],gold,5)}{dot(-224,-56,23,gold)}
   {lettering('Fever and nausea',128,-141,54,gold)}
   {reveal(t,a[1],<>{line([[-130,133],[40,133],[93,98]],teal)}{dot(-130,133,24,teal)}{lettering('Unusual bleeding',128,61,52,teal)}</>)}
   {reveal(t,a[2],<>{line([[-208,303],[40,303],[92,276]],gold)}{dot(-208,303,24,gold)}{lettering('Severe weakness',128,240,52,gold)}</>)}
   {reveal(t,a[3],<>{line([[127,364],[741,364]],'#829b9a',3)}{lettering('Doctors documented these effects',128,396,31)}</>)}
 </>,
 72:(t,a)=><>
   {plate(dark)}{title('Inside blood-forming tissue','Conceptual diagram · effects of high doses')}
   <Circle x={-630} y={29} size={235} stroke={teal} lineWidth={6} fill={'#50546a'}/>
   {dot(-620,31,83,'#a29aba')}
   {lettering('Blood-forming cells',-779,226,41)}
   {reveal(t,a[1],<>{line([[-707,-44],[-662,17],[-679,42],[-638,79]],gold,7)}
     {lettering('High doses can damage cells',-765,354,34,gold)}</>)}
   {reveal(t,a[2],<>{track(t,a[2],[[-501,31],[-307,31]],teal)}
     {[-276,-172].map(x=><Circle x={x} y={31} size={89} lineWidth={4} stroke={teal} fill={'#655574'}/>)}
     {lettering('Rapid division',-340,226,39)}</>)}
   {reveal(t,a[3],<>{track(t,a[3],[[-110,31],[94,31]],gold)}
     {[109,197,285].map((x,i)=><Circle x={x} y={18+i*13} size={70-i*8} stroke={gold} lineWidth={4} fill={'#735b6b'}/>)}
     {lettering('Blood cell production',96,226,38)}</>)}
   {reveal(t,a[4],<>{track(t,a[4],[[334,32],[502,32]],teal)}
     {line([[533,3],[630,3],[622,50],[584,78],[540,50],[533,3]],cream,6)}
     {lettering('Immune defense',491,226,39)}</>)}
   {reveal(t,a[5],<>{line([[546,318],[617,318],[641,305]],gold,5)}{line([[663,320],[721,320]],gold,5)}
     {lettering('Recovery can be impaired',442,356,37,gold)}</>)}
 </>,
 73:(t,a)=><>
   {plate(light)}{title('Why exposure varied','Factors are illustrative · no quantitative scale',ink)}
   {figure(-690,126,ink,1.3)}{lettering('Different survivors',-792,333,37,ink)}
   {reveal(t,a[1],<>{figure(-769,-78,'#6d8270',.48)}{figure(-609,-78,rust,.48)}</>)}
   {track(t,a[2],[[-554,128],[-358,128]],'#426756')}
   {reveal(t,a[3],<>{track(t,a[3],[[-358,128],[-358,-79],[-98,-79]],'#426756')}
     {dot(-98,-79,26,rust)}{lettering('Distance',-50,-123,48,ink)}</>)}
   {reveal(t,a[4],<>{line([[-358,128],[-98,128]],'#426756',6)}
     <Rect x={-97} y={127} width={27} height={104} fill={rust}/>{lettering('Shielding',-47,77,48,ink)}</>)}
   {reveal(t,a[5],<>{line([[-358,128],[-358,323],[-98,323]],'#426756',6)}
     {dot(-98,323,26,rust)}{lettering('Location',-48,281,48,ink)}</>)}
   {reveal(t,a[6],<Node x={482} y={26} scale={.87}>{area(16,['#38594a','#7a9876','#7799a0'])}
     {lettering('Conditions differed',-206,109,43,ink)}</Node>)}
   {reveal(t,a[7],<>{line([[395,320],[742,320]],rust,4)}
     {dot(411,320,19,rust)}{lettering('First weeks',382,348,33,ink)}</>)}
   {reveal(t,a[8],<>{dot(728,320,19,rust)}{lettering('Later',668,348,33,ink)}</>)}
 </>,
 74:(t,a)=><>
   {plate(light)}{title('The Life Span Study','Radiation Effects Research Foundation',ink)}
   {datedRecord(t,a[0],-427,86,-4,'RERF · EDITORIAL SUMMARY','Life Span Study','Report 9, part I · TR 12–80',
     ['Cancer mortality among survivors','Follow-up period: 1950–1978'],646)}
   {reveal(t,a[1],<Node x={184} y={-29}>
     {glyphs(10,58,5,'#23665a')}{lettering('Cohorts',-28,130,47,'#23665a')}
   </Node>)}
   {reveal(t,a[2],<>{track(t,a[2],[[160,239],[717,239]],'#884a12')}
     {[181,356,529,704].map(x=>dot(x,239,23,'#884a12'))}
     {lettering('Comparing health outcomes over time',149,295,39,'#884a12')}</>)}
 </>,
 76:(t,a)=><>
   {plate(light)}{title('What the studies compared','Factors associated with different levels of risk',ink)}
   <Node x={-186} y={-154}>{glyphs(6,67,6,ink)}</Node>
   {lettering('Survivor groups',-162,-92,35,ink)}
   {reveal(t,a[1],<>{line([[-460,18],[-460,-20],[402,-20],[402,18]],ink,4)}{dot(-460,18,18,'#23665a')}{dot(402,18,18,'#884a12')}</>)}
   {reveal(t,a[2],<>{track(t,a[2],[[81,120],[765,120]],'#884a12')}
     {dot(107,120,30,'#884a12')}{dot(420,120,30,'#884a12')}{dot(741,120,30,'#884a12')}{lettering('Estimated dose',165,177,44,'#884a12')}</>)}
   {reveal(t,a[3],<Node x={-596} y={109}>{[.49,.68,.90].map((s,i)=>figure(i*116,0,'#23665a',s))}
     {lettering('Age at exposure',-59,119,43,'#23665a')}</Node>)}
   {reveal(t,a[4],<>{line([[-418,268],[-418,298],[432,298],[432,268]],ink,5)}
     {lettering('Compared with health records',-258,321,46,ink)}</>)}
   {reveal(t,a[5],<>{line([[-591,362],[-591,394]],'#23665a',7)}{line([[-607,378],[-575,378]],'#23665a',7)}
     {lettering('Radiation medicine',-766,413,34,'#23665a')}</>)}
   {reveal(t,a[6],<>{line([[655,358],[690,358],[690,383],[670,399],[655,383],[655,358]],'#884a12',5)}
     {lettering('Protection standards',518,413,34,'#884a12')}</>)}
 </>,
 77:(t,a)=><>
   {plate(light)}{title('Risk in a group','Population observations give probabilities for groups',ink)}
   <Node x={-688} y={-115}>{glyphs(20,83,5,'#42675a')}</Node>
   {reveal(t,a[1],<>{dot(-359,215,67,'#a14b36')}{figure(-358,201,cream,.36)}
     {lettering('Individual outcomes differ',-746,342,41,ink)}</>)}
   {reveal(t,a[2],<>{line([[51,-172],[51,344]],'#79978b',3)}{figure(321,74,ink,1.20)}
     {lettering('Radiation illness',172,307,45,ink)}</>)}
   {reveal(t,a[3],<>{figure(660,74,ink,1.20)}{line([[419,74],[573,74]],'#779183',5)}
     {line([[486,52],[509,95]],rust,8)}</>)}
   {reveal(t,a[4],<>{lettering('The illness does not spread',157,381,40,rust)}
     {line([[487,51],[510,94],[536,51]],rust,5)}</>)}
   {reveal(t,a[5],<>{dot(320,201,18,'#42675a')}{dot(660,201,18,'#42675a')}{line([[320,201],[660,201]],'#42675a',5)}</>)}
 </>,
 79:(t,a)=><>
   {plate(dark)}{title('What rebuilding could not restore','Hiroshima after 1945')}
   {lettering('CITY',-760,-128,27,teal,'IBM Plex Mono',500)}
   {line([[-754,-48],[734,-48]],teal,4)}
   {[122,286,450,614].map((x,i)=><Node x={x} y={-92}>
     <Rect y={22} width={108-8*i} height={49} fill={teal}/>
     <Line points={[[-58,1],[0,-44+i*4],[58,1]]} stroke={teal} lineWidth={7}/>
   </Node>)}
   {lettering('Reconstruction',-746,-15,43)}
   {reveal(t,a[1],<>{lettering('FAMILIES',-760,135,27,gold,'IBM Plex Mono',500)}
     {track(t,a[1],[[-754,227],[744,227]],gold)}
     {dot(-754,227,25,gold)}
     {lettering('Loss and long-term effects',-746,303,44)}</>)}
   {reveal(t,a[2],<Node x={620} y={172}>{glyphs(3,64,3,gold)}</Node>)}
 </>,
 80:(t,a)=><>
   {plate(dark)}{title('While Hiroshima was recovering','August 1945')}
   <Node x={-548} y={96}>{area(23,['#dccc9c','#a99571','#728d82'])}</Node>
   {line([[-780,319],[750,319]],'#cebaa0',4)}{dot(-773,319,28,gold)}
   {lettering('Hiroshima',-746,358,45)}
   {reveal(t,a[1],<>{track(t,a[1],[[-713,97],[-390,97]],gold)}{lettering('Immediate recovery',-723,235,38,gold)}</>)}
   {reveal(t,a[2],<>{dot(728,319,29,gold)}{lettering('Three days later',228,358,45,gold)}</>)}
   {reveal(t,a[3],<Node x={503} y={90}>{area(29,['#9abab0','#81a79c','#d6d4a9'])}{lettering('Another city',-191,173,42)}</Node>)}
 </>,
 81:(t,a)=><>
   {plate(dark)}
   {lettering('AUGUST 1945',-779,-380,46,cream,'IBM Plex Mono',500)}
   {lettering('09',-802,-245,340,cream,'Newsreader',600)}
   {line([[-768,255],[741,255]],'#688374',5)}
   {lettering('Nagasaki',-767,292,70,cream,'Newsreader',600)}
   {reveal(t,a[1],<>{[6,7,8,9].map((v,i)=><Node x={70+i*173} y={-16}>
     <Rect width={135} height={138} radius={10} stroke={v===9?gold:'#668579'} lineWidth={v===9?8:3}/>
     {lettering(String(v),-18,-38,57,v===9?gold:cream)}
   </Node>)}{lettering('Three days after Hiroshima',23,123,42,cream)}</>)}
 </>,
 83:(t,a)=><>
   {plate(dark)}{title('The historical records','Two cities · August 1945')}
   {datedRecord(t,a[0],-420,70,-4,'EDITORIAL SUMMARY · NPS','Little Boy','6 August · Hiroshima',
     ['Hiroshima, western Honshu'],615,{at:a[2],text:'Uranium weapon',accent:rust})}
   {datedRecord(t,a[1],418,80,4,'EDITORIAL SUMMARY · NPS','Fat Man','9 August · Nagasaki',
     ['Nagasaki, western Kyushu'],615,{at:a[2],text:'Plutonium weapon',accent:'#417468'})}
   {reveal(t,a[3],<>{line([[-426,374],[434,374]],'#829a9a',5)}
     {dot(-418,374,23,gold)}{dot(425,374,23,teal)}
     {lettering('6 August',-491,410,35,gold)}{lettering('9 August',349,410,35,teal)}</>)}
   {reveal(t,a[4],<>{line([[-259,355],[-259,342],[276,342],[276,355]],cream,4)}
     {lettering('Three days apart',-117,454,33)}</>)}
 </>,
 86:(t,a)=><>
   {plate(dark)}{title('Clouds and smoke over Kokura','Illustration of limited visibility')}
   {hillProfile('#89aba4')}
   <Line points={[[-750,66],[-534,41],[-325,71],[-41,33],[333,68],[743,47]]}
     stroke={'#9db5b8'} lineWidth={78} opacity={.63} lineCap={'round'}/>
   <Line points={[[-582,-57],[-390,-52],[-181,-75],[50,-50],[266,-75],[493,-50]]}
     stroke={'#a8bbbb'} lineWidth={63} opacity={.50} lineCap={'round'}/>
   {reveal(t,a[1],<>{dot(-286,128,20,gold)}{lettering('Kokura',-355,252,50,gold)}</>)}
   {reveal(t,a[2],<>{line([[300,149],[353,149],[353,-62],[300,-62]],gold,6)}
     {lettering('Poor visibility',400,-24,48,gold)}</>)}
   {reveal(t,a[3],<>{line([[477,295],[785,295]],teal,5)}
     {dot(479,295,27,teal)}{lettering('Nagasaki',525,253,52,teal)}</>)}
 </>,
};

export default makeScene2D(function* (view){
  const fps=usePlayback().fps;
  let end=0;
  for (const shot of editorialShots) {
    const time = createSignal(0);
    const group = new Node({key:'SC'+String(shot.id).padStart(3,'0')});
    view.add(group);
    group.add(layouts[shot.id](time,shot.reveals));
    const first=Math.round(end*fps/30);
    end+=shot.frames;
    const last=Math.round(end*fps/30);
    for(let frame=first;frame<last;frame++){
      time((frame-first)*30/fps);
      yield;
    }
    group.remove();
  }
});

