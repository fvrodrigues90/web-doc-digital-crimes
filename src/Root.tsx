import {PresentationDemo, type PresentationDemoProps} from './PresentationDemo';
import React from 'react';
import {AtlasComposition} from './atlas/HistoryAtlas';
import {MapScene} from './scenes/MapScene';
import motionDefaults from '../config/production-settings.json';
import type {Scene,MotionSettings} from './types';
import {Composition} from 'remotion';
import {MainVideo} from './MainVideo';
import defaultConfig from '../projects/flood-30/video.json';
import defaultStoryboard from '../projects/flood-30/storyboard.json';
import type {VideoProps} from './types';

const defaultProps = {config: defaultConfig, storyboard: defaultStoryboard} as unknown as VideoProps;

export const Root: React.FC = () => (
 <>
  <AtlasComposition/>
  <Composition id="ContrastDemo" component={PresentationDemo} width={1920} height={1080} fps={30} durationInFrames={360} defaultProps={{samples:[],mode:'comparison'} as PresentationDemoProps}/>
  <Composition id="PresentationDemo" component={PresentationDemo} width={1920} height={1080} fps={30} durationInFrames={720} defaultProps={{samples:[],mode:'comparison'} as PresentationDemoProps}/>
  <Composition id="PresentationPortraitDemo" component={PresentationDemo} width={1080} height={1920} fps={30} durationInFrames={270} defaultProps={{samples:[],mode:'portrait'} as PresentationDemoProps}/>
  <Composition id="MapPlateExport" component={MapScene} width={3840} height={2160} fps={30} durationInFrames={1} defaultProps={{scene:{map:{route:[[0,0],[1,1]],showRoute:false,start:{center:[0,0],zoom:2},end:{center:[1,1],zoom:2}},durationSec:1} as Scene,motion:motionDefaults.camera as MotionSettings,plateOnly:true}}/>
  <Composition
    id="LastPerspective"
    component={MainVideo}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={900}
    defaultProps={defaultProps}
    calculateMetadata={({props}) => {
      if(props.config.aspectRatio==='9:16'?(props.config.width<1080||props.config.height<1920||props.config.width*16!==props.config.height*9):(props.config.width<1920||props.config.height<1080||props.config.width*9!==props.config.height*16)) throw new Error('Use horizontal 16:9, minimum 1920x1080');
      return ({
      width: props.config.width,
      height: props.config.height,
      fps: props.config.fps,
      durationInFrames: props.config.durationFrames??Math.round(props.config.durationSec * props.config.fps),
    });}}
  />
 </>
);
