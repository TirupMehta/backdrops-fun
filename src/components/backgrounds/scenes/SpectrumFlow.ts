/**
 * Spectrum engine: seven fixed compositions drawn by one WebGL 2 fragment
 * shader. Selvedge is a full pane of fluted glass and fills any box; the rest
 * are 16:9. The camera, silhouettes and ring planes never move; only the
 * material inside them does, on a seamless six-second cycle. The pointer
 * lights whatever it passes over.
 *
 * Ported from the Spectrum zip. The shader is kept as written; the loop now
 * also stops on hidden tabs, as every scene in this library does.
 */
export const scenes = ["Perihelion", "Selvedge", "Cinder", "Calypso", "Vesper", "Duet", "Lucent"] as const;

export type Scene = (typeof scenes)[number];
const shaderSource = `float sat(float x){return clamp(x,0.0,1.0);}
float sq(float x){return x*x;}
float bell(float x){return exp(-x*x);}
float blob(vec2 p,float x,float y,float w,float h){return exp(-sq((p.x-x)/w)-sq((p.y-y)/h));}
vec2 rot(vec2 p,float a){return vec2(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a));}
float hash2(vec2 p){
 vec2 q=fract(p*vec2(.1031,.1030));
 float h=dot(q,q.yx+33.33);
 return fract((q.x+h)*(q.y+h));
}
float noise2(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y);
}
float grain(vec2 p){return hash2(floor(p*1080.0))+hash2(floor(p*900.0)+73.0)-1.0;}
vec3 stars(vec2 p,float t,float s){
 vec2 f=p*s,i=floor(f);
 float h=hash2(i);
 vec2 a=fract(f)-.16-.68*vec2(fract(h*123.1),fract(h*71.8));
 float r=dot(a,a);
 float k=h*h*h*(.62+.38*sin(2.0*t+h*170.0));
 float v=exp(-r*1800.0)+.14*exp(-r*192.0);
 if(h>.94)v+=.41*exp(-min(sq(a.x),sq(a.y))*4500.0-r*63.0);
 return vec3(.86,.91,1.0)*k*v;
}
vec2 whirl(vec2 p,vec2 origin,float size,float a){
 vec2 q=(p-origin)/size;
 return origin+rot(q,a*exp(-dot(q,q)))*size;
}
vec2 flow(vec2 p,float t){
 p.x+=.008*sin(t)+.015*cos(8.0*p.y+t);
 p=whirl(p,vec2(-.26,-.18),.138,4.8+1.35*sin(t));
 p=whirl(p,vec2(-.05,-.26),.091,-4.2+1.17*cos(t));
 p=whirl(p,vec2(.18,-.15),.149,5.1+1.31*cos(t));
 p=whirl(p,vec2(-.32,.033),.097,-4.5+.84*sin(t));
 p=whirl(p,vec2(.01,.065),.178,-3.5+1.05*sin(t));
 for(int i=0;i<5;i++){
   float k=13.0*exp2(float(i));
   p+=vec2(sin(k*p.y+sin(k*p.x)+.24*sin(t)),cos(k*p.x+sin(1.2*k*p.y)+.23*cos(t)))*(.72/k);
 }
 return p;
}
vec3 prism(float d,float w,float spread){
 float u=d/w;
 return vec3(bell(u+spread),bell(u),bell(u-spread));
}
vec3 glass(float d,float k,float t){
 float b=.52+.46*sin(k+t);
 vec3 c=prism(d,.006+.012*b,.97)*1.18;
 c+=prism(d+.038+.022*b,.046,1.14)*.31;
 c+=prism(d-.044,.0035,.89)*.73;
 c+=prism(d-.062-.014*b,.0015,.74)*.96;
 c+=prism(d-.071-.02*b,.001,.44)*.59;
 return c;
}
// The light behind the fluted glass: wide folds of blue with peach and white along their crests.
#define FLUTES 27.0
vec3 pane(vec2 p,float t){
 float k=p.x*3.5+.45*cos(2.2*p.x+.6);
 float v=(p.y-.17*sin(k)-.03*cos(k*2.0))/.40;
 float a=k+.88*v+.48*sin(k+v*1.7+t);
 float h=.5+.5*cos(a*1.52+t);
 float f=sin(v*2.1+.9*k+.6*cos(t)+.7*sin(a));
 float crest=bell((f-.39)*2.5);
 vec3 col=mix(vec3(.012,.026,.062),vec3(.13,.47,1.0),h*h*(1.6-.6*h));
 col+=mix(vec3(.98,.31,.15),vec3(.81,.47,.20),h)*crest;
 col+=vec3(.34,.21,.16)*bell((f-.08)*4.0)*h;
 return col;
}
vec3 surfaceColor(vec2 p,float clockTime){
 const float t=0.0; const vec2 m=vec2(0.0,0.0); // Hold the original camera and boundary equations at their opening pose.
 float g=grain(p);
#if SCENE == 1
 vec2 q=p-m*.055;
 float r=length(q);
 float angle=-2.23*exp(-r*r*10.0)+.14*sin(t)+.07*cos(t+5.0*r);
 vec2 v=rot(q,-.35+angle);
 float x=v.x,y=v.y;
 float a=bell((y+.035)/(.07+.19*abs(x)));
 float b=bell((y-.085)/(.24+.05*cos(t+x*5.0)));
 float l=bell((y+.087)/(.038+.06*abs(x)));
 float h=.5+.5*cos(8.0*x-2.0*clockTime);
 vec3 col=vec3(.066,.065,.079)+vec3(.058,.098,.22)*b;
 col+=vec3(.18,.32,.54)*b*(.49+.37*cos(x*4.0+t)) +vec3(.08,.11,.16)*a;
 col+=mix(vec3(1.14,.30,-.21),vec3(.42,.54,.75),smoothstep(.29,.69,abs(x)))*l*(.72+.33*h);
 col+=vec3(.31,.4,.35)*bell(r/.205)+vec3(.1,.27,.17)*blob(v,.31,.014,.22,.07);
 col+=vec3(.17,.24,.37)*blob(v,-.55,.04,.36,.18);
 col+=stars(p,clockTime,14.0)+stars(p,clockTime,44.0)*.32;
 float stream=37.0*x-2.0*clockTime+5.0*sin(23.0*y-6.0*x);
 float flecks=noise2(vec2(3.0*cos(stream),175.0*y+sin(stream)));
 col+=vec3(.21,.23,.31)*a*(.45+.55*cos(stream))*flecks;
 col+=vec3(.49,.24,.086)*l*sq(sq(.5+.5*cos(18.0*x-clockTime+17.0*y)));

 return col+g*(.066+.114*b);
#endif
#if SCENE == 2
 // Fixed vertical flutes. Each is a cylinder that squeezes a wide slice of the light into its own width.
 float rib=fract(p.x*FLUTES)-.5;
 float bend=rib*(.105+.10*rib*rib);
 vec3 col;
 col.r=pane(vec2(p.x+bend*.93,p.y),clockTime).r;
 col.g=pane(vec2(p.x+bend,p.y),clockTime).g;
 col.b=pane(vec2(p.x+bend*1.07,p.y),clockTime).b;
 float lum=dot(col,vec3(.3,.5,.2));
 float rim=sq(sq(2.0*rib));
 col*=1.04-.62*rim;
 col+=(vec3(.05,.08,.13)+col*.42)*bell((rib+.33)*13.0);
 col+=vec3(.55,.72,1.0)*(.05+.26*lum)*bell((rib-.44)*30.0);
 return col+g*(.022+.03*lum);
#endif
#if SCENE == 3
 vec2 q=(p-vec2(.074,.015)-m*.058)*.84;
 float R=.286,r=length(q),D=r-R;
 float light=sat(.49+(q.x*.55-q.y*.78)/R+.11*sin(t));
 vec3 col=vec3(.054,.052,.059)+vec3(.28,.31,.33)*blob(q,.53,-.15,.63,.25);
 col+=vec3(.42,.11,.025)*light*light*exp(-abs(D)*47.0);
 vec2 v=rot(q,.38+.035*sin(t)+m.y*.056);
 float e=.183+.016*cos(t)+m.x*.026;
 float b=length(vec2(v.x,v.y/e));
 float a=atan(v.y/e,v.x);
 float mask=max(smoothstep(-.001,.001,D),smoothstep(-.002,.002,v.y));
 float only=1.0-smoothstep(-.001,.001,D);
 vec3 night=vec3(.063,.047,.056)+vec3(.16,.038,.013)*light*exp(-abs(D)*16.0);
 night+=vec3(.31,.025,.006)*bell((v.y-.121)/.088)*sat(.5+v.x);
 col=mix(col,night,only);
 float side=.5+.5*cos(a*3.0-2.0*clockTime+2.0*sin(85.0*b));
 float u=b-.543;
 float nearSide=.56+.44*smoothstep(-.05,.05,v.y);
 float mainBand=bell(u*37.0)*(.65+.35*side);
 float line=bell((u+.008)*124.0)+.68*bell((u-.017)*197.0)+.3*bell((u+.042)*270.0);
 float dust=bell((b-.862)*7.3);
 float lane=floor(b*310.0);
 float count=100.0+floor(hash2(vec2(lane,3.0))*89.0);
 float travel=fract(a*.159154943)*count-clockTime*.159154943*(5.0+floor(12.0*hash2(vec2(lane,2.0))))+lane*.46;
 float id=fract(floor(travel)/count);
 float fleck=hash2(vec2(floor(id*count+.5),lane));
 float sparks=bell((fract(travel)-.5)*5.0)*bell((fract(b*310.0)-.5)*3.3)*smoothstep(.63,.97,fleck);
 float hot=.65+.35*cos(a*2.0+clockTime);
 vec3 rings=vec3(1.0,.11,.027)*(.68*bell(u*11.0)+mainBand)+vec3(1.0,.79,.32)*(line+.67*mainBand);
 rings+=vec3(.97,.19,.072)*dust*(.36+.69*hot)+vec3(1.0,.52,.24)*bell((b-.817)*15.0)*hot;
 rings+=vec3(.99,.51,.4)*sparks*bell((b-1.02)*4.7)*(.73+.27*sin(90.0*a+3.0*clockTime));
 rings+=vec3(.65,.054,.02)*bell((b-1.46)*81.0);
 col+=rings*mask*nearSide*(.77+.23*cos(a-clockTime));
 col+=vec3(1.0,.64,.31)*light*(.44*exp(-abs(D)*71.0)+1.47*bell(D*390.0));
 return col+.015*g;
#endif
#if SCENE == 4
 vec2 q=p-vec2(.35,.124)-m*.064;
 vec2 v=rot(q,-.47+.028*sin(t)+m.y*.049);
 float r=length(q),R=.565;
 float z=sqrt(sat(1.0-sq(r/R)));
 vec3 col=vec3(.005,.034,.085)+vec3(.085,.027,.12)*bell((p.y+.45*p.x+.32)*19.0)+.25*stars(p,clockTime,23.0);
 if(r<R){
   vec2 f=flow(vec2(v.x,v.y*1.65-.12*z),clockTime);f.y=(f.y+.12*z)/1.65-.12*z;
   float u=f.y;
   float silk=noise2(f*vec2(15,260));
   float h=sin(65.0*u+.65*silk);
   vec3 body=vec3(.055,.081,.24)+vec3(.0,.31,.58)*bell((u+.39)*6.0);
   body+=vec3(.08,.11,.18)*(.5+.5*h);
   body+=vec3(.79,.28,.21)*bell((u+.232)*25.0);
   body+=vec3(.85,.42,.18)*bell((u+.118)*15.0);
   body+=vec3(.04,.28,.28)*bell((u+.195)*30.0);
   body+=vec3(.57,.11,.25)*bell((u+.301)*57.0);
   body*=.85+.23*silk+.045*cos(790.0*u);
   body*=.22+.78*smoothstep(-.2,.2,-v.y);
   body+=vec3(.39,.05,.21)*sat(v.x+.53);
   body+=vec3(.57,.21,.22)*exp(-z*6.0);
   col=body;
 }
 float b=length(vec2(v.x,v.y/(.233+.012*cos(t))));
 float mask=max(smoothstep(R-.001,R+.001,r),smoothstep(-.002,.002,v.y));
 float a=atan(v.y*4.0,v.x);
 float lines=.94+.039*sin(b*501.0)+.05*sin(b*1722.0)+.036*cos(b*333.0+a*4.0-2.0*clockTime);
 float arc=.5+.5*cos(21.0*a-4.0*clockTime+13.0*sin(b*89.0));
 lines+=.19*sq(sq(arc))+.09*sin(9.0*a-clockTime);
 float density=smoothstep(.72,.92,b)*(1.0-smoothstep(1.141,1.146,b));
 density*=1.0-.8*bell((b-1.055)*93.0)-.81*bell((b-1.115)*400.0);
 vec3 ring=mix(vec3(1.0,.54,.18),vec3(1.0,.11,.44),sat(v.x+.4))*(.53+.57*bell((b-.96)*9.4));
 col=mix(col,ring*lines,density*mask);
 return col+.021*g;
#endif
#if SCENE == 5
 vec2 q=p-vec2(.385,.14)-.056*m;
 float r=length(q),R=.595;
 vec3 col=vec3(.008,.005,.012);
 float light=sat(.38-q.y-.57*q.x);
 if(r<R){
   float z=sqrt(sat(1.0-sq(r/R)));
   vec2 v=rot(q,.51+.05*m.y);
   vec2 f=flow(vec2(v.x*.82,v.y*1.38-.23*z+.17),clockTime);
   float u=f.y+.027*noise2(f*27.0);
   float fine=.5+.5*sin(295.0*u+3.0*sin(73.0*u));
   float h=.5+.5*sin(101.0*u+fine);
   float k=bell((q.y+.05)*3.3);
   col+=vec3(.09,.012,.19)*(.35+h)+vec3(.13,.02,.21)*fine*h;
   col+=vec3(.015,.29,.97)*bell((u-.057)*23.0)*(.4+.7*h);
   col+=vec3(.26,.02,.74)*bell((u-.28)*12.0)*h;
   col+=vec3(.91,.026,.062)*smoothstep(.14,.54,-q.y+.19*q.x+.09*h);
   col+=vec3(.91,.12,.015)*bell((u+.38)*32.0)*(.4+.7*fine);
   col*=.19+.86*sat(.74+q.x+.53*k);
   col+=vec3(1.0,.51,.025)*light*exp(-z*3.7);
   col+=vec3(.83,.1,.009)*light*light*light*(1.0-z);
   col+=vec3(.46,.18,.012)*light*bell((r-R)*112.0);
 }else col+=vec3(.082,.016,.005)*light*exp((R-r)*38.0);
 return col+.009*g;
#endif
#if SCENE == 6
 vec2 q=rot(p-m*.053,.18+.06*sin(t));
 float x=abs(q.x)-.064-.028*cos(t)-.044*m.x;
 float s=q.x<0.0?-1.0:1.0;
 float y=q.y+.046*s-.095*sin(3.0*x+.43*sin(t))*s;
 float w=.12+.14*x+.037*sin(5.0*x+t+s);
 float bend=.88*y*y/(w+.15)+.08*sin(9.0*y+t)*y;
 float d=bend-x;
 float f=sin(5.0*x-1.7*s+.78*sin(clockTime));
 float u=d+.155+.065*f+.1*y*s;
 vec3 col=glass(u,9.0*y+s,s*clockTime)*(.59+.38*cos(6.0*y-clockTime));
 col+=glass(-d-.055,6.0*x,-clockTime)*.31;
 col+=prism(d,.002,.96)*1.1;
 col+=prism(d+.032,.006,.72)*.56;
 col+=prism(d+.025+.3*x+.074*f,.014,.97)*.76;
 col+=prism(d+.056+.42*x+.13*f,.068,1.25)*.18;
 return col*(1.0-smoothstep(.0,.004,d));
#endif
#if SCENE == 7
 vec2 q=rot(p-m*.053,-.23+.045*sin(t));
 float x=q.x,y=q.y;
 float k=3.75*x+.41*sin(t)+.48*m.x;
 float center=.083-.178*cos(k)-.059*sin(k*2.0+.42*cos(t));
 float thick=.30+.083*sin(k+.43*sin(t))+.105*x;
 float v=(y-center)/thick;
 float z=sqrt(sat(1.0-v*v));
 float a=4.5*x+.23*sin(clockTime);
 float f=v-.46*sin(a-.62*z)+.18*cos(2.0*a+v+.64*sin(clockTime))+.26;
 float h=.5+.5*sin(4.0*x+clockTime);
 vec3 col=vec3(.004,.007,.022);
 col+=prism(f,.057+.07*h,-.54)*1.84;
 col+=prism(f-.14,.19,-1.1)*.32;
 col+=prism(f+.03,.31,-.67)*.21;
 col+=prism(v+.82+.18*sin(a+z),.09,-1.2)*.52;
 col+=prism(v-.77-.21*sin(a+z+clockTime),.13,.9)*.39;
 col+=prism(v+.98,.024,.81)*(.46+.43*cos(7.0*x-clockTime));
 col+=prism(v-.971,.008,.53)*.63;
 col+=prism(v+.94,.006,.53)*.85;
 col+=prism(v-.61*cos(a+z+.21*cos(clockTime))-.12,.006,.42)*.32;
 col+=vec3(.0,.11,.77)*bell((v-.76*sin(a+.71*z))*5.0)*h;
 return col*(1.0-smoothstep(.994,1.0,abs(v)));
#endif
}

// Apply cursor lighting after the animated material pass.
vec3 art(vec2 p,float phaseTime,vec2 cursor){
 vec3 rgb=surfaceColor(p,phaseTime);
 float u=phaseTime;
 float key=0.0;
 float fill=0.0;
#if SCENE == 1
 vec2 v=rot(p,-.35-2.23*exp(-dot(p,p)*10.0)+.07*cos(5.0*length(p)));
 key=cos(7.0*v.x-u)*bell((v.y+.087)/.122);
 fill=sin(5.0*v.x+u);
#endif
#if SCENE == 2
 key=cos(3.5*p.x+2.2*p.y-u);
 fill=sin(7.0*p.x+4.0*p.y-2.0*u);
#endif
#if SCENE == 3
 vec2 v=rot(p-vec2(.074,.015),.38);
 float a=atan(v.y/.199,v.x);
 key=cos(a*2.0-u);
 fill=sin(4.0*a-2.0*u);
#endif
#if SCENE == 4
 vec2 v=rot(p-vec2(.35,.124),-.47);
 key=cos(8.0*v.x-2.0*v.y-u);
 fill=sin(19.0*v.y+5.0*v.x+u);
#endif
#if SCENE == 5
 vec2 v=rot(p-vec2(.385,.14),.51);
 key=sin(7.0*v.x+4.0*v.y-u);
 fill=cos(16.0*v.y+7.0*v.x-2.0*u);
#endif
#if SCENE == 6
 vec2 v=rot(p,.18);
 key=cos(8.0*v.y+(v.x<0.0?u:-u));
 fill=sin(9.0*abs(v.x)-2.0*u);
#endif
#if SCENE == 7
 key=sin(6.0*p.x-2.0*p.y-u);
 fill=cos(11.0*p.x+5.0*p.y-2.0*u);
#endif
 float target=blob(p,cursor.x*.888889,cursor.y*.5,.235,.235)*sat(length(cursor)*5.0);
 float mask=smoothstep(.12,.46,max(rgb.x,max(rgb.y,rgb.z)));
 vec3 gain=vec3(.092,.08,.065)*key+vec3(.045,.01,-.044)*fill+vec3(.31,.34,.41)*target;
 return rgb*(1.0+mask*gain);
}
`

export function mount(canvas: HTMLCanvasElement, scene: Scene = 'Perihelion', fill = false): () => void {
 const context=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false})
 if(!context) throw new Error('This backdrop requires WebGL 2.')
 const gl: WebGL2RenderingContext = context
 const program=gl.createProgram()!
 function shader(type: number, src: string){
   const obj=gl.createShader(type)!
   gl.shaderSource(obj,src)
   gl.compileShader(obj)
   if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(obj) ?? 'Shader error')
   gl.attachShader(program,obj)
   gl.deleteShader(obj)
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
 void main(){
   vec2 corner=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
   gl_Position=vec4(corner*2.0-1.0,0.0,1.0);
 }`)
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 #define SCENE ${scenes.indexOf(scene)+1}
 uniform vec2 size,pointer;
 uniform float phase;
 out vec4 frag;
 ${shaderSource}
 void main(){
   vec2 p=(gl_FragCoord.xy-size*.5)/size.y;
   frag=vec4(art(vec2(p.x,-p.y),phase,pointer),1.0);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program) ?? 'Link error')
 gl.useProgram(program)
 const size=gl.getUniformLocation(program,'size'),pointer=gl.getUniformLocation(program,'pointer'),phase=gl.getUniformLocation(program,'phase')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let x=0,y=0,dx=0,dy=0,last=performance.now(),elapsed=0,raf=0,visible=true
 function point(e: PointerEvent){
   const r=canvas.getBoundingClientRect()
   dx=2*(e.clientX-r.left)/r.width-1
   dy=2*(e.clientY-r.top)/r.height-1
 }
 function leave(){dx=dy=0}
 function resize(){
   const width=Math.min(2560,Math.max(16,Math.round(canvas.clientWidth*(devicePixelRatio||1)/16)*16))
   canvas.width=width
   canvas.height=fill&&canvas.clientWidth?Math.max(16,Math.round(width*canvas.clientHeight/canvas.clientWidth)):width*9/16
   gl.viewport(0,0,width,canvas.height)
   gl.uniform2f(size,width,canvas.height)
 }
 function tick(now: number){
   const dt=Math.min(80,Math.max(0,now-last))
   last=now
   if(!reduce.matches)elapsed+=dt
   const ease=1-Math.exp(-dt/220)
   x+=(dx-x)*ease;y+=(dy-y)*ease
   gl.uniform2f(pointer,x*(canvas.width/canvas.height)*9/16,y)
   gl.uniform1f(phase,elapsed%6000*Math.PI/3000)
   gl.drawArrays(gl.TRIANGLES,0,3)
   raf=requestAnimationFrame(tick)
 }
 // Draw only while on screen and the tab is in front. `last` is reset on the
 // way back in, so a long pause never arrives as one huge step.
 function sync(){
   cancelAnimationFrame(raf)
   raf=0
   if(!visible||document.hidden)return
   last=performance.now()
   raf=requestAnimationFrame(tick)
 }
 const ro=new ResizeObserver(resize)
 const io=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()})
 ro.observe(canvas);io.observe(canvas)
 const events: [string, EventListener][] = ([['pointermove',point],['pointerdown',point],['pointerleave',leave],['pointercancel',leave]] as const).map(([k,fn])=>[k,fn as EventListener])
 for(const [key,fn] of events)canvas.addEventListener(key,fn)
 document.addEventListener('visibilitychange',sync)
 reduce.addEventListener('change',sync)
 resize();tick(last)
 return ()=>{
   cancelAnimationFrame(raf);io.disconnect();ro.disconnect()
   document.removeEventListener('visibilitychange',sync)
   reduce.removeEventListener('change',sync)
   for(const [key,fn] of events)canvas.removeEventListener(key,fn)
   gl.deleteProgram(program)
 }
}
