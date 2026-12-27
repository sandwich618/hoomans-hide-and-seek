// 黑貓的幾何：由「管狀部位」(身體、尾巴、四肢) 與「剛性部位」(頭、耳、腳掌) 組成，
// 每一根毛都是一片會面向鏡頭的細長葉片，實際位置在 shader 裡依骨架貼圖即時計算。
import * as THREE from 'three';
export const NR = 40;                       // rings per tube
export const PART = { torso:0, tail:1, legFL:2, legFR:3, legHL:4, legHR:5, head:6, earL:7, earR:8, pawFL:9, pawFR:10, pawHL:11, pawHR:12, eyeL:13, eyeR:14 };
export const NPART = 15;
const TAU = Math.PI*2, { sin, cos, abs, sqrt, exp, min, max, pow } = Math;
let seed = 1234567; const rnd = () => { seed = (seed*1664525+1013904223)>>>0; return seed/4294967296; };
const clamp = (x,a=0,b=1)=>min(b,max(a,x)), ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x);};
const V=(x,y,z)=>new THREE.Vector3(x,y,z);

/* ---------- head surface, head space: +z face, +y up, 1 unit = 100px of the reference sheet ---------- */
export function headPoint(yn, ph) {          // yn -1..1, ph angle (0 = +x, PI/2 = front)
  const rho = pow(max(0,1-yn*yn), .44), d = yn-.35;
  const a = min(1.62, 1.25+.62*d*d + (yn<-.1?.03:0)) + .15*exp(-pow((yn-.50)/.24,2));
  const front = sin(ph)>0;
  const b = front ? 1.10 : 1.14 + .1*exp(-pow((yn+.25)/.45,2));
  let x = rho*cos(ph)*a, z = rho*sin(ph)*b, y = yn*(yn>0?1.06+.10*yn*yn:1.06);
  if (front) {
    const g=(cx,cy,s,t)=>exp(-(pow((x-cx)/s,2)+pow((y-cy)/t,2)));
    z += .34*g(0,-.25,.40,.28) + .07*(g(.19,-.40,.17,.15)+g(-.19,-.40,.17,.15)) + .06*g(0,-.66,.26,.16) + .05*(g(.5,.93,.5,.16)+g(-.5,.93,.5,.16));
  }
  return V(x,y,z);
}
function headNormal(yn,ph){ const e=.012, p=headPoint(yn,ph), q=headPoint(clamp(yn+e,-.999,.999),ph), r=headPoint(yn,ph+e); return r.sub(p).cross(q.sub(p)).negate().normalize(); }
export function headFrontZ(x,y){             // surface z at a front-facing (x,y)
  const yn=clamp(y/1.06,-.99,.99); let lo=0,hi=Math.PI/2; for(let i=0;i<24;i++){const m=(lo+hi)/2; headPoint(yn,m).x>abs(x)?lo=m:hi=m;} return headPoint(yn,lo).z; }
export const EYE = { x:.54, y:.40, z:.755, rx:.53, ry:.48, rz:.27, yaw:.40 };
const NOSE = V(0,-.12,1.45);
function eyeMask(p,grow=1){ if(p.z<0) return 9; const X=(abs(p.x)-EYE.x+.02)/(EYE.rx*.97*grow), Y=(p.y-EYE.y)/(EYE.ry*grow); return sqrt(X*X+Y*Y); }

/* ---------- ear: a leaning, folded triangle. a -1..1 across, u 0..1 up, side: outer(+1)/inner(-1) ---------- */
function earPoint(u,a,s){ if(u<0){ const p=earPoint(0,a,s),k=-u; return V(p.x*(1-1.1*k)-.55*k,p.y-1.5*k,p.z*(1-k*1.2)-.02*k); }
  const w=.60*pow(1-u,.88)+.012*(1-u), c=1-a*a; return V(w*a+.05*u*u-.17*max(0,a)*pow(1-u,3), 1.42*u-.08*a*a*(1-u), -.30*c*pow(1-u,.8)*(s>0?1:.72)+ .06*u - (s>0?.05*(1-u):0)); }

/* ---------- output buffers ---------- */
export function buildCat(nStrands) {
  // body (undercoat) mesh
  const A=[],B=[],C=[],I=[]; let n=0;
  const vert=(a,b,c)=>{A.push(...a);B.push(...b);C.push(...c);return n++;};
  const tube=(part,seg)=>{ const s0=n; for(let j=0;j<NR;j++)for(let i=0;i<seg;i++){const t=i/seg*TAU; vert([cos(t),sin(t),j/(NR-1),part],[1,0,0,0],[0,0,0,0]);}
    for(let j=0;j<NR-1;j++)for(let i=0;i<seg;i++){const k=(i+1)%seg,a=s0+j*seg+i,b=s0+j*seg+k; I.push(a,b,a+seg,b,b+seg,a+seg);} };
  tube(0,40);tube(1,18);for(let p=2;p<6;p++)tube(p,20);
  const grid=(part,nu,nv,f,col=0,flip=false)=>{ const s0=n; for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const {p,nr}=f(i/nu,j/nv); vert([p.x,p.y,p.z,part],[nr.x,nr.y,nr.z,1],[0,0,0,col]);}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=s0+j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1; flip?I.push(a,c,b,b,c,d):I.push(a,b,c,b,d,c);} };
  grid(6,56,36,(u,v)=>{const y=-.999+1.998*(.5-.5*cos(v*Math.PI)),ph=-u*TAU; const p=headPoint(y,ph),nr=headNormal(y,ph); const m=eyeMask(p,1.0); if(m<1.05) p.z-=.12*(1.05-m)*2; return{p,nr};});
  for(const part of[7,8]) for(const s of[1,-1]) grid(part,12,20,(u,v)=>{const a=(u*2-1)*(part===7?1:-1),vv=v*1.355-.36,e=.01,p=earPoint(vv,a,s);
      const nr=earPoint(vv,a+e,s).sub(p).cross(earPoint(vv+e*.4,a,s).sub(p)).normalize(); if(nr.z*s>0) nr.negate(); if(part===8){p.x*=-1;nr.x*=-1;} return{p,nr};},s>0?0:1,s>0);
  const ell=(part,c,r,col=0,nu=16,nv=12)=>grid(part,nu,nv,(u,v)=>{const t=v*Math.PI,ph=-u*TAU,d=V(sin(t)*cos(ph),-cos(t),sin(t)*sin(ph));return{p:V(c[0]+d.x*r[0],c[1]+d.y*r[1],c[2]+d.z*r[2]),nr:V(d.x/r[0],d.y/r[1],d.z/r[2]).normalize()};},col);
  const pawE=[[[0,.03,-.03],[.235,.185,.28]],[[-.152,-.02,.20],[.108,.132,.155]],[[0,-.015,.245],[.112,.138,.16]],[[.152,-.02,.20],[.108,.132,.155]]];
  for(let p=9;p<13;p++){ for(const e of pawE) ell(p,e[0],e[1]); ell(p,[0,-.095,-.04],[.115,.07,.10],2,10,8); for(const x of[-.145,0,.145]) ell(p,[x,-.105,.215+(x?0:.03)],[.05,.045,.06],2,8,6); }
  const body=new THREE.BufferGeometry();
  const f32=(a,s)=>new THREE.BufferAttribute(new Float32Array(a),s);
  body.setAttribute('position',f32(new Float32Array(n*3),3)); body.setAttribute('aA',f32(A,4)); body.setAttribute('aB',f32(B,4)); body.setAttribute('aC',f32(C,4)); body.setIndex(I);

  // strands
  const S=[];  // [A4,B4,C4,D4]
  const add=(root,part,b,kind,comb,len,wid,lift)=>S.push([root[0],root[1],root[2],part,b[0],b[1],b[2],kind,comb[0],comb[1],comb[2],len,wid,rnd(),lift,rnd()]);
  const share={torso:.315,head:.36,tail:.075,front:.075,hind:.12,ears:.05,paws:.035,lids:.03}, N=k=>Math.round(share[k]*nStrands);
  // tubes: density follows circumference (rest profile)
  const tubeS=(part,cnt,rad,len,wid,lift,flow)=>{ let k=0; while(k<cnt){ const v=rnd(); if(rnd()>rad(v)) continue; const t=rnd()*TAU; add([cos(t),sin(t),v],part,[flow,(rnd()-.5)*.55,0],0,[0,0,0],len(v,t)*(.7+.6*rnd()),wid*(.7+.6*rnd()),lift(v)); k++; } };
  tubeS(0,N('torso'),v=>v<.03?.55:1-.52*v,v=>.31-.06*v,.036,()=>.50,-1);
  tubeS(1,N('tail'),v=>1,v=>.24+.20*v,.036,v=>.45+.12*v,1);
  for(const p of[2,3]) tubeS(p,N('front')/2,v=>1-.45*v,v=>.24-.13*v,.030,()=>.38,1);
  for(const p of[4,5]) tubeS(p,N('hind')/2,v=>1-.72*ss(.15,.75,v),v=>.29-.18*ss(.3,.95,v),.033,()=>.42,1);
  // head
  { let k=0; const M=N('head'); while(k<M){ let yn=rnd()*2-1; const ph=rnd()*TAU, p=headPoint(yn,ph); if(p.z>0&&eyeMask(p)<1.03) continue; if(p.z>.9&&abs(p.x)<.13&&p.y>-.25&&p.y<-.02) continue;
      if(abs(yn)>.9&&rnd()<.5) continue;
      const nr=headNormal(yn,ph), dN=p.distanceTo(NOSE), face=p.z>0?1:0, m=eyeMask(p);
      let c=p.clone().sub(NOSE).normalize(); c.y-=.30*ss(.4,1.6,dN)*(p.y>.75&&p.z>-.2?0:1); c.z-=.25; 
      if(p.z<0){ c.y-=.75; } if(p.y>.55&&p.z>0&&abs(p.x)<.6) c.y+=.45;
      if(face&&m<1.6){ const o=V(p.x-Math.sign(p.x)*EYE.x,p.y-EYE.y,0).normalize(); c.addScaledVector(o,1.4*(1.6-m)); }
      c.addScaledVector(nr,-c.dot(nr)).normalize(); c.x+=(rnd()-.5)*.35;c.y+=(rnd()-.5)*.35;c.z+=(rnd()-.5)*.35;
      let L=.055+.26*ss(.28,1.35,dN); const cheek=ss(.95,1.4,abs(p.x))*ss(.35,-.25,p.y); L+=.17*cheek; if(p.y<-.75) L+=.03; if(face&&p.y>.9) L*=.85; if(face&&m<1.45) L*=.38+.62*ss(1.03,1.45,m);
      add([p.x,p.y,p.z],6,[nr.x,nr.y,nr.z],1,[c.x,c.y,c.z],L*(.7+.6*rnd()),(.026+.012*ss(.4,1.2,dN))*(.7+.6*rnd()),.40+.22*cheek); k++; } }
  // ears: outer back + rim tufts + a few pale inner hairs
  for(const part of[7,8]){ const M=N('ears')/2,sx=part===7?1:-1; for(let i=0;i<M;i++){ const rim=rnd()<.34; let u=1-sqrt(rnd()*.995+.004),a=rim?(rnd()<.5?-1:1)*(1-rnd()*.03):rnd()*2-1; if(rim) u=rnd()*.99; else if(rnd()<.22) u=-rnd()*.22; const p=earPoint(u,a,1),e=.01; const nr=earPoint(u,min(1,a)+e,1).sub(p).cross(earPoint(u+e*.4,a,1).sub(p)).normalize(); if(nr.z>0)nr.negate();
      if(rim){nr.set(a*.8,.25,-.35).normalize();} const c=V(a*(rim?.35:.12)+(rnd()-.5)*.3,1,-.1); add([p.x*sx,p.y,p.z],part,[nr.x*sx,nr.y,nr.z],1,[c.x*sx,c.y,c.z],(.13+.12*u+(u>.86?.12:0))*(.7+.6*rnd()),.026*(.7+.6*rnd()),rim?.22:.3); }
    // root tufts: longer fur that sweeps off the ear and over the skull, hiding the seam all round
    for(let i=0;i<M*.55;i++){ const a=rnd()*2-1,u=-.06+rnd()*.24,p=earPoint(u,a,1); const nr=V(a*.8,.05,-.8+.3*abs(a)).normalize(), c=V(a*.55+(rnd()-.5)*.4,-1,-.45+(rnd()-.5)*.3); add([p.x*sx,p.y,p.z],part,[nr.x*sx,nr.y,nr.z],1,[c.x*sx,c.y,c.z],(.24+.14*rnd()),.032*(.7+.6*rnd()),.34); }
    for(let i=0;i<M*.12;i++){ const u=rnd()*.14-.04,p=earPoint(u,1,1); add([p.x*sx,p.y,p.z+.02],part,[.75*sx,.05,.6],1,[(.35+(rnd()-.5)*.3)*sx,-1,-.1+(rnd()-.5)*.5],.22+.12*rnd(),.032,.3); }
    for(let i=0;i<9;i++){ const a=-.55+i*.06,p=earPoint(.03+rnd()*.05,a,-1); add([p.x*sx,p.y,p.z+.02],part,[0,0,1],3,[(-.35+i*.09)*sx,1,.15],.34+.2*rnd(),.012,.22);} }
  for(let part=9;part<13;part++){ const M=N('paws')/4; for(let i=0;i<M;i++){ const e=pawE[rnd()<.5?0:1+Math.floor(rnd()*3)],y=rnd()*1.7-.7,t=rnd()*TAU,q=sqrt(max(0,1-y*y)),d=V(q*cos(t),y,q*sin(t)),r=e[1]; const nr=V(d.x/r[0],d.y/r[1],d.z/r[2]).normalize(); add([e[0][0]+d.x*r[0],e[0][1]+d.y*r[1],e[0][2]+d.z*r[2]],part,[nr.x,nr.y,nr.z],1,[d.x*.3,-.15,-.8],.042*(.7+.6*rnd()),.020,.12);} }
  // eyelids: strands on the eye ellipsoid, hidden in the shader where the eye is open
  for(const part of[13,14]){ const M=N('lids')/2; for(let i=0;i<M;i++){ let x,y; do{x=rnd()*2-1;y=rnd()*2-1;}while(x*x+y*y>.99); const z=sqrt(1-x*x-y*y); add([x,y,z],part,[x/EYE.rx**2,y/EYE.ry**2,z/EYE.rz**2],2,[x*.8,y>0?.9:-.9,-.2],.10*(.7+.6*rnd()),.022,.2);} }
  for(let i=S.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[S[i],S[j]]=[S[j],S[i]];}  // shuffled, so a prefix is a uniform thinning
  const g=new THREE.InstancedBufferGeometry(), M=S.length, bufs=[0,1,2,3].map(()=>new Float32Array(M*4)); S.forEach((s,i)=>{for(let b=0;b<4;b++)for(let k=0;k<4;k++)bufs[b][i*4+k]=s[b*4+k];});
  ['aA','aB','aC','aD'].forEach((k,b)=>g.setAttribute(k,new THREE.InstancedBufferAttribute(bufs[b],4)));
  g.setAttribute('position',f32([-1,0,0, 1,0,0, -1,.34,0, 1,.34,0, -1,.7,0, 1,.7,0, 0,1,0],3)); g.setIndex([0,1,2,1,3,2,2,3,4,3,5,4,4,5,6]); g.instanceCount=M;
  return { body, strands:g, count:M };
}
/* face pieces that ride on the head */
export function mouthGeometry(){ const g=new THREE.PlaneGeometry(1.5,1.05,40,28), p=g.attributes.position; for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i)-.62; p.setXYZ(i,x,y,headFrontZ(x,max(-.98,y))+.075-(y<-.95?(-.95-y)*.5:0));} g.computeVertexNormals(); return g; }
/* nose: a soft cushion with a rounded, upside-down triangle outline */
export function noseGeometry(){
  const r=.036, T=[[-.122,.040],[0,-.082],[.122,.040]], edge=(x,y)=>{ let d=1e9,inn=true; for(let k=0;k<3;k++){const a=T[k],b=T[(k+1)%3],ex=b[0]-a[0],ey=b[1]-a[1],h=clamp(((x-a[0])*ex+(y-a[1])*ey)/(ex*ex+ey*ey),0,1); d=Math.min(d,Math.hypot(x-a[0]-ex*h,y-a[1]-ey*h)); if(ex*(y-a[1])-ey*(x-a[0])<0)inn=false;} return (inn?-d:d)-r; };
  const out=t=>{ let lo=0,hi=.3; for(let k=0;k<22;k++){const m=(lo+hi)/2; edge(Math.cos(t)*m,Math.sin(t)*m)<0?lo=m:hi=m;} return lo; };
  const g=new THREE.SphereGeometry(1,64,40), p=g.attributes.position; g.rotateX(Math.PI/2);  // pole to the front, so the rim follows the outline
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),q=Math.min(1,Math.hypot(x,y)),t=Math.atan2(y,x),R=q>1e-5?out(t):0,X=Math.cos(t)*R*q,Y=Math.sin(t)*R*q; p.setXYZ(i,X,Y-.003*Math.exp(-(X*X)/.003)*ss(0,.07,Y),z*.080);}
  g.computeVertexNormals(); return g; }
export function whiskerGeometry(){ const P=[],N=[],T=[],I=[]; let n=0; const W=[[.34,-.30,1.95,.12,-.25],[.38,-.36,2.05,-.02,-.42],[.38,-.43,1.85,-.16,-.60],[.32,-.50,1.45,-.34,-.70],[.40,-.26,1.35,.26,-.18]];
  for(const s of[1,-1]) for(const [x,y,L,up,dr] of W){ const a=V(x*s,y,headFrontZ(x,y)+.02), pts=[]; for(let i=0;i<=14;i++){const t=i/14; pts.push(V(a.x+s*L*t*.97,a.y+up*t+dr*t*t,a.z+.18*t-.55*t*t));}
    for(let i=0;i<=14;i++){const d=pts[min(14,i+1)].clone().sub(pts[max(0,i-1)]).normalize(),u=V(0,1,0).cross(d).normalize(),w=d.clone().cross(u),r=.0095*(1-pow(i/14,1.6)*.92); for(let k=0;k<5;k++){const q=k/5*TAU,o=u.clone().multiplyScalar(cos(q)).addScaledVector(w,sin(q)); P.push(pts[i].x+o.x*r,pts[i].y+o.y*r,pts[i].z+o.z*r);N.push(o.x,o.y,o.z);T.push(i/14);}}
    for(let i=0;i<14;i++)for(let k=0;k<5;k++){const a=n+i*5+k,b=n+i*5+(k+1)%5;I.push(a,a+5,b,b,a+5,b+5);} n+=75; }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); g.setAttribute('aT',new THREE.Float32BufferAttribute(T,1)); g.setIndex(I); return g; }
