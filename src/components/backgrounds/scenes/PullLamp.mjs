// A damped, elastic pendant in a 1920 by 1080 scene.
// A single renderer drives the web component and the frame-accurate video.
export function pendant(canvas,makeCanvas,initialOn=false,notify=()=>{}){
 const {sin,cos,exp,PI,atan2,abs,min,max,hypot,tanh}=Math;
 const c=canvas.getContext("2d",{alpha:false});
 const clamp=(v,a=0,b=1)=>max(a,min(b,v));
 const smooth=v=>(v=clamp(v),v*v*(3-2*v));
 const sq=v=>v*v;
 const axis=960, rest=143, height=176, threshold=69;
 let x=0,y=0,vx=0,vy=0,theta=0,omega=0,tx=0,ty=0;
 let light=+initialOn,hot=0,on=initialOn,grab=null,armed=false,over=0,hover=false,slack=0,sv=0;
 const beam=makeCanvas(1080,1060),bc=beam.getContext("2d");
 const data=bc.createImageData(1080,1060);
 let seed=8726;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 // Soft penumbra and scattering through a slightly cool haze.
 for(let j=0;j<1060;j++){
   let d=j-140,w=max(0,d),f=w/790,fade=1-smooth((f-.54)/.57);
   for(let i=0;i<1080;i++){
     const u=abs(i-540);
     let l=0;
     if(d>=-12){
       const edge=.5+.5*tanh((99+w*.21-u)/(9+w*.21));
       const core=exp(-sq(u/(68+w*.245)));
       l=fade*(edge*(61+127*core)*exp(-w/208)+18*exp(-w/485)*core+26*core*exp(-sq((w-64)/95)))*smooth((d+12)/19);
     }
     l+=29*exp(-sq(u/140)-sq(d/96))+10*exp(-sq(u/235)-sq(d/217));
     l=(l+(rand()-.5)*min(5,l*.26))*smooth((530-u)/90)*smooth(j/120)*smooth((1060-j)/130);
     const k=(j*1080+i)*4;
     data.data[k]=l*.98;data.data[k+1]=l*.99;data.data[k+2]=l*1.025;data.data[k+3]=255;
   }
 }
 bc.putImageData(data,0,0);
 function line(points,width,color){
   c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...points[0]);
   for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.stroke()
 }
 function stops(g,list){for(const [p,color] of list)g.addColorStop(p,color);return g}
 function oval(X,Y,w,h,color){c.fillStyle=color;c.beginPath();c.ellipse(X,Y,w,h,0,0,2*PI);c.fill()}
 function shade(){
   const L=clamp(light+hot*.3),edge=.035+over*.11+L*.15;
   c.beginPath();c.moveTo(-101,height);
   c.bezierCurveTo(-100,128,-85,48,-34,13);
   c.bezierCurveTo(-24,5,-24,1,-19,0);
   c.lineTo(19,0);c.bezierCurveTo(24,1,24,5,34,13);
   c.bezierCurveTo(85,48,100,128,101,height);
   c.bezierCurveTo(64,height+9,-64,height+9,-101,height);
   c.closePath();
   let metal=stops(c.createLinearGradient(-101,0,101,0),[
     [0,'#22262c'],[.035,'#424850'],[.095,'#424a57'],[.195,'#141820'],[.29,'#08090c'],[.46,'#010103'],[.6,'#050507'],[.75,'#101217'],[.872,'#323947'],[.95,'#424a57'],[1,'#161b23']]);
   c.fillStyle=metal;c.fill();c.save();c.clip();
   // Curved studio reflections follow the spun metal shell.
   for(let k of [-1,1]){
     let grad=c.createRadialGradient(k*40,202,0,k*40,202,186);
     stops(grad,[[0,'#11182600'],[.56,'#05081000'],[.78,'#42495412'],[.92,'#292d3513'],[1,'#090d1000']]);
     c.fillStyle=grad;c.fillRect(-108,0,216,205)
   }
   let gloss=stops(c.createLinearGradient(0,0,0,height),[[0,'#0000008c'],[.35,'#00000017'],[.77,'#00000000'],[1,'rgba(192,205,223,'+edge+')']]);
   c.fillStyle=gloss;c.fillRect(-103,0,206,190);
   c.restore();
   c.strokeStyle='rgba(156,174,194,'+(.10+.16*over)+')';c.lineWidth=1.15;c.stroke();
   // Recessed diffuser, rolled outer rim, and a thin inner lip.
   oval(0,height,101,12.8,stops(c.createLinearGradient(-101,0,101,0),[[0,'#454d5b'],[.26,'#242832'],[.52,'#797e88'],[.8,'#363d47'],[1,'#525a62']]));
   oval(0,height-.75,98,10.8,'#06070a');
   oval(0,height+.7,94,8.9,stops(c.createLinearGradient(-94,0,94,0),[[0,'#090a0b'],[.46,'#1c2026'],[.8,'#0e1015'],[1,'#030406']]));
   if(L>.0001){
     c.save();c.globalAlpha=L;
     oval(0,height,100.5,12.1,'#d7dde2');
     oval(0,height-.8,98.5,10.8,stops(c.createLinearGradient(-98,0,98,0),[[0,'#7d858b'],[.15,'#c2c9d0'],[.42,'#f7ffff'],[.53,'white'],[.75,'#e1e9eb'],[1,'#828a92']]));
     c.globalCompositeOperation='lighter';
     c.scale(1,.245);
     const g=stops(c.createRadialGradient(0,height/.245,0,0,height/.245,155),[[0,'#ffffff92'],[.54,'#d9f4ff18'],[1,'#ffffff00']]);
     oval(0,height/.245,155,155,g);c.restore();
   }
 }
 function paint(){
   c.setTransform(canvas.width/1920,0,0,canvas.height/1080,0,0);
   c.fillStyle='#000';c.fillRect(0,0,1920,1080);
   let h=rest+y;
   c.lineCap='round';
   if(light>.0001){
     c.save();c.translate(axis+x,h);c.rotate(theta);
     c.globalAlpha=clamp(light*.88+hot*.11);c.drawImage(beam,-540,height-140);
     c.restore()
   }
   // Load-bearing wires and the coiled power lead share the same two anchors.
   for(let i of [-1,0,1]){
     let a=axis+i*17,b=axis+x+cos(theta)*i*17;
     let q=[];
     for(let j=0;j<=24;j++){
       let v=j/24;q.push([a+(b-a)*v+slack*sin(PI*v),-7+v*(h+10+i*17*sin(theta))])
     }
     line(q,i===0?4:2.5,i===0?'#191c21':'#30343a');
     line(q.map(([X,Y])=>[X-.65,Y]),.7,i===0?'#51555a':'#484d55');
   }
   let last=null;
   for(let j=0;j<=90;j++){
     let u=j/90,phi=u*6.25-.65+slack*.016;
     let w=(31-11*clamp(y/180))*sin(PI*u)**.68;
     let p=[axis+x*u+slack*sin(PI*u)+w*sin(phi),-10+(h+14)*u];
     if(last){line([last,p],3,'#070809');line([last,p],1.13,'rgba(130,137,147,'+(.48+.32*cos(phi))+')')}
     last=p
   }
   c.save();c.translate(axis+x,h);c.rotate(theta);
   c.fillStyle=stops(c.createLinearGradient(-21,0,21,0),[[0,'#292e37'],[.19,'#16191d'],[.65,'#060709'],[1,'#282b31']]);
   c.fillRect(-20,-6,40,12);shade();c.restore();
 }
 function step(dt){
   let n=max(1,Math.ceil(dt*180)),ds=dt/n;
   for(let i=0;i<n;i++){
     const drag=!!grab;
     const ax=(tx-x)*(drag?580:42)-vx*(drag?42:5.9);
     const ay=(ty-y)*(drag?810:196)-vy*(drag?51:13.6)-min(0,y)*150;
     vx+=ax*ds;vy+=ay*ds;x+=vx*ds;y+=vy*ds;
     let aim=-atan2(x,rest+y)*.72;
     omega+=((aim-theta)*108-omega*9-.00063*ax)*ds;theta+=omega*ds;
     sv+=(-slack*174-sv*9-ax*.19)*ds;slack+=sv*ds;
     light+=((on?1:0)-light)*(1-exp(-ds*(on?21:9)));
     hot*=exp(-ds*6);over+=((hover||drag?1:0)-over)*(1-exp(-ds*11));
   }
 }
 function toggle(){
   on=!on;hot=on?.85:0;notify(on)
 }
 function down(X,Y){if(!grab){grab={X,Y,x,y};tx=x;ty=y;armed=false}}
 function move(X,Y){
   if(!grab)return;
   const d=max(0,Y-grab.Y);
   tx=clamp(grab.x+125*tanh((X-grab.X)/145),-145,145);
   ty=clamp(grab.y+239*(1-exp(-d/213)),-15,250);
   if(ty>=threshold)armed=true;
 }
 function release(cancel=false){
   if(!grab)return;
   if(armed&&!cancel)toggle();
   if(armed)vy=min(vy,-175);
   grab=null;armed=false;tx=ty=0;
 }
 function tap(){if(grab)return;vy=1250;toggle()}
 return {paint,step,down,move,release,tap,hover:v=>hover=v,get on(){return on},get active(){return !!grab},
   get settled(){return !grab&&abs(x)+abs(y)+abs(vy)+abs(vx)+abs(theta*100)+abs(omega*100)+abs(sv)+abs(slack)+hot*100+abs(light-(on?1:0))*1000+abs(over-(hover?1:0))*100<.04},
   get center(){return [axis+x-95*sin(theta),rest+y+95*cos(theta)]}}
}

// Accessible pointer, touch and keyboard input. Sleep when the spring settles.
export function mountLamp(canvas,initialOn=false,onChange=()=>{}){
 const surface=(w,h)=>{const el=document.createElement("canvas");el.width=w;el.height=h;return el}
 const lamp=pendant(canvas,surface,initialOn,v=>{
   canvas.setAttribute("aria-pressed",String(v));onChange(v)
 })
 let raf=0,last=0,id=null,origin=null,moved=0;
 const abort=new AbortController(), signal=abort.signal;
 const on=(event,fn)=>canvas.addEventListener(event,fn,{signal});
 function tick(now){
   const dt=last?Math.min(.045,(now-last)/1000):1/60;
   last=now;lamp.step(dt);lamp.paint();
   if(lamp.settled){raf=0;last=0}else raf=requestAnimationFrame(tick)
 }
 function run(){if(!raf)raf=requestAnimationFrame(tick)}
 function point(e){
   const box=canvas.getBoundingClientRect(),sx=1920/box.width,sy=1080/box.height;
   const x=(e.clientX-box.left)*sx,y=(e.clientY-box.top)*sy;
   const [cx,cy]=lamp.center;
   return {x,y,hit:Math.abs(x-cx)<Math.max(127,27*sx)&&Math.abs(y-cy)<Math.max(120,27*sy)}
 }
 function hover(v){
   lamp.hover(v);
   canvas.style.cursor=lamp.active?"grabbing":v?"grab":"default";
   run()
 }
 on("pointerdown",e=>{
   if(id!==null||e.button!==0)return;
   const p=point(e);
   if(!p.hit)return;
   e.preventDefault();id=e.pointerId;origin=e;moved=0;
   canvas.setPointerCapture(id);lamp.down(p.x,p.y);hover(true)
 });
 function track(e){
   const p=point(e);
   moved=Math.max(moved,Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY))
   lamp.move(p.x,p.y);run()
 }
 on("pointermove",e=>{
   if(id===null){if(e.pointerType!=="touch")hover(point(e).hit)}
   else if(e.pointerId===id)track(e)
 });
 function finish(e,cancel){
   if(id===null||e.pointerId!==id)return;
   if(!cancel)track(e);
   id=null;
   const tap=!cancel&&moved<5;
   lamp.release(cancel||tap);if(tap)lamp.tap();
   hover(false)
 }
 on("pointerup",e=>finish(e,false));
 on("lostpointercapture",e=>finish(e,true));
 on("pointercancel",e=>finish(e,true));
 on("pointerleave",()=>{if(id===null)hover(false)});
 on("keydown",e=>{
   if(e.code==="Space"||e.key==="Enter"){
     e.preventDefault();if(!e.repeat){lamp.tap();run()}
   }
 });
 on("click",e=>{if(e.detail===0&&!e.pointerType){lamp.tap();run()}});
 canvas.setAttribute('aria-pressed',String(initialOn));lamp.paint()
 return ()=>{cancelAnimationFrame(raf);abort.abort()}
}
