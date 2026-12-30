import React from 'react'
import {Img,Composition,registerRoot,useCurrentFrame,useVideoConfig} from 'remotion'
import {frameSVG,demo} from './story.mjs'
const Story:React.FC<typeof demo>=props=>{
 const {fps}=useVideoConfig()
 const t=useCurrentFrame()/fps
 return <Img width={1920} height={1080} src={'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(frameSVG(t,props))}/>
}
const Digital=()=> <Composition id="DigitalCrimes" component={Story} width={1920} height={1080} fps={30} durationInFrames={540} defaultProps={demo}/>
registerRoot(Digital)
