"use client";

import { useEffect, useRef } from "react";
import stage, { type Scene } from "./scenes/Stage";

const LOOP = 8;

/** Every thread and grain follows one flow: a fan at the top, a narrow waist, a fan at the bottom. Units are pixels of a 1600 × 900 frame, y down. */
const FLOW = `
uniform vec2 uSpan; uniform vec3 uHand; uniform float uTime,uScale;
const float TAU=6.2831853;
vec4 rand(float n){ vec4 q=fract(vec4(n)*vec4(.1031,.1030,.0973,.1099)+vec4(.11,.37,.59,.83)); q+=dot(q,q.wzxy+33.33); return fract((q.xxyz+q.yzzw)*q.zywx); }
float across(float u,float y){
  float b=uTime*TAU/${LOOP}., k=(y-450.)/450.;
  float mid=797.+150.*tanh(k*1.5)+11.*sin(b+y*.006);
  float l=(y-485.)/(y<485.?485.:415.), r=(y-385.)/(y<385.?385.:515.);
  float left=172.+pow(abs(l),1.8)*(l<0.?330.:660.), right=178.+pow(abs(r),1.8)*(r<0.?630.:330.);
  // The cursor draws the stream gently toward it.
  vec2 h=vec2(800.+uHand.x*450.,450.-uHand.y*450.); float pull=exp(-pow((y-h.y)/210.,2.))*uHand.z;
  return mid+u*(u<0.?left:right)+(h.x-mid)*.16*pull;
}
vec4 place(vec2 px){ return vec4(vec2(px.x-800.,450.-px.y)/450./uSpan,0.,1.); }
vec3 hue(float a,float b){
  if(a<.42) return mix(vec3(1.,.74,.46),vec3(1.,.86,.68),b);
  if(a<.64) return mix(vec3(1.,.36,.12),vec3(1.,.56,.22),b);
  if(a<.84) return mix(vec3(.80,.26,.74),vec3(.96,.44,.80),b);
  if(a<.93) return vec3(.30,.44,1.);
  return vec3(.20,.78,.60);
}`;

/** A tapered ribbon that rides along the flow. */
const RIBBON = `${FLOW}
uniform float uKind,uSteps; out vec3 vColor; out vec2 vAt;
void main(){
  float id=float(gl_InstanceID)+uKind*3701.; vec4 a=rand(id+1.), b=rand(id+977.), c=rand(id+4211.);
  float along=float(gl_VertexID>>1)/uSteps, side=float(gl_VertexID&1)*2.-1.;
  // Kinds: 0 hairline threads, 1 bright cores, 2 soft glows.
  float spread=(a.x+a.y+(uKind>1.5?b.w:a.x))/3.*2.-1.; spread=sign(spread)*pow(abs(spread),.9)*1.12;
  float len, wide, power;
  if(uKind<.5){ len=1040.; wide=1.15; power=.055+.10*b.x*b.x; spread=(a.x*2.-1.)*1.12; }
  else if(uKind<1.5){ len=mix(180.,480.,b.x); wide=mix(1.1,4.2,b.y*b.y); power=mix(.80,2.1,b.z*b.z); }
  else { len=mix(120.,290.,b.x); wide=mix(9.,30.,b.y*b.y); power=mix(.16,.95,b.z*b.z*b.z); }
  // Bursts climb at two speeds, a whole number of passes per loop.
  float reach=900.+len+80., pass=fract(a.z+uTime/${LOOP}.*(c.x<.66?1.:2.));
  float head=uKind<.5?-70.:900.+40.-pass*reach, y=head+along*len;
  // Each keeps its own path, and slides across the others as it goes.
  float drift=(c.y-.5)*(uKind<.5?.50:.34), u=spread+drift*(y-450.)/450.+.035*sin(y*.011+c.z*TAU);
  float x=across(u,y), slope=(across(u,y+3.)-across(u,y-3.))/6.+drift/450.*180.;
  vec2 n=normalize(vec2(1.,-slope));
  float thin=max(wide,.95/uScale), body=uKind<.5?1.:pow(sin(3.14159*pow(along,.72)),.8);
  vec2 px=vec2(x,y)+n*side*(thin*(.35+.65*body)*(uKind>1.5?2.1:1.7)+.4);
  float edge=smoothstep(1.25,.78,abs(u));
  vColor=hue(uKind<.5?c.w*.80:a.w,b.w)*power*mix(.25,1.,edge)*(wide/thin);
  if(uKind<.5) vColor*=mix(vec3(1.,.62,.42),vec3(1.),.35)*(.55+.45*sin(y*.02+c.x*TAU+uTime*TAU/${LOOP}.*2.));
  vAt=vec2(side,along); gl_Position=place(px);
}`;
const STROKE = `
in vec3 vColor; in vec2 vAt; out vec4 color; uniform float uKind;
void main(){
  float v=1.-vAt.x*vAt.x, taper=uKind<.5?1.:pow(sin(3.14159*pow(clamp(vAt.y,0.,1.),.72)),1.6);
  float core=uKind>1.5?pow(v,3.)+.75*pow(v,14.):v*v;
  color=vec4(vColor*core*taper,1.);
}`;

/** Grains: most ride the stream, the rest hang in the dark. */
const GRAIN = `${FLOW}
uniform float uCount; out vec3 vColor;
void main(){
  float id=float(gl_VertexID); vec4 a=rand(id+31.), b=rand(id+9001.), c=rand(id+15013.);
  bool loose=id>uCount*.93; float t=uTime/${LOOP}.; vec2 px; float shine;
  if(loose){
    px=vec2(a.x*1600.,a.y*900.)+vec2(cos(TAU*(t+b.x)),sin(TAU*(t+b.y)))*8.; shine=.20*exp(-pow((px.x-800.)/620.,2.))+.03;
  } else {
    float y=940.-fract(a.z+t*(1.+floor(b.x*2.)))*980., u=((a.x+a.y+b.z)/3.*2.-1.)*1.35;
    px=vec2(across(u+.03*sin(y*.02+c.x*TAU),y),y); shine=.62*smoothstep(1.3,.2,abs(u));
  }
  float wink=pow(.5+.5*sin(TAU*(t*(2.+floor(c.y*5.))+c.z)),3.);
  float size=(.62+.95*c.w*c.w)*max(uScale,.8)*(loose?1.05:1.);
  gl_PointSize=max(size*1.7,1.5); vColor=mix(vec3(1.,.72,.44),vec3(1.,.93,.84),b.w)*shine*(.35+1.7*wink)*2.2;
  gl_Position=place(px);
}`;
const DOT = `in vec3 vColor; out vec4 color; void main(){ float d=length(gl_PointCoord*2.-1.); color=vec4(vColor*smoothstep(1.,.25,d),1.); }`;

const FINISH = `
in vec2 vUv; out vec4 color; uniform sampler2D uLight;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 soft(float lod){ vec2 o=exp2(lod)*.5/vec2(textureSize(uLight,0)); return .25*(textureLod(uLight,vUv+o,lod)+textureLod(uLight,vUv-o,lod)+textureLod(uLight,vUv+vec2(o.x,-o.y),lod)+textureLod(uLight,vUv+vec2(-o.x,o.y),lod)).rgb; }
void main(){
  vec3 c=textureLod(uLight,vUv,0.).rgb+soft(2.5)*.08+soft(4.)*.08+soft(5.5)*vec3(.10,.065,.05);
  c=1.-exp(-c*1.42); c=pow(c,vec3(.86));
  color=vec4(vec3(.049,.045,.045)*(1.-c)+c+(hash(gl_FragCoord.xy)-.5)*.010,1.);
}`;

const SCENE: Scene = {
  loop: LOOP,
  build({ gl, light, pass, picture, into, cover, soften }) {
    const ribbon = pass(STROKE, RIBBON), grain = pass(DOT, GRAIN), finish = pass(FINISH), view = picture(light ? 900 : 1920);
    const share = light ? 0.6 : 1, grains = Math.round(34000 * share);
    return ({ time, span, hand }) => {
      const flow = { uSpan: span, uHand: hand, uTime: time, uScale: view().h / (900 * span[1]) };
      into(view(), true);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      for (const [kind, count, steps] of [[0, 520 * share, 44], [2, 150, 20], [1, 135, 30]]) {
        ribbon.use({ ...flow, uKind: kind, uSteps: steps });
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (steps + 1) * 2, Math.round(count));
      }
      grain.use({ ...flow, uCount: grains });
      gl.drawArrays(gl.POINTS, 0, grains);
      gl.disable(gl.BLEND);
      soften(view());
      into(null);
      finish.use({ uLight: view().tex });
      cover();
    };
  },
};

/**
 * Prism — a long-exposure stream of light. Hundreds of tapered ribbons climb
 * at two speeds through a narrow waist, over hairline threads and gold dust.
 * WebGL2, no libraries.
 *
 * Fills any positioned box. The stream leans toward the cursor.
 */
export default function Prism({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => stage(ref.current!, SCENE), []);
  return <canvas ref={ref} aria-hidden="true" className={className} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", background: "#0d0c0c" }} />;
}
