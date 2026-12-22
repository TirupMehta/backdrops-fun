"use client";
import * as React from "react";
import { createLoom, HEIGHT, WIDTH } from "./DotLoom";

export type Scene = "Emberwave" | "Sunstitch" | "BlueHour";
type Props = { scene?: Scene; className?: string; seconds?: number; paused?: boolean };

/**
 * One Dot Scene on a 16:9 canvas. It draws at 30fps, stops off screen and on
 * hidden tabs, and holds its opening frame under reduced motion or `paused`.
 */
export default function DotScenes({scene="Emberwave",className,seconds=8,paused=false}: Props) {
  const ref=React.useRef<HTMLCanvasElement>(null);
  React.useEffect(()=>{
    const canvas=ref.current;
    const ctx=canvas?.getContext("2d",{alpha:false});
    if(!canvas || !ctx) return;
    const draw=createLoom(({Emberwave:0,Sunstitch:1,BlueHour:2} as const)[scene]);
    const frame=new ImageData(draw(0),WIDTH,HEIGHT);
    ctx.putImageData(frame,0,0);
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    let id=0, last=0, elapsed=0, visible=true;
    function tick(now:number) {
      if(last===0) last=now;
      if(now-last>=32){
        elapsed+=now-last;
        last=now;
        draw(elapsed/(1000*Math.max(1,seconds))%1);
        ctx!.putImageData(frame,0,0);
      }
      id=requestAnimationFrame(tick);
    }
    function sync(){
      cancelAnimationFrame(id);
      last=0;
      if(visible && !paused && !motion.matches && !document.hidden)id=requestAnimationFrame(tick);
    }
    const observer=new IntersectionObserver(([item])=>{visible=item.isIntersecting;sync()});
    observer.observe(canvas);
    motion.addEventListener("change",sync);
    document.addEventListener("visibilitychange",sync);
    sync();
    return ()=>{
      observer.disconnect();
      motion.removeEventListener("change",sync);
      document.removeEventListener("visibilitychange",sync);
      cancelAnimationFrame(id);
    };
  },[scene,seconds,paused]);
  return <canvas aria-hidden="true" ref={ref} width={WIDTH} height={HEIGHT} className={className}
    style={{display:"block",width:"100%",height:"auto",aspectRatio:"16 / 9"}} />;
}
