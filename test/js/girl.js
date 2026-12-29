// 小女孩角色：與貓同一套「骨架貼圖 + 管狀部位」做法。單位：1 = 參考圖 100px，腳底為 0。
import * as THREE from 'three';
import { LIGHTS } from './shaders.js';
const { sin, cos, abs, sqrt, exp, min, max, PI, floor, hypot, atan2, pow } = Math, TAU=PI*2;
const cl=(x,a=0,b=1)=>min(b,max(a,x)), ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x);}, mix=(a,b,t)=>a+(b-a)*t, wrap=a=>atan2(sin(a),cos(a)), V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const GS=.0161;                 // 約 15.5 公分高
const NR=32, P={torso:0,neck:1,armL:2,armR:3,slvL:4,slvR:5,legL:6,legR:7,pntL:8,pntR:9,shirt:10,head:11,handL:12,handR:13,footL:14,footR:15,shinL:16,shinR:17,slipL:18,slipR:19}, NP=20;
let seed=99; const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const M={skin:0,shirt:1,torso:2,pants:3,hair:4,button:5,face:6,cap:7,slip:8,sock:9};

/* ================= geometry ================= */
const G2=(x,y,cx,cy,s,t)=>exp(-(pow((x-cx)/s,2)+pow((y-cy)/t,2)));
export const EY={x:.355,y:-.02,rx:.205,ry:.195};
function headPt(yn,ph){
  const rho=pow(max(0,1-yn*yn),.47), a=.75-.05*ss(.1,.9,yn)+.03*exp(-pow((yn+.32)/.25,2)), front=sin(ph)>0, b=front?.80:.84;
  let x=rho*cos(ph)*a, z=rho*sin(ph)*b, y=yn*(yn>0?.94:.90);
  if(front){ z+=.135*G2(x,y,0,-.285,.075,.075)+.035*G2(x,y,0,-.13,.06,.14)+.035*G2(x,y,0,-.53,.16,.07)+.05*G2(x,y,0,-.78,.2,.12)+.03*(G2(x,y,.45,-.34,.2,.16)+G2(x,y,-.45,-.34,.2,.16))+.028*(G2(x,y,EY.x,EY.y,.2,.18)+G2(x,y,-EY.x,EY.y,.2,.18))-.03*(G2(x,y,.36,.22,.2,.08)+G2(x,y,-.36,.22,.2,.08)); }
  return V(x,y,z);
}
// hair envelope. az: 0 = front, + = character's left; v: 0 crown .. 1 tips
function hairPt(az,v,dep=0){
  const k=[[.02,1.03],[.46,.99],[.80,.72],[1.05,.30],[1.19,-.16],[1.25,-.58],[1.20,-.84]], t=cl(v)*(k.length-1), i=min(k.length-2,floor(t)), f=t-i, g=j=>k[cl(j,0,k.length-1)];
  const cr=c=>{const a=g(i-1)[c],b=g(i)[c],d=g(i+1)[c],e=g(i+2)[c];return .5*(2*b+(-a+d)*f+(2*a-5*b+4*d-e)*f*f+(-a+3*b-3*d+e)*f*f*f);};
  const back=ss(1.2,2.6,abs(az)), r=cr(0)*(1-dep*.16), y=cr(1)*(1-dep*.06)-.05*back*v; const zf=cos(az);
  return V(sin(az)*r*1.02, y, zf*r*(zf>0?.86:1.04)-.10*back*v + .34*pow(1-v,2)*(1-back) );
}
const ZERO=[0,0,0];
const cone=(a,b,r1,r2)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=dx*dx+dy*dy+dz*dz;return(x,y,z)=>{const px=x-a[0],py=y-a[1],pz=z-a[2],h=cl((px*dx+py*dy+pz*dz)/l);return hypot(px-dx*h,py-dy*h,pz-dz*h)-mix(r1,r2,h);};};
const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25;};
/* Bare foot + lower leg as one skin: a blended distance field, meshed once with surface nets.
   Space: ankle at the origin, leg up +y, toes +z, sole at y=-.30, big toe on +x. */
function footSkin(){
  const body=[[cone([0,1.55,.0],[0,.80,-.010],.166,.128),.01],[cone([0,.80,-.010],[0,.10,-.020],.128,.084),.012],[cone([0,.10,-.020],[0,-.06,-.030],.084,.086),.012],[cone([0,-.02,-.045],[0,-.175,-.115],.070,.118),.09],[cone([0,-.075,.0],[.030,-.195,.38],.078,.080),.13],
    [cone([.01,-.20,-.09],[-.105,-.232,.40],.092,.064),.10],[cone([.0,-.19,-.07],[.105,-.224,.44],.082,.072),.10],[cone([-.120,-.236,.42],[.115,-.228,.45],.058,.066),.07],[cone([.066,-.005,-.02],[.068,-.012,-.02],.028,.028),.05],[cone([-.064,-.030,-.03],[-.066,-.037,-.03],.027,.027),.05]];
  const toes=[[.128,.735,.080,.10],[.018,.760,.058,.03],[-.062,.730,.053,-.045],[-.133,.685,.049,-.11],[-.195,.625,.046,-.16]].map(([x,z,r,x0])=>[cone([x0,-.298+r*1.1,.45],[x*.98,-.298+r*1.12,z-.07],r*.98,r*.84),cone([x*.98,-.298+r*1.05,z-.05],[x,-.298+r,z],r*.96,r)]);
  const F=(x,y,z)=>{let d=9;for(const[f,k]of body)d=smin(d,f(x,y,z),k);if(z>.3&&y<0){let e=9;for(const[a,b]of toes)e=smin(e,smin(a(x,y,z),b(x,y,z),.03),.016);d=smin(d,e,.075);}const g=-.300-y;return -smin(-d,-g,.05);};
  return net(F,.024,[-.34,-.35,-.34],[29,74,51]);
}
/* surface nets over a distance field; each vertex is pulled onto the surface, 4th value = crease openness */
function net(F,h,lo,N){
  const id=(i,j,k)=>i+N[0]*(j+N[1]*k),v=new Float32Array(N[0]*N[1]*N[2]),vi=new Int32Array(v.length).fill(-1),P3=[],NN=[],Ix=[];
  for(let k=0;k<N[2];k++)for(let j=0;j<N[1];j++)for(let i=0;i<N[0];i++)v[id(i,j,k)]=F(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h);
  const grad=(x,y,z,e=.006)=>{const g=[F(x+e,y,z)-F(x-e,y,z),F(x,y+e,z)-F(x,y-e,z),F(x,y,z+e)-F(x,y,z-e)],l=hypot(...g)||1;return g.map(q=>q/l);};
  for(let k=0;k<N[2]-1;k++)for(let j=0;j<N[1]-1;j++)for(let i=0;i<N[0]-1;i++){let c=0,sx=0,sy=0,sz=0;const q=(a,b)=>{const va=v[id(i+(a&1),j+(a>>1&1),k+(a>>2))],vb=v[id(i+(b&1),j+(b>>1&1),k+(b>>2))];if(va<0!==vb<0){const t=va/(va-vb);sx+=mix(a&1,b&1,t);sy+=mix(a>>1&1,b>>1&1,t);sz+=mix(a>>2,b>>2,t);c++;}};
    for(const[a,b]of EDG)q(a,b);if(!c)continue;let x=lo[0]+(i+sx/c)*h,y=lo[1]+(j+sy/c)*h,z=lo[2]+(k+sz/c)*h,g;for(let r=0;r<2;r++){g=grad(x,y,z);const d=F(x,y,z);x-=g[0]*d;y-=g[1]*d;z-=g[2]*d;}g=grad(x,y,z,.012);vi[id(i,j,k)]=P3.length;P3.push([x,y,z,min(cl(F(x+g[0]*.05,y+g[1]*.05,z+g[2]*.05)/.05),cl(F(x+g[0]*.12,y+g[1]*.12,z+g[2]*.12)/.12))]);NN.push(g);}
  const quad=(a,b,c,d,f)=>{if(min(a,b,c,d)<0)return;f?Ix.push(a,b,c,a,c,d):Ix.push(a,c,b,a,d,c);};
  for(let k=1;k<N[2]-1;k++)for(let j=1;j<N[1]-1;j++)for(let i=1;i<N[0]-1;i++){const s=v[id(i,j,k)]<0;
    if(s!==v[id(i+1,j,k)]<0)quad(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],s);
    if(s!==v[id(i,j+1,k)]<0)quad(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],s);
    if(s!==v[id(i,j,k+1)]<0)quad(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],s);}
  return{P3,NN,Ix};
}
/* House slipper, same space as the foot: a broad closed felt toe over a thick sole that shows all round, open heel, fleece rim (y -.42 .. -.10). */
function slipper(){
  // the outline of the sole: rounder and wider than the foot, with a little left over behind the heel
  const foot=(x,z)=>{const h=cl((z+.12)/.70),dz=z+.12-.70*h;return hypot(x-.012*h,dz)-mix(.235,.325,ss(0,1,h));};
  const slab=(x,y,z,y0,hy,r,grow)=>{const a=foot(x,z)-grow+r,b=abs(y-y0)-hy+r;return min(max(a,b),0)+hypot(max(a,0),max(b,0))-r;};
  const sole=(x,y,z)=>slab(x,y,z,-.362,.058,.040,0), bed=(x,y,z)=>max(slab(x,y,z,-.292,.040,.034,-.022),-(slab(x,y,z,-.255,.050,.030,-.075)));
  const dome=cone([0,-.170,.08],[0,-.215,.600],.200,.215),U=(x,y,z)=>dome((x-.012)/mix(1.34,1.50,ss(.10,.60,z)),y,z);
  const cut=(x,y,z)=>.235+.20*(y+.30)-.35*x*x-z, fuzz=(x,y,z)=>.007*sin(x*61+y*23)*sin(y*57+z*31)*sin(z*67+x*19);
  const smax=(a,b,k)=>-smin(-a,-b,k), up=(x,y,z)=>{const u=U(x,y,z);return smax(smax(smax(u,-(u+.045),.02),cut(x,y,z),.02),-.318-y,.02);};
  const rim=(x,y,z)=>max(hypot(U(x,y,z)+.012,cut(x,y,z)+.010)-.050-fuzz(x,y,z),-.300-y);
  const base=(x,y,z)=>min(sole(x,y,z),bed(x,y,z)), G=net((x,y,z)=>min(smin(up(x,y,z),base(x,y,z),.012),rim(x,y,z)),.0185,[-.44,-.47,-.42],[48,36,76]);
  G.A=G.P3.map(([x,y,z])=>[rim(x,y,z)-min(up(x,y,z),base(x,y,z)),U(x,y,z)]);return G;
}
/* Knitted sock for bed, same space as the foot: smooth over the toes, a thick cuff above the ankle */
function sock(){
  const g=.024,body=[[cone([0,.80,-.010],[0,.10,-.020],.132,.094),.01],[cone([0,.10,-.020],[0,-.06,-.030],.094,.092),.02],[cone([0,-.02,-.045],[0,-.175,-.115],.078,.118),.10],[cone([0,-.075,.0],[.020,-.180,.40],.086,.098),.14],[cone([.0,-.195,-.09],[-.075,-.215,.50],.094,.086),.12],[cone([.0,-.190,-.07],[.070,-.205,.55],.086,.096),.12],[cone([-.04,-.210,.50],[.02,-.208,.565],.090,.096),.08]];
  const F=(x,y,z)=>{let d=9;for(const[f,k]of body)d=smin(d,f(x,y,z),k);d-=g;d=smin(d,max(hypot(x,z+.008)-.168,abs(y-.50)-.085),.02);d=max(d,y-.585);return -smin(-d,.318+y,.05);};
  return net(F,.0225,[-.34,-.36,-.36],[31,45,52]);
}
const EDG=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
// fewer points for a rigid piece: neighbours that face the same way become one
const thin=(K,cell)=>{const M=new Map(),to=[],P3=[],NN=[],A=[],cnt=[];K.P3.forEach((p,j)=>{const m=K.NN[j],k=[p[0],p[1],p[2]].map(v=>Math.round(v/cell)).join()+'|'+m.slice(0,3).map(v=>Math.round(v*1.2)).join();let i=M.get(k);if(i===undefined){i=P3.length;M.set(k,i);P3.push(p.map(()=>0));NN.push([0,0,0]);A.push(K.A?K.A[j].map(()=>0):null);cnt.push(0);}to.push(i);cnt[i]++;p.forEach((v,q)=>P3[i][q]+=v);for(let q=0;q<3;q++)NN[i][q]+=m[q];K.A?.[j].forEach((v,q)=>A[i][q]+=v);});
  P3.forEach((p,i)=>{p.forEach((v,q)=>p[q]=v/cnt[i]);const l=Math.hypot(...NN[i])||1;NN[i]=NN[i].map(v=>v/l);A[i]&&(A[i]=A[i].map(v=>v/cnt[i]));});const Ix=[];for(let j=0;j<K.Ix.length;j+=3){const a=to[K.Ix[j]],b=to[K.Ix[j+1]],c=to[K.Ix[j+2]];if(a!==b&&b!==c&&a!==c)Ix.push(a,b,c);}return{P3,NN,A:K.A&&A,Ix};};
// lite: for phones while playing, when she is only a few centimetres tall on the screen
export function buildGirl(dens=1,lite=false){
  const A=[],B=[],C=[],TT=[],I=[]; let n=0;
  const vert=(a,b,c,t=ZERO)=>{A.push(a[0],a[1],a[2],a[3]);B.push(b[0],b[1],b[2],b[3]);C.push(c[0],c[1],c[2],c[3]);TT.push(t[0],t[1],t[2]);return n++;};
  const grid=(nu,nv,f,skip)=>{if(lite){nu=nu>13?Math.max(9,Math.round(nu*.5)):nu>9?6:nu;nv=nv>13?Math.max(8,Math.round(nv*.42)):nv>9?6:nv;}const s=n;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)vert(...f(i/nu,j/nv));for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){if(skip&&skip((i+.5)/nu,(j+.5)/nv))continue;const a=s+j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;I.push(a,b,c,b,d,c);}};
  // tube in ring space: root=(cos*k, sin*k, v); front of the body is +sin
  const tube=(part,mat,nu,nv,wid,len,o={})=>grid(nu,nv,(u,v)=>{const vv=mix(o.v0??0,o.v1??1,v),t=u*TAU,k=o.k?o.k(vv,t):1;return[[cos(t)*k,sin(t)*k,vv,part],[0,0,0,0],[t*wid,vv*len,mat,o.e?o.e(vv,t):0]];});
  tube(P.torso,M.torso,40,48,.42,3.0); tube(P.neck,M.skin,18,10,.15,1);
  for(const s of[0,1]){ tube(P.armL+s,M.skin,16,28,.13,2.5,{v0:.35}); tube(P.legL+s,M.skin,18,26,.15,4.4,{v0:.45});
    const cuff=v=>v<.775?1+.018*sin(v*46)*ss(.35,.7,v):v<.80?mix(1.0,1.20,ss(.775,.80,v)):v<.985?1.20+.06*sin((v-.8)/.185*PI):mix(1.2,.86,ss(.985,1,v));
    tube(P.slvL+s,M.shirt,30,64,.34,1.7,{k:cuff,e:v=>v>.775?2:1});
    tube(P.pntL+s,M.pants,40,44,.55,3.8,{k:(v,t)=>1+ss(.3,1,v)*(.030*sin(t*3+s*2+.7)+.022*sin(t*5+1.3))}); }
  // open shirt: angle runs round the back from one front edge to the other
  const gap=v=>mix(.44,.80,ss(.25,1,v))*ss(-.1,.12,v)+.18*(1-ss(0,.14,v)), hem=t=>{const c=cos(t);return 1-.085*exp(-pow((abs(c)-.99)/.16,2))-.02*(sin(t)<0?0:1);};
  for(const inn of[0,1]) grid(72,48,(u,v)=>{const v2=v,g=gap(v2),t=PI/2+g+u*(TAU-2*g),vv=v2*mix(1,hem(t),ss(.6,1,v2)),k=(1+ss(.35,1,vv)*(.030*sin(t*5+.5)+.025*sin(t*8+2)))*(1-inn*.028),ed=min(u,1-u)*(TAU-2*g)*.8; return[[cos(t)*k,sin(t)*k,vv,P.shirt],[inn?1:0,0,0,0],[t*.8,vv*3.4,M.shirt,3+min(.99,ed)]];});
  // collar: a leaf folded over the neckline
  grid(48,7,(u,w)=>{const g=.30,t=PI/2+g+u*(TAU-2*g),fr=exp(-pow(min(u,1-u)/.10,2)),v=mix(.012,.125+.075*fr,w),k=1.05+.34*(1-w)*w*1.6+.15*(1-w)*.4+.05; return[[cos(t)*k,sin(t)*k,v,P.shirt],[0,0,0,0],[t*.4,w*.5,M.shirt,3+min(.99,min(min(u,1-u)*3,(1-w)*.45))]];});
  // frayed hems: little threads past the last ring
  const thread=(part,t,k,v,len,w,mat)=>{const o=(rnd()-.5)*.10,a=vert([cos(t-w)*k,sin(t-w)*k,v,part],[0,0,0,0],[0,0,mat,9]),b=vert([cos(t+w)*k,sin(t+w)*k,v,part],[0,0,0,0],[0,0,mat,9]),c=vert([cos(t+o)*(k+.03*rnd()),sin(t+o)*(k+.03*rnd()),v,part],[0,len,0,0],[0,1,mat,9]);I.push(a,b,c);};
  for(const s of[0,1])for(let i=0;i<300;i++){const t=rnd()*TAU;thread(P.pntL+s,t,1+(.030*sin(t*3+s*2+.7)+.022*sin(t*5+1.3)),1,.06+.12*rnd(),.012+.012*rnd(),M.pants);}
  for(let i=0;i<230;i++){const g=gap(1),t=PI/2+g+rnd()*(TAU-2*g);thread(P.shirt,t,1+.030*sin(t*5+.5)+.025*sin(t*8+2),hem(t),.03+.07*rnd(),.010,M.shirt);}
  /* rigid pieces */
  const surf=(part,mat,nu,nv,f,x=0)=>grid(nu,nv,(u,v)=>{const e=.004,p=f(u,v),a=f(u<.5?u+e:u,v).sub(f(u<.5?u:u-e,v)),b=f(u,v<.5?v+e:v).sub(f(u,v<.5?v:v-e)),nr=b.cross(a);if(mat===M.skin)nr.negate();if(nr.lengthSq()<1e-14)nr.set(0,v<.5?-1:1,0);return[[p.x,p.y,p.z,part],[...nr.normalize().toArray(),1],[u,v,mat,x]];});
  const ell=(part,mat,c,r,nu=14,nv=10,x=0)=>grid(nu,nv,(u,v)=>{const t=v*PI,h=u*TAU,d=V(sin(t)*cos(h),-cos(t),sin(t)*sin(h));return[[c[0]+d.x*r[0],c[1]+d.y*r[1],c[2]+d.z*r[2],part],[...V(d.x/r[0],d.y/r[1],d.z/r[2]).normalize().toArray(),1],[u,v,mat,x]];});
  surf(P.head,M.face,72,64,(u,v)=>headPt(-cos(cl(v,.0005,.9995)*PI),u*TAU+PI*1.5));
  for(const s of[1,-1]) ell(P.head,M.skin,[s*.735,-.20,.02],[.055,.14,.10]);
  // hand: wrist at origin, fingers along +z, back of the hand +y, thumb on -x*side
  const finger=(part,a,dir,L,r,curl)=>{const d=V(...dir).normalize();surf(part,M.skin,10,12,(u,v)=>{const t=u*TAU,q=v<.75?v/.75:1,cap=v<.75?1:cos((v-.75)/.25*PI/2),l=v<.75?v/.75*(L-r):L-r+r*sin((v-.75)/.25*PI/2),rr=r*mix(1.08,.84,q)*cap;const c=V(a[0]+d.x*l,a[1]+d.y*l-curl*l*l,a[2]+d.z*l),sx=V(d.z,0,-d.x).normalize();return c.addScaledVector(sx,cos(t)*rr).add(V(0,sin(t)*rr*.95,0));});};
  for(const i of[0,1]){const q=i?1:-1,h=P.handL+i; surf(h,M.skin,18,16,(u,v)=>{const t=u*TAU,z=-.06+.44*v,w=mix(.105,.158,ss(.05,.7,v))*sqrt(max(.0,1-pow(max(0,(v-.80)/.2),2.4))),th=mix(.10,.062,ss(0,.6,v))*sqrt(max(0,1-pow(max(0,(v-.80)/.2),2.4)));return V(cos(t)*w,sin(t)*th-.02*v,z);});
    ell(h,M.skin,[0,-.005,.0],[.100,.092,.115],12,8);
    [[-.105,.95,.33],[-.035,1.0,.37],[.035,.98,.35],[.10,.9,.28]].forEach(([x,,L],j)=>finger(h,[-x*q*1.05*-1,-.015,.31-.03*abs(j-1.3)],[(x*1.5)*q,-.03,1],L,.040-.003*(j===3),.55)); finger(h,[q*.09,-.02,.09],[q*.75,-.12,.72],.27,.043,.35); }
  // foot: ankle at origin, sole at -.30
  { const K=lite?thin(footSkin(),.045):footSkin(); for(const i of[0,1]){const q=i?1:-1,b=n;K.P3.forEach((p,j)=>vert([p[0]*q*(1-.14*ss(.16,.40,p[2])),p[1]-.16*(p[1]+.30)*ss(.16,.40,p[2]),p[2]-.07*ss(.30,.70,p[2]),P.footL+i],[K.NN[j][0]*q,K.NN[j][1],K.NN[j][2],3],[10+p[3],p[1]+.6,M.skin,ss(-.17,.24,p[1]-p[2]*.35)]));for(let j=0;j<K.Ix.length;j+=3)q>0?I.push(b+K.Ix[j],b+K.Ix[j+1],b+K.Ix[j+2]):I.push(b+K.Ix[j],b+K.Ix[j+2],b+K.Ix[j+1]);} }
  { const K=lite?thin(slipper(),.045):slipper(); for(const i of[0,1]){const q=i?1:-1,b=n;K.P3.forEach((p,j)=>vert([p[0]*q,p[1],p[2],P.slipL+i],[K.NN[j][0]*q,K.NN[j][1],K.NN[j][2],1],[K.A[j][0],K.A[j][1],M.slip,p[3]]));for(let j=0;j<K.Ix.length;j+=3)q>0?I.push(b+K.Ix[j],b+K.Ix[j+1],b+K.Ix[j+2]):I.push(b+K.Ix[j],b+K.Ix[j+2],b+K.Ix[j+1]);} }
  { const K=lite?thin(sock(),.045):sock(); for(const i of[0,1]){const q=i?1:-1,b=n;K.P3.forEach((p,j)=>vert([p[0]*q,p[1],p[2],P.footL+i],[K.NN[j][0]*q,K.NN[j][1],K.NN[j][2],3],[p[3],p[1],M.sock,ss(-.17,.24,p[1]-p[2]*.35)]));for(let j=0;j<K.Ix.length;j+=3)q>0?I.push(b+K.Ix[j],b+K.Ix[j+1],b+K.Ix[j+2]):I.push(b+K.Ix[j],b+K.Ix[j+2],b+K.Ix[j+1]);} }
  ell(P.torso,M.button,[0,0,0],[0,0,0],3,3); // placeholder keeps the part table simple
  /* hair: chunky tapered locks, plus fly-away hairs, over a dark cap */
  grid(48,26,(u,v)=>{const az=(u*2-1)*PI,p=hairPt(az,v*.82,1.0),q=hairPt(az,min(1,v*.82+.02),1.0),r=hairPt(az+.02,v*.82,1.0),nr=q.sub(p).cross(r.sub(p)).normalize();if(nr.dot(p)<0)nr.negate();return[[p.x,p.y,p.z,P.head],[...nr.toArray(),2],[u*8,v*.82,M.cap,.5]];},(u,v)=>abs(u*2-1)*PI<.30+.62*ss(.18,.55,v)&&v>.16);
  const lock=(az0,az1,v0,v1,dep,wid,th,curl,wav,id)=>{ const N=lite?7:13,K=lite?4:6,pts=[]; for(let i=0;i<=N;i++){const t=i/N,v=mix(v0,v1,t),az=mix(az0,az1,ss(0,.62,t))+wav*sin(t*7+id*9)*t*.075,p=hairPt(az,v,dep),o=V(sin(az),0,cos(az)),f=ss(.70,1,t);p.addScaledVector(o,curl*f*f*.34+.055*sin(t*8+id*20)*t);p.y+=max(0,curl)*f*f*.12;pts.push(p);}
    const s=n; for(let i=0;i<=N;i++){const t=i/N,T=pts[min(N,i+1)].clone().sub(pts[max(0,i-1)]).normalize(),out=V(pts[i].x,(pts[i].y-.1)*.8,pts[i].z).normalize(),S=T.clone().cross(out).normalize(),O=S.clone().cross(T).normalize(),w=wid*(.55+.45*ss(0,.3,t))*pow(1-pow(t,4.5),.75)+.002,h=th*pow(1-pow(t,3),.8)+.001; for(let k=0;k<=K;k++){const a=k/K*TAU,p=pts[i].clone().addScaledVector(S,cos(a)*w).addScaledVector(O,sin(a)*h),nr=S.clone().multiplyScalar(cos(a)*.55).addScaledVector(O,sin(a)).normalize();vert([p.x,p.y,p.z,P.head],[nr.x,nr.y,nr.z,2],[cos(a)*.5+.5,t,M.hair,id]);}}
    for(let i=0;i<N;i++)for(let k=0;k<K;k++){const a=s+i*(K+1)+k,b=a+1,c=a+K+1,d=c+1;I.push(a,c,b,b,c,d);} };
  const face=.80; for(let L=0;L<4;L++){const m=[46,50,54,46][L];for(let i=0;i<m;i++){const side=i%2?1:-1,q=(floor(i/2)+rnd()*.9)/(m/2),az=side*mix(face-.02+.05*L,PI+.06,q),r0=side*mix(.18,PI,pow(q,.9)); lock(r0,az,.02+.05*rnd()+(L>2?.12:0),.58+.18*rnd(),[.95,.72,.50,.36][L]+rnd()*.12,.105+.06*rnd()-(L>2?.02:0),.042+.012*rnd(),0,1.3*(rnd()-.3)*2,rnd());}}
  const base=I.length; // everything up to here casts shadows; the fine strands only receive them
  // fine strands, combed into wavy clumps that share a guide and close up toward the tip
  const gs=()=>(rnd()+rnd()+rnd()-1.5)*.9;
  const strand=(f,wid,occ,id)=>{const N=lite?8:15,K=3,Q=[];for(let i=0;i<=N;i++)Q.push(f(i/N));const s=n;
    for(let i=0;i<=N;i++){const t=i/N,T=Q[min(N,i+1)].clone().sub(Q[max(0,i-1)]).normalize(),out=V(Q[i].x,(Q[i].y-.1)*.8,Q[i].z).normalize(),S=T.clone().cross(out).normalize(),O=S.clone().cross(T).normalize(),w=wid*(.6+.4*ss(0,.25,t))*pow(1-pow(t,3.2),.8)+.0012,k=occ*mix(.80,1,ss(0,.3,t));
      for(let a=0;a<K;a++){const g=PI*(.5-a),c=a-1,p=Q[i].clone().addScaledVector(S,c*w).addScaledVector(O,a===1?w*.75:-w*.25),nr=O.clone().addScaledVector(S,c*.75).normalize();vert([p.x,p.y,p.z,P.head],[nr.x,nr.y,nr.z,2],[a*.5,t,M.hair,id],[T.x*k,T.y*k,T.z*k]);}}
    for(let i=0;i<N;i++)for(let k=0;k<K-1;k++){const a=s+i*K+k,b=a+1,c=a+K,d=c+1;I.push(a,c,b,b,c,d);} };
  const clump=(az0,az1,v0,v1,dep,spread,curl,wav,m,wid,occ)=>{const id=rnd(),ph=rnd()*TAU,fr=5+3*rnd(),co=m>1?.80+.20*rnd():1;for(let c=0;c<m;c++){const a=gs(),d=gs(),len=v1*(1-.13*rnd()*rnd())+(rnd()<.12?.05:0),cu=curl+gs()*.35,w2=rnd()*TAU,dv=rnd()*.05,ow=.012+.020*rnd();
      strand(t=>{const v=mix(v0+dv,len,t),close=1-.74*ss(.30,.97,t)+.22*ss(.9,1,t)*abs(a),az=mix(az0,az1,ss(0,.62,t))+a*spread*close*mix(.75,1,ss(0,.3,t))+wav*.085*sin(t*fr+ph)*ss(.1,.6,t)+ow*sin(t*9+w2)*t,p=hairPt(az,v,dep+d*.10*close),o=V(sin(az),0,cos(az)),f=ss(.66,1,t);p.addScaledVector(o,cu*f*f*.30+.075*wav*sin(t*fr+ph+1.2)*t);p.y+=max(0,cu)*f*f*.13;return p;},wid*(.7+.6*rnd()),occ*co*(1+.10*d-.17*min(1.3,abs(a))),cl(id*.72+rnd()*.28));}};
  for(let L=0;L<3;L++){const m=[44,52,46][L];for(let i=0;i<m;i++){const side=i%2?1:-1,q=(floor(i/2)+rnd()*.9)/(m/2),az=side*mix(face-.03+.05*L,PI+.05,q),r0=side*mix(.14,PI,pow(q,.9));
    clump(r0,az,.015+.05*rnd()+(L>1?.10*rnd():0),.84+.22*rnd()-.03*L,[.34,.14,-.04][L]+rnd()*.08,.115,(rnd()-.38)*1.25,.7+1.1*rnd(),max(4,floor(15*dens)),.0135/sqrt(dens),[.66,.86,1][L]);}}
  for(let i=0;i<34;i++){const sd=i%2?1:-1,q=(floor(i/2)+rnd())/17,az=sd*mix(1.35,PI+.04,q);clump(az*.97,az,.25+.1*rnd(),.93+.13*rnd(),.30+.22*rnd(),.14,(rnd()-.55)*1.1,.6+rnd(),max(4,floor(13*dens)),.0140/sqrt(dens),.70);}
  // side-swept front pieces framing the forehead
  for(const s of[-1,1])for(let i=0;i<9;i++){const q=i/9;clump(s*(.04+.1*q),s*(.66+.20*q+(rnd()-.5)*.05),.05+.04*q,mix(.66,.97,rnd()),-.03-.08*rnd(),.055,.3+.6*rnd(),.9,max(4,floor(11*dens)),.0125/sqrt(dens),1);}
  clump(.1,.60,.06,.76,-.26,.030,1.0,1.4,7,.010,1); clump(.15,.78,.05,.70,-.34,.022,1.4,1.8,5,.009,1);
  for(let i=0;i<130*dens;i++){const s=rnd()<.5?-1:1,az=s*(face+rnd()*(PI-face));clump(az*.9,az+(rnd()-.5)*.3,.1+.3*rnd(),.85+.24*rnd(),-.08-.20*rnd(),.01,(rnd()-.2)*2.2,2*rnd(),1,.0055,1);}
  const g=new THREE.BufferGeometry(),f32=(a,s)=>new THREE.BufferAttribute(new Float32Array(a),s); g.setAttribute('position',f32(new Float32Array(n*3),3));g.setAttribute('aA',f32(A,4));g.setAttribute('aB',f32(B,4));g.setAttribute('aC',f32(C,4));g.setAttribute('aT',f32(TT,3));g.setIndex(I);g.userData.base=base;g.addGroup(0,base,0);g.addGroup(base,I.length-base,1);return g;
}

/* ================= shaders ================= */
export const girlVS=`
in vec4 aA,aB,aC; in vec3 aT; out vec3 vP,vN,vL,vT; out vec4 vC; uniform highp sampler2D uGB; uniform float uGS,uInflate; uniform vec3 uHair; uniform vec4 uDrape; uniform vec2 uCurl; uniform mat4 uXf; uniform float uXs,uSock;
vec4 bt(int j,int k,int row){return texelFetch(uGB,ivec2(j*3+k,row),0);}
void main(){ if(aC.z>8.5&&uSock<.5){vP=vN=vL=vT=vec3(0.);vC=vec4(0.);gl_Position=vec4(2.,2.,2.,1.);return;} int part=int(aA.w+.5); vec3 p,N,T=vec3(0.,1.,0.);
  if(aB.w<.5){ float x=clamp(aA.z,0.,1.)*float(${NR-1}); int i=int(min(floor(x),float(${NR-2}))); float f=x-float(i);
    vec4 a0=bt(i,0,part),a1=bt(i+1,0,part),a=mix(a0,a1,f),b=mix(bt(i,1,part),bt(i+1,1,part),f),c=mix(bt(i,2,part),bt(i+1,2,part),f); T=normalize(a1.xyz-a0.xyz+vec3(0.,1e-7,0.));
    p=a.xyz+b.xyz*aA.x*a.w+c.xyz*aA.y*b.w; N=normalize(normalize(b.xyz*aA.x*b.w+c.xyz*aA.y*a.w)-T*c.w); 
    // on all fours the open front no longer wraps the belly: past the widest point it falls straight down like a curtain
    if(part==10&&uDrape.w>.001&&aA.y>0.){ float sd=sign(aA.x),v=aA.z,th=atan(aA.y,abs(aA.x)),k=uDrape.w*smoothstep(.20,.50,v),len=th*(a.w+b.w)*.80; vec3 S=b.xyz*sd;
      float fold=sin(v*17.+sd*1.3)*.055+sin(v*31.+sd*4.)*.022; vec3 q=a.xyz+S*a.w*(1.-.05*th)+vec3(0.,-len,0.)+S*a.w*.36*smoothstep(.52,.88,v)*min(1.,th*1.6)-S*len*mix(.16,.05,smoothstep(.5,.8,v))+S*(fold*th-step(.5,aB.x)*.035)*uGS+uDrape.xyz*len*th;
      float w=k*smoothstep(0.,.10,th); p=mix(p,q,k); N=normalize(mix(N,S+T*cos(v*17.+sd*1.3)*-.35*th+vec3(0.,.12,0.),w)); }
    if(aB.x>.5)N=-N; p+=normalize(mix(T,vec3(0.,-1.,0.),.5))*aB.y*uGS; }
  else { mat4 M=transpose(mat4(bt(0,0,part),bt(0,1,part),bt(0,2,part),vec4(0,0,0,1))); vec3 q=aA.xyz,nq=aB.xyz; if(uSock>.5&&(part==14||part==15)&&aC.z<8.5)q=mix(q,vec3(0.,-.17,.24),smoothstep(-.05,.30,q.z)*step(q.y,.05)); /* toes tuck inside the sock */ if((part==12||part==13)&&q.z>.24){ float L=q.z-.24,C=(part==12?uCurl.x:uCurl.y)*2.1*min(L/.62,1.)+1e-3,sn=sin(C),cs=cos(C); q=vec3(q.x,q.y*cs-(1.-cs)/C*L,.24+sn/C*L+q.y*sn); nq=vec3(nq.x,nq.y*cs-nq.z*sn,nq.z*cs+nq.y*sn); } if(aB.w>2.5){int r2=part+2; mat4 S=transpose(mat4(bt(0,0,r2),bt(0,1,r2),bt(0,2,r2),vec4(0,0,0,1))); M=M*(1.-aC.w)+S*aC.w;} p=(M*vec4(q,1.)).xyz; if(aB.w>1.5&&aB.w<2.5)p+=uHair*aC.y*aC.y*uGS*(.7+.6*aC.w); N=normalize(mat3(M)*nq); T=dot(aT,aT)>0.?mat3(M)*aT/uGS:normalize(mat3(M)*normalize(vec3(q.x*.35,-1.,q.z*.35)))*.5; }
  p=(uXf*vec4(p+N*uInflate,1.)).xyz; N=normalize(mat3(uXf)*N); T=mat3(uXf)*T/uXs; vP=p;vN=N;vL=aB.w<.5?vec3(aA.xy,aA.z):aA.xyz;vT=T;vC=aC; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
export const girlFS=`
precision highp float; in vec3 vP,vN,vL,vT; in vec4 vC; out vec4 o; ${LIGHTS}
uniform vec3 uAmbUp,uAmbDn; uniform float uGy; uniform vec3 uLI; uniform sampler2D uFab,uBrush; uniform vec4 uEye,uFace; uniform vec2 uFace2;
float gShadow(int k,vec3 wp){ return fanSh(k,wp)*min(min(smallShadow(k+3,wp,.0062,.0028,8),smallShadow(k,wp,.02,.0028,4)),cubeShadow(k,wp,.012,.007,6)); }
float band(float x,float w,float a){return 1.-smoothstep(w-a,w+a,abs(x));}
float h1(float x){return fract(sin(x*127.1)*43758.5);}
void main(){ int m=int(vC.z+.5); vec3 V=normalize(cameraPosition-vP),N=normalize(vN); bool back=dot(N,V)<0.&&(m==1||m==2||m==3); if(back)N=-N;
  vec3 alb=vec3(.5); float wrapK=.35,occ=1.,fuzz=.25,sp=0.; vec3 term=vec3(1.); float br=texture(uBrush,vC.xy*.45).r-.832;
  vec3 skin=vec3(.90,.565,.415);
  if(m==0||m==6){ alb=skin*(1.+br*.7); wrapK=.5; fuzz=.16; term=vec3(1.,.55,.42); }
  if(m==0){ alb*=vec3(.90,.86,.84); if(vC.x>9.){ float c=clamp(vC.x-10.,0.,1.); alb=skin*vec3(.90,.86,.84); alb*=mix(vec3(.50,.27,.22),vec3(1.),smoothstep(.35,1.,c)); alb=mix(alb,alb*vec3(1.,.78,.72),smoothstep(.50,.72,vL.z)*.7+smoothstep(-.12,-.24,vL.z)*.35); } }
  if(m==1||m==3||m==2){ vec2 uv=vC.xy; float f1=texture(uFab,uv*.75).r-.69,f2=texture(uFab,uv.yx*.32+.3).r-.69; float th=(texture(uBrush,vec2(uv.x*2.6,uv.y*.16)).r-.832)*1.6;
    if(m==1){ alb=vec3(.44,.565,.63)*(1.+f1*.75+f2*.45+br*1.6); float e=vC.w; if(e>=3.&&e<4.){float d=e-3.; float a=fwidth(d); alb*=1.-.16*band(d-.075,.008,a)-.10*band(d-.02,.02,a); alb+=.05*band(d,.02,a);} if(e>8.){alb=vec3(.60,.70,.74);} if(e>1.5&&e<2.5) alb*=1.06; if(back)occ=.55; }
    if(m==3){ alb=vec3(.150,.170,.092)*(1.+f1*1.25+th*1.3+f2*.6); alb+=vec3(.035,.038,.024)*smoothstep(.05,.20,f1+th*.6); float v=vL.z,a=fwidth(v); alb*=1.-.28*band(v-.955,.003,a); alb*=1.+.22*band(abs(vL.x)-.995,.004,.004)*step(.3,v); if(vC.w>8.)alb=vec3(.25,.28,.155)*(.75+.5*vC.y); if(back)occ=.32; }
    if(m==2){ float v=vL.z,a=fwidth(v)*1.; float w=(texture(uBrush,vec2(uv.x*.9,v*2.)).r-.832)*.5;
      if(v>.585){ alb=vec3(.150,.170,.092)*(1.+f1*1.25+th*1.3); float bd=1.-smoothstep(.655-a,.655+a,v); alb*=mix(1.,1.12,bd); alb*=1.-.35*band(v-.655,.0035,a)-.3*band(v-.590,.003,a); if(vL.y>0.){ float x=vL.x; alb*=1.-.35*band(x-.07-.02*sin(v*9.),.010,fwidth(x))*step(.655,v)*step(v,.93); float l=length(vec2((x)*1.05,(v-.622)*7.)); alb=mix(alb,vec3(.42,.36,.17),1.-smoothstep(.075,.085,l)); alb*=1.-.4*band(l-.082,.012,fwidth(l)); float lp=band(abs(x)-.52,.045,fwidth(x))*step(v,.67); alb*=1.+.18*lp; } }
      else { float y=(v+w*.04)*19.+.10*sin(vL.x*1.6); float s=fract(y),id=floor(y); alb=vec3(.86,.70,.46)*(1.+f1*.6+br); float aa=fwidth(y); vec3 teal=vec3(.36,.50,.42),org=vec3(.80,.36,.085); float t1=smoothstep(.08-aa,.08+aa,s)*(1.-smoothstep(.42-aa,.42+aa,s)); float t2=band(s-.70-.07*sin(vL.x*3.+id*2.4),.055+.035*sin(vL.x*5.+id),aa); alb=mix(alb,teal*(1.+f1),t1*step(.5,mod(id,2.)+.0)); alb=mix(alb,teal*1.05,t1*(1.-step(.5,mod(id,2.)))*.8); alb=mix(alb,org*(1.+f1),t2*.9);
        float nk=.165+.085*(1.-min(1.,abs(vL.x)*2.2))*step(0.,vL.y); float col=band(v-nk,.014,a); if(v<nk){alb=skin;wrapK=.5;term=vec3(1.,.55,.42);} alb=mix(alb,vec3(.68,.25,.06),col); } }
    fuzz=.55; }
  if(m==6){ vec2 q=vL.xy; float F=smoothstep(.05,.25,vL.z);
    float bl=exp(-(pow((abs(q.x)-.46)/.17,2.)+pow((q.y+.335)/.125,2.)))*F; alb=mix(alb,vec3(.86,.235,.155),bl*.80*(1.+br*3.)); float nz=exp(-(q.x*q.x/.0085+pow(q.y+.285,2.)/.0075))*F; alb=mix(alb,vec3(.87,.27,.18),nz*.55);
    alb=mix(alb,alb*vec3(.93,.72,.62),exp(-pow((abs(q.x)-.355)/.24,2.)-pow((q.y-.15)/.09,2.))*.45*F);
    if(vL.z>.1){ float sx=sign(q.x); vec2 e=(vec2(abs(q.x),q.y)-vec2(${EY.x},${EY.y}))/vec2(${EY.rx},${EY.ry}); float r=length(e),fw=fwidth(r)*.75; float open=uEye.z; // 1 open .. 0 shut
      float top=mix(-.25,1.05,open)-.10*(1.-open)*0.+.0, lidY=mix(-.30-.45*(1.-e.x*e.x)+.35,1.05,open); float inE=1.-smoothstep(1.-fw,1.+fw,r); float ly=e.y-lidY,fy=fwidth(e.y); float seen=inE*(1.-smoothstep(-fy,fy,ly))*smoothstep(.04,.30,open); // fully shut: no white left under the lashes
      vec3 lid=skin*vec3(.93,.76,.68); alb=mix(alb,lid,inE*(1.-seen));
      vec2 g=vec2(q.x,q.y)-vec2(sx*(${EY.x}-.035),${EY.y}-.005)-uEye.xy*vec2(.070,.055); float ir=length(g/vec2(.113,.118)),fi=fwidth(ir); vec3 sc=vec3(.90,.88,.85)*(1.-.30*smoothstep(.45,1.,e.y)*open); vec3 iris=mix(vec3(.030,.012,.007),vec3(.150,.055,.026),smoothstep(-.6,1.,-g.y/.11)); iris=mix(iris,vec3(.006,.004,.004),1.-smoothstep(.56-fi,.56+fi,ir)); iris*=1.-.55*smoothstep(.82,1.,ir); sc=mix(sc,iris,1.-smoothstep(1.-fi,1.+fi,ir)); float gl=length((g-vec2(.035,.045))/.027); sc=mix(sc,vec3(1.),1.-smoothstep(.85,1.1,gl)); alb=mix(alb,sc,seen);
      // lash line + lashes along the visible lid edge
      float ll=band(r-1.02,.050,fw)*smoothstep(-.05,.45,e.y)*open; float shut=band(ly,.055,fy)*inE*(1.-open); float an=atan(e.y,e.x),tw=an*5.2; float lsh=(1.-smoothstep(.0,.30,abs(fract(tw)-.5)*2.-.0-(1.-smoothstep(1.02,1.36,r))*.42))*step(1.,r)*step(r,1.36)*step(.15,an)*step(an,1.75)*open; alb=mix(alb,vec3(.045,.018,.012),clamp(max(max(ll,shut),lsh*.9),0.,1.)); alb=mix(alb,skin*vec3(.86,.52,.42),band(r-1.02,.04,fw)*(1.-smoothstep(-.2,.3,e.y))*.55);
      float bx=(abs(q.x)-.335)/.215,by=.355+uFace.x*.09+(.085+.0*uFace.x)*(1.-bx*bx)-.045*bx+uFace.y*-.10*(1.-bx)*.5; float bw=.021*(1.-.55*max(0.,bx))*step(abs(bx),1.); float bd=(1.-smoothstep(bw-.004,bw+.006,abs(q.y-by)))*smoothstep(1.,.86,abs(bx)); alb=mix(alb,vec3(.120,.046,.024),bd*.92);
      float mw=.135+.05*uFace2.x,u=q.x/mw,uc=clamp(u,-1.,1.),my=-.535+uFace.z*.050*uc*uc*(1.+.0*uc)-.008*cos(uc*9.)*(1.-uFace.w),op=uFace.w*.16*pow(max(0.,1.-u*u),.6); float md=abs(q.y-my),ml=(1.-smoothstep(.008,.013,abs(u)>1.?length(vec2((abs(u)-1.)*mw,md)):md)); float lips=exp(-pow(u/.62,2.)-pow((q.y-my+op+.022)/.024,2.))+.6*exp(-pow(u/.55,2.)-pow((q.y-my-.016)/.016,2.)); alb=mix(alb,vec3(.80,.27,.20),clamp(lips*.55,0.,.7)); if(uFace.w>.03&&abs(u)<1.){ float ins=smoothstep(my+.003,my-.003,q.y)*smoothstep(my-op-.003,my-op+.003,q.y); vec3 mc=mix(vec3(.12,.016,.014),vec3(.88,.83,.76),smoothstep(my-.030-.004,my-.030+.004,q.y)*smoothstep(1.,.75,abs(u))); alb=mix(alb,mc,ins);} alb=mix(alb,vec3(.42,.085,.055),ml*.85);
      float dm=length(vec2(abs(u)-1.12,(q.y-my-.005)*7.)); alb*=1.-.13*exp(-dm*dm*14.); }
    occ=mix(.78,1.,smoothstep(-.88,-.62,q.y)); float cap=smoothstep(.72,.80,vL.y); alb=mix(alb,vec3(.026,.0105,.006),cap); wrapK=mix(wrapK,.35,cap); }
  if(m==8){ vec2 uv=vL.xz*2.1+vL.y; float f=texture(uFab,uv).r-.69,f2=texture(uFab,uv.yx*.37+.2).r-.69,b=texture(uBrush,uv*.8).r-.832; vec3 felt=vec3(.560,.265,.060)*(1.+f*.55+f2*.6+b*1.5),flc=vec3(.80,.68,.52)*(1.+b*2.5),rub=vec3(.165,.080,.040)*(1.+f*.5);
    float a=fwidth(vL.y); alb=mix(rub,felt,smoothstep(-.322-a,-.322+a,vL.y)); float ang=atan(vL.x,vL.z-.45); float st=band(vL.y+.286,.008,a)*smoothstep(.35,.55,abs(fract(ang*11.)-.5)*2.)*step(-.02,vC.y); alb=mix(alb,vec3(.80,.66,.45),st);
    float inn=1.-smoothstep(-.022,-.016,vC.y); if(vL.y>-.325)alb=mix(alb,flc*.92,inn*step(vC.y,-.01)); float heel=smoothstep(-.316-a,-.316+a,vL.y)*step(vL.y,-.235)*(1.-smoothstep(.20,.23,vL.z-.20*(vL.y+.30)+.35*vL.x*vL.x)); alb=mix(alb,flc*.92,heel); float w=fwidth(vC.x)+1e-4; alb=mix(alb,flc,1.-smoothstep(-w,w,vC.x)); occ=mix(.45,1.,smoothstep(.1,.95,vC.w)); fuzz=.75; wrapK=.42; term=vec3(1.,.72,.5); }
  if(m==9){ float f=texture(uFab,vL.zy*2.6+vL.x).r-.69,cuff=smoothstep(.405,.420,vL.y),th=atan(vL.x,vL.z+.008); float toe=smoothstep(.435,.450,vL.z-vL.y*.12),heel=smoothstep(.0,.02,-vL.z*.8-vL.y*.75-.135); float st=smoothstep(.018,.010,abs(vL.y-.335))+smoothstep(.018,.010,abs(vL.y-.265));
    alb=mix(vec3(.56,.475,.35),vec3(.43,.125,.050),max(max(toe,heel),max(cuff,min(st,1.)))); alb*=1.+f*.9; alb*=mix(1.+.07*sin(vL.z*150.+vL.y*40.)*sin(vL.x*150.),.80+.26*smoothstep(-.4,.5,sin(th*26.)),cuff); occ*=mix(.55,1.,smoothstep(.0,.5,vC.x)); wrapK=.30; fuzz=.30; }
  if(m==4||m==7){ float s=vC.x,t=vC.y,id=vC.w; float r1=h1(floor(id*97.)),r2=h1(floor(id*61.)+3.); alb=mix(vec3(.034,.0145,.0085),vec3(.108,.049,.028),clamp(.15+.75*r1,0.,1.)); alb=mix(alb,vec3(.150,.078,.046),r2*r2*.45); alb=mix(alb,alb*vec3(1.75,1.7,1.65),smoothstep(.45,1.,t)*.30); if(m==7){alb=vec3(.026,.0105,.006);occ=.6;} float dl=clamp(length(vT),0.,1.); occ*=mix(.30,1.06,smoothstep(.45,1.,dl)); occ*=mix(.86,1.,smoothstep(.0,.5,min(s,1.-s)*2.)); wrapK=.35; sp=smoothstep(.55,.95,dl); fuzz=.18; }
  if(m==1&&vC.w>.5&&vC.w<1.5) occ*=mix(.8,1.,smoothstep(0.,.12,vL.z));
  float nv=clamp(dot(N,V),0.,1.); vec3 col=vec3(0.);
  if(m==1||m==3||m==2){ vec3 dx=dFdx(vP),dy=dFdy(vP),r1=cross(dy,N),r2=cross(N,dx); float det=dot(dx,r1),h=(m==1?.0011:.0014)*sin(vC.x*5.+vC.y*2.2+sin(vC.y*3.1)*1.6)*.55; vec3 gr=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); N=normalize(abs(det)*N-gr); }
  for(int k=0;k<3;k++){ if(uLI[k]<.04)continue; vec3 L=uLP[k]-vP; float d2=dot(L,L); L/=sqrt(d2); float sh=mix(m==0?mix(.40,.20,smoothstep(.012,.045,vP.y-uGy+.022)):.10,1.,gShadow(k,vP+normalize(vN)*.003)); float nl=dot(N,L),d=clamp((nl+wrapK)/(1.+wrapK),0.,1.); vec3 I=uWarm*li1(uLI[k]/d2); vec3 dc=mix(term*d,vec3(d),smoothstep(0.,.75,d)); col+=I*sh*(alb*dc*.86+alb*fuzz*pow(1.-nv,2.5)*(.35+.65*d)); if(sp>0.){vec3 H=normalize(L+V),T=normalize(vT);float j=(h1(floor(vC.w*83.))-.5)*.22; T=normalize(T+N*(j+.05)); float th=dot(T,H),q=sqrt(max(0.,1.-th*th)); float th2=dot(normalize(T-N*.16),H),q2=sqrt(max(0.,1.-th2*th2)); col+=I*sh*sp*(vec3(.60,.42,.30)*pow(q,70.)*.13+alb*pow(q2,18.)*.55)*clamp(nl*1.5+.3,0.,1.);} }
  float gy=smoothstep(0.,.03,vP.y-uGy); vec3 amb=mix(uAmbDn,uAmbUp,N.y*.5+.5)*mix(.72,1.,gy)*uCov; col+=alb*tvLight(vP,N)*.8; col=(col+alb*amb*1.25)*occ; if(back)col*=.75; o=vec4(col,1.); }`;
// iPhone: like the cat's fur, her fine hair asks for the lamps at its corners only; the rest of her takes fewer looks at the shadows
export const girlLeanVS=girlVS.replace('uniform highp sampler2D uGB;','out vec3 vS; uniform vec3 uLI; '+LIGHTS.replaceAll('gl_FragCoord.xy','(wp.xz*997.)')+`
float hairLit(int k,vec3 wp){ return uLI[k]<.04?0.:fanSh(k,wp)*min(min(smallShadow(k+3,wp,.0062,.0028,3),smallShadow(k,wp,.02,.0028,1)),cubeShadow(k,wp,.012,.007,2)); }
uniform highp sampler2D uGB;`).replace('vC=aC; gl_Position=','vC=aC; vS=vec3(1.); if(int(aC.z+.5)==4){vec3 q=p+N*.003;vS=vec3(hairLit(0,q),hairLit(1,q),hairLit(2,q));} gl_Position='),
  girlLeanFS=girlFS.replace('in vec3 vP,vN,vL,vT;','in vec3 vP,vN,vL,vT,vS;').replace('.0028,8)','.0028,5)').replace('.0028,4)','.0028,2)').replace('.007,6)','.007,3)').replace('gShadow(k,vP+normalize(vN)*.003)','m==4?vS[k]:gShadow(k,vP+normalize(vN)*.003)');
// her fine hair alone: the same light without everything that skin, cloth and shoes need
export const hairLeanFS=girlLeanFS.replace('int m=int(vC.z+.5);','const int m=4;');
export const girlDepthFS=`precision highp float; in vec3 vP; out vec4 o; uniform vec3 uFrom; uniform float uD0; void main(){o=vec4(distance(vP,uFrom)-uD0,0.,0.,1.);}`;

/* ================= pose + behaviour ================= */
const IX={px:0,py:1,pz:2,a0:3,a1:4,tw0:5,tw1:6,rl:7,hp:8,hy:9,hr:10, fl:11,fr:15, hl:19,hr_:24, br:29,wo:30,sm:31,mo:32,mw:33,gx:34,gy:35,eo:36,rp:37}, NQ=38;
// feet: x,y,z,pitch   hands: x,y,z (relative to shoulder, mirrored x), absolute flag, flat flag
const POSE={
  stand:{px:0,py:4.79,pz:0,a0:.02,a1:-.03,hp:.02,fl:[.50,.32,0,0],fr:[.50,.32,0,0],hl:[.62,-2.26,.18,0,0],hr:[.62,-2.26,.18,0,0],sm:.75},
  crouch:{px:0,py:1.55,pz:-.55,a0:.62,a1:.22,hp:-.10,fl:[.55,.34,.15,.12],fr:[.55,.34,.15,.12],hl:[.50,1.95,1.62,1,.35],hr:[.50,1.95,1.62,1,.35],sm:.6,br:.3},
  crawl:{px:0,py:2.42,pz:-1.0,a0:1.565,a1:.08,hp:-.12,fl:[.46,.20,-3.15,2.85],fr:[.46,.20,-3.15,2.85],hl:[.58,.16,1.55,1,1],hr:[.58,.16,1.55,1,1],sm:.6,br:.25},
};
// smooth curve through keys [t, a, b, ...]; the first and last key only shape the ends
const spline=(K,q)=>{let k=1;while(k<K.length-3&&q>K[k+1][0])k++;const a=K[k-1],b=K[k],c=K[k+1],e=K[k+2],h=c[0]-b[0],t=(q-b[0])/h,t2=t*t,t3=t2*t;
  return b.slice(1).map((_,j)=>{const i=j+1,mb=(c[i]-a[i])/(c[0]-a[0])*h,mc=(e[i]-b[i])/(e[0]-b[0])*h;return(2*t3-3*t2+1)*b[i]+(t3-2*t2+t)*mb+(3*t2-2*t3)*c[i]+(t3-t2)*mc;});};
/* ---- the book staircase: everything in metres, matches room.py ---- */
const PAD={x:-1.64,z:.50,r:.205}, STEP={x:-1.98,A:{f:1.158,y:.130},B:{f:.938,y:.260},C:{f:.718,y:.395}};
const padY=d=>d>.225?0:(.0705)*(1-ss(.15,.225,d)*.55)*(1-ss(.195,.225,d));
const floorY=(x,z)=>.022*(1-ss(1.24,1.32,hypot(x-.12,z-.25)))+padY(hypot(x-PAD.x,z-PAD.z));
const SEAT={x:[-2.10,-2.11,-2.12,-2.13,-2.14,-2.16,-2.18,-2.20,-2.24,-2.28,-2.32],z:[.37,.40,.43,.46,.49,.52,.55,.58],y:[[482,497,507,514,519,528,534,538,544,546,548],[480,495,506,513,518,527,532,536,542,545,546],[478,494,504,512,517,525,530,535,541,543,545],[475,490,499,509,514,524,529,533,539,542,543],[470,482,494,507,512,522,527,531,536,539,540],[462,475,489,502,507,518,524,529,534,536,537],[450,462,475,487,495,512,518,523,528,530,531],[440,450,462,475,485,500,507,514,520,522,523]]}; // measured on the model, mm
const seatY=(x,z)=>{const f=(a,v,s)=>{let i=0;while(i<a.length-2&&(v-a[i+1])*s>0)i++;return[i,cl((v-a[i])/(a[i+1]-a[i]))];},[i,u]=f(SEAT.x,x,-1),[j,w]=f(SEAT.z,z,1),Y=SEAT.y;return mix(mix(Y[j][i],Y[j][i+1],u),mix(Y[j+1][i],Y[j+1][i+1],u),w)*.001;};
const sofaRoute=(x,z)=>{const gap=2.3*GS,st=n=>STEP[n].f+gap,on=y=>()=>y,up=y=>({k:'climb',e:2.3,D:5.6,on:on(y)});
  return[{k:'run',pts:[...(x>-1.05?[[-1.02,1.04]]:[]),[-1.74,1.32],[STEP.x+.03,st('A')+.05]]},{k:'walk',x:STEP.x,z:st('A')},{k:'turn',yaw:PI},up(.130),
    {k:'walk',x:STEP.x,z:st('B')},up(.260),{k:'walk',x:STEP.x,z:st('C')},up(.395),
    {k:'walk',x:-2.02,z:.535},{k:'walk',x:-2.068,z:.52},{k:'turn',yaw:-PI/2},{k:'climb',e:3.2,D:6.5,on:seatY},
    {k:'walk',x:-2.245,z:.49},{k:'turn',yaw:PI/2},{k:'cheer',d:1.5},{k:'walk',x:-2.165,z:.43},{k:'turn',yaw:PI/2},{k:'look',d:1.5},{k:'jump',x:PAD.x,z:PAD.z},{k:'cheer',d:1.3}];};
export class Girl{
  constructor(){ this.c=new Float32Array(NQ);this.v=new Float32Array(NQ);this.T=new Float32Array(NQ); this.data=new Float32Array(NR*3*NP*4); this.root={x:.36,z:.42,yaw:.15,y:0}; this.state='stand';this.t=0;this.time=0;this.om=12;this.turn=0;this.ph=0;this.wp=0;this.blink=0;this.nb=1.5;this.eye=new THREE.Vector4(0,0,1,0);this.face=new THREE.Vector4(0,0,1,0);this.face2=new THREE.Vector2();this.hair=V();this.hv=V();this.prev=null;this.vel=V();this.pv=V();this.occ=Array.from({length:4},()=>new THREE.Vector4(0,-9,0,0));this.center=V(.36,.09,.42);this.cam=V(0,.3,2);this.cat=null;this.dodge=0;this.idle=0;this.sway=V();this.drape=new THREE.Vector4();this.hang=new THREE.Vector2();this.hangV=new THREE.Vector2();this.KT=[V(),V()];this.lift=[0,0];this.ga={value:.022};this.curl=new THREE.Vector2(.4,.4);this.kn=0;this.gf=floorY;this.gy=floorY(.36,.42);this.vr=V(.36,this.gy,.42);this.KA=[V(),V()];this.fs=[0,0];this.fx=[0,0];this.hrel=[V(),V()];this.seq=null;this.fly=0;this.pad=0;this.padV=0;this.dir=null;this.wide=1;this.next=null;this.rng=7; this.pose('stand');this.c.set(this.T); }
  rand(){this.rng=(this.rng*1103515245+12345)&0x7fffffff;return this.rng/0x7fffffff;}
  pose(a,b,k=0){const A=POSE[a],B=POSE[b||a],T=this.T;T.fill(0);for(const q of['px','py','pz','a0','a1','hp','br','sm'])T[IX[q]]=mix(A[q]||0,B[q]||0,k);for(const[q,i,m]of[['fl',IX.fl,1],['fr',IX.fr,-1],['hl',IX.hl,1],['hr',IX.hr_,-1]])A[q].forEach((x,j)=>T[i+j]=mix(x,B[q][j],k)*(j===0?m:1));T[IX.eo]=1;T[IX.rp]=0;}
  go(s){
    if(this.seq){ const q=this.seq[0],up=this.gf!==floorY||q.k==='climb'||q.k==='jump';
      if(s==='sofa')return; // already on the way
      if(up){this.next=s;if(q.k!=='jump'){const c=q.k==='climb'?[q]:[];this.seq=[...c,{k:'turn',yaw:PI/2},{k:'jump',auto:1}];if(!c.length)this.pt=0;}return;}
      this.seq=null;this.dir=null;this.wide=1; }
    if(s==='sofa'){this.seq=sofaRoute(this.root.x,this.root.z);this.pt=0;this.next=null;}
    this.state=s;this.t=0;this.om=s==='leap'||s==='hop'?16:s==='crawl'?6:9;const r=this.root;if(s==='stand'||s==='crouch'||s==='hop')this.goal=atan2(this.cam.x-r.x,this.cam.z-r.z)+(s==='stand'?.18:s==='hop'?.35:.55);else this.goal=undefined;if(s==='leap'){const a=atan2(HOME.x-r.x,HOME.z-r.z),far=hypot(HOME.x-r.x,HOME.z-r.z);this.goal=far>.16?a:atan2(this.cam.x-r.x,this.cam.z-r.z)+1.15;}}
  steer(tx,tz,dt,sp,rate){const r=this.root,d=wrap(atan2(tx-r.x,tz-r.z)-r.yaw);this.turn=mix(this.turn,cl(d*4,-rate,rate),1-exp(-dt*9));r.yaw+=this.turn*dt;const v=sp*GS*max(.2,cos(d));r.x+=sin(r.yaw)*v*dt;r.z+=cos(r.yaw)*v*dt;return hypot(tx-r.x,tz-r.z);}
  path(dt,sp,rate){const R=.24,tx=HOME.x+sin(this.wp)*R,tz=HOME.z+cos(this.wp)*R*.85;if(this.t<dt*1.5)this.wp=atan2(this.root.x-HOME.x,this.root.z-HOME.z)+.8;if(this.steer(tx,tz,dt,sp,rate)<.075)this.wp+=.45;}
  /* One leg over a cycle, q=0 at foot strike. In stance the foot rolls heel -> flat -> ball around a contact point
     that travels back at exactly walking speed, so it never slides; the swing is a spline through key positions. */
  leg(g,q){const roll=(z,a,zp)=>{const c=cos(a),n=sin(a);return[z+zp+.41*n-zp*c,.41*c+zp*n,a];};
    const st=q=>{const a=q<g.d*.5?g.a0*(1-ss(0,g.fl,q)):g.a1*pow(cl((q-g.up)/(g.d-g.up)),1.5);return roll(g.zf-g.A*q/g.d,a,a<0?-.25:.52+.22*ss(.05,.8,a));};
    if(q<=g.d)return st(q); const K=[[g.d-.04,...st(g.d-.04)],[g.d,...st(g.d)],...g.sw.map(([t,z,y,a])=>[mix(g.d,1,t),z,y,a]),[1,...st(0)],[1.04,...st(.04)]];
    return spline(K,q);}
  stride(g,p,x){const T=this.T;for(const i of[0,1]){const o=i?IX.fr:IX.fl,q=(((p+i*.5)%1)+1)%1,[z,y,a]=this.leg(g,q);T[o]=i?-x:x;T[o+1]=y-SOLE;T[o+2]=z;T[o+3]=a;}}
  walkPose(tm){const g=WALK,T=this.T;this.pose('stand');const p=this.ph,C=(f,n=1)=>cos((p-f)*n*TAU);this.stride(g,p,.34);
      T[IX.py]=4.70+.036*C(.31,2);T[IX.px]=.13*C(.31);T[IX.rl]=.022*C(.31);T[IX.a0]=.045;T[IX.a1]=.0;T[IX.tw0]=-.13*C(.0);T[IX.tw1]=.22*C(.03);
      for(const[o,m]of[[IX.hl,1],[IX.hr_,-1]]){const w=-m*C(.04),f=.5+.5*w;T[o]=m*mix(.50,.30,f);T[o+1]=mix(-2.24,-2.02,f*f);T[o+2]=mix(-.72,1.02,f);}
      T[IX.sm]=1;T[IX.hy]=cl(this.turn*.3,-.5,.5);T[IX.hr]=-.018*C(.31);T[IX.hp]=.01-.02*C(.36,2); }
  runPose(dg){const g=RUN,T=this.T;this.pose('stand');const p=this.ph,C=(f,n=1)=>cos((p-f)*n*TAU);this.stride(g,p,.27);
      T[IX.py]=4.50+.175*C(.42,2);T[IX.px]=.06*C(.17);T[IX.rl]=.02*C(.17);T[IX.a0]=.17;T[IX.a1]=.05;T[IX.tw0]=-.17*C(.92);T[IX.tw1]=.32*C(.94);
      for(const[o,m]of[[IX.hl,1],[IX.hr_,-1]]){const f=.5-m*.5*C(.93),k=sin(f*PI);T[o]=m*(mix(.46,.10,f)+.10*k);T[o+1]=mix(-1.42,-.62,f)-.42*k;T[o+2]=mix(-.78,1.42,f);}
      T[IX.hp]=.02-.03*C(.48,2);T[IX.hy]=cl(this.turn*.2,-.5,.5);T[IX.sm]=1;T[IX.mo]=dg?.5:.65;T[IX.mw]=.4;T[IX.br]=dg?1:.4;T[IX.hr]=-.02*C(.17); }
  /* One frame of the current step of the sofa route. Returns the motion style for the solver. */
  route(dt,tm){const T=this.T,r=this.root;let q=this.seq[0];
    const done=()=>{this.seq.shift();this.pt=0;if(!this.seq.length){const n=this.next||'stand';this.seq=null;this.next=null;this.dir=null;this.wide=1;this.go(n);this.pose('stand');return true;}q=this.seq[0];return false;};
    // a finished climb moves the root up to where the body already is
    if(q.k==='climb'&&this.pt*PACE>=CLIMB){const f=V(sin(r.yaw),0,cos(r.yaw)).multiplyScalar(q.D*GS);r.x+=f.x;r.z+=f.z;this.gf=q.on;for(const A of[this.c,this.pT]){A[IX.py]-=q.H;A[IX.pz]-=q.D;for(const o of[IX.fl,IX.fr]){A[o+1]-=q.H;A[o+2]-=q.D;}}this.vr.set(r.x,this.gf(r.x,r.z),r.z);done();}
    const t=this.pt;this.pt+=dt;const face=y=>{const d=wrap(y-r.yaw);this.turn=mix(this.turn,cl(d*7,-6,6),1-exp(-dt*12));r.yaw+=this.turn*dt;return abs(d);};
    if(q.k==='run'){ const sp=20*ss(0,.4,t),p=q.pts[0],last=q.pts.length===1,d=this.steer(p[0],p[1],dt,last?min(sp,max(6,hypot(p[0]-r.x,p[1]-r.z)/GS*3)):sp,5);this.ph+=dt*sp/(RUN.A/RUN.d);this.runPose(false);this.dir=r.x<-1.2?{yaw:1.0,pitch:.24}:null;this.wide=1.35;if(d<(last?.035:.12)){q.pts.shift();if(!q.pts.length)done();}return'run'; }
    if(q.k==='walk'){ if(this.gf===seatY)this.dir={yaw:1.4,pitch:.36};const dx=q.x-r.x,dz=q.z-r.z,d=hypot(dx,dz)/GS;if(d<.12){this.turn=0;if(done())return'stand';this.pose('stand');return'walk';}
      const yaw=atan2(dx,dz);if(d>1.2)face(yaw);const al=max(.0,cos(wrap(yaw-r.yaw))),sp=min(7.6*min(1,.12+t/.3)*al*al,max(1.1,d*3.4));r.x+=dx/d*sp*dt;r.z+=dz/d*sp*dt;this.ph+=dt*sp/(WALK.A/WALK.d);this.walkPose(tm);const w=min(1,sp/5.2),K=Float32Array.from(T);this.pose('stand');for(let i=0;i<IX.br;i++)T[i]=mix(T[i],K[i],ss(0,1,w));T[IX.sm]=.9;return'walk'; }
    if(q.k==='turn'){ if(this.gf===seatY)this.dir={yaw:1.4,pitch:.36};const d=face(q.yaw);this.pose('stand');const k=min(1,abs(this.turn)/1.5),f=sin(t*15);T[IX.fl+1]+=.34*k*max(0,f);T[IX.fr+1]+=.34*k*max(0,-f);T[IX.py]-=.10*k;T[IX.hy]=cl(wrap(q.yaw-r.yaw)*.5,-.7,.7);if(d<.03&&t>.12){r.yaw=q.yaw;this.turn=0;if(done())return'stand';}return'turn'; }
    if(q.k==='climb'){ this.turn=0;this.climb(q,min(CLIMB,t*PACE));this.dir=q.on===seatY?{yaw:t<1.6?.75:1.45,pitch:.36}:{yaw:1.12,pitch:.26};this.wide=1.3;return'climb'; }
    if(q.k==='cheer'){ this.pose('stand');const k=ss(0,.18,t)*(1-ss(q.d-.35,q.d-.05,t)),b=abs(sin(t*9.5));T[IX.py]-=.22*k*(1-b);T[IX.fl+1]+=.12*k*b;T[IX.fr+1]+=.12*k*b;T[IX.fl+3]=T[IX.fr+3]=.45*k*b;for(const[o,m]of[[IX.hl,1],[IX.hr_,-1]]){T[o]=mix(T[o],m*(1.15+.12*sin(t*19+m)),k);T[o+1]=mix(T[o+1],1.95,k);T[o+2]=mix(T[o+2],.35,k);}T[IX.hp]=-.12*k;T[IX.sm]=1;T[IX.mo]=.85*k;T[IX.mw]=.6*k;T[IX.br]=.7*k;if(this.gf!==floorY)this.dir={yaw:.95,pitch:.26};if(t>=q.d&&done())return'stand';return'cheer'; }
    if(q.k==='look'){ this.pose('stand');const k=ss(0,.35,t)*(1-ss(q.d-.3,q.d,t));T[IX.a0]=.02+.20*k;T[IX.pz]=-.25*k;T[IX.hp]=.62*k;T[IX.hy]=.22*k*sin(t*3.4);T[IX.gy]=-.5*k;T[IX.br]=.7*k;T[IX.mo]=.25*k;for(const[o,m]of[[IX.hl,1],[IX.hr_,-1]]){T[o]=m*mix(.62,1.0,k);T[o+1]=mix(-2.26,-1.95,k);T[o+2]=mix(.18,-.45,k);}this.dir={yaw:1.0,pitch:.30};this.wide=1.5;if(t>=q.d&&done())return'stand';return'look'; }
    // jump: crouch, a real ballistic arc, then a deep soft landing
    if(!q.g){q.x0=r.x;q.z0=r.z;q.y0=this.gf(r.x,r.z);if(q.auto){const c=r.z<.72;q.x=c?PAD.x:-1.70;q.z=c?PAD.z:r.z;}q.y1=floorY(q.x,q.z);const G=102,h=q.y0-q.y1>.2?2.4:1.6;q.g=G;q.v=sqrt(2*G*h);q.air=(q.v+sqrt(q.v*q.v+2*G*(q.y0-q.y1)/GS))/G;}
    const A=.46,e=A+q.air;this.wide=t<e+.2?1.75:1.35;this.dir={yaw:.98,pitch:.20};
    if(t<A){const k=ss(0,A*.75,t);this.pose('stand','crouch',.50*k);for(const[o,m]of[[IX.hl,1],[IX.hr_,-1]]){T[o]=m*.6;T[o+1]=-1.85;T[o+2]=-1.35*k;T[o+3]=0;T[o+4]=0;}T[IX.a0]+=.14*k;T[IX.hp]=.05;T[IX.br]=-.3;T[IX.sm]=1;return'air';}
    if(t<e){const u=t-A,s=u/q.air,y=q.v*u-.5*q.g*u*u;r.x=mix(q.x0,q.x,s);r.z=mix(q.z0,q.z,s);this.gy=q.y0+y*GS;this.gf=null;this.pose('stand');const vy=q.v-q.g*u,op=ss(.02,.25,s)*(1-ss(.80,1,s)),dn=ss(.70,1,s),fl=sin(u*26);this.fly=mix(this.fly,cl(-vy*.012,0,.55),1-exp(-dt*12));
      T[IX.a0]=.10*op+.10*dn;T[IX.hp]=.30*op;T[IX.sm]=1;T[IX.mo]=.95;T[IX.mw]=.6;T[IX.br]=1;T[IX.fl]+=.28*op;T[IX.fr]-=.28*op;T[IX.fl+1]+=1.15*op;T[IX.fr+1]+=.75*op;T[IX.fl+2]+=.75*op+.25*dn;T[IX.fr+2]+=-.95*op+.25*dn;T[IX.fl+3]=-.15*op;T[IX.fr+3]=.8*op;for(const[o,m]of[[IX.hl,1],[IX.hr_,-1]]){T[o]=m*mix(1.1,1.75,op);T[o+1]=mix(.2,1.05+.30*fl*op,max(op,1-ss(0,.1,s)));T[o+2]=mix(.45,.10,op);}return'air';}
    if(!q.hit){q.hit=1;r.x=q.x;r.z=q.z;this.gf=floorY;if(hypot(q.x-PAD.x,q.z-PAD.z)<.1)this.padV=7;}
    {const k=t-e,z=exp(-k*4.6)*cos(k*7.5);this.fly*=exp(-dt*7);this.pose('stand','crouch',cl(.98*z,-.05,.98)*ss(0,.07,k+.03));for(const[o,m]of[[IX.hl,1],[IX.hr_,-1]]){const w=max(0,z);T[o]=m*(.62+.75*w);T[o+1]=-2.24+1.35*w;T[o+2]=.2+.75*w;T[o+3]=0;T[o+4]=0;}T[IX.sm]=1;T[IX.br]=.5;T[IX.mo]=.6*exp(-k*2.5);T[IX.hp]+=.2*max(0,z);if(k>.95&&done())return'stand';return'air';} }
  /* Hands on the edge, dip, push up, fold over the ledge, knees up one after the other (each swings out to the side,
     clear of the corner), tall kneel, one foot forward, stand. Seconds; z counts from the edge, y from the top surface. */
  climb(q,t){const T=this.T,r=this.root,{e:E,D}=q,G0=this.gf(r.x,r.z),sy=sin(r.yaw),cy=cos(r.yaw);
    if(!q.H)q.H=(q.on(r.x+sy*D*GS,r.z+cy*D*GS)-G0)/GS;const H=q.H,far=E-2.3,
    S=q.S=(z,x=0)=>{z=max(z,E+.3);return(q.on(r.x+(sy*z+cy*x)*GS,r.z+(cy*z-sy*x)*GS)-G0)/GS;},g=(z,x=0)=>S(E+z,x),F=m=>max(S(D-.1,m*.5),S(D+.45,m*.5))+.33;
    const B=[ // t, pelvis y z, lean, curve, head, side, roll
      [-.1,4.79,0, .02,-.03,0,   0,0],[0,4.79,0, .02,-.03,0,   0,0],[.30,4.62,.40+far*.7, .16+far*.12,.03,-.32, 0,0],[.48,4.22,.55+far*.7, .26+far*.12,.05,-.36, 0,0],
      [.66,5.55,.55+far*.5, .20+far*.12,.02,-.15, 0,0],[.84,H-.75,E-1.25, .30,.08,-.05, 0,0],[1.04,H+.45,E-1.05, .72,.10,-.30, 0,0],[1.24,H+.85,E-.62, 1.16,.10,-.50, .05,0],
      [1.42,H+1.05,E-.42, 1.26,.08,-.55, .14,.10],[1.60,H+1.25,E-.25, 1.28,.08,-.55, .16,.12],[1.78,H+1.50,E-.10, 1.30,.08,-.55, .05,.05],[1.98,H+2.00,E+.45, 1.32,.08,-.55, -.12,-.08],
      [2.18,H+2.45,E+1.0, 1.28,.08,-.50, -.14,-.10],[2.38,H+2.52,E+1.32, 1.08,.06,-.35, -.04,0],[2.62,H+2.50,E+1.45, .40,.02,-.05, .10,0],[2.82,H+2.52,E+1.50, .12,0,0, .16,.03],
      [3.02,H+2.55,E+1.72, .22,.02,0, .06,0],[3.24,H+3.35,E+2.65, .34,.02,-.05, -.10,-.02],[3.46,H+4.35,D-.12, .16,0,0, -.06,-.01],[3.68,H+4.78,D, .03,-.03,0, 0,0],[3.80,H+4.79,D, .02,-.03,0, 0,0],[4,H+4.79,D, .02,-.03,0, 0,0]];
    // ankle x y z, knee aim x y z, foot: 0 planted .. 1 follows the shin, extra point of the toes
    const st=z=>[.50,.32,z, .52,2.6,z+3, 0,0], up=(z,m=1)=>[.50,F(m),z, .52,H+2.6,z+3, 0,0];
    const FR=[[-.1,...st(0)],[0,...st(0)],[.48,...st(0)],[.66,.50,1.0,-.10, .52,3.4,2, .8,.5],[.84,.50,H-4.9,E-1.9, .56,H-2.6,E+.2, 1,.5],[1.04,.50,H-3.7,E-2.0, .60,H-1.6,E-.8, 1,.5],[1.24,.62,H-2.7,E-3.0, .85,H-.9,E-1.3, 1,.5],
      [1.42,1.35,H-1.2,E-3.0, 1.75,H+.15,E-1.0, 1,.5],[1.60,1.80,H+.42,E-1.9, 2.30,H+1.05,E+.15, 1,.7],[1.70,1.50,H+.34,E-1.3, 1.75,H+.85,E+.95, 1,.95],[1.80,1.28,H+.24,E-.85, 1.30,g(1.4)+.58,E+1.45, 1,1.2],[1.98,1.20,H+.20,E-.80, 1.20,g(1.4)+.54,E+1.52, 1,1.25],[2.56,.98,H+.20,E-.72, .92,g(1.5)+.54,E+1.60, 1,1.25],[2.68,.98,g(.3)+1.0,E+.05, 1.02,H+1.2,E+3.0, .85,.8],
      [2.80,.88,g(1.2)+1.35,E+1.15, 1.05,H+2.0,E+3.6, .55,.3],[2.92,.66,g(2.4)+.85,E+2.30, .75,H+2.7,E+4.2, .1,0],[3.02,.52,F(-1)+.02,D, .60,H+2.7,D+1.5, 0,0],[3.24,...up(D,-1)],[3.80,...up(D,-1)],[4,...up(D,-1)]];
    const FL=[[-.1,...st(0)],[0,...st(0)],[.48,...st(0)],[.66,.50,.85,-.10, .52,3.4,2, .8,.5],[.84,.50,H-5.0,E-1.9, .56,H-2.8,E+.2, 1,.5],[1.04,.50,H-3.9,E-2.0, .56,H-1.7,E-.8, 1,.5],[1.24,.50,H-3.0,E-2.9, .52,H-1.1,E-1.3, 1,.5],
      [1.60,.48,H-2.5,E-3.0, .50,H-.7,E-1.3, 1,.5],[1.80,.62,H-1.9,E-3.0, .80,H-.2,E-1.4, 1,.5],[1.98,1.15,H-.35,E-2.8, 1.45,H+.72,E-.75, 1,.6],[2.18,1.12,H+.55,E-1.75, 1.40,H+1.0,E+.45, 1,.9],[2.38,.72,H+.20,E-.86, .70,g(1.4)+.54,E+1.46, 1,1.25],[2.62,.66,H+.20,E-.86, .62,g(1.4)+.54,E+1.46, 1,1.25],
      [2.82,.62,H+.24,E-.84, .58,g(1.4)+.56,E+1.48, 1,1.2],[3.02,.60,H+.52,E-.60, .56,g(1.4)+.62,E+1.60, 1,.6],[3.24,.54,g(.6)+1.05,E+.62, .54,H+1.5,E+2.9, .75,.0],[3.44,.50,g(2)+.70,E+2.35, .52,H+2.5,D+1.4, .30,0],[3.60,...up(D)],[3.80,...up(D)],[4,...up(D)]];
    // palms on the ledge: x y z, grip
    const HA=(d,m)=>{const hy=(z,x=.75)=>max(g(z,m*x),g(z+.55,m*(x+.1))-.03)+.20;return[[-.1,.70,hy(.3)+.9,E-1.5,0],[0,.70,hy(.3)+.9,E-1.5,0],[.17,.70,hy(.3)+.85,E-.75,.8],[.26,.70,hy(.4)+.16,E+.22,1],[.34,.70,hy(.4),E+.35,1],[.48,.70,hy(.4),E+.35,1],[1.04,.72,hy(.4),E+.35,1],[1.10+d,.72,hy(.5),E+.50,1],[1.20+d,.72,hy(1.6)+.40,E+1.70,1],[1.32+d,.66,hy(2.7),E+2.70,1],[1.44+d,.66,hy(2.7),E+2.70,1],[1.94+d,.66,hy(2.7),E+2.70,1],[2.03+d,.70,hy(3.0)+.28,E+3.05,1],[2.12+d,.72,hy(3.4),E+3.35,1],[2.34,.72,hy(3.4),E+3.35,1],[2.62,.80,hy(3.4)+.9,E+3.2,0],[4,.7,H+2,E+3,0],[4.1,.7,H+2,E+3,0]];};
    const v=spline(B,t);this.pose('stand');T[IX.py]=v[0];T[IX.pz]=v[1];T[IX.a0]=v[2];T[IX.a1]=v[3];T[IX.hp]=v[4];T[IX.px]=v[5];T[IX.rl]=v[6];
    for(const[o,m,i,K]of[[IX.fl,1,0,FL],[IX.fr,-1,1,FR]]){const f=spline(K,t);T[o]=m*f[0];T[o+1]=f[1];T[o+2]=f[2];this.KA[i].set(m*f[3],f[4],f[5]);this.fs[i]=cl(f[6]);this.fx[i]=f[7];}
    for(const[o,m,i]of[[IX.hl,1,0],[IX.hr_,-1,1]]){const h=spline(HA(i?0:.12,m),t),k=cl(h[3]),out=bell(t,2.75,.25);this.hrel[i].set(m*mix(.62,.80,out),mix(-2.26,-2.0,out),mix(.18,.55,out));if(k>0){T[o]=m*h[0];T[o+1]=h[1];T[o+2]=h[2];}T[o+3]=k;T[o+4]=k;}
    T[IX.br]=-.45*bell(t,1.3,.55);T[IX.mo]=.18*bell(t,1.15,.4);T[IX.sm]=mix(.9,.35,bell(t,1.3,.55));T[IX.gy]=.3*bell(t,.4,.3);
    const s=ss(.75,3.4,t),f=D*GS*s;this.vr.set(r.x+sy*f,G0+H*GS*ss(.65,2.4,t),r.z+cy*f);this.climbing=1; }
  update(dt){ dt=cl(dt,1e-4,.05);this.time+=dt;this.t+=dt;const T=this.T,t=this.t,r=this.root,tm=this.time;let st=this.state;r.y=0;let om=st==='walk'?24:st==='crawl'?(this.t<.8?6.5:11):st==='run'?34:st==='leap'||st==='hop'?26:10;
    // step aside when the cat comes too close
    let ax=0,az=0; if(this.cat){for(const q of this.cat.occ){if(q.y<-1||q.y>.34)continue;const dx=r.x-q.x,dz=r.z-q.z,d=hypot(dx,dz)+1e-5,rad=q.w+.055;if(d<rad){const k=(rad-d)/rad;ax+=dx/d*k;az+=dz/d*k;}}} const push=hypot(ax,az); if(push>.001&&!this.busy){this.dodge=.45;} this.dodge=max(0,this.dodge-dt);
    if(this.dodge>0&&(st==='stand'||st==='crouch')){ if(push>.001){this.dx=ax/push;this.dz=az/push;} st='dodge'; om=34; } else if(push>.001&&(!this.seq||this.seq[0].k==='run')){r.x+=ax/push*.35*dt;r.z+=az/push*.35*dt;}
    this.climbing=0;if(st!=='sofa'){this.fly*=exp(-dt*6);this.gf=floorY;}
    if(this.goal!==undefined&&st!=='dodge'&&st!=='sofa'){const d=wrap(this.goal-r.yaw);this.turn=mix(this.turn,cl(d*4,-4,4),1-exp(-dt*8));r.yaw+=this.turn*dt;}
    if(st==='sofa'){st=this.route(dt,tm);om=st==='run'?34:st==='air'?26:st==='cheer'?22:st==='look'||st==='turn'||st==='stand'?14:24;}
    else if(st==='stand'){ this.pose('stand');const w=sin(tm*.8);T[IX.px]+=.10*w;T[IX.rl]=-.02*w;T[IX.hr]=.05*sin(tm*.6);T[IX.hy]=.22*sin(tm*.47)+.1*sin(tm*1.13);T[IX.hl+2]+=.08*sin(tm*1.1);T[IX.hr_+2]-=.08*sin(tm*1.1);const c=t%13;if(c>4&&c<7.2){const k=ss(4,4.5,c)*(1-ss(6.7,7.2,c));const o=IX.hr_;T[o]=mix(T[o],-1.55+.30*sin(c*11),k);T[o+1]=mix(T[o+1],1.15,k);T[o+2]=mix(T[o+2],.55,k);T[IX.sm]=1;T[IX.mo]=.75*k;T[IX.mw]=.5*k;T[IX.hr]+=.14*k;T[IX.br]=.5*k;T[IX.hy]*=1-k;}else if(c>9.5&&c<12){const k=ss(9.5,10,c)*(1-ss(11.5,12,c));T[IX.fl+1]+=.42*k;T[IX.fr+1]+=.42*k;T[IX.fl+3]=T[IX.fr+3]=.62*k;T[IX.py]+=.40*k;T[IX.hp]-=.30*k;T[IX.br]=.6*k;T[IX.hy]=.5*k*sin(c*2);} }
    else if(st==='crouch'){ this.pose('crouch');T[IX.py]+=.05*sin(tm*1.8);const c=t%9;T[IX.hy]=.45*sin(tm*.7);T[IX.hp]+=.10*sin(tm*.9);if(c>2.5&&c<6){const k=ss(2.5,3.1,c)*(1-ss(5.4,6,c)),o=IX.hr_;const b=sin(c*6.5);T[o]=mix(T[o],-.42+.10*sin(c*2.1),k);T[o+1]=mix(T[o+1],3.22+.13*b,k);T[o+2]=mix(T[o+2],3.25-.08*b,k);T[o+4]=mix(T[o+4],1,ss(0,.5,k));T[IX.a0]+=.06*k;T[IX.hp]+=.14*k;T[IX.hy]*=1-k;T[IX.br]=.5*k;T[IX.gy]=-.5*k;} }
    else if(st==='walk'){ const sp=5.9*ss(0,.4,t);this.path(dt,sp,2.2);this.ph+=dt*sp/(WALK.A/WALK.d);this.walkPose(tm); }
    else if(st==='run'||st==='dodge'){ const dg=st==='dodge',sp=14.4*(dg?.8:ss(0,.35,t)); if(dg){this.steer(r.x+this.dx,r.z+this.dz,dt,sp,12);}else this.path(dt,sp,4.2);this.ph+=dt*sp/(RUN.A/RUN.d);this.runPose(dg); }
    else if(st==='crawl'){ const A=1.35,HA=A,d=.60,sp=2.9*ss(.45,1.2,t);this.path(dt,sp,1.5);this.pose('crawl');this.ph+=dt*sp/(A/d);const p=this.ph,C=(f,n=1)=>cos((p-f)*n*TAU);
      // knees and palms are the contacts: carried back at crawling speed, then swung forward without a jolt at either end
      const mv=f=>{const q=((f%1)+1)%1;if(q<d)return[A*(.5-q/d),0];const s=(q-d)/(1-d),m=-A*(1-d)/d,s2=s*s,s3=s2*s;return[A*(-.5+3*s2-2*s3)+m*(2*s3-3*s2+s),pow(sin(s*PI),2)];};
      for(const i of[0,1]){const m=i?-1:1,o=i?IX.fr:IX.fl,h=i?IX.hr_:IX.hl,[z,l]=mv(p+i*.5),hq=((p+i*.5+.56)%1+1)%1,zs=q=>HA*(.5-q/d),pe=ss(.46,.62,hq),[hz,hy,hf,hu]=hq<d?[zs(hq),.15+.13*pe,1-.30*pe,0]:spline([[.56,zs(.56),.23,.80,0],[.60,zs(.60),.272,.72,0],[.71,-.46,.66,.36,0],[.82,.22,.66,.55,.10],[.92,.72,.38,.92,.38],[1,zs(0),.15,1,.05],[1.04,zs(.04),.15,1,0]],hq);this.KT[i].set(m*.44,.53+.15*l,-.93+z);T[o]=m*.44;T[o+1]=.17+.10*l;T[o+2]=-.93+z-2.31;T[o+3]=2.88-.10*l;
        T[h]=m*(.60+.10*max(0,hy-.15));T[h+1]=hy;T[h+2]=HZ+hz;T[h+4]=hf;this.lift[i]=hu;}
      T[IX.py]=2.56+.030*C(.05,2);T[IX.px]=.12*C(.30);T[IX.rl]=.035*C(.30);T[IX.tw0]=-.10*C(.0);T[IX.tw1]=.13*C(-.06);T[IX.a0]+=.025*C(.2,2);T[IX.hy]=.13*sin(tm*.8)-.06*C(-.06)+cl(this.turn*.4,-.4,.4);T[IX.hr]=-.05*C(.33);T[IX.hp]+=.035*C(.12,2); }
    else if(st==='leap'||st==='hop'){ const lp=st==='leap',a=lp?.42:.38,air=lp?.52:.56,e=a+air;this.busy=t>a&&t<e;if(t<a){const k=ss(0,a*.75,t);this.pose('stand','crouch',.52*k);for(const[o,m]of[[IX.hl,1],[IX.hr_,-1]]){T[o]=m*.55;T[o+1]=-1.9;T[o+2]=-1.25*k;T[o+3]=0;T[o+4]=0;}T[IX.a0]+=.12*k;T[IX.br]=-.2;T[IX.hp]=-.05;}
      else if(t<e){const s=(t-a)/air;r.y=(lp?2.7:4.0)*4*s*(1-s);if(lp){const v=8.6*GS/air;r.x+=sin(r.yaw)*v*dt;r.z+=cos(r.yaw)*v*dt;}this.pose('stand');const u=1-ss(.1,.55,s),dn=ss(.6,1,s),md=1-abs(s*2-1);T[IX.sm]=1;T[IX.mo]=.95;T[IX.mw]=.6;T[IX.br]=.9;
        if(lp){T[IX.a0]=.30-.15*dn;T[IX.fl+2]+=1.35*md+.75*dn;T[IX.fl+1]+=.75*md;T[IX.fl+3]=-.25;T[IX.fr+2]+=-1.75*md+.75*dn;T[IX.fr+1]+=.95*md;T[IX.fr+3]=.95*md;for(const[o,m,g]of[[IX.hl,1,-1],[IX.hr_,-1,1]]){T[o]=m*1.35;T[o+1]=mix(.75,-.9,dn);T[o+2]=.55+.55*g*md;}}
        else{T[IX.a0]=-.05;for(const[o,g]of[[IX.fl,1],[IX.fr,-1]]){T[o]+=g*.22*md;T[o+1]+=1.35*md;T[o+2]-=.85*md;T[o+3]=.95*md+.5*u;}for(const[o,m]of[[IX.hl,1],[IX.hr_,-1]]){T[o]=m*mix(1.05,1.55,dn);T[o+1]=mix(1.9,-.5,dn);T[o+2]=.25;}T[IX.hp]=-.18;}
      }else{const k=t-e,q=exp(-k*6)*cos(k*8);this.pose('stand','crouch',cl(.60*q,-.06,.7));for(const[o,m]of[[IX.hl,1],[IX.hr_,-1]]){T[o]=m*(.62+.75*max(0,q));T[o+1]=-2.2+.9*max(0,q);T[o+2]=.3+.5*max(0,q);T[o+3]=0;T[o+4]=0;}T[IX.sm]=1;T[IX.mo]=.5*exp(-k*3);if(k>1.05)this.go('stand');} }
    // stay around the rug; coming back from the sofa she may be further out, but never moves further away
    {const q=hypot(r.x-HOME.x,r.z-HOME.z),m=max(.60,this.far||0);if(!this.seq&&q>m){r.x=HOME.x+(r.x-HOME.x)/q*m;r.z=HOME.z+(r.z-HOME.z)/q*m;}this.far=this.seq?9:min(m,max(.60,q));}
    // never overlap the cat, even when it runs straight at her
    if(!this.seq&&r.x<-1.835&&r.z>.45&&r.z<1.19)r.x+=min(-1.835-r.x,.5*dt); // keep clear of the books
    if(this.cat&&(!this.seq||this.seq[0].k==='run'))for(let k=0;k<3;k++)for(const q of this.cat.occ){if(q.y<-1||q.y>.24+r.y*GS)continue;const dx=r.x-q.x,dz=r.z-q.z,d=hypot(dx,dz)+1e-5,m=q.w+.024;if(d<m){r.x+=dx/d*(m-d);r.z+=dz/d*(m-d);}}
    if(st==='stand'||st==='crouch'||st==='hop'||st==='leap')this.turn*=exp(-dt*2);
    if(this.gf)this.gy=this.gf(r.x,r.z);if(this.gf===floorY&&hypot(r.x-PAD.x,r.z-PAD.z)<.12)this.gy*=1-this.pad;if(!this.climbing){this.vr.set(r.x,this.gy,r.z);}
    this.fg=this.gf===seatY&&!this.climbing?min(1,(this.fg||0)+dt*8):0;this.padV+=(-420*this.pad-17*this.padV)*dt;this.pad+=this.padV*dt;
    this.st=st;this.om=mix(this.om,om,1-exp(-dt*4)); this.solve(dt); }
  solve(dt){ const c=this.c,v=this.v,T=this.T,n=3,h=dt/n;for(let k=0;k<n;k++)for(let i=0;i<NQ;i++){const w=i>=IX.br?12:this.om,a=w*w*(T[i]-c[i])-2*.86*w*v[i];v[i]+=a*h;c[i]+=v[i]*h;}
    // walking and running follow their curves exactly once blended in; a lagging spring would make the feet slide
    const gt=this.st==='walk'||this.st==='run'||this.st==='dodge'||this.st==='crawl'||this.st==='climb';if(gt!==this.gt||(gt&&this.st!==this.gs)){this.gl=0;}this.gt=gt;this.gs=this.st;if(gt){this.gl=min(1,(this.gl||0)+dt/(this.st==='crawl'?.95:.32));const k=pow(this.gl,this.st==='crawl'?6:2);for(let i=0;i<IX.br;i++){c[i]=mix(c[i],T[i],k);v[i]=mix(v[i],(T[i]-(this.pT?this.pT[i]:T[i]))/dt,k);}}this.kn=this.st==='crawl'?pow(this.gl,2):max(0,this.kn-dt*5);(this.pT??=new Float32Array(NQ)).set(T);
    const r=this.root,W=new THREE.Matrix4().makeTranslation(r.x,this.gy+r.y*GS,r.z).multiply(new THREE.Matrix4().makeRotationY(r.yaw)).scale(V(GS,GS,GS)),D=this.data,stride=NR*12;
    const X=V(1,0,0),br=.012*sin(this.time*2);
    // spine
    const q0=new THREE.Quaternion().setFromEuler(new THREE.Euler(c[IX.a0],c[IX.tw0],c[IX.rl],'YXZ')),q1=new THREE.Quaternion().setFromEuler(new THREE.Euler(c[IX.a0]+c[IX.a1],c[IX.tw1],c[IX.rl]*-.5,'YXZ')),qm=q0.clone().slerp(q1,.5);
    const pel=V(c[IX.px],c[IX.py],c[IX.pz]),up=(q,l)=>V(0,l,0).applyQuaternion(q);pel.y+=SOLE*(1-ss(.8,1.3,c[IX.a0]));if(r.y<.05){let dr=0;for(const i of[0,1]){const o=i?IX.fr:IX.fl,h=V(i?-.36:.36,-.02,0).applyQuaternion(q0).add(pel),y=max(.16,c[o+1])+SOLE,d2=pow(h.x-c[o],2)+pow(h.z-c[o+2],2);dr=max(dr,(h.y-y-sqrt(max(.5,19.80-d2)))*(1-ss(.36,.62,y-SOLE)));}pel.y-=dr;} const waist=pel.clone().add(up(q0,.92)),chest=waist.clone().add(up(qm,.85)),nb=chest.clone().add(up(q1,.78+br)),lat=q=>X.clone().applyQuaternion(q);
    const he=new THREE.Euler(c[IX.hp],c[IX.hy]+c[IX.tw1]*.4,c[IX.hr],'YXZ'),hq=new THREE.Quaternion().setFromEuler(he); const nd=up(q1,1).multiplyScalar(.45).add(up(hq,.55)).normalize(); if(c[IX.a0]>.8)nd.z+=.25,nd.normalize(); const hj=nb.clone().addScaledVector(nd,.42),hc=hj.clone().add(V(0,.86,.10).applyQuaternion(hq));
    const wm=(part,m)=>{const e=new THREE.Matrix4().multiplyMatrices(W,m).elements,o=part*stride;D[o]=e[0];D[o+1]=e[4];D[o+2]=e[8];D[o+3]=e[12];D[o+4]=e[1];D[o+5]=e[5];D[o+6]=e[9];D[o+7]=e[13];D[o+8]=e[2];D[o+9]=e[6];D[o+10]=e[10];D[o+11]=e[14];};
    const one=V(1,1,1);wm(P.head,new THREE.Matrix4().compose(hc,hq,one));
    const cr=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
    const tube=(part,K,ra,rb)=>{const N=K.length,Q=[],R=[];for(let j=0;j<NR;j++){const x=j/(NR-1)*(N-1),i=min(N-2,floor(x)),t=x-i,a=K[max(0,i-1)],b=K[i],d=K[i+1],e=K[min(N-1,i+2)],z=[0,1,2,3,4].map(k=>cr(a[k],b[k],d[k],e[k],t));Q.push(V(z[0],z[1],z[2]));R.push([max(.01,z[3]),max(.01,z[4])]);}
      const rot=new THREE.Matrix4().makeRotationY(r.yaw);for(let j=0;j<NR;j++){const T=Q[min(NR-1,j+1)].clone().sub(Q[max(0,j-1)]),L=max(1e-5,T.length());T.divideScalar(L);const s=ra.clone().lerp(rb,j/(NR-1));s.addScaledVector(T,-s.dot(T)).normalize();const u=T.clone().cross(s),p=Q[j].clone().applyMatrix4(W);s.applyMatrix4(rot);u.applyMatrix4(rot);const a=R[max(0,j-1)],b=R[min(NR-1,j+1)],o=part*stride+j*12;D[o]=p.x;D[o+1]=p.y;D[o+2]=p.z;D[o+3]=R[j][0]*GS;D[o+4]=s.x;D[o+5]=s.y;D[o+6]=s.z;D[o+7]=R[j][1]*GS;D[o+8]=u.x;D[o+9]=u.y;D[o+10]=u.z;D[o+11]=cl((b[0]+b[1]-a[0]-a[1])*.5/L,-2,2);}};
    const N3=(p,a,b)=>[p.x,p.y,p.z,a,b],at=(p,q,x,y,z)=>p.clone().add(V(x,y,z).applyQuaternion(q));
    tube(P.torso,[N3(at(nb,q1,0,.04,0),.17,.16),N3(at(nb,q1,0,-.22,0),.43,.27),N3(at(chest,q1,0,-.05,.02),.46,.34),N3(at(waist,q0,0,0,.02),.445,.33),N3(at(pel,q0,0,.22,0),.62,.46),N3(at(pel,q0,0,-.16,-.02),.34,.24)],lat(q1),lat(q0));
    tube(P.neck,[N3(at(nb,q1,0,-.15,-.01),.19,.18),N3(nb,.155,.155),N3(hj.clone().lerp(hc,.02),.145,.15),N3(at(hc,hq,0,-.50,-.05),.20,.22)],lat(q1),lat(hq));
    // legs, wide trousers
    const sw=this.sway, ik=(a,b,l1,l2,pole)=>{const d=b.clone().sub(a),L0=d.length(),L=min(L0,(l1+l2)*.9985),x=(l1*l1-l2*l2+L*L)/(2*L),h=sqrt(max(0,l1*l1-x*x));d.divideScalar(L0);const n=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();return[a.clone().addScaledVector(d,x).addScaledVector(n,h),a.clone().addScaledVector(d,L)];};
    const caps=[],kz=ss(0,1,this.kn);
    for(const i of[0,1]){const s=i?-1:1,o=i?IX.fr:IX.fl,hip=at(pel,q0,s*.36,-.02,0),low=!this.climbing&&c[IX.a0]>.8?ss(.8,1.3,c[IX.a0]):0;const an0=V(c[o],max(.16,c[o+1])+SOLE,c[o+2]);if(this.fg>0){const y=r.yaw,wx=r.x+(cos(y)*c[o]+sin(y)*c[o+2])*GS,wz=r.z+(cos(y)*c[o+2]-sin(y)*c[o])*GS;const f=q=>(this.sf||seatY)(wx+sin(y)*q*GS,wz+cos(y)*q*GS);an0.y+=this.fg*(max(f(-.1),f(.45))+.01*GS-this.gy)/GS;}const ext=hip.distanceTo(an0)/4.4533,lk=mix(1,min(1,ext),ss(.88,.965,ext));/* near full reach the knee settles straight instead of staying soft */const[kn,an]=ik(hip,an0,2.12*lk,2.34*lk,this.climbing?this.KA[i].clone().sub(hip):V(s*.12,-low*1.1,1-low*.45));
      if(kz>0)kn.lerp(this.KT[i],kz);
      tube(P.legL+i,[N3(hip,.24,.24),N3(hip.clone().lerp(kn,.6),.21,.21),N3(kn,.17,.18),N3(kn.clone().lerp(an,.22),.172,.180),N3(kn.clone().lerp(an,.46),.158,.158)],X,X);
      const bend=1-cl(kn.clone().sub(hip).normalize().dot(an.clone().sub(kn).normalize())),fl=1-.30*min(1,bend),h1=kn.clone().lerp(an,.24),h2=kn.clone().lerp(an,.565),sg=min(1,bend*.6);for(const[q,k]of[[h1,.5],[h2,1]]){q.x+=sw.x*k+s*(.10+.07*k);q.z+=sw.z*k;q.y-=.10*sg*k;} const Q=this.climbing&&(this.clq||this.seq[0]),lift=q=>{if(Q){const k=ss(-.75,-.25,q.z-Q.e)*ss(-1.2,-.3,q.y-Q.H);q.y=mix(max(q.y,.40),max(q.y,Q.S(q.z)+.40),k);}else q.y=max(q.y,.40);return q;};
      caps.push([hip.clone().lerp(kn,.25),kn.clone().add(V(s*.13,0,0)),.50,.575*fl],[kn.clone().add(V(s*.13,0,0)),lift(h2.clone()),.575*fl,.69*fl]);
      tube(P.pntL+i,[N3(at(pel,q0,s*.20,.40,0),.34,.36),N3(at(pel,q0,s*.33,-.12,0).lerp(kn,.04),.44,.485),N3(hip.clone().lerp(kn,.52).add(V(s*.07,0,0)),.50*mix(1,fl,.4),.52*mix(1,fl,.4)),N3(kn.clone().add(V(s*.13,0,0)),.575*fl,.56*fl),N3(lift(h1),.60*fl,.61*fl),N3(lift(h2),.69*fl,.69*fl)],X,X);
      const pit=this.climbing?this.fs[i]*(atan2(-(an.z-kn.z),kn.y-an.y)+this.fx[i]):c[o+3],fm=new THREE.Matrix4().compose(an,new THREE.Quaternion().setFromEuler(new THREE.Euler(pit,s*.16,0,'YXZ')),one);wm(P.footL+i,fm); const fp=.20*ss(.12,.60,pit)*(1-low);wm(P.slipL+i,fm.clone().multiply(new THREE.Matrix4().makeRotationX(-fp).setPosition(0,-.30+.30*cos(fp)-.42*sin(fp),.42-.42*cos(fp)-.30*sin(fp)))); const sy=kn.clone().sub(an).normalize(),sx=V(cos(s*.16),0,-sin(s*.16));sx.addScaledVector(sy,-sx.dot(sy)).normalize();wm(P.shinL+i,new THREE.Matrix4().makeBasis(sx,sy,sx.clone().cross(sy)).setPosition(an));this['an'+i]=an; }
    // arms: with the knees up, hands rest on the trouser surface and elbows swing around the legs instead of through them
    const depth=(p,rad)=>{let d=0;for(const[a,b,ra,rb]of caps){const ab=b.clone().sub(a),h=cl(p.clone().sub(a).dot(ab)/ab.lengthSq());d=max(d,mix(ra,rb,h)+rad-p.distanceTo(ab.multiplyScalar(h).add(a)));}return d;};
    const low=(1-ss(2.2,3.4,c[IX.py]))*(1-ss(.85,1.15,c[IX.a0]));
    for(const i of[0,1]){const s=i?-1:1,o=i?IX.hr_:IX.hl,sh=at(nb,q1,s*.55,-.24,0),h=V(c[o],c[o+1],c[o+2]),ab=c[o+3],tg=sh.clone().add(this.climbing?this.hrel[i]:h).lerp(h,ab);const fl=c[o+4],kw=low*ab*(1-ss(.4,.95,fl)),K=caps[i*2][1],kr=caps[i*2][3],kz=V(-s*.16,-.42,.90).normalize(),ky=V(s*.10,.90,.42);ky.addScaledVector(kz,-ky.dot(kz)).normalize();if(kw>0)tg.lerp(K.clone().addScaledVector(ky,kr+.085).addScaledVector(kz,-.22),kw);const upk=ss(-.2,1,h.y)*(1-ab);const pole=V(s*(this.climbing?.28:.55+.4*upk),-.2*(1-fl),-1+.6*upk);let[el,wr]=ik(sh,tg,1.30,1.22,pole);
      if(low>.01&&ab>.01){for(let k=0;k<4;k++){const d=max(depth(tg,.11),depth(sh.clone().lerp(tg,.8),.12));if(d<=0)break;tg.addScaledVector(V(0,.95,.3),d*low*ab);}[el,wr]=ik(sh,tg,1.30,1.22,pole);const ax=tg.clone().sub(sh).normalize();let best=1e9,ba=0;for(let k=-14;k<=14;k++){const a=k*.13,[e,w]=ik(sh,tg,1.30,1.22,pole.clone().applyAxisAngle(ax,a)),co=depth(e,.30)+depth(sh.clone().lerp(e,.6),.31)+depth(e.clone().lerp(w,.35),.25)+depth(e.clone().lerp(w,.7),.13)+.035*abs(a-(this.ea?.[i]||0))+.02*abs(a);if(co<best){best=co;ba=a;}}
        this.ea??=[0,0];this.ea[i]+=(ba-this.ea[i])*(1-exp(-dt*14));[el,wr]=ik(sh,tg,1.30,1.22,pole.clone().applyAxisAngle(ax,this.ea[i]*low*ab));}else if(this.ea)this.ea[i]=0;
      tube(P.armL+i,[N3(sh,.15,.15),N3(sh.clone().lerp(el,.6),.145,.145),N3(el,.135,.135),N3(el.clone().lerp(wr,.45),.128,.128),N3(wr,.098,.098)],V(0,0,1),V(0,0,1));
      const c1=el.clone().lerp(wr,.10),c2=el.clone().lerp(wr,.34); tube(P.slvL+i,[N3(at(nb,q1,s*.30,-.17,0),.24,.24),N3(sh.clone().lerp(el,.10),.295,.31),N3(sh.clone().lerp(el,.55).add(V(0,-.03,0)),.33,.34),N3(el.clone().lerp(sh,.10),.30,.31),N3(c1,.265,.265),N3(c2,.225,.225)],V(0,0,1),V(0,0,1));
      const z=wr.clone().sub(el).normalize(),z2=V(-s*.12,-.08+this.lift[i]*this.kn,1).normalize();this.curl[i?'y':'x']=(.50*(1-fl)+.12*kw)*(1-.7*upk)+(this.st==='run'?.35:0);z.lerp(z2,fl).lerp(kz,kw).normalize();const y=V(s,.1,-.15).lerp(V(s*.22,.35,1),this.kn).lerp(V(0,1,0),fl).lerp(ky,kw);y.addScaledVector(z,-y.dot(z)).normalize();const x=y.clone().cross(z);{const H=new THREE.Matrix4().makeBasis(x,y,z).setPosition(wr);wm(P.handL+i,H);(this.handM??=[new THREE.Matrix4(),new THREE.Matrix4()])[i].multiplyMatrices(W,H);} }
    // open shirt hangs from the shoulders; the hem lags behind
    const lw=ss(.5,1.3,c[IX.a0])*(1-ss(.8,1.25,c[IX.a0])),dq=ss(.8,1.30,c[IX.a0]),wl=(p,y,z)=>V(p.x,pel.y+y,pel.z+z),hg=(p,k)=>p.add(V(sw.x*k*.8,(.9*this.fly-.12*lw)*k,sw.z*k*.8));
    tube(P.shirt,[N3(at(nb,q1,0,.17,-.03),.215,.22),N3(at(nb,q1,0,-.07,-.02),.44,.30),N3(at(chest,q1,0,.12,0),.70,.43),N3(at(chest,q1,0,-.50,.01),.72,.45),N3(at(waist,q0,0,-.10,0),.80,.52),N3(hg(at(pel,q0,0,.18,-.10*lw),.6).lerp(wl(pel,.05,.10),dq),mix(.90,.84,dq),mix(.60+.12*lw,.60,dq)),N3(hg(at(pel,q0,0,-.50,-.16*lw),1).lerp(wl(pel,-.30,-.20),dq),mix(1.0,.86,dq),mix(.68+.20*lw,.74,dq))],lat(q1),lat(q0));
    // secondary motion
    {const h=this.hang,hv=this.hangV,rx=cos(r.yaw),rz=-sin(r.yaw),tx=-(c[IX.px]-(this.lpx??c[IX.px]))/max(dt,.004)*.16;this.lpx=c[IX.px];const a=70*(cl(tx,-.35,.35)-h.x)-6*hv.x,b=70*(cl(-this.sway.z*-.5,-.2,.2)-h.y)-6*hv.y;hv.x+=a*dt;hv.y+=b*dt;h.x+=hv.x*dt;h.y+=hv.y*dt;this.drape.set(rx*h.x+sin(r.yaw)*h.y,0,rz*h.x+cos(r.yaw)*h.y,dq);}
    const hw=hc.clone().applyMatrix4(W),rootv=this.vr.clone().add(V(0,r.y*GS,0));if(!this.prev){this.prev=hw.clone();this.pr=rootv.clone();}const vl=hw.clone().sub(this.prev).divideScalar(max(dt,.004)*GS).clampLength(0,40);this.prev.copy(hw);const rv=rootv.clone().sub(this.pr).divideScalar(max(dt,.004)*GS).clampLength(0,40);this.pr.copy(rootv);
    vl.x*=.5;vl.z*=.5;const tgH=vl.multiplyScalar(-.030).clampLength(0,.75);for(const k of['x','y','z']){const a=170*(tgH[k]-this.hair[k])-15*this.hv[k];this.hv[k]+=a*dt;this.hair[k]=cl(this.hair[k]+this.hv[k]*dt,-.8,.8);}
    const loc=rv.applyAxisAngle(V(0,1,0),-r.yaw).multiplyScalar(-.022).clampLength(0,.35);this.sway.lerp(loc,1-exp(-dt*9));
    // face
    this.nb-=dt;if(this.nb<0){this.blink=1;this.nb=1.4+this.rand()*3.6;}this.blink=max(0,this.blink-dt*6);const cw=atan2(this.cam.x-r.x,this.cam.z-r.z),rel=wrap(cw-r.yaw-c[IX.hy]),gx=abs(rel)<1.6?cl(rel*.7,-.8,.8):0;this.gz=mix(this.gz||0,gx,1-exp(-dt*7));this.eye.set(this.gz,cl(c[IX.gy]+.12,-.8,.8),1-sin(cl(this.blink)*PI),0);this.face.set(c[IX.br],0,c[IX.sm],cl(c[IX.mo]));this.face2.set(c[IX.mw],0);
    const pw=pel.clone().applyMatrix4(W);this.occ[0].set(pw.x,pw.y,pw.z,.95*GS*1.2);this.occ[1].set(hw.x,hw.y,hw.z,1.1*GS);for(const i of[0,1]){const f=this['an'+i].clone().add(V(0,0,.2)).applyMatrix4(W);this.occ[2+i].set(f.x,f.y-.003,f.z,.62*GS);}
    this.ga.value=this.vr.y;this.center.set(mix(this.vr.x,hw.x,.5),mix(this.vr.y+.008,hw.y,.55),mix(this.vr.z,hw.z,.5));this.headPos=hw; }
}
const CLIMB=3.80, PACE=1.14, bell=(x,m,w)=>exp(-pow((x-m)/w,2));
const SOLE=.09,HZ=1.42;
// d stance share, A stance travel, zf strike position, a0/a1 strike and push-off pitch, fl foot flat by, up heel lifts from, sw swing keys [t,z,y,pitch]
const WALK={d:.62,A:3.1,zf:1.25,a0:-.36,a1:.80,fl:.11,up:.38,sw:[[.20,-1.22,1.04,.80],[.48,-.02,.86,.22],[.78,1.10,.64,-.28]]};
const RUN={d:.34,A:3.3,zf:.82,a0:-.10,a1:1.0,fl:.06,up:.14,sw:[[.20,-1.98,1.62,1.25],[.45,-.55,1.95,.80],[.70,1.05,1.52,.10],[.88,1.28,.84,-.14]]};
export { IX, WALK, RUN, CLIMB, PACE, SOLE, HZ, spline, bell, NQ };
export const HOME={x:.36,z:.62};
export const GN={NR,NP};
