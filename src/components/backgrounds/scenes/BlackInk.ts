/* eslint-disable prefer-const -- ported from the collection zip, kept as written */
/**
 * Black Ink: four scenes drawn in white on pure black, at a 1920×1080 design
 * size that is scaled to whatever canvas it is given. `phase` runs 0 to 1 over
 * the eight-second loop. Seeded, so the dust and stars are the same every run.
 *
 * Scenes: 1 Quarter Turn, 2 Event Horizon. 0 and 3 (Terminal Cat, Thinker) are
 * no longer sold but the indices are left as-is so 1 and 2 don't shift.
 */
export function drawInk(ctx: CanvasRenderingContext2D, scene: 0 | 1 | 2 | 3, phase: number) {
 const {sin,cos,PI,abs,sqrt,floor,min,max,exp}=Math,T=2*PI,t=phase*T;
 const clamp=(u:number)=>min(1,max(0,u)),ease=(u:number)=>(u=clamp(u),u*u*u*(10-15*u+6*u*u));
 let seed=7103;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 ctx.save();ctx.scale(ctx.canvas.width/1920,ctx.canvas.height/1080);
 ctx.fillStyle='black';ctx.fillRect(0,0,1920,1080);
 ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle='white';ctx.fillStyle='white';
 function dot(x:number,y:number,r:number,a=1){ctx.globalAlpha=a;ctx.beginPath();ctx.arc(x,y,r,0,T);ctx.fill();ctx.globalAlpha=1}
 function glyph(s:string,x:number,y:number,size=23,color='#f8f8f7'){
   ctx.fillStyle=color;ctx.font='bold '+size+'px Menlo, "Courier New", monospace';ctx.fillText(s,x,y)
 }
 if(scene===0){
   // Terminal cat. Keep spaces at their original character coordinates.
   const cat=[
"                                      .-''-.",
"                                    .'      :",
"                        i         .'    .   |",
"                        |\\       J     :    i",
"                        |  :    .'     ''    \\",
"                        J   \\.-'  ,    ,      :",
"                  _,.-'  .-' ''              J",
"                ,'    ,   ,    /      .  :   ,",
"              _/    /        ,       /   .  ;",
"             J,    , .   ,         .     J /",
"            /     /  _     .              J",
"          ,'     , ( EYE )  `.  .      .'' :",
"        .'         ''          .   ,      \\",
"      (''.  *            l                 :",
"      :l/         ._-'      .    ,         \\",
"      |Y  .'  /  /''.._          .    .    >",
"      |:   /   /       '-.                 \\",
"      ; :                 ''-.             \\",
"      :J.  \\       /     ,-   L       ,    ':",
"       \\    \\___, . .                       \\",
"        \\                 .                 \\",
"         \\              ''''-.____, '    \\   \\",
"          ''''-._                         |",
"                 \\_,-'                \\   \\",
"                  .   .   ,'           \\   \\",
"                  |  ;   /        .    ,    7",
"                  | , '                     <",
"                  |       /         l  )     \\",
"                  :         ,        b   .    r",
"                   )   ,    ,      \\   s   .   \\",
"                   J                            \\",
"                  /'     /             .    \\   |",
"                 ,                         .    l"];
   const sec=((phase+.415)%1)*8,blink=abs(sec-2.46)<.11||abs(sec-5.96)<.09;
   const breath=sin(t*2),ear=exp(-(((sec-4.2)*6)**2))*sin(24*(sec-4.2));
   const prompt=(y:number,dir:string,command:string)=>{
     let x=316;
     for(let [s,color] of [['lbs@eb','#9eaa48'],[':','#ddd'],[dir,'#538abe'],['$ '+command,'white']]){
       glyph(s,x,y,25,color);x+=ctx.measureText(s).width
     }return x
   };
   prompt(112,'~','cd art/ascii/');
   let cmd='cat cat.txt',progress=clamp(sec*1.08)*clamp((8-sec)*3.2);
   const end=prompt(145,'~/art/ascii',cmd.slice(0,floor(progress*cmd.length)));
   ctx.globalAlpha=1;
   ctx.save();ctx.translate(766,240);ctx.rotate(.014*sin(t)+.01*sin(2*t));
   cat.forEach((line,j)=>{
     let y=j*21+breath*4*(1-j/32),x=0;
     if(j<7)x+=ear*(7-j)*2.8;
     if(j===11)line=line.replace('EYE',blink?'---':sec>3.3&&sec<5.8?'s>)':'<s>');
     glyph(line,x,y,22)
   });
   ctx.restore();
   ctx.globalAlpha=ease((8-sec)/.3);let lines=["Why isn't","PETSCII-ASCII","a thing"];
   for(let j=0;j<3;j++)glyph(lines[j].slice(0,max(0,floor((sec-1.1)*17)-[0,9,22][j])),443,333+28*j,27);
   if(sec>2.8){glyph('\\',625,435);glyph('\\',639,456)}
   ctx.globalAlpha=1;
   const b=sec>1&&sec<7.68?prompt(984,'~/art/ascii',''):end;
   if(cos(12*t)>.05){ctx.fillStyle='#eee';ctx.fillRect(b+2,sec>1&&sec<7.68?964:125,13,23)}
 }
 if(scene===1){
   // Rotate whole layers in object space, then project the solid cubies.
   function rotate(p:number[],k:number,a:number):number[]{
     let q=p.slice(),i=(k+1)%3,j=(k+2)%3;
     q[i]=cos(a)*p[i]-sin(a)*p[j];q[j]=cos(a)*p[j]+sin(a)*p[i];return q
   }
   const stage=phase*6,axis=[2,1,0,2,0,1][floor(stage)%6],side=[1,-1,1,1,-1,1][floor(stage)%6];
   const turn=side*PI/2*ease((stage%1-.085)/.83);
   const faces:[number,[number,number][],[number,number][]|null][]=[];
   for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
     let c=[x,y,z];
     function camera(p:number[]):number[]{
       let q=rotate(p,axis,c[axis]===side?turn:0);
       q=rotate(q,1,-.69+.125*sin(t));
       q=rotate(q,0,-.52+.08*cos(t));
       return rotate(q,2,-.075+.07*sin(t))
     }
     for(let k=0;k<3;k++)for(let sign of [-1,1]){
       let n=[0,0,0];n[k]=sign;let normal=camera(n);
       let center=camera(c.map((a,i)=>a+n[i]*.5));
       if(normal[2]*12<=normal.reduce((s,v,i)=>s+v*center[i],0))continue;
       const face=(r:number):[number,number][]=>{
         return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{
           let p=c.slice();p[k]+=sign*.5;p[(k+1)%3]+=r*a;p[(k+2)%3]+=r*b;
           let [u,v,w]=camera(p),scale=147*12/(12-w);
           return [960+u*scale,540+v*scale]
         })
       };
       faces.push([center[2]+(c[axis]===side?side*(axis===1?-1:1)*10:0),face(.501),c[k]===sign?face(.437):null])
     }
   }
   ctx.fillStyle='black';ctx.lineWidth=2.4;
   for(let [,base,inset] of faces.sort((a,b)=>a[0]-b[0])){
     for(let p of [base,inset])if(p){
       ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);p.slice(1).forEach(a=>ctx.lineTo(a[0],a[1]));ctx.closePath();
       if(p===base)ctx.fill();else ctx.stroke()
     }
   }
 }
 if(scene===2){
   // Two passes give the tilted disk a hidden far side and a visible near side.
   ctx.translate(960,482);ctx.rotate(.39);
   const paths:number[][]=[];
   for(let i=0;i<910;i++){
     const u=rand(),r=253+u*u*1270, speed=r<360?3:r<640?2:1;
     const start=rand()*T+t*speed,span=.038+rand()**2*1.25;
     paths.push([r,start,span,.75+rand()**3*3.9,.55+.45*rand(),.30+rand()*.026])
   }
   for(let side=0;side<2;side++){
     if(side){
       ctx.globalAlpha=1;ctx.fillStyle='black';ctx.lineWidth=7.1;
       ctx.beginPath();ctx.arc(0,0,253,0,T);ctx.fill();ctx.beginPath();ctx.arc(0,0,253,PI,2*PI);ctx.stroke();ctx.fillStyle='white'
     }
     for(let [r,a,span,width,alpha,q] of paths){
       let p=a%T;
       for(let offset of [0,-T]){
         let left=max(side?0:PI,p+offset),right=min(side?PI:T,p+offset+span);
         if(right<=left)continue;
         ctx.globalAlpha=alpha;ctx.lineWidth=width;
         ctx.beginPath();ctx.ellipse(0,0,r,r*q,0,left,right);ctx.stroke()
       }
     }
     for(let i=0;i<1000;i++){
       let r=253+rand()**2*1100,a=T*rand()+t*(r<430?2:1),q=.31+(rand()-.5)*.14;
       let rad=.4+rand()**3*2,brightness=.35+.65*rand();
       if((sin(a)>0)===!!side)dot(cos(a)*r,sin(a)*q*r,rad,brightness)
     }
   }
 }
 if(scene===3){
   const poem=[
"           .sTHsN.",
"        .sTHINKTHIN.",
"        HINKTHINKTHIb",
"       .KTHINKTP**KD`D.   ...",
"      *:'''. .sKs..:KTHINKTHINKTs.",
"           `    **'H`NKTHINKTHINKTHI.",
"             b.'ssNY   `:'THINKTHINKTH",
"           .s':.  '    .ANKTHINKTHINYA",
"           :YKTHIP:       INK:HINKTY.*.",
"           ':INKP `       `'jKTHI.. ''",
"            `*HIl           .HINKTH',,,",
"              ::HA`         dKTHIP'' *:.",
"                KYHb        HINKTH  `,:",
"                I`KT        :THINY   ',:",
"                ' INb  ..sTHINKTl     .'.",
"                 ..HsNKTHINKTssNY  :ss*':",
"            ..sTHINKP***'''''`    -':sHINKT:",
"       .sHINLAHC'' .           :KTHINKTHIP'",
"    .THINKTHINP'HINKTHINs.     ` '****' .s:",
"  dHINKTH''K:H.'`THIP'''''' ' `         '''",
"   *::.    '  ''    `sI:'             `''",
"                    `  sIN.    ........ssssKTs.",
"                       `s:`Y. 'YNKTH*NPTH:.KT''`.",
"                       ` '.   `r-.s:I'sT:- *''`",
"                        ` .`'.  '-s7s.: '''' `.",
"                            `.. : ,'' :.  *.`",
"                                :''.s.'` ''  '",
"                                 `s*-'j;.*.",
"                                  :.-s.:`''.  .",
"                                  K:.sN...  ,",
"                        ..db..'INKTHIs:*'",
"                      .THIPKTPJNKTHI'ss-'NK'",
"                   dI  sINKTHP,KTHINKTHs-,Tr.'",
"                   SI.  sINKTHIN'dHINKTHINP.7.vr..",
"                 s.dTHs:.THY*ssHINKTHIsIT-.N;s.'s.,",
"                sTYdNKPHsNPTH:NKTHINKTHI1KTs:NKs'INb,",
"              s:IP*I*7NKTHINKTHINKTHINK'sINKA , '-**",
"                 `- [*;-*NsT. *KTHINKTHINK:Hs-**:s-`.",
"                    *'--sI-..' `-YNKTHIbds*'s*'' '",
"                       .s'**''-s-THINs''`'"
   ];
   for(let i=0;i<152;i++){
     let x=rand()*1920,y=rand()*1080,s=rand(),a=T*rand();
     if(x>1100&&x<1610&&y>110&&y<965&&rand()<.68)continue;
     dot(x,y,1.1+1.7*s,.48+.51*(.5+.5*cos(a+t*(1+i%3))))
   }
   for(let i=0;i<2;i++){
     let u=(phase+.19+i*.47)%1*8;
     if(u<1){
       let x=881-i*340-307*u,y=82+i*218+157*u;
       const gr=ctx.createLinearGradient(x,y,x+106,y-54);
       gr.addColorStop(0,'white');gr.addColorStop(1,'transparent');
       ctx.globalAlpha=sin(PI*u)**2;ctx.strokeStyle=gr;ctx.lineWidth=1.6;
       ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+106,y-54);ctx.stroke();ctx.globalAlpha=1
     }
   }
   poem.forEach((line,j)=>{
     let weight=clamp(1-j/19);
     let x=1035+weight*6*sin(t),y=143+j*20+weight*6*cos(t*2);
     ctx.globalAlpha=.87+.11*cos(j*.43-t*2);glyph(line,x,y,20);
     let start=89*phase-8-j*.48;
     ctx.globalAlpha=.75*ease(start/6)*ease((56-start)/6);
     if(start>0)glyph(line.slice(floor(start),floor(start)+4),x+floor(start)*12.04,y,20);
   });
 }
 ctx.restore()
}
