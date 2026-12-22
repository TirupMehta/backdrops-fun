"use client";

import { useEffect, useRef } from "react";
import stage, { type Scene } from "./scenes/Stage";

const LOOP = 8;
/** The sea is one patch, this many metres across, repeated in every direction. */
const PATCH = 34;
/** Crossing waves: crests across the patch in x and z, height in metres, whole turns per loop, and a head start. */
const WAVES = [
  [3, 5, 0.21, 1, 0.4], [-5, 3, 0.19, 1, 2.1], [6, 2, 0.13, 1, 4.4], [-2, 7, 0.11, 1, 1.3],
  [1, -4, 0.13, 1, 5.2], [8, -5, 0.045, 2, 0.9], [-7, -7, 0.04, 2, 3.3], [3, 11, 0.026, 2, 2.6],
];

const MAKE = `
in vec2 vUv; out vec4 color; uniform float uTime;
void main(){
  float h=0.; vec2 g=vec2(0.);
  ${WAVES.map(([x, z, a, n, s]) => `{ vec2 k=vec2(${x}.,${z}.)*6.2831853; float q=dot(k,vUv)-uTime*${(n * Math.PI * 2 / LOOP).toFixed(6)}+${s.toFixed(1)}; h+=${a.toFixed(3)}*sin(q); g+=k/${PATCH}.*${a.toFixed(3)}*cos(q); }`).join("\n  ")}
  color=vec4(h,g,1.);
}`;

const SEA = `
in vec2 vUv; out vec4 color;
uniform sampler2D uSea; uniform vec2 uSpan,uSun; uniform vec3 uHand; uniform float uPixel;
const float TILT=.16, EYE=1.62, TOP=1., FAR=95.;
float sea(vec2 p,float t){ return textureLod(uSea,p/${PATCH}.,clamp(log2(t*uPixel*30.),0.,3.)).r; }
vec3 sky(float up){ return mix(vec3(.098,.178,.262),vec3(.0115,.0290,.1270),pow(clamp(up,0.,1.),.62)); }
// Oil on water: the hues you meet, in order, as the film gets thicker.
vec3 film(float t){
  vec3 k[8]=vec3[8](vec3(.86,.30,.045),vec3(.80,.095,.095),vec3(.50,.035,.230),vec3(.130,.040,.260),vec3(.030,.145,.190),vec3(.075,.205,.085),vec3(.260,.190,.030),vec3(.66,.20,.040));
  t=fract(t)*8.; int i=int(t); float f=t-float(i); f=f*f*(3.-2.*f);
  return mix(k[i],k[(i+1)%8],f);
}
vec3 shade(vec3 q,float t,vec3 rd,vec2 p,vec3 sun){
  vec2 g=textureLod(uSea,q.xz/${PATCH}.,clamp(log2(t*uPixel*45.),0.,5.)).gb;
  vec3 n=normalize(vec3(-g.x,1.,-g.y)), r=reflect(rd,n);
  float face=max(dot(n,-rd),0.), up=max(r.y,0.);
  // Metal: a dark mirror of the sky, with thin silver lines where it catches the horizon.
  vec3 c=mix(vec3(.0050,.0130,.036),vec3(.0095,.0235,.082),smoothstep(.02,.42,up))*mix(1.,.55,smoothstep(.40,.75,up));
  float line=exp(-pow((up-.150)/.030,2.));
  c+=vec3(.16,.33,.74)*line*.62*smoothstep(26.,3.,t)+vec3(.05,.10,.21)*exp(-up*22.)*smoothstep(-.10,.02,r.y);
  c=mix(c,vec3(.0040,.0125,.040),smoothstep(-.02,-.22,r.y));
  // The film shows on slopes that lean toward you, and thins to black where they face you squarely.
  float lean=face+.05*sin(q.x*.9+g.x*3.)+.035*sin(q.z*1.3-g.y*4.);
  float pool=smoothstep(.25,.36,lean)*smoothstep(.62,.39,lean);
  float thick=p.x*.36+.55+lean*.30+g.x*.10+dot(uHand.xy,vec2(.16,.10))*uHand.z;
  c=mix(c,vec3(.0018,.0065,.0125),smoothstep(.30,.42,lean));
  c=mix(c,film(thick)*(.50+.34*smoothstep(.52,.36,lean)),pool*.94);
  // Pinpricks of sun along its path.
  float s=max(dot(r,sun),0.), tight=mix(16000.,900.,smoothstep(3.,40.,t));
  c+=vec3(1.,.95,.88)*(pow(s,tight)*mix(14.,5.,smoothstep(8.,45.,t))+pow(s,260.)*.10);
  // Distance settles into the air above the horizon.
  c=mix(c,sky(0.)*.92,1.-exp(-pow(t/46.,1.7)));
  return c;
}
/** The color along one ray, and in w whether a crest edge or a glint falls here. */
vec4 trace(vec2 p){
  vec3 rd=normalize(vec3(p.x*.60,(p.y-TILT)*.60,-1.)), ro=vec3(0.,EYE,0.);
  vec3 sun=normalize(vec3(uSun.x*.60,(uSun.y-TILT)*.60,-1.));
  if(rd.y>-.0008)return vec4(sky((p.y-TILT)/.84),0.);
  // Walk down the ray until it dips under the surface.
  float t=(EYE-TOP)/-rd.y, was=t, gap=1e3, low=1e3, at=t; vec3 q=ro;
  for(int i=0;i<150;i++){
    q=ro+rd*t; float d=q.y-sea(q.xz,t); if(d<0.||t>FAR) break;
    float miss=gap/(was*uPixel); if(d>gap&&miss<low){ low=miss; at=was; }
    gap=d; was=t; t+=max(d*.45,.010+t*.0050);
  }
  if(t<FAR){ float a=was,b=t; for(int i=0;i<8;i++){ float m=(a+b)*.5; q=ro+rd*m; if(q.y<sea(q.xz,t)) b=m; else a=m; } t=b; q=ro+rd*t; }
  vec3 c=shade(q,t,rd,p,sun);
  // A crest the ray only just clears still covers part of this pixel.
  if(low<1.) c=mix(shade(ro+rd*at,at,rd,p,sun),c,.5+.5*low);
  vec2 g=textureLod(uSea,q.xz/${PATCH}.,0.).gb;
  bool edge=low<2.5||(t>4.&&dot(normalize(vec3(-g.x,1.,-g.y)),-rd)<.13);
  return vec4(min(c,vec3(4.)),edge||max(c.r,c.b)>.8?1.:0.);
}
void main(){
  vec2 p=(vUv*2.-1.)*uSpan, k=vec2(uPixel)/.60; vec4 c=trace(p);
  // Edges get four more looks, so crests stay smooth as they move.
  if(c.w>.5){ c+=trace(p+k*vec2(.375,.125))+trace(p+k*vec2(-.125,.375))+trace(p+k*vec2(-.375,-.125))+trace(p+k*vec2(.125,-.375)); c/=5.; }
  color=vec4(c.rgb,1.);
}`;

const FINISH = `
in vec2 vUv; out vec4 color;
uniform sampler2D uLight; uniform vec2 uSpan,uSun; uniform float uTime;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ray(float a,float k,float s){ float x=a*k+s, i=floor(x), f=fract(x); return mix(hash(vec2(mod(i,k*6.2831853),s)),hash(vec2(mod(i+1.,k*6.2831853),s)),f*f*(3.-2.*f)); }
vec3 soft(vec2 uv,float lod){ vec2 o=exp2(lod)*.62/vec2(textureSize(uLight,0)); vec3 s=vec3(0.); for(int i=0;i<16;i++){ float a=float(i)*2.39996; s+=textureLod(uLight,uv+vec2(cos(a),sin(a))*sqrt(float(i)+.5)*o,lod).rgb; } return s/16.; }
void main(){
  // Soften the stair-steps where one crest passes in front of another.
  vec2 e=1./vec2(textureSize(uLight,0)); vec3 c=textureLod(uLight,vUv,0.).rgb;
  vec3 u=textureLod(uLight,vUv+vec2(0.,e.y),0.).rgb, d=textureLod(uLight,vUv-vec2(0.,e.y),0.).rgb;
  c=mix(c,(u+d+c*2.)*.25,.8);
  c+=max(soft(vUv,2.)-.55,0.)*.35+max(soft(vUv,3.5)-.40,0.)*.40+max(soft(vUv,5.)-.30,0.)*.35;
  vec2 p=(vUv*2.-1.)*uSpan-uSun; float r=length(p), a=atan(p.y,p.x), b=uTime*6.2831853/${LOOP}.;
  float horizon=smoothstep(.155,.165,p.y+uSun.y);
  float halo=.0016/(r*r+.0018)+.17*exp(-r*5.5)+.05*exp(-r*2.);
  float fan=0.;
  for(int i=0;i<23;i++){ float f=float(i), w=f*2.39996+.35; float cut=abs(sin((a-w)*.5)); fan+=exp(-cut*(80.+50.*sin(f*4.1)))*(.50+.40*sin(f*7.7+b*(1.+mod(f,2.))))*exp(-r*(10.+4.*sin(f*2.3))); }
  halo+=fan*.42*smoothstep(.02,.07,r)*mix(.15,1.,horizon);
  c+=vec3(1.,.97,.92)*(halo*.62*mix(.10,1.,horizon)+smoothstep(.035,.022,r)*3.);
  c=1.-exp(-c*1.18); c=pow(c,vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.16);
  color=vec4(c+(hash(gl_FragCoord.xy)-.5)*.010,1.);
}`;

const SCENE: Scene = {
  loop: LOOP,
  build({ gl, light, pass, target, picture, into, cover, soften }) {
    const make = pass(MAKE), sea = pass(SEA), finish = pass(FINISH);
    const patch = target(light ? 512 : 1024, light ? 512 : 1024, gl.REPEAT), view = picture(light ? 800 : 1920);
    return ({ time, span, hand }) => {
      into(patch);
      make.use({ uTime: time });
      cover();
      soften(patch);
      // On a narrow screen the sun moves in, so it is never cropped away.
      const sun = [Math.max(-span[0] * 0.55, -0.6), 0.578];
      into(view());
      sea.use({ uSea: patch.tex, uSpan: span, uSun: sun, uHand: hand, uPixel: (1.2 * span[1]) / view().h });
      cover();
      soften(view());
      into(null);
      finish.use({ uLight: view().tex, uSpan: span, uSun: sun, uTime: time });
      cover();
    };
  },
};

/**
 * Opaline — a rolling ocean of midnight blue liquid metal under a small white
 * sun. Each pixel follows a ray down to the waves, and a thin film colors the
 * slopes that lean toward you. WebGL2, no libraries.
 *
 * Fills any positioned box. The cursor shifts the colors in the film.
 */
export default function Opaline({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => stage(ref.current!, SCENE), []);
  return <canvas ref={ref} aria-hidden="true" className={className} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", background: "#263c69" }} />;
}
