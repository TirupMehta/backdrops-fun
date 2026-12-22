const assets={}
export function stage(canvas,kind,img,create){
 const layer=()=>{const c=create();c.width=1600;c.height=900;return c}
 const {sin,cos,PI,exp}=Math
 let seed=374
 const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
 const g=canvas.getContext('2d'),base=layer(),rays=layer(),temp=layer(),dust=layer()
 let c=base.getContext('2d'),m=temp.getContext('2d')
 function fade(grad,stops){for(const [v,col] of stops)grad.addColorStop(v,col);return grad}
 function circle(ctx,x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill()}
 function glow(ctx,x,y,r,col){circle(ctx,x,y,r,fade(ctx.createRadialGradient(x,y,0,x,y,r),[[0,col],[1,'transparent']]))}
 c.fillStyle=kind===0?'#251f1b':kind===1?fade(c.createLinearGradient(0,0,1600,0),[[0,'#020203'],[1,'#181819']]):fade(c.createLinearGradient(0,0,0,636),[[0,'#030303'],[.4,'#0d0d0d'],[.88,'#424242'],[1,'#90908e']])
 c.fillRect(0,0,1600,900)
 const stars=Array.from({length:kind===2?0:kind===1?335:690},()=>[rand()*1600,rand()*900,.53+rand()**5*2.05,rand()*6.28,1+Math.floor(rand()*4)])
 if(kind===0){
  for(const [radius,color,width,from,to] of [[341,'#5944ff',84,-1.57,.37],[325,'#285aff',27,-1.42,.4],[310,'#00dfff',11,-1.39,.21],[300,'#fa2727',18,-2.19,-.74],[299,'#764eff',11,-2.36,-1.75]]){
   c.globalCompositeOperation='lighter'
   for(let i=0;i<300;i++){
    const p=i/300,t=from+(to-from)*p
    c.globalAlpha=Math.min(1,7/width)*sin(p*PI)**1.25*.34
    glow(c,842+radius*cos(t),470+radius*sin(t),width,color)
   }
  }
  c.globalAlpha=1;c.globalCompositeOperation='source-over'
  const rc=rays.getContext('2d')
  glow(rc,980,903,357,'#2821aacc')
  glow(rc,1110,820,267,'#ff3355aa')
  const ribbon=(x0,x1,top,curve,thickness,palette)=>{
   for(let i=x0;i<x1;i++){
    const p=(i-x0)/(x1-x0),v=top(p),w=thickness(p)
    rc.globalAlpha=curve(p)
    rc.fillStyle=fade(rc.createLinearGradient(0,v,0,v+w),palette)
    rc.fillRect(i,Math.floor(v),1,Math.ceil(w)+1)
   }
  }
  rc.globalCompositeOperation='lighter'
  ribbon(0,628,p=>109+250*p,p=>1-p**3,p=>410-329*p,[[0,'#1120cc00'],[.36,'#082da9'],[.45,'#457ac8'],[.55,'#224ac5'],[1,'#0017dd00']])
  ribbon(0,830,p=>379+79*p,p=>1-p**5,p=>280-270*p,[[0,'#00009900'],[.38,'#0b2689'],[.49,'#3062ad'],[.62,'#00218333'],[1,'#00155200']])
  ribbon(0,946,p=>548-152*p+131*p**13,p=>Math.min(1,(1-p)*55),p=>1360*(1-p)+8,[[0,'#0610c300'],[.075,'#282cb0'],[.141,'#dc4538'],[.19,'#ffa073'],[.265,'#cc80b2'],[.337,'#578ad0'],[.365,'#8decb7'],[.404,'#1553cc'],[.59,'#101b84'],[1,'#090e5200']])
  ribbon(890,1600,p=>516-58*sin(PI*p)+65*p*p,p=>Math.min(1,p*2.8),p=>1350*(p+.15),[[0,'#062dfa00'],[.117,'#2642ba'],[.21,'#c24785'],[.26,'#ff6f51'],[.31,'#f1d566'],[.43,'#f05f63'],[.69,'#3322a0'],[1,'#02027c00']])
 }
 if(kind===2){
  for(let j=0;j<37;j++){
   c.beginPath();c.strokeStyle='hsl(42,65%,'+(37-j*.68)+'%)';c.lineWidth=4
   for(let x=0;x<=1600;x+=2)c.lineTo(x,620+j+sin(x*.024)*2+rand()*2)
   c.stroke()
  }
  for(let i=0;i<19000;i++){
   let x=rand()*1600,y=622+rand()*27
   c.fillStyle='hsla(42,74%,'+rand()*60+'%,.52)';c.fillRect(x,y,rand()*3,-rand()*7)
  }
 }
 c=dust.getContext('2d')
 let pix=c.createImageData(1600,900)
 for(let i=0;i<pix.data.length;i+=4){
  let z=rand()*255;pix.data[i]=pix.data[i+1]=pix.data[i+2]=z;pix.data[i+3]=kind===0?11:4
 }
 c.putImageData(pix,0,0)
 const put=(asset,x,y,w,h,flip=false)=>{
  if(flip){g.save();g.translate(x+w,y);g.scale(-1,1);g.drawImage(img[asset],0,0,w,h);g.restore()}
  else g.drawImage(img[asset],x,y,w,h)
 }
 return function render(t,mx=.5,my=.5,f=0){
  g.setTransform(canvas.width/1600,0,0,canvas.height/900,0,0)
  g.drawImage(base,0,0)
  const wind=(mx-.5)*f*47,lift=(my-.5)*f*17
  for(let [x,y,r,p,k] of stars){
   if(kind===0&&y>550)continue
   const l=.5+.47*sin(k*t+p+wind*.07)
   g.globalAlpha=l*(kind===1?.95:.64)
   circle(g,x,y,r,'#fafcff')
   if(r>1.55)glow(g,x,y,r*5,'#abbaff70')
  }
  g.globalAlpha=1
  if(kind===0){
   g.globalCompositeOperation='screen'
   g.globalAlpha=.81+.055*cos(t)
   g.drawImage(rays,0,0)
   g.globalAlpha=1
   m.globalCompositeOperation='copy';m.drawImage(rays,0,0)
   m.globalCompositeOperation='destination-in'
   const grad=m.createRadialGradient(943,521,0,943,521,1250)
   for(let j=0;j<=72;j++){
    const z=j/72,val=.05+.92*(.5+.5*cos(18*z-3*t-wind*.067))**4
    grad.addColorStop(z,'rgba(255,255,255,'+val+')')
   }
   m.fillStyle=grad;m.fillRect(0,0,1600,900)
   g.drawImage(temp,0,0)
   g.globalCompositeOperation='source-over'
  }else if(kind===1){
   const flight=(t/(2*PI)+.72)%1
   if(flight<.14){
    let p=flight/.14,x=950-p*655,y=15+p*256
    g.globalAlpha=.72*sin(PI*p)**2
    g.strokeStyle=fade(g.createLinearGradient(x,y,x+160,y-63),[[0,'white'],[1,'transparent']])
    g.lineWidth=1.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+160,y-63);g.stroke()
    glow(g,x,y,7,'white');g.globalAlpha=1
   }
   put('peak',1180+13*sin(t)+wind*.5,42+7*cos(t)+lift,476,1120)
   put('bank',310+13*sin(t),602,840,880)
   put('bank',578-16*cos(t)+wind*.35,531+7*sin(t),820,930,true)
   put('bank',-48+14*cos(t)+wind,362+9*sin(t)+lift,806,1080)
   put('front',1060+17*sin(t)+wind,473+8*cos(t),687,897)
  }else{
   put('wisp',-150+20*sin(t)+wind,402,573,220)
   put('wisp',1139+19*cos(t)+wind,399,600,220,true)
   put('tower',365+14*sin(t)+wind*.42,2+5*cos(t)+lift*.52,870,622)
   put('wisp',5+34*cos(t)+wind,456+5*sin(t),601,164)
   put('wisp',1000-34*sin(t)+wind,469+4*cos(t),705,146,true)
   g.save();g.translate(800,610);g.transform(1,0,.009*sin(2*t)+.006*sin(5*t)+wind*.001,1,0,0);put('coast',-435,-146,870,189);g.restore()
   m.drawImage(canvas,0,0,1600,900)
   for(let y=652;y<900;y++){
    let z=(y-652)/248
    let wave=sin(.54*y-t*4+.85*cos(y*.22+t*2))+sin(.97*y+3*t)+.46*sin(y*2.21+t*6)
    let ripple=f*cos(1.2*y-t*7)*exp(-(((y-690-174*my)/38)**2))
    let v=(.43+z*2.5)*wave+6*ripple
    g.drawImage(temp,0,650-246*z+v,1600,1.2,-15+v*1.16,y,1630,1)
   }
   g.fillStyle=fade(g.createLinearGradient(0,652,0,900),[[0,'#0b192155'],[1,'#090d13a0']]);g.fillRect(0,652,1600,248)
  }
  g.drawImage(dust,0,0)
 }
}
export function mount(canvas,kind,speed=1,strength=1){
 let active=true,id=0,t=0,px=.5,py=.5,x=.5,y=.5,f=0,target=0,last=0
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const controller=new AbortController(),opts={signal:controller.signal}
 function move(e){
  const rect=canvas.getBoundingClientRect()
  px=(e.clientX-rect.left)/rect.width;py=(e.clientY-rect.top)/rect.height
  target=Math.min(1.4,Math.max(0,strength))
 }
 canvas.addEventListener('pointermove',move,opts)
 canvas.addEventListener('pointerdown',move,opts)
 canvas.addEventListener('pointerleave',()=>target=0,opts)
 canvas.addEventListener('pointercancel',()=>target=0,opts)
 const img={}
 canvas.width=1920;canvas.height=1080
 Promise.all(Object.entries(assets).map(async ([name,url])=>{
  const im=new Image()
  im.src=url
  await im.decode()
  img[name]=im
 })).then(()=>{
  if(!active)return
  const draw=stage(canvas,kind,img,()=>document.createElement('canvas'))
  function tick(now){
   const dt=Math.min(.05,(now-last)/1000)
   const k=1-Math.exp(-dt*5)
   x+=k*(px-x);y+=k*(py-y);f+=k*(target-f)
   if(!reduced.matches)t=(t+dt*Math.max(0,speed)*Math.PI/6)%(2*Math.PI)
   draw(t,x,y,f);last=now
   id=requestAnimationFrame(tick)
  }
  tick(performance.now())
 })
 return ()=>{active=false;cancelAnimationFrame(id);controller.abort()}
}
