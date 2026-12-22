"use client";
import * as React from "react";

export default function MoonMeadow({ className, paused = false }: { className?: string; paused?: boolean }) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => mount(ref.current!, paused), [paused]);
  return <canvas ref={ref} className={className} width={1920} height={1080}
    role="img" aria-label="Moonlight over a voxel wildflower meadow and floating islands"
    style={{display:"block",width:"100%",height:"auto",aspectRatio:"16 / 9",touchAction:"pan-y",background:"#050d38"}} />;
}

function mount(canvas: HTMLCanvasElement, paused: boolean) {
  const W=1920,H=1080, {sin,cos,floor,round,hypot}=Math;
  let seed=845;
  const rand=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  const pick=<T,>(a:T[])=>a[floor(rand()*a.length)];
  function layer(w=W,h=H){
    const el=document.createElement("canvas");
    el.width=w; el.height=h;
    return el.getContext("2d")!;
  }
  const out=canvas.getContext("2d")!, sky=layer(W,560), land=layer();
  let c=sky;
  function rect(x:number,y:number,w:number,h:number,col:string){
    c.fillStyle=col;c.fillRect(round(x),round(y),Math.ceil(w),Math.ceil(h));
  }
  function glow(x:number,y:number,r:number,col:string){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+"00");
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  const dusk=c.createLinearGradient(0,0,0,540);
  ["#020930","#071954","#242073","#7744b9","#fc97da"].forEach((col,i)=>dusk.addColorStop([0,.42,.65,.88,1][i],col));
  c.fillStyle=dusk;c.fillRect(0,0,W,560);
  glow(1070,510,520,"#b573ff59");
  for(let i=0;i<2800;i++)rect(rand()*W,rand()*470,1,1,"#b6bcff35");
  const mx=1450,my=127;
  for(const r of [380,210,121,96])glow(mx,my,r,"#99c2ff68");
  for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
    if(hypot(i,j)>8.2)continue;
    const crater=hypot(i-3,j+3)<3.4 || hypot(i+5,j-1)<2.3 || hypot(i+1,j+6)<2;
    rect(mx+i*9,my+j*9,9,9,pick(crater?["#bbcff6","#d0ddfe","#e3ebff"]:["#f8fbff","#f0f6ff","#e5edff","#f9fbff"]));
  }
  const stars=Array.from({length:570},()=>({x:rand()*W,y:rand()*450,r:.4+rand()**5*2.4,p:rand()*26}));
  function spark(x:number,y:number,r:number,color:string){
    glow(x,y,r*4,color+"59");
    rect(x-r/2,y-r/2,r,r,color);
    if(r>2){rect(x-3*r,y,6*r,1,color+"bc");rect(x,y-3*r,1,6*r,color+"bc")}
  }
  function poly(points:number[],color:string){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fillStyle=color;c.fill();
    c.lineWidth=.55;c.strokeStyle=color;c.stroke();
  }
  // Project cuboids with a horizontal orbit and an adjustable viewing elevation.
  function tint(color:number,f:number){
    const ch=(n:number)=>Math.min(255,round((n&255)*f));
    return 'rgb('+ch(color>>16)+','+ch(color>>8)+','+ch(color)+')';
  }
  function block(x:number,y:number,w:number,d:number,h:number,color:number,angle=.37,pitch=.43,light=1){
    const a=w*cos(angle),b=w*sin(angle)*pitch,e=-d*sin(angle),f=d*cos(angle)*pitch;
    x-=(a+e)/2;y-=(b+f)/2;
    const X=x+a+e,Y=y+b+f;
    poly([x+e,y+f,X,Y,X,Y+h,x+e,y+f+h],tint(color,.64*light));
    poly([x+a,y+b,X,Y,X,Y+h,x+a,y+b+h],tint(color,.84*light));
    poly([x,y,x+a,y+b,X,Y,x+e,y+f],tint(color,light));
  }
  const clouds=Array.from({length:13},(_,i)=>{
    const s=i<5?1.25:i<9?.65:.34;
    const chunks=Array.from({length:9},(_,j)=>[j*41,rand()*28,60+rand()*120,26+rand()*56,10+rand()*29]);
    return {s,x: [ -240,165,750,1650,2030,90,600,1190,1760,400,800,1240,1570][i],
      y:[73,195,-115,176,70,316,269,308,281,361,342,377,348][i],chunks};
  });
  c=land;
  for(let j=0;j<3;j++)for(let x=0;x<W;x+=10){
    const y=round((412+j*35+30*sin(x*.006+j)+12*cos(x*.019)+rand()*11)/8)*8;
    rect(x,y,10,580-y,["#363582","#242c6a","#122345"][j]);
  }
  function island(x:number,y:number,s:number){
    c.save();c.translate(x,y);c.scale(s,s);
    for(let i=-10;i<=10;i++){
      const h=round(11-Math.abs(i)*.88+rand()*2);
      for(let k=h;k>=0;k--)block(i*9,k*8-Math.abs(i)*1.2,10,11,10,k?pick([0x302444,0x462b47,0x1b2343,0x17203b]):0x22504a,.4,.35,.62+rand()*.42);
      if(rand()<.25)rect(i*9,0,2,rand()*54,"#183339");
    }
    for(const [u,v] of [[-17,1],[45,.48],[-63,.32]]){
      c.save();c.translate(u,-9);c.scale(v,v);
      block(0,-53,10,11,50,0x302139);
      for(let j=0;j<25;j++)block(rand()*58-29,-66+rand()*21,19,17,13,pick([0x102a39,0x154342,0x112038]));
      block(0,-81,27,25,19,0x123341);c.restore();
    }
    c.restore();
  }
  island(375,303,1.11);island(708,394,.46);island(1208,347,.78);island(1574,404,.32);
  glow(940,480,510,"#737bff4a");
  for(let i=0;i<91;i++){
    const x=i*22,y=510-180*Math.exp(-((x-1920)**2)/95000)-130*Math.exp(-(x*x)/65000);
    for(let j=0;j<9;j++)block(x,round(y/18)*18+j*19,26,25,22,j?pick([0x182645,0x35283d,0x251e36]):0x22463d);
  }
  const horizon=(x:number)=>481+18*sin(x*.004-2)+9*sin(x*.009);
  for(let y=450;y<1100;){
    const s=3+Math.max(0,y-480)*.04;
    for(let x=0;x<W;x+=s)if(y>=horizon(x)-4)rect(x,y,s+1,s*.52+1,tint(pick([0x24534a,0x39664f,0x1e4843,0x285844]),1.05-.00055*(y-480)));
    y+=s*.52;
  }
  // Each bloom is a set of blocks in local coordinates. Cache its wind poses.
  const poppy=0,tulip=1,aster=2,daisy=3,sun=4,iris=5;
  function flower(kind:number){
    const vox:number[][]=[];
    const add=(x:number,z:number,y:number,w:number,h:number,color:number)=>vox.push([x,z,y,w,h,color,.83+.24*rand()]);
    for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
      const r=hypot(i,j),a=Math.atan2(j,i);
      if(kind===poppy && r<5.6+.58*cos(5*a)){
        add(i,j,r<2?0:floor(r*.52),1.07,2,r<.8?0x98a543:r<2.1?0x270e20:pick([0xf23723,0xe72a1a,0xff4935]));
      }
      if(kind===tulip && r<3.9){
        const h=round(3+.6*Math.cos(a*4));
        add(i,j,r<2.6?0:h,1.04,r<2.6?3:h+2,r<2.6?0xbe3b6c:pick([0xffa6d5,0xffdcf0,0xff8ac0]));
      }
      if(kind===aster && r<5.35){
        const l=Math.sqrt(30-r*r);
        for(let k=-floor(l);k<=l;k++)if(Math.abs(k)>l-1.3 || r>4.2)
          add(i,j,k+rand()*.7,1.08,1.25,pick([0x9638e5,0x5f14af,0xb765ff,0x7924c6,0x41127a]));
      }
      if((kind===daisy||kind===sun)&&r<4.3+.68*cos(8*a)){
        const center=r<(kind===sun?2.8:1.85);
        add(i,j,center?.8:0,1.05,1.12,kind===sun?(center?pick([0x83401a,0xa05724]):0xffdb4a):(center?0xffd95e:0xf5f6ff));
      }
      if(kind===iris && r<4.1+1.95*cos(a*5)){
        add(i,j,floor(r*.79),1.07,1.9,r<1.7?0xf6d98d:pick([0x425dff,0x628cff,0x3852cd]));
      }
    }
    return Array.from({length:13},(_,n)=>{
      c=layer(160,160);
      const angle=.42+(n-6)*.033, pitch=[.54,.34,.42,.36,.88,.6][kind]+(n-6)*.039;
      const scale=[10,14,10,12,12,11][kind],v=Math.sqrt(1-pitch*pitch);
      const sorted=vox.map(([x,z,y,w,h,color,l])=>{
        const d=x*sin(angle)+z*cos(angle);
        return [d*v+y*pitch,80+scale*(x*cos(angle)-z*sin(angle)),80+scale*(d*pitch-y*v),w*scale,h*scale*v,color,l];
      }).sort((a,b)=>a[0]-b[0]);
      for(const [,x,y,w,h,col,l] of sorted)block(x,y,w,w,h,col,angle,pitch,l);
      return c.canvas;
    });
  }
  const atlas=Array.from({length:6},(_,k)=>flower(k));
  c=land;
  const plants:number[][]=[];
  function plant(x:number,y:number,k:number,size:number,height:number){
    plants.push([x,y,k,size,height,rand()*6.28]);
  }
  for(let i=0;i<3900;i++){
    const x=rand()*W,d=rand()**3,y=horizon(x)+d*740;
    if(d>.15 && Math.abs(x-960-130*sin(d*6))<d*240)continue;
    const size=(6+d*118)*(.55+rand()*.65);
    if(d>.32&&rand()<.96)continue;
    if(d>.37 && x>370 && x<800)continue;
    plant(x,y,pick([0,1,2,3,3,3,4,5]),size,size*(1+rand()*1.24));
  }
  for(const [x,y,k,s,h] of [
    [60,982,4,177,232],[284,866,2,137,193],[396,1000,1,102,210],[465,976,1,87,164],
    [624,958,0,211,199],[535,1220,0,272,177],[809,956,3,138,116],[964,795,5,95,153],
    [1114,923,1,91,185],[1176,972,1,98,178],[1245,910,1,82,180],[1360,950,3,128,129],
    [1510,855,2,119,221],[1672,868,4,151,209],[1540,1152,5,223,184],[1848,1060,0,226,205],
    [1044,1190,3,214,104],[280,1140,5,163,131]
  ])plant(x,y,k,s,h);
  // Grass tufts and contact shadows, in depth order.
  for(let i=0;i<9600;i++){
    const x=rand()*W,d=rand()**1.9,y=horizon(x)+d*710;
    if(d>.17&&Math.abs(x-960-130*sin(d*6))<d*200&&rand()<.94)continue;
    plant(x,y,-1,1.5+d*14,(12+d*125)*(.28+rand()*.88));
  }
  plants.sort((a,b)=>a[1]-b[1]);
  // Cache stems at their own size. The root stays fixed as the head turns.
  function stem(s:number,h:number){
    const target=c, w=Math.max(1,s*.066),half=Math.ceil(w*4);
    c=layer(half*2,Math.ceil(h)+2);
    c.translate(half,h);
    rect(-w/2,-h,w,h,"#183931");rect(0,-h,w*.48,h,"#507441");
    if(s>46)for(let j=0;j<2;j++){
      const d=j?1:-1;
      for(let i=0;i<3;i++)block(d*w*(i+.75),-h*(.32+j*.15)-w*i,w*1.35,w,w*2.6,j?0x679449:0x386447);
    }
    const image=c.canvas;c=target;
    return image;
  }
  const moving:{x:number;y:number;k:number;s:number;h:number;phase:number;
    stalk:HTMLCanvasElement;bend:number;velocity:number}[]=[];
  for(const [x,y,k,s,h,phase] of plants){
    if(k>=0&&s>15){
      c.fillStyle="#02071b66";c.beginPath();c.ellipse(x-s*.19,y,s*.47,s*.128,-.15,0,Math.PI*2);c.fill();
    }
    if(k===-1){
      const col=pick([0x194741,0x336342,0x59814b,0x103536,0x295546,0x8da85a]);
      const dir=rand()<.5?-1:1;
      for(let j=0;j<3;j++)block(x+dir*j*s*.76,y-h+j*h*.31,s,s,h*.36,col,.36,.45,1-j*.22);
      continue;
    }
    if(s>=42){
      moving.push({x,y,k,s,h,phase,stalk:stem(s,h),bend:0,velocity:0});
    }else{
      rect(x-1,y-h,2,h,"#28472e");
      c.drawImage(atlas[k][round(6+4*sin(phase))],x-s/2,y-h-s/2,s,s);
    }
  }
  plants.length=0;
  const pointer={x:0,y:0,active:false,strength:0};
  function move(event:PointerEvent){
    const box=canvas.getBoundingClientRect();
    pointer.x=(event.clientX-box.left)*W/box.width;
    pointer.y=(event.clientY-box.top)*H/box.height;
    pointer.active=true;
  }
  function leave(){pointer.active=false}
  function release(e:PointerEvent){if(e.pointerType!=="mouse")leave()}
  function flowers(t:number,dt:number){
    for(const f of moving){
      const {x,y,k,s,h,phase,stalk}=f;
      const wave=.76*sin(t*1.37-x*.006+y*.004)+.24*sin(t*2.5+phase);
      const dx=x-pointer.x,dy=y-h-pointer.y,r=175+s*.64;
      const influence=Math.max(0,1-(dx*dx+dy*dy)/(r*r));
      const target=.42*pointer.strength*influence**2*Math.tanh(dx/58);
      // Critically damped spring, integrated analytically for variable refresh rates.
      const offset=f.bend-target, v=f.velocity+13*offset, decay=Math.exp(-13*dt);
      f.bend=target+(offset+v*dt)*decay;
      f.velocity=(f.velocity-13*v*dt)*decay;
      const lean=wave*.071+.07*cos(phase)+f.bend;
      c.save();c.translate(x,y);c.rotate(lean);
      c.drawImage(stalk,-stalk.width/2,-h);
      c.translate(0,-h);c.rotate(.135*sin(phase)+wave*.05+.28*f.bend);
      if(cos(phase)<0)c.scale(-1,1);
      const pose=Math.max(0,Math.min(12,6+4.6*wave+cos(phase)+4*f.bend));
      const i=s>85?floor(pose):6,mix=pose-i;
      if(s<=85)c.scale(1,1+.033*(pose-6));
      c.drawImage(atlas[k][i],-s/2,-s/2,s,s);
      if(mix>0 && s>85){
        c.globalAlpha=mix*mix*(3-2*mix);
        c.drawImage(atlas[k][i+1],-s/2,-s/2,s,s);
      }
      c.restore();
    }
  }
  const lights=Array.from({length:40},()=>[rand()*W,360+rand()**1.5*660,rand()*7,rand()*2.4+1]);
  const shade=c.createLinearGradient(0,680,0,H);
  shade.addColorStop(0,"#02062200");shade.addColorStop(1,"#01051a55");
  // Rasterize the cloud geometry and soft lights once.
  const banks=clouds.map(({x,y,s,chunks})=>{
    c=layer(Math.ceil(640*s),Math.ceil(126*s));
    c.scale(s,s);c.translate(120,30);
    for(const [a,b,w,d,h] of chunks)block(a,b,w,d,h,0x8094d3,.22,.39,.77+s*.17);
    return {x:x-120*s,y:y-30*s,s,image:c.canvas};
  });
  function lightSprite(color:string,halo?:string){
    c=layer(80,80);
    if(halo)glow(40,40,39,halo);
    spark(40,40,4,color);
    return c.canvas;
  }
  const star=lightSprite("#ebf6ff"),blue=lightSprite("#89faff","#288bffcd"),
    gold=lightSprite("#fff499","#ffbe4855");
  c=sky;
  const twinkles=stars.filter(({x,y,r})=>{
    if(hypot(x-mx,y-my)<87)return false;
    if(r>1.5)return true;
    rect(x,y,1,1,"#ebf6ff95");return false;
  });
  c=out;
  let id=0,last=0,t=0,visible=true;
  function render(now:number){
    const dt=last?Math.max(0,Math.min(.05,(now-last)/1000)):0;
    last=now;t+=dt;
    pointer.strength+=(Number(pointer.active)-pointer.strength)*(1-Math.exp(-12*dt));
    c.drawImage(sky.canvas,0,0);
    for(const {x,y,r,p} of twinkles){
      c.globalAlpha=.55+.44*sin(t*1.8+p);
      const size=20*r*(1+.22*cos(t*1.6+p));
      if(r<2.35)rect(x,y,2,2,"#ebf6ff");
      else c.drawImage(star,x-size/2,y-size/2,size,size);
    }
    c.globalAlpha=1;
    for(const {x,y,s,image} of banks){
      const left=((x+850-t*8*s)%3000+3000)%3000-850;
      if(left<W && left+image.width>0)c.drawImage(image,left,y);
    }
    c.drawImage(land.canvas,0,0);
    flowers(t,dt);
    c.fillStyle=shade;c.fillRect(0,680,W,400);
    c.globalCompositeOperation="lighter";
    for(const [x,y,p,r] of lights){
      const u=x+sin(t*.72+p)*22,v=y+cos(t*.94+p*2)*13;
      c.globalAlpha=(.5+.5*sin(t*1.73+p+x))**2;
      c.drawImage(y>560?blue:gold,u-r*10,v-r*10,r*20,r*20);
    }
    if(pointer.strength>.005){
      c.globalAlpha=.46*pointer.strength;
      c.drawImage(blue,pointer.x-84,pointer.y-84,168,168);
      for(let j=0;j<6;j++){
        const angle=t*(.8+j*.09)+j*2.4,r=24+j*8+10*sin(t*2+j);
        const u=pointer.x+r*cos(angle),v=pointer.y+r*.65*sin(angle);
        c.globalAlpha=pointer.strength*(.5+.4*sin(t*3+j));
        c.drawImage(j%3?blue:gold,u-21,v-21,42,42);
      }
    }
    c.globalAlpha=1;c.globalCompositeOperation="source-over";
    if(!paused && visible && !document.hidden)id=requestAnimationFrame(render);
  }
  function sync(){
    cancelAnimationFrame(id);last=0;
    if(visible&&!document.hidden&&!paused)id=requestAnimationFrame(render);
    else leave();
  }
  const observer=typeof IntersectionObserver==="undefined"?null:
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});
  observer?.observe(canvas);
  document.addEventListener("visibilitychange",sync);
  canvas.addEventListener("pointermove",move);
  canvas.addEventListener("pointerdown",move);
  canvas.addEventListener("pointerleave",leave);
  canvas.addEventListener("pointercancel",leave);
  canvas.addEventListener("pointerup",release);
  render(performance.now());
  return ()=>{
    cancelAnimationFrame(id);observer?.disconnect();
    document.removeEventListener("visibilitychange",sync);
    canvas.removeEventListener("pointermove",move);
    canvas.removeEventListener("pointerdown",move);
    canvas.removeEventListener("pointerleave",leave);
    canvas.removeEventListener("pointercancel",leave);
    canvas.removeEventListener("pointerup",release);
  };
}
