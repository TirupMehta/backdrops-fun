"use client";
import * as React from "react";
import { mountLamp } from "./scenes/PullLamp.mjs";

/**
 * Pull Lamp — a black pendant on two wires. Drag the shade down and let go to
 * switch it; a short tug springs back without switching. Space or Enter works
 * too. It sleeps once the spring settles.
 */
type LampProps = {
  initialOn?: boolean;
  onChange?: (on: boolean) => void;
  className?: string;
};

export default function PullLamp({initialOn=false,onChange,className}: LampProps) {
  const ref=React.useRef<HTMLCanvasElement>(null);
  const listener=React.useRef(onChange);
  React.useEffect(()=>{listener.current=onChange},[onChange]);
  React.useEffect(()=>{
    if(ref.current) return mountLamp(ref.current, initialOn, value=>listener.current?.(value));
  },[initialOn]);
  return <canvas width={1920} height={1080} className={className} ref={ref}
    role="button" aria-label="Pull the lamp or press Space to switch it on or off" tabIndex={0}
    style={{width:"100%",height:"auto",display:"block",aspectRatio:"16/9",touchAction:"none",background:"#000",userSelect:"none"}} />;
}
