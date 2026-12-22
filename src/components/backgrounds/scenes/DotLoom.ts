/* eslint-disable prefer-const -- ported from the collection zip, kept as written */
/**
 * Dot Scenes engine: a fixed lattice of lights or stitches, with moving colour.
 * Every cell keeps its place and shading; only the colour sampled at it moves.
 * Draws a 1920×1080 RGBA frame for a loop phase from 0 to 1. Seeded, so every
 * run looks the same. All coordinates except cell indices are normalised.
 *
 * Scenes: 0 Emberwave, 1 Sunstitch, 2 Blue Hour.
 */
type RGB = [number, number, number];
type Stops = [number, RGB][];

export const WIDTH = 1920;
export const HEIGHT = 1080;

export function createLoom(scene: 0 | 1 | 2) {
  const {sin,cos,sqrt,exp,floor,min,max,abs,PI,imul}=Math, tau=PI*2;
  const pitch=[15,8,15][scene], nx=1920/pitch, ny=Math.ceil(1080/pitch), count=nx*ny;
  const clamp=(x:number)=>max(0,min(1,x)), smooth=(x:number)=>(x=clamp(x),x*x*(3-2*x));
  const gauss=(x:number)=>exp(-x*x);
  function hash(i:number,j:number){let n=imul(i,374761393)+imul(j,668265263)|0;n=imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296}
  function noise(x:number,y:number){
    const i=floor(x),j=floor(y),a=smooth(x-i),b=smooth(y-j);
    return ((1-a)*hash(i,j)+a*hash(i+1,j))*(1-b)+((1-a)*hash(i,j+1)+a*hash(i+1,j+1))*b-.5
  }
  function fb(x:number,y:number,n=5){let v=0,k=1;while(n--){v+=k*noise(x,y);let w=x*1.71+y*1.08;y=y*1.71-x*1.08;x=w;k*=.52}return v}
  const mix=(a:RGB,b:RGB,t:number):RGB=>(t=clamp(t),[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]);
  function ramp(stops:Stops,v:number):RGB{
    for(let i=1;i<stops.length;i++){
      let [k,c]=stops[i],[h,d]=stops[i-1];
      if(v<=k)return mix(d,c,(v-h)/(k-h))
    }
    return stops[stops.length-1][1]
  }
  const coal:RGB=[11,14,19], ash=[51,34,40];
  function ribbon(x:number,y:number,t:number){
    const p=tau*x-t;
    let fold=.485-.124*sin(p+.42)-.042*sin(2*p-1.35+t)-.022*cos(3*p+t);
    let width=.237+.041*sin(p+.9+t*2)+.027*cos(3*p+2*t);
    const d=y-fold, back=d+width+.047*sin(12*x+t*2);
    const under=.143+.045*sin(8*x-t+.8);
    let c=mix(coal,[24,22,27],smooth((back+.23)/.075));
    c=mix(c,[66,36,41],smooth((back+.097)/.016));
    let warmth=.5+.5*cos(8*x-2*t);
    let red=mix([137,11,15],[255,25,14],.5+.39*sin(p+1.2)+.18*cos(15*x+t));
    let fire=mix(red,[255,50,16],smooth(1+d/width)*.81);
    fire=mix(fire,[255,132,36],exp(-abs(d)*16));
    fire=mix(fire,[255,225,133],exp(-abs(d)*(35-15*warmth))*(.63+.37*warmth));
    c=mix(c,fire,smooth((d+width+.01)/.018));
    let rear=mix([152,8,13],[249,26,18],.5+.48*cos(10*x-t*2+d*17));
    c=mix(c,rear,smooth(d/.012));
    c=mix(c,mix([61,41,45],[40,27,32],smooth((d-under)*9)),smooth((d-under)/.013));
    c=mix(c,[25,21,27],smooth((d-under-.09-.037*cos(13*x+t))/.013));
    c=mix(c,coal,smooth((d-under-.18-.043*cos(14*x-t))/.021));
    return c
  }
  const dusk:Stops=[[0,[1,1,4]],[.145,[1,1,5]],[.31,[5,12,32]],[.45,[7,36,68]],[.525,[9,70,100]],[.605,[35,108,130]],[.644,[85,145,146]],[.692,[232,160,156]],[.726,[255,151,102]],[.775,[253,55,26]],[.84,[196,7,7]],[1,[32,1,4]]];
  // The skyline is stationary. Upper and lower light layers move at different rates.
  function horizon(x:number,y:number,t:number,i:number,j:number){
    const sun=.505+.166*sin(t), setting=.5-.5*cos(t);
    const drift=.018*sin(8*x-t)+.006*cos(x*12+t);
    const band=y+drift+.026*setting+.011*fb(x*5+.45*cos(t),y*13+.32*sin(t),3);
    let c=ramp(dusk,band);
    c=mix(c,[1,2,8],(.09+.23*setting)*(1-smooth((y-.48)*6)));
    const h=.744+.026*setting;
    const glint=gauss((x-sun)/.27)*gauss((y-h)/.046);
    c=mix(c,[255,219,119],glint*1.15);
    c=mix(c,[255,249,164],gauss((x-sun)/.045)*gauss((y-h)/.025));
    const line=.824-.093*gauss((x-.04)/.077)-.065*gauss((x-.88)/.107)
      -.024*gauss((x-.46)/.1)+.021*sin(x*25)+.044*fb(x*19,56);
    const trees=.012+.026*hash(i,33)+.018*noise(i*.52,12);
    let edge=line-trees-.035*gauss((x-.816)/.009)-.029*gauss((x-.11)/.012);
    const far=line-.048+.024*fb(x*38,6);
    c=mix(c,[178,15,14],.64*smooth((y-far)*48));
    return mix(c,[0,0,1],smooth((y-edge+.023*hash(i,j))*34))
  }
  const sky:Stops=[[0,[9,11,38]],[.29,[10,42,77]],[.49,[21,79,105]],[.672,[94,187,169]],[.73,[19,51,77]],[.78,[56,21,51]],[.813,[141,22,32]],[.857,[255,75,18]],[.89,[255,233,61]]];
  const thread:Stops=[[0,[34,36,55]],[.16,[82,48,50]],[.31,[127,76,56]],[.49,[198,99,43]],[.65,[248,130,32]],[.81,[255,181,50]],[1,[255,236,86]]];
  const billows=[
    [.306,.177,.073,.122],[.377,.186,.063,.105],[.239,.242,.078,.101],
    [.361,.306,.104,.145],[.255,.345,.122,.106],[.167,.31,.074,.121],
    [.072,.349,.084,.096],[.003,.288,.078,.086],[.316,.447,.112,.122],
    [.408,.447,.089,.113],[.465,.515,.078,.09],[.511,.582,.083,.086],
    [.578,.637,.064,.078],[.375,.559,.079,.067],[.282,.516,.074,.051],
    [.14,.428,.089,.068],[.202,.457,.061,.061],[.456,.634,.054,.06],[.408,.611,.066,.047],[.33,.56,.06,.045],[.55,.685,.068,.048]
  ];
  // Cache stable contours. A travelling illumination field follows the lobes.
  const relief=new Float32Array(count*4), seen=new Uint8Array(count);
  function tapestry(x:number,y:number,t:number,i:number,j:number){
    const index=j*nx+i,k=index*4,rnd=hash(i,j)-.5;
    const base=.922+.006*noise(21*x,66);
    if(y>base){
      const grass=fb(x*48,y*18,3)+rnd*.52;
      let gust=sin(x*20-t*2+grass*.7+y*9);
      return ramp(([[.921,[252,236,74]],[.941,[147,152,24]],[.969,[64,85,12]],[1,[10,20,12]]] as Stops),y+.033*grass+.009*gust)
    }
    const trees=.904-.114*gauss(x/.102)-.05*gauss((x-1)/.095)+.03*fb(x*21,3,3)-.015*hash(i,71);
    if(y>trees)return mix([3,9,11],[23,40,15],.29+fb(x*57,y*38,3)+rnd);
    if(!seen[index]){
      const swirl=fb(x*16,y*10),fleck=fb(x*53,y*33,4);
      let u=x+.029*swirl,v=y+.037*fb(x*18+3,y*13);
      let depth=-5,local=0;
      for(const [cx,cy,w,h] of billows){
        let dx=(u-cx)/w,dy=(v-cy)/h;
        let d=1-dx*dx-dy*dy;
        if(d>depth){depth=d;local=dx*.18-dy*.087}
      }
      relief[k]=depth+.46*swirl+.34*fleck+.055*rnd;
      relief[k+1]=.49+.16*cos(11*(x-.425))+.107*sin(14*y-2)+local+.39*fleck+.21*swirl+.088*rnd;
      relief[k+2]=x-.873+.085*sin(9*y-2)+.108*swirl+.045*fleck+.013*rnd;
      relief[k+3]=fleck;
      seen[index]=1
    }
    const wind=sin(t),lift=cos(t);
    const fleck=relief[k+3],night:RGB=[8,14,43];
    let c=ramp(sky,y+.008*fleck);
    c=mix(c,night,.96*smooth((abs(x-.594)-.066)*4)*smooth((.805-y)*9));
    const east=relief[k+2]+.007*sin(13*y+t);
    const side=mix(night,[12,54,76],.32+fleck+.19*sin(19*y+t));
    const trim=gauss(east/.013)*(.48+.37*cos(23*y+t)+fleck);
    c=mix(c,side,smooth((east+.02)*42)*smooth((.81-y)*14));
    c=mix(c,[137,209,172],trim*smooth((.73-y)*8));
    if(y>.665){
      const stripes=fb(x*8+.42*wind,y*84+.14*lift,3)+.5*noise(x*3+.2*wind,y*40);
      c=mix(c,mix(night,[136,15,25],smooth((y-.77)*13)),smooth((stripes+.19)*6)*smooth((y-.66)*11)*smooth((.90-y)*12));
      c=mix(c,[255,98,23],smooth((-stripes-.27)*9)*smooth((y-.705)*11));
    }
    let rising=fb(x*22+.58*sin(t+y*8),y*15+.66*cos(t-x*6),3);
    let body=relief[k]+.26*rising+.115*sin(22*x+11*y-t);
    let light=relief[k+1]+.33*rising+.088*cos(14*x+12*y-2*t)+.23*gauss(body/.19);
    light-=.19*smooth((y-.46)*4);
    body+=smooth((y-.375)*4)*(.87*fleck+.33*rising);
    let level=light*7,low=floor(level);
    let ink=ramp(thread,(low+smooth((level-low-.23)*1.9))/7);
    return mix(c,ink,smooth((body+.091)*6))
  }
  // Precompute the weave and lens shading once, with fixed variations per cell.
  const tiles=32, area=pitch*pitch;
  const gain=new Float32Array(tiles*area),shine=new Float32Array(gain.length);
  for(let n=0;n<gain.length;n++){
    let x=n%pitch,y=floor(n/pitch)%pitch,u=(x+.5)/pitch-.5,v=(y+.5)/pitch-.5;
    let r=sqrt(u*u+v*v),z=hash(n,73)-.5;
    if(scene===1){
      const fiber=gauss((u+v)*4.8)+.68*gauss((u-v)*5.5);
      gain[n]=1.10-.14*(u+v)-.56*r+.106*fiber+.18*z;
      shine[n]=5*fiber+39*gauss((u+.19)*8)*gauss((v-.18)*8)+z*14
    }else if(scene===2){
      const dot=smooth((.473-r)*pitch*.78);
      gain[n]=dot*(1.045-.13*r+.033*z)+(1-dot)*.047;
      shine[n]=.74*z;
    }else{
      let mask=smooth((.47-r)*pitch*.86);
      gain[n]=mask*(1.13-.3*r-.14*v+.107*z)+(1-mask)*(scene===0?.135:.019);
      shine[n]=mask*(scene===0?12:3)*gauss((u+.177)*6)*gauss((v+.213)*7)+z*4
    }
  }
  const frame=new Uint8ClampedArray(WIDTH*HEIGHT*4);
  return function draw(phase:number){
    let t=phase*tau;
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      let x=(i+.5)/nx,y=(j+.5)/ny;
      let c=scene===0?ribbon(x,y,t):scene===1?tapestry(x,y,t,i,j):horizon(x,y,t,i,j);
      let k=.95+.107*hash(i,j),start=floor(tiles*hash(i+1,j+9))*area;
      for(let v=0;v<pitch;v++){
        let pos=((j*pitch+v)*1920+i*pitch)*4;
        for(let u=0;u<pitch;u++){
          let f=gain[start]*k,l=shine[start++];
          frame[pos++]=c[0]*f+l;frame[pos++]=c[1]*f+l;frame[pos++]=c[2]*f+l;frame[pos++]=255
        }
      }
    }
    return frame
  }
}
