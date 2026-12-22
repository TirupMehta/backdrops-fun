/* eslint-disable prefer-const -- ported from the collection zip, kept as written */
/**
 * Silver Garden: flowers built as real geometry, lit, then printed as a grid of
 * hand-drawn italic digits. Returns a draw function taking a scene and a loop
 * phase from 0 to 1, and giving back a 1920×1080 RGBA frame.
 *
 * Scenes: 0 Silver Cosmos, 1 Twin Poppies, 2 Still Lotus.
 */
export const WIDTH = 1920;
export const HEIGHT = 1080;

export function garden(){
 const {cos,sin,sqrt,abs,min,max,floor,PI,exp,imul}=Math,T=2*PI,W=1920,H=1080,S=3,R=3,U=W/S,V=H/R;
 const hash=(i:number,j=0)=>{let n=imul(i,374761393)+imul(j,668265263)|0;n=imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296}
 const clamp=(a:number)=>max(0,min(1,a)), mix=(a:number,b:number,t:number)=>a+(b-a)*t;
 const pixels=new Uint8ClampedArray(W*H*4),lum=new Float32Array(U*V),depth=new Float32Array(U*V);
 // Ten hand-drawn oblique number glyphs, with anti-aliased strokes.
 const paths=['10203041454637271706050110','122027','021030414233140747','003041322324344536271706','37300444','40000323344536271706','4030100105061737464534230415','00402717','132301103041423324143446372717061523','4314030110304145362717'];
 const font=paths.map((s)=>{
   const a=new Float32Array(7*10);
   const path=s;
   for(let m=0;m<path.length-2;m+=2){
     let x=+path[m],y=+path[m+1],dx=+path[m+2]-x,dy=+path[m+3]-y;
     for(let k=0;k<=18;k++){
       const b=y+dy*k/18,px=1.1+x+dx*k/18+.21*(3.5-b),py=.9+b;
       for(let i=0;i<70;i++)a[i]=max(a[i],clamp(1.06-Math.hypot(i%7-px,floor(i/7)-py)));
     }
   }return a
 });
 function tri(a:number[],b:number[],c:number[]){
   let x0=a[0],y0=a[1],dx=b[0]-x0,dy=b[1]-y0,ex=c[0]-x0,ey=c[1]-y0;
   let det=dx*ey-dy*ex;if(abs(det)<.0001)return;
   let l=max(0,Math.ceil(min(x0,b[0],c[0]))),r=min(U-1,max(x0,b[0],c[0]));
   for(let y=max(0,Math.ceil(min(y0,b[1],c[1])));y<=min(V-1,max(y0,b[1],c[1]));y++)
   for(let x=l;x<=r;x++){
     let v=((x-x0)*ey-(y-y0)*ex)/det,w=((y-y0)*dx-(x-x0)*dy)/det,u=1-v-w;
     if(u<-.0001||v<-.0001||w<-.0001)continue;
     let i=y*U+x,z=u*a[2]+v*b[2]+w*c[2];
     if(z>=depth[i]){depth[i]=z;lum[i]=u*a[3]+v*b[3]+w*c[3]}
   }
 }
 const pt=(x:number,y:number,z:number,b:number):number[]=>[x/S,y/R,z,b];
 function mesh(rows:number,cols:number,fn:(q:number,v:number)=>number[]){
   let last:number[][]=[];
   for(let j=0;j<=rows;j++){
     let row=[];for(let i=0;i<=cols;i++){
       row.push(fn(j/rows,2*i/cols-1));
       if(i&&j){tri(last[i-1],last[i],row[i]);tri(row[i-1],last[i-1],row[i])}
     }last=row
   }
 }
 function stem(x:number,y:number,base:number,bend:number,r:number,bright:number){
   mesh(90,5,(q,v)=>pt(mix(base,x,q)+bend*sin(PI*q)+r*v,mix(H+12,y,q),-700,.14+bright*(.3+.5*v*v-.25*v)));
 }
 function flower(x:number,y:number,L:number,angle:number,tilt:number,t:number,type:number){
   const lotus=type===2,poppy=type===1,ct=cos(tilt),st=sin(tilt),ca=cos(angle),sa=sin(angle);
   function project(a:number,b:number,h:number,light:number):number[]{
     let yy=b*st-h*ct;return pt(x+ca*a-sa*yy,y+sa*a+ca*yy,b*ct+h*st,light)
   }
   const layers=lotus?3:1;
   for(let j=0;j<layers;j++){
     const n=lotus?9-j:poppy?6:9;
     for(let i=0;i<n;i++){
       let seed=i+11*j+5*type,theta=T*i/n+.17+j*.48+(hash(seed)-.5)*.17;
       let phase=t+theta*2,op=.065*sin(phase)+.026*cos(2*t+i);
       let rise=(lotus?.22+j*.445:poppy?.73:.28)+op+(hash(seed,2)-.5)*(lotus?.12:.38);
       let len=L*(.91+.16*hash(seed,7))*(1-j*.095);
       const width=lotus?.215:poppy?.54:.305;
       mesh(32,22,(u,v)=>{
         let taper=lotus?sin(PI*u)**.94:sin(PI*u**1.52)**.47;
         let fringe=(lotus?.001:.038)*sin(12*v+i)*u**4;
         let q=u+fringe,side=v*width*taper;
         let arc=rise+(lotus?-.38:poppy?-.18:.18)*(.63-u)+.09*cos(i*7+v*4+t)*u;
         let radial=q*cos(arc)+.035;
         let h=q*sin(arc)+side*v*.29+(lotus?.002:.014)*sin(v*9+i)*u+(lotus?.001:.015)*sin(17*v+i)*u*u;
         let a=radial*cos(theta)-side*sin(theta),b=radial*sin(theta)+side*cos(theta);
         let rim=abs(v)**5+u**11;
         let value=.05+.31*u+.15*cos(theta+1.4)+.13*sin(5*v+2*i+u+op)+.84*rim+.07*sin(v*23+2*u);
         value+=.17*exp(-90*(u-.64-.17*sin(phase))**2);
         return project(len*a,len*b,len*h,clamp(value)*(.57+.43*u))
       })
     }
   }
   if(!lotus){
     mesh(18,44,(u,v)=>project(L*.211*u*cos(PI*v),L*.211*u*sin(PI*v),L*(.051+.135*sqrt(1-u*u)),.09+.24*u));
     for(let i=0;i<175;i++){
       let p=i*2.39996,r=sqrt(i/175),h=.055+.133*sqrt(1-r*r)+.068*hash(i,19);
       let a=project(L*.214*r*cos(p),L*.214*r*sin(p),L*h,.35+.65*hash(i,17));
       let k=Math.round(a[0])+U*Math.round(a[1]);if(depth[k]<a[2])lum[k]=a[3]
     }
   }
 }
 function paint(){
   for(let i=0;i<pixels.length;i+=4){pixels[i]=pixels[i+1]=pixels[i+2]=0;pixels[i+3]=255}
   for(let y=0;y<H;y+=9)for(let x=0;x<W;x+=6){
     let a=(y/3)*U+x/3,b=0;
     for(let j=0;j<3;j++)b+=lum[a+j*U]+lum[a+j*U+1];
     if(b<.008)continue;
     let shade=min(1,b/6)**.85*(.8+.36*hash(x,y+11))*324;
     const glyph=font[floor(10*hash(x,y))];
     for(let j=0;j<10&&y+j<H;j++)for(let i=0;i<7&&x+i<W;i++){
       let v=glyph[j*7+i]*shade,k=((y+j)*W+x+i)*4;
       pixels[k]+=v;pixels[k+1]+=v;pixels[k+2]+=v*.985
     }
   }return pixels
 }
 return (scene:number,f:number)=>{
   const t=T*f;lum.fill(0);depth.fill(-1e5);
   if(scene===0){
     let x=961+38*sin(t)+6*sin(2*t),y=591+4*cos(2*t);
     stem(x,y,969,13*sin(t-.42),16,.66);
     flower(x,y,327,-.19+.074*sin(t-.3),.60+.057*cos(t),t,0)
   }else if(scene===1){
     for(let [cx,y,base,bend,L,dir] of [[675,656,842,-40,183,-1],[1160,525,1020,46,258,1]]){
       let p=t+dir*.73,x=cx+(H-y)*.062*sin(p);
       stem(x,y,base,bend-12*sin(p+.5),9,.58);
       flower(x,y,L,dir*.33+.068*sin(p),.45+.055*cos(p),p,1)
     }
   }else{
     let y=587;
     flower(960,y,298,-.033+.018*sin(t),.12,t,2);
     for(let j=0;j<145;j++)for(let i=0;i<U;i++){
       let x=i*3-960,k=(floor(y/3)+5+j)*U+i;
       if(depth[k]>-1e4)continue;
       let d=Math.hypot(x*.133,j+17);
       let ripple=sin(.39*d-3*t+sin(x*.018+t)*.55);
       let q=roundClamp(i+12*sin(.33*j-2*t)+6*sin(j*.68+t),U);
       let ry=y/3+1-j*1.75-5*ripple, iy=floor(ry); let src=mix(lum[iy*U+q]||0,lum[(iy+1)*U+q]||0,ry-iy);
       lum[k]=(.69*src*(.55+.45*ripple)+.32*max(0,ripple)**8*smoothStart(j))*exp(-j/45-(x/522)**2);
     }
   }
   return paint()
 }
 function smoothStart(j:number){return clamp(j/13)}
 function roundClamp(i:number,n:number){return max(0,min(n-1,Math.round(i)))}
}
