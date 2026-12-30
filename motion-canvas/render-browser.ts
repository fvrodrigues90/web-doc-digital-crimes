import {Renderer, RendererResult, Vector2} from '@motion-canvas/core';
import project from './project?project';
import asteroidProject from './asteroid-project?project';
import {loadEditorialFonts} from './fonts';

Object.assign(window,{
  renderFrames:async (name:string, frames:number, first:number) => {
    await loadEditorialFonts();
    const asteroid=new URLSearchParams(window.location.search).get('project')==='asteroid-profile';
    const renderer=new Renderer(asteroid?asteroidProject:project);
    const finish=new Promise<RendererResult>(resolve=>renderer.onFinished.subscribe(resolve));
    const range:[number,number]=[Math.max(0,(first-.25)/30),(first+frames-1.25)/30];
    await renderer.render({name,fps:30,range,size:asteroid?new Vector2(1080,1920):new Vector2(1920,1080),
      resolutionScale:1,background:'#131e24',colorSpace:'srgb',
      exporter:{name:'@motion-canvas/core/image-sequence',options:{fileType:'image/jpeg',quality:97,groupByScene:false}}});
    return await finish;
  }
});

