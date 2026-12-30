const rgb=hex=>{const h=String(hex).replace('#','');if(!/^[0-9a-f]{6}$/i.test(h))throw new Error('Use an opaque six-digit text/background color');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);};
export function contrastRatio(a,b){const lum=c=>rgb(c).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
export function bestContrast(background,candidates=['#030910','#ffffff']){return [...candidates].sort((a,b)=>contrastRatio(b,background)-contrastRatio(a,background))[0];}
export function textTreatment({foreground='#f3f4ec',background='#071c28',surface='shadow'}={}){
 if(!['shadow','plate'].includes(surface))throw new Error('Use shadow or plate text treatment');
 if(surface==='plate'){const color=contrastRatio(foreground,background)>=4.5?foreground:bestContrast(background);return {color,backplate:background,contrast:contrastRatio(color,background),contrastBasis:'opaque-backplate',surface,strokeColor:bestContrast(color),strokeWidth:.6,textShadow:'0 2px 3px rgba(0,0,0,.8)'};}
 const strokeColor=bestContrast(foreground);return {color:foreground,backplate:'transparent',contrast:contrastRatio(foreground,strokeColor),contrastBasis:'glyph-outline',surface,strokeColor,strokeWidth:1.25,textShadow:`0 1px 1px ${strokeColor},0 3px 4px rgba(0,0,0,.96),0 7px 14px rgba(0,0,0,.88)`};
}
export function indicatorTreatment(color='#0877eb',width=7){
 rgb(color);if(!Number.isFinite(width)||width<4||width>18)throw new Error('Indicator core width must be 4..18 pixels at 1080p');
 const casing=bestContrast(color),halo=bestContrast(casing);return {color,casing,halo,width,casingWidth:width+6,haloWidth:width+10,coreContrast:contrastRatio(color,casing),edgeContrast:contrastRatio(casing,halo),contrastBasis:'dual-outline'};
}
