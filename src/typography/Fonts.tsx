import React,{createContext,useContext,useEffect,useState} from 'react';
import {staticFile,useDelayRender,cancelRender} from 'remotion';
import manifest from '../../public/fonts/manifest.json';
const FontReady=createContext(false);let fontPromise:Promise<void>|null=null;
export const useFontsReady=()=>useContext(FontReady);
function loadFonts(){if(!fontPromise)fontPromise=Promise.all(manifest.faces.map(async f=>{const face=new FontFace(f.family,`url("${staticFile(f.path)}")`,{weight:String(f.weight),style:f.style,display:'block'});await face.load();(document.fonts as FontFaceSet & {add:(face:FontFace)=>FontFaceSet}).add(face);})).then(async()=>{await document.fonts.ready;const missing=manifest.faces.filter(f=>!document.fonts.check(`${f.style} ${f.weight} 40px "${f.family}"`));if(missing.length)throw new Error('Packaged fonts missing: '+missing.map(f=>f.family+' '+f.weight).join(', '));});return fontPromise;}
export const ProductionFonts:React.FC<{children:React.ReactNode}>=({children})=>{
 const {delayRender,continueRender}=useDelayRender();const [handle]=useState(()=>delayRender('Load local Fontsource documentary fonts'));const [ready,setReady]=useState(false);
 useEffect(()=>{let active=true;loadFonts().then(()=>{if(active){setReady(true);continueRender(handle);}}).catch(e=>cancelRender(e));return()=>{active=false;};},[handle,continueRender]);
 return <FontReady.Provider value={ready}>{ready?children:null}</FontReady.Provider>;
};
