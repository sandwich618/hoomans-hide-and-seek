// 骨架、姿勢與行為。所有姿勢參數都經過彈簧平滑，所以任何動作之間都能自然銜接。
import * as THREE from 'three';
import { NR, NPART, PART, EYE } from './catmodel.js';
const { sin, cos, abs, sqrt, exp, min, max, PI, floor, hypot, atan2, acos } = Math, TAU=PI*2;
const cl=(x,a=0,b=1)=>min(b,max(a,x)), ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x);}, mix=(a,b,t)=>a+(b-a)*t, wrap=a=>atan2(sin(a),cos(a));
export const S=.08;                      // cat unit -> metres (sitting cat is about 66 cm tall)
/* ---- parameter vector ---- */
export { F, FC, HD, SP, SH, HP, PW, PP, LG, TL, RT };
const NAMES=[]; const seg=(n,k)=>{const i=NAMES.length;for(let j=0;j<k;j++)NAMES.push(n+j);return i;};
const SP=seg('sp',25),HD=seg('hd',7),SH=seg('sh',6),HP=seg('hp',6),PW=seg('pw',12),PP=seg('pp',4),LG=seg('lg',5),TL=seg('tl',10),RT=seg('rt',3),FC=seg('fc',26),NP=NAMES.length;
// face slots
const F={top:0,bot:1,tilt:2,tc:3,bc:4,pw:5,ph:6,gx:7,gy:8,sl:9,gl:10,mc:11,mw:12,mo:13,mm:14,ms:15,fa:16,gr:17,ef:19,es:20,hr:21,hp:22,bt:23,asym:24,vg:25};
const base={top:1,bot:-1.05,tilt:0,tc:0,bc:0,pw:.17,ph:.32,gx:.36,gy:-.2,sl:0,gl:.2,mc:-.40,mw:.125,mo:0,mm:0,ms:0,fa:0,gr:0,ef:0,es:0,hr:0,hp:0,bt:0,asym:0,vg:0};
export const FACE={
  bored:{top:.07,tilt:.05,tc:.05,gy:-.27,pw:.155,ph:.31},
  derp:{top:1.05,pw:.46,ph:.50,gx:.16,gy:.02,gl:1,mc:.15,mw:.17,mm:.55,mo:.085,hr:.24,es:.22,ef:-.05},
  evil:{top:.26,tilt:.62,tc:-.08,bot:-.52,bc:.22,bt:.12,pw:.20,ph:.56,sl:1,gx:.30,gy:-.10,gl:.25,mc:1.0,mw:.60,mo:.21,ms:.13,gr:1,fa:.75,hp:.17,ef:-.28,es:.10},
  happy:{top:.02,bot:.00,tc:.95,bc:.95,mc:.55,mw:.34,mo:.30,mm:.75,fa:.35,hp:-.10,es:.10,ef:.08},
  sleepy:{top:-.10,tilt:-.12,bot:-.75,pw:.22,ph:.34,gy:-.35,mc:-.1,mw:.13,mm:.4,es:.28,ef:-.12},
  asleep:{top:-.34,bot:-.36,tc:-.55,bc:-.55,tilt:-.1,bt:-.1,mc:.35,mw:.20,mm:.8,es:.30,ef:-.10},
  focus:{top:.80,tilt:.22,bot:-.85,pw:.42,ph:.52,gx:.20,gy:-.08,gl:.9,mc:.1,mw:.12,mm:.5,ef:.22},
  wow:{top:1.12,pw:.17,ph:.20,gx:.12,gy:.05,gl:.3,mc:-.1,mw:.11,mo:.17,ef:.16},
  smug:{top:.18,tilt:.18,bot:-.62,bc:.25,pw:.20,ph:.42,sl:.6,mc:.75,mw:.34,ms:.22,fa:.45,mm:.35,hr:-.08},
  play:{top:.92,tilt:.10,pw:.46,ph:.52,gx:.18,gl:1,mc:.6,mw:.28,mo:.12,mm:.7,fa:.5,ef:.18},
};
/* ---- body poses: spine nodes are x,y,z,radiusX,radiusY from rump to neck ---- */
const POSE={
  sit:{sp:[0,.05,-.10,.98,.74, 0,1.15,-.10,1.07,.80, 0,2.5,.13,.81,.73, 0,3.55,.23,.58,.58, 0,4.55,.31,.43,.42],hd:[0,6.30,.46,0,0,0,1],sh:[.36,1.85,.50,-.36,1.85,.50],hp:[.52,.95,-.25,-.52,.95,-.25],pw:[.30,.17,1.12,-.30,.17,1.12,.86,.17,.74,-.86,.17,.74],pp:[0,0,0,0],lg:[1,.60,.50,.10,-.80],tl:[.34,-.42,-.12,-1.05,0,-.45,1.15,.10,.05,1.3]},
  stand:{sp:[0,2.30,-1.95,.60,.64, 0,2.38,-1.0,.72,.76, 0,2.32,.05,.68,.74, 0,2.55,1.0,.60,.68, 0,3.35,1.62,.44,.46],hd:[0,4.95,2.15,0,0,0,1],sh:[.40,2.0,.95,-.40,2.0,.95],hp:[.40,2.05,-1.55,-.40,2.05,-1.55],pw:[.36,.15,1.05,-.36,.15,1.05,.40,.15,-1.70,-.40,.15,-1.70],pp:[0,0,0,0],lg:[1,.50,.34,.62,-.42],tl:[2.46,-1.62,.75,0,.5,0,-.2,.22,.08,3]},
  crouch:{sp:[0,1.30,-1.85,.66,.68, 0,1.18,-.95,.80,.78, 0,.98,.05,.74,.70, 0,.98,.95,.62,.62, 0,1.20,1.55,.46,.46],hd:[0,1.72,2.35,-.05,0,0,1],sh:[.55,1.05,.75,-.55,1.05,.75],hp:[.58,1.25,-1.35,-.58,1.25,-1.35],pw:[.46,.15,1.75,-.46,.15,1.75,.72,.15,-1.05,-.72,.15,-1.05],pp:[0,0,0,0],lg:[1,.58,.42,.22,-.62],tl:[1.42,-1.50,-.25,0,0,.25,.5,.20,.04,5]},
  loaf:{sp:[0,.72,-1.45,.82,.68, 0,.98,-.75,1.02,.92, 0,.95,.10,.96,.88, .03,.82,.85,.66,.62, .08,.84,1.30,.46,.46],hd:[.16,1.02,1.95,.20,.12,.20,1],sh:[.55,.80,.80,-.50,.80,.80],hp:[.62,.80,-.75,-.62,.80,-.75],pw:[.62,.15,1.55,-.42,.15,1.60,.98,.15,.10,-.98,.15,.10],pp:[0,0,0,0],lg:[1,.60,.50,.08,-.70],tl:[.62,-1.15,-.1,-.75,0,-2.55,.15,.03,.02,.8]},
  belly:{sp:[0,1.72,-1.65,.80,.66, 0,1.62,-.85,.96,.78, 0,1.66,.05,.86,.72, 0,1.72,.85,.64,.60, 0,1.62,1.45,.45,.45],hd:[0,1.32,2.30,.42,0,0,1],sh:[.48,1.45,.70,-.48,1.45,.70],hp:[.52,1.40,-1.25,-.52,1.40,-1.25],pw:[.52,-.05,1.00,-.52,-.05,1.00,.92,.10,-1.55,-.92,.10,-1.55],pp:[1.0,1.0,.5,.5],lg:[1,.60,.44,.42,-.30],tl:[1.74,-1.32,.0,.35,.1,.7,-.2,.22,.10,2.4]},
  paw:{sp:[0,.35,-1.0,.94,.76, 0,1.15,-.72,1.02,.88, 0,1.78,.02,.80,.74, 0,2.15,.72,.60,.60, 0,2.65,1.20,.44,.44],hd:[0,3.45,1.95,.55,0,0,1],sh:[.44,1.70,.72,-.44,1.70,.72],hp:[.56,.95,-1.0,-.56,.95,-1.0],pw:[.36,.15,1.45,-.36,.15,1.45,.86,.15,-.15,-.86,.15,-.15],pp:[0,0,0,0],lg:[1,.60,.50,.10,-.80],tl:[.50,-1.12,-.1,.3,0,.8,.7,.30,.06,4]},
};
for(const p of Object.values(POSE)){p.tl[0]-=p.sp[1];p.tl[1]-=p.sp[2];} // tail root is stored relative to the rump, so it can never drift away
const OFF={sp:SP,hd:HD,sh:SH,hp:HP,pw:PW,pp:PP,lg:LG,tl:TL};
export class Cat {
  constructor(){
    this.cur=new Float32Array(NP); this.vel=new Float32Array(NP); this.T=new Float32Array(NP); this.om=9;
    this.root={x:0,z:.05,yaw:.30,y:0}; this.turn=0; this.state='sit'; this.t=0; this.time=0; this.face='bored'; this.faceT=0; this.faceHold=0; this.autoI=0;
    this.data=new Float32Array(NR*3*NPART*4); this.lidA=[new THREE.Vector4(),new THREE.Vector4()]; this.lidB=[new THREE.Vector4(),new THREE.Vector4()]; this.pup=[new THREE.Vector4(),new THREE.Vector4()]; this.pup2=new THREE.Vector4(); this.m1=new THREE.Vector4(); this.m2=new THREE.Vector4();
    this.headM=new THREE.Matrix4(); this.eyeM=[new THREE.Matrix4(),new THREE.Matrix4()]; this.occ=Array.from({length:10},()=>new THREE.Vector4(0,-9,0,0)); this.wind=new THREE.Vector3();
    this.look={yaw:0,pitch:0,w:0}; this.blink=0; this.nextBlink=2; this.sac=[0,0]; this.nextSac=1; this.earTw=[0,0]; this.nextEar=2; this.camPos=new THREE.Vector3(0,1,3); this.pointer=null;
    this.dot={x:.5,z:.7,tx:.5,tz:.7,vx:0,vz:0,next:0,on:0}; this.ch={m:'run',t:0,ph:0}; this.wp=0; this.ph=0; this.prevHead=new THREE.Vector3(); this.center=new THREE.Vector3(0,.35,0); this.events=[]; this.rng=12345;
    this.pose('sit'); this.setFace('bored'); this.cur.set(this.T);
  }
  rand(){ this.rng=(this.rng*1103515245+12345)&0x7fffffff; return this.rng/0x7fffffff; }
  pose(a,b,k=0){ const A=POSE[a],B=b?POSE[b]:A; for(const n in OFF){const o=OFF[n],x=A[n],y=B[n]; for(let i=0;i<x.length;i++) this.T[o+i]=x[i]+(y[i]-x[i])*k;} this.T[RT]=this.T[RT+1]=this.T[RT+2]=0; }
  setFace(n,k=1){ const f=FACE[n]; for(const q in F){const v=q in f?f[q]:base[q],i=FC+F[q]; this.T[i]=k===1?v:mix(this.T[i],v,k);} }
  go(s){ if(s==='jump'&&this.state!=='jump') this.after=this.state==='walk'?'walk':'sit'; this.state=s; this.t=0; this.om=s==='jump'?13:7; if(s==='chase'){this.ch={m:'run',t:0,ph:0}; this.dot.on=1; const r=this.root; this.dot.x=r.x+sin(r.yaw)*.6;this.dot.z=r.z+cos(r.yaw)*.6;this.dot.next=0;} else this.dot.on=0; if(s==='belly'){const c=atan2(this.camPos.x-this.root.x,this.camPos.z-this.root.z); this.yawGoal=c+1.02;} else if(s==='sit'||s==='sleep'||s==='bug'||s==='stalk'||s==='jump'){const c=atan2(this.camPos.x-this.root.x,this.camPos.z-this.root.z); this.yawGoal=c+(s==='sit'?.14:s==='sleep'?.38:s==='bug'?.42:s==='jump'?.75:.5);} if(s!=='sit'&&s!=='sleep') this.faceHold=0; }
  setExpr(n){ if(n==='asleep'){this.faceHold=0;this.go('sleep');return;} if(this.state==='sleep'||(n==='sleepy'&&this.state!=='sit')) this.go('sit'); this.face=n; this.faceT=0; this.faceHold=n==='sleepy'?16:11; }
  steer(tx,tz,dt,speed,rate){ const r=this.root,want=atan2(tx-r.x,tz-r.z),d=wrap(want-r.yaw),w=cl(d*4,-rate,rate); this.turn=mix(this.turn,w,1-exp(-dt*9)); r.yaw+=this.turn*dt; const v=speed*S*max(.15,cos(d)); r.x+=sin(r.yaw)*v*dt; r.z+=cos(r.yaw)*v*dt; const cx=.18,cz=.3,q=hypot(r.x-cx,r.z-cz); if(q>1.12){r.x=cx+(r.x-cx)/q*1.12;r.z=cz+(r.z-cz)/q*1.12;} return hypot(tx-r.x,tz-r.z); }
  faceYaw(dt,k=3){ if(this.yawGoal===undefined) return; const d=wrap(this.yawGoal-this.root.yaw); this.turn=mix(this.turn,cl(d*k,-2.4,2.4),1-exp(-dt*8)); this.root.yaw+=this.turn*dt; }
  // four-beat walk. ph in cycles, A stride, lift
  gait(ph,A,lift,off,duty){ const T=this.T; for(let i=0;i<4;i++){ let p=(ph+off[i])%1; if(p<0)p+=1; const o=PW+i*3; if(p<duty){T[o+2]+=A*(.5-p/duty);} else {const q=(p-duty)/(1-duty),e=q*q*(3-2*q); T[o+2]+=A*(-.5+e); T[o+1]+=lift*sin(q*PI); T[PP+i]=.9*sin(q*PI)*(1-q)*1.6-.35*q*sin(q*PI);} } }
  autoFace(dt){ if(this.faceHold>0){this.faceHold-=dt; this.faceT+=dt; if(this.faceHold<=0){this.autoI=0;this.face='bored';this.faceT=0;} return;}
    const seq=[['bored',5],['smug',3.5],['derp',4.5],['bored',2.5],['evil',5],['happy',4.5],['bored',3],['sleepy',13],['wow',1.6]]; this.faceT+=dt; if(this.faceT>seq[this.autoI][1]){this.autoI=(this.autoI+1)%seq.length;this.faceT=0;} this.face=seq[this.autoI][0]; }
  update(dt){
    dt=cl(dt,1e-4,.05); this.time+=dt; this.t+=dt; const T=this.T,t=this.t,r=this.root,st=this.state,tm=this.time; r.y=0; this.look.w=0; let omT=st==='chase'?30:st==='walk'||st==='jump'||st==='bug'?26:9; this.om=mix(this.om,omT,1-exp(-dt*3.2));
    let sq=0,breath=1,brF=1.7;
    if(st==='sit'){ this.pose('sit'); this.autoFace(dt); this.setFace(this.face); this.faceYaw(dt); this.look.w=.75; const f=this.face,ft=this.faceT;
      T[HD]+=.05*sin(tm*.7); T[SP+15]+=.03*sin(tm*.7);
      if(f==='sleepy'){ this.look.w=0; const c=ft%4.6,n=ss(0,3.3,c),up=ss(3.55,3.75,c),k=n*(1-up); T[HD+3]+=.62*k; T[HD+1]-=.42*k; T[HD+2]+=.40*k; T[HD+5]+=.20*k*sin(floor(ft/4.6)*2+1); T[FC+F.top]=mix(.02,-.55,ss(.4,2.2,c)*(1-up)); T[FC+F.bot]=mix(-.8,-.56,ss(.4,2.2,c)*(1-up)); T[SP+15+2]+=.10*k; if(c>3.6){T[FC+F.top]=mix(.95,.0,ss(3.9,4.6,c));T[FC+F.pw]=.15;T[HD+1]+=.12*(1-ss(3.9,4.4,c));T[HD+3]-=.12*(1-ss(3.9,4.4,c));} if(c>3.5) this.om=22; brF=1.1; }
      if(f==='evil'){ T[HD+2]+=.22; T[HD+1]-=.16; T[HD+4]+=.10*sin(tm*1.1); T[TL+7]=.5; T[TL+9]=2.4; const h=sin(tm*13)*.5+.5; if(ft>1.2&&ft<3.0){T[HD+1]+=.07*h;T[FC+F.mo]+=.05*h;T[SP+16]+=.04*h;} }
      if(f==='happy'){ const b=abs(sin(tm*4.2)); T[HD+1]+=.14*b; T[HD+5]+=.09*sin(tm*4.2); T[SP+16]+=.07*b; T[TL+7]=.4; T[TL+9]=5; }
      if(f==='derp'){ T[HD+4]+=.12*sin(tm*.9); }
    } else if(st==='sleep'){ this.pose('loaf'); this.setFace('asleep'); this.faceYaw(dt); breath=2.3; brF=1.05; const b=sin(tm*1.05); T[HD+1]+=.05*b; T[HD+3]+=.02*b; T[FC+F.mo]=.02+.035*max(0,b); const tw=tm%9; if(tw>7&&tw<7.8){T[PW]+=.05*sin(tw*40);T[FC+F.es]+=.1*sin(tw*22);} if(floor(tm/1.6)!==floor((tm-dt)/1.6)) this.events.push('z');
    } else if(st==='stalk'){ this.pose('crouch'); this.setFace('focus'); this.faceYaw(dt); const c=t%7,w=ss(2.2,2.8,c)*(1-ss(4.4,4.8,c)); const q=sin(t*15)*w; T[SP]+=.20*q; T[SP+5]+=.12*q; T[SP+1]+=.22*w; T[HP]+=.12*q;T[HP+3]+=.12*q; T[HD+1]-=.14*w; T[PW+6+1]+=.10*w*max(0,sin(t*15)); T[PW+9+1]+=.10*w*max(0,-sin(t*15));
      const sl=ss(4.9,5.6,c)*(1-ss(6.4,7,c)); T[HD+2]+=.30*sl; T[HD+4]+=.16*sin(t*.8); T[HD+1]+=.16*sl; T[FC+F.top]-=.42*sl; T[FC+F.tilt]+=.35*sl; T[FC+F.mc]+=.6*sl; T[FC+F.mw]+=.25*sl; T[FC+F.fa]=.7*sl; T[TL+8]=.12; T[TL+7]=.28+.3*w; 
    } else if(st==='walk'){ this.pose('stand'); this.setFace(t%12<5?'smug':t%12<9?'bored':'happy'); const a=this.wp, R=.80; const tx=.16+sin(a)*R,tz=.32+cos(a)*R*.86; const sp=5.0*ss(0,.7,t); const d=this.steer(tx,tz,dt,sp,1.7); if(d<.34) this.wp+=dt*3.2; else if(d>.7&&t<.1) this.wp=atan2(r.x-.16,r.z-.32)+.9;
      const A=2.15,duty=.62; this.ph+=dt*sp/(A/duty); const p=this.ph; this.gait(p,A,.62,[.25,.75,0,.5],duty); const b=cos(p*2*TAU); for(const i of[1,6,11,16,21]) T[SP+i]+=.07*b; T[HD+1]+=.10*cos(p*2*TAU+.8); T[HD+2]+=.10*sin(p*2*TAU+.5); T[HD+3]+=.05*sin(p*2*TAU); T[SP]+=.16*sin(p*TAU); T[SP+5]+=.05*sin(p*TAU); T[SP+15]-=.08*sin(p*TAU); T[RT+2]+=.05*sin(p*TAU+.6); T[HD+5]-=.04*sin(p*TAU); this.bend(.32); T[TL+7]=.35; T[TL+9]=4.2;
    } else if(st==='jump'){ this.faceYaw(dt,4); const a=.46,air=.82,e=a+air; this.pose('stand');
      if(t<a){ const k=ss(0,.34,t); this.pose('stand','crouch',.72*k); T[HD+1]+=.5*k; T[HD+3]-=.32*k; this.setFace('focus'); T[FC+F.gy]=.35; T[SP]+=.08*sin(t*40); }
      else if(t<e){ const s=(t-a)/air; r.y=4.6*4*s*(1-s); this.setFace(s<.75?'play':'wow'); const up=1-ss(.1,.5,s),dn=ss(.55,.95,s); T[RT+1]=-.55*up+.42*dn; for(let i=0;i<4;i++){const f=i<2,o=PW+i*3; T[o+1]+=(f?1.15:.55)*(1-dn*(f?1:.3))+(f?.2:-.25)*up; T[o+2]+=f?.65*up+.45*dn:-.75*up-.15*dn; T[PP+i]=f?-.5:.9*up;} for(const i of[1,6,11]) T[SP+i]+=.12*up; T[HD+3]+=-.22*up+.35*dn; T[TL+2]=mix(-.3,1.2,s); T[TL+4]=.6; T[FC+F.ef]=-.3; sq=.10*up; }
      else { const k=t-e; const q=exp(-k*5.5)*cos(k*9); this.pose('stand','crouch',cl(.70*q,-.12,.8)); this.setFace(k<.25?'wow':'smug'); T[HD+1]-=.22*q; if(k>1.25) this.go(this.after||'sit'); }
      if(t<dt*1.5) this.events.push('hop');
    } else if(st==='bug'){ this.pose('paw'); this.faceYaw(dt); const c=t%9.6; const cyc=floor(t/9.6); let bx=.55*sin(floor(c/1.1)*2.1+cyc)+.12*sin(t*6),bz=2.55+.25*sin(floor(c/1.1)*1.7); this.setFace('focus'); T[FC+F.gy]=-.27;
      const aim=(k)=>{T[HD+4]+=cl(bx*.42,-.5,.5)*k;T[HD]+=bx*.25*k;}; const slap=(i,p,h=1.5)=>{const o=PW+i*3,up=ss(0,.42,p),dn=ss(.46,.66,p),k=1-ss(.84,1,p); T[o]=mix(T[o],bx,(up*.5+dn*.5)*k); T[o+1]+=h*up*(1-dn)*k; T[o+2]=mix(T[o+2],bz+.02,(up*.55+dn*.45)*k); T[PP+i]=(-.75*up*(1-dn)+.18*dn)*k; T[SP+15]+=(i?.10:-.10)*up*k; T[HD+5]+=(i?-.09:.09)*up*k;};
      if(c<2){ aim(1); T[HD+5]+=.30*ss(.6,.9,c)*(1-ss(1.5,1.8,c)); T[HD+3]+=.12*sin(t*5)*.4; if(c>1) slap(0,cl((c-1)/.95),.9); }
      else if(c<5){ aim(1); this.setFace('play'); T[FC+F.gy]=-.27; const q=(c-2)/.40,i=floor(q); slap(i%2,q-i); T[HD+1]+=.06*sin(t*15); T[TL+7]=.5; T[TL+9]=7; }
      else if(c<5.75){ const s=(c-5)/.75; bx=0; r.y=max(0,sin(cl(s*1.5)*PI)*.9); const u=ss(0,.3,s)*(1-ss(.55,.75,s)); this.setFace('play'); T[FC+F.gy]=-.4; for(const i of[0,1]){const o=PW+i*3;T[o]*=.55;T[o+1]+=1.7*u;T[o+2]=mix(T[o+2],2.55,ss(.2,.7,s));} T[HD+1]+=.5*u-.35*ss(.6,.9,s); T[SP+11]+=.25*u; }
      else if(c<8){ const s=c-5.75; T[HD+1]-=.95; T[HD+2]+=.15; T[HD+3]+=.26; T[SP+16]-=.35;T[SP+21]-=.62;T[SP+11]-=.10; this.setFace(s<1.3?'evil':'focus'); T[FC+F.gy]=-.28; const l=ss(1.2,1.7,s); for(const i of[0,1]){const o=PW+i*3;T[o]*=.62;T[o+2]=2.45;} T[PW+1]+=.55*l;T[PW]+=.35*l;T[PP]=-.55*l; T[HD+5]+=-.34*l; T[HD+4]+=.10*l; T[SP]+=.12*sin(t*13)*(1-l); }
      else { const s=c-8; const u=ss(0,.3,s); this.setFace(s<.7?'wow':'derp'); T[HD+3]-=.95*u*(1-ss(1.2,1.6,s)); T[HD+4]+=.5*sin(s*3.2)*u; T[HD+1]+=.35*u; T[HD+2]-=.25*u; T[FC+F.gy]=.35; if(s>.45&&s<1.2){const p=(s-.45)/.75,k=sin(p*PI);T[PW+3+1]+=2.7*k;T[PW+3+2]+=.75*k;T[PW+3]+=.5*k*cos(p*PI);T[PP+1]=-1.1*k;} }
    } else if(st==='belly'){ const k=ss(0,.35,t); this.pose(t<.38?'loaf':'belly'); if(t>=.38){ const c=(t-.38),w=ss(.8,1.4,c); T[RT+2]=-PI*.82+w*(.36*sin(c*1.55)+.07*sin(c*5.1)); const wr=sin(c*3.1)*w; T[SP]+=.32*wr;T[SP+5]+=.10*wr;T[SP+15]-=.16*wr;T[SP+20]-=.22*wr;T[HD]-=.24*wr; T[HD+5]+=.28*sin(c*1.55+.5)*w; T[HD+4]+=.42+.28*sin(c*.9)*w; for(let i=0;i<4;i++){const o=PW+i*3,q=sin(c*(i<2?5.2:3.7)+(i%2)*PI+i); T[o+1]+=.28*q*w;T[o+2]+=.20*cos(c*4.3+i*2)*w;T[PP+i]+=.35*q*w;} const f=c%11; this.setFace(f<5?'happy':f<8.2?'derp':'evil'); if(f>=5&&f<8.2)T[FC+F.hr]=0; if(c%6>4.6){for(const i of[0,1]){T[PW+i*3]*=.4;T[PW+i*3+1]+=.15;T[PW+i*3+2]+=.75;}} } else this.setFace('smug'); this.faceYaw(dt); breath=1.6;
    } else if(st==='chase') this.chase(dt);
    // expression chosen by hand while moving
    if(st!=='sit'&&st!=='sleep'&&this.faceHold>0){ this.faceHold-=dt; this.setFace(this.face); T[FC+F.hr]*=.5; }
    this.solve(dt,sq,breath,brF);
  }
  bend(k){ const T=this.T,w=cl(this.turn*k,-.8,.8); T[HD]+=w*.75;T[SP+20]+=w*.45;T[SP+15]+=w*.18;T[SP]+=w*.30;T[HD+4]+=w*.9; T[TL+5]-=w*.8; }
  chase(dt){ const T=this.T,r=this.root,d=this.dot,c=this.ch; c.t+=dt; const tm=this.time;
    const held=c.m==='hold'; d.next-=dt; if(this.pointer){d.tx=this.pointer.x;d.tz=this.pointer.z;} else if(d.next<=0&&!held){ const a=this.rand()*TAU,q=.35+.75*sqrt(this.rand()); d.tx=.18+cos(a)*q; d.tz=.35+sin(a)*q; if(hypot(d.tx-r.x,d.tz-r.z)<.55){d.tx=.36-r.x+(.2*cos(a));d.tz=.6-r.z+.2*sin(a);} d.next=.9+this.rand()*1.3; }
    { const cx=.18,cz=.35,q=hypot(d.tx-cx,d.tz-cz); if(q>1.12){d.tx=cx+(d.tx-cx)/q*1.12;d.tz=cz+(d.tz-cz)/q*1.12;} } const k=held?0:c.m==='pounce'?1.2:6; d.vx+=((d.tx-d.x)*k*5-d.vx*9)*dt; d.vz+=((d.tz-d.z)*k*5-d.vz*9)*dt; const vm=hypot(d.vx,d.vz),lim=1.7; if(vm>lim){d.vx*=lim/vm;d.vz*=lim/vm;} d.x+=d.vx*dt;d.z+=d.vz*dt;
    const dx=d.x-r.x,dz=d.z-r.z,dist=hypot(dx,dz)/S,rel=wrap(atan2(dx,dz)-r.yaw); const to=m=>{c.m=m;c.t=0;};
    if(c.m==='run'){ const sp=min(13.5,4+dist*2.4)*ss(0,.3,c.t); this.steer(d.x,d.z,dt,sp,5.2); this.pose('stand'); for(const i of[1,6,11,16,21])T[SP+i]-=.25; T[HD+1]-=1.35;T[HD+2]+=.45;T[SP+21]-=.55;T[SP+22]+=.25; const A=2.9,duty=.42; c.ph+=dt*sp/(A/duty)*.92; const p=c.ph; this.gait(p,A,.70,[.52,.60,0,.08],duty); const s=sin(p*TAU),q=cos(p*TAU); T[RT+1]=.13*s; for(const i of[6,11])T[SP+i]+=.24*q; T[SP+1]+=.10*s; T[SP+2]+=.22*q; T[HD+1]+=.16*q; T[HP+2]+=.2*q;T[HP+5]+=.2*q; r.y=max(0,.42*sin(p*TAU+2.2)); this.setFace('play'); T[FC+F.gy]=-.3; T[FC+F.ef]=-.12; T[HD+3]+=.18; this.bend(.14); T[HD+4]+=cl(rel*.6,-.6,.6); T[TL+2]=.35;T[TL+4]=.2;T[TL+7]=.35;T[TL+9]=9;
      if(dist<4.6&&abs(rel)<.7&&c.t>.5) to('ready'); }
    else if(c.m==='ready'){ this.pose('crouch'); this.setFace('focus'); T[FC+F.gy]=-.3; const w=sin(c.t*24); T[SP]+=.20*w;T[SP+5]+=.12*w;T[SP+1]+=.25; T[HD+4]+=cl(rel,-.6,.6); T[HD+3]+=.15; this.turn=cl(rel*5,-3,3); r.yaw+=this.turn*dt; if(dist>8.5) to('run'); else if(c.t>.55){ if(this.rand()<.35&&dist<4.2) to('swipe'); else {to('pounce'); c.sx=r.x;c.sz=r.z; const f=max(0,(dist-2.0)*S); c.ex=r.x+sin(r.yaw+rel)*f; c.ez=r.z+cos(r.yaw+rel)*f; c.yaw=r.yaw+rel; } } }
    else if(c.m==='pounce'){ const s=cl(c.t/.46); r.x=mix(c.sx,c.ex,s);r.z=mix(c.sz,c.ez,s); r.yaw+=wrap(c.yaw-r.yaw)*(1-exp(-dt*12)); r.y=3.6*4*s*(1-s)*.9; this.pose('stand','crouch',.35); this.setFace('play'); const up=1-ss(.15,.55,s),dn=ss(.5,.95,s); T[RT+1]=-.45*up+.50*dn; for(const i of[0,1]){const o=PW+i*3;T[o]*=.6;T[o+1]+=1.3*(1-dn);T[o+2]+=1.0;T[PP+i]=-.7*(1-dn);} for(const i of[2,3]){T[PW+i*3+1]+=.6*(1-dn*.5);T[PW+i*3+2]-=.7*up;T[PP+i]=.9*up;} T[HD+3]+=.35*dn;T[TL+2]=.8; if(s>=1){to('hold');this.events.push('land');} }
    else if(c.m==='swipe'){ this.pose('crouch'); this.setFace('play'); const n=c.t/.34,i=floor(n),p=n-i,j=rel>0?0:1,o=PW+((i+j)%2)*3,k=sin(p*PI); T[o+1]+=1.25*k*(1-p*.5); T[o+2]+=1.0*k; T[o]+=(dx*cos(r.yaw)-dz*sin(r.yaw))/S*.4*k+(((i+j)%2)?.6:-.6)*sin(p*TAU)*.6; T[PP+(i+j)%2]=-.7*k; T[HD+1]+=.35; T[HD+4]+=cl(rel,-.7,.7); this.turn=cl(rel*4,-3,3); r.yaw+=this.turn*dt; if(n>4||dist>7) to('run'); }
    else if(c.m==='hold'){ this.pose('crouch'); const s=c.t; d.x+=(r.x+sin(r.yaw)*2.0*S-d.x)*min(1,dt*20); d.z+=(r.z+cos(r.yaw)*2.0*S-d.z)*min(1,dt*20); T[SP+1]+=.55*exp(-s*4); for(const i of[0,1]){T[PW+i*3]*=.45;T[PW+i*3+2]=2.0;} T[HD+3]+=.42;T[HD+1]+=.10; this.setFace(s<.9?'evil':'wow'); T[FC+F.gy]=-.28; const l=ss(.9,1.15,s); T[PW+1]+=.5*l; T[PP]=-.5*l; T[HD+5]+=.28*l; T[TL+7]=.4; if(s>1.45||(this.pointer&&hypot(this.pointer.x-d.x,this.pointer.z-d.z)>.35&&s>.5)){ d.next=0; to('run'); } }
  }
  /* ---- turn parameters into rings and matrices ---- */
  solve(dt,sq,breath,brF){
    const c=this.cur,v=this.vel,T=this.T,om=this.om,n=dt>.02?2:1,h=dt/n; for(let k=0;k<n;k++)for(let i=0;i<NP;i++){const w=i>=FC?max(11,om*.7):(i>=TL&&i<RT)?min(om,8):i>=RT&&i<FC?min(om,13):om,z=i>=FC?1:.82; const a=w*w*(T[i]-c[i])-2*z*w*v[i]; v[i]+=a*h; c[i]+=v[i]*h;}
    if(this.state!=='walk'&&this.state!=='chase'&&this.yawGoal===undefined) this.turn*=exp(-dt*6);
    const r=this.root,tm=this.time,f=k=>c[FC+F[k]];
    // blink, saccades, ears
    this.nextBlink-=dt; if(this.nextBlink<0){this.blink=1;this.nextBlink=1.6+this.rand()*4.2;} this.blink=max(0,this.blink-dt*5.2); const bl=sin(cl(this.blink)*PI);
    this.nextSac-=dt; if(this.nextSac<0){this.sac=[(this.rand()-.5)*.16,(this.rand()-.5)*.10];this.nextSac=.5+this.rand()*2.2;}
    this.nextEar-=dt; if(this.nextEar<0){this.earTw[this.rand()<.5?0:1]=1;this.nextEar=1.5+this.rand()*4;} for(const i of[0,1])this.earTw[i]=max(0,this.earTw[i]-dt*4.2);
    // look toward the viewer while sitting
    { const dx=this.camPos.x-r.x,dz=this.camPos.z-r.z,yw=wrap(atan2(dx,dz)-r.yaw),pt=atan2(this.camPos.y-(this.base||0)-(r.y+(this.eyeH??6))*S,hypot(dx,dz)); const L=this.look,on=abs(yw)<2.2?1:0,k=1-exp(-dt*3.5); L.yaw+=(cl(yw,-1.0,1.0)*L.w*on-L.yaw)*k; L.pitch+=(cl(-pt,-.35,.3)*L.w*on-L.pitch)*k; L.ey=(L.ey||0)+((cl(yw-L.yaw,-.8,.8)*on*(L.w>0?1:0))-(L.ey||0))*k*1.5; }
    this.tailPh=(this.tailPh||0)+c[TL+9]*dt; this.brPh=(this.brPh||0)+brF*dt; // accumulated phases: changing the tempo never makes the wave skip
    const br=sin(this.brPh)*.018*breath;
    const root=new THREE.Matrix4().makeRotationY(r.yaw), pv=1.25; root.multiply(new THREE.Matrix4().makeTranslation(0,pv,0)).multiply(new THREE.Matrix4().makeRotationX(c[RT+1])).multiply(new THREE.Matrix4().makeRotationZ(c[RT+2])).multiply(new THREE.Matrix4().makeTranslation(0,-pv,0));
    root.premultiply(new THREE.Matrix4().makeTranslation(0,r.y,0)); const W=new THREE.Matrix4().makeTranslation(r.x,.022+(this.base||0),r.z).multiply(new THREE.Matrix4().makeScale(S,S,S)).multiply(root);
    const D=this.data,stride=NR*12, V=(x,y,z)=>new THREE.Vector3(x,y,z);
    // head
    const eul=new THREE.Euler(c[HD+3]+f('hp')+this.look.pitch,c[HD+4]+this.look.yaw,c[HD+5]+f('hr'),'YXZ'), HQ=new THREE.Matrix4().makeRotationFromEuler(eul), H=V(c[HD],c[HD+1]+br*1.5,c[HD+2]);
    const hm=new THREE.Matrix4().makeTranslation(H.x,H.y,H.z).multiply(HQ); const yv=cl(v[HD+1]*.012,-.10,.10); hm.scale(V(1-yv*.6,1+yv,1-yv*.6)); this.headM.multiplyMatrices(W,hm);
    const wm=(part,m)=>{const e=m.elements,o=part*stride;D[o]=e[0];D[o+1]=e[4];D[o+2]=e[8];D[o+3]=e[12];D[o+4]=e[1];D[o+5]=e[5];D[o+6]=e[9];D[o+7]=e[13];D[o+8]=e[2];D[o+9]=e[6];D[o+10]=e[10];D[o+11]=e[14];};
    wm(PART.head,this.headM);
    for(const i of[0,1]){ const s=i?-1:1,tw=sin(this.earTw[i]*PI*2)*.16*this.earTw[i],m=new THREE.Matrix4().makeTranslation(s*.80,.60,-.02).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(f('ef')+.10,s*(.34+tw*2-f('ef')*.6),-s*(.20+f('es')*1.6+tw),'ZYX'))); wm(PART.earL+i,m.premultiply(this.headM));
      const em=new THREE.Matrix4().makeTranslation(s*EYE.x,EYE.y,EYE.z).multiply(new THREE.Matrix4().makeRotationY(s*EYE.yaw)).scale(V(EYE.rx,EYE.ry,EYE.rz)); this.eyeM[i].multiplyMatrices(this.headM,em); wm(PART.eyeL+i,this.eyeM[i]);
      let top=f('top'),bot=f('bot'),tc=f('tc'),bc=f('bc'); const midc=mix(top,bot,.62),op=top-bot; if(op>.1){top=mix(top,midc,bl);bot=mix(bot,midc-.01,bl);} this.lidA[i].set(top,bot,f('tilt'),tc);this.lidB[i].set(bc,f('bt'),0,0);
      const L=this.look; this.pup[i].set(-s*f('gx')+cl((L.ey||0)*.55+this.sac[0],-.32,.32),f('gy')+this.sac[1]*.7,f('pw'),f('ph')); }
    this.pup2.set(f('sl'),f('gl'),0,0); this.m1.set(f('mc'),max(.06,f('mw')),max(0,f('mo')),max(0,f('mm'))); this.m2.set(f('ms'),cl(f('fa')),cl(f('gr')),0);
    // tubes
    const _p=V(),_q=V(),_s=V(),_u=V(),_t=V(), cr=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
    const tube=(part,K,c0,c1,transport,ref)=>{ const N=K.length,P=[],R=[]; for(let j=0;j<NR;j++){ const j1=j/(NR-1),s=mix(j1,.5-.5*cos(j1*PI),.35),x=s*(N-1),i=min(N-2,floor(x)),t=x-i,a=K[max(0,i-1)],b=K[i],c=K[i+1],d=K[min(N-1,i+2)]; const q=[0,1,2,3,4].map(k=>cr(a[k],b[k],c[k],d[k],t)); let g=1; if(s<c0)g=sqrt(max(0,1-(1-s/c0)**2)); if(s>1-c1)g=min(g,sqrt(max(0,1-(1-(1-s)/c1)**2))); P.push(V(q[0],q[1],q[2]).applyMatrix4(W)); R.push([max(.002,q[3]*g)*S,max(.002,q[4]*g)*S]); }
      if(part===PART.tail) for(let j=0;j<NR;j++) P[j].y=max(P[j].y,(this.tailMin??.022+(this.base||0))+R[j][0]*1.12);
      _s.set(ref?ref[0]:1,ref?ref[1]:0,ref?ref[2]:0).transformDirection(root);
      for(let j=0;j<NR;j++){ _t.subVectors(P[min(NR-1,j+1)],P[max(0,j-1)]); const L=max(1e-6,_t.length()); _t.multiplyScalar(1/L); if(!transport)_s.set(1,0,0).transformDirection(root); _s.addScaledVector(_t,-_s.dot(_t)).normalize(); _u.crossVectors(_t,_s); const a=R[max(0,j-1)],b=R[min(NR-1,j+1)],sl=cl((b[0]+b[1]-a[0]-a[1])*.5/L,-2.5,2.5),o=part*stride+j*12; D[o]=P[j].x;D[o+1]=P[j].y;D[o+2]=P[j].z;D[o+3]=R[j][0];D[o+4]=_s.x;D[o+5]=_s.y;D[o+6]=_s.z;D[o+7]=R[j][1];D[o+8]=_u.x;D[o+9]=_u.y;D[o+10]=_u.z;D[o+11]=sl; } return P; };
    const nk=V(0,-.55,-.22).applyEuler(new THREE.Euler(eul.x*.6,eul.y*.4,eul.z*.6,'YXZ')).add(H), K=[]; for(let i=0;i<5;i++){const o=SP+i*5,b=1+br*(i===1||i===2?1:.4); K.push([c[o],c[o+1],c[o+2],c[o+3]*b*(1-sq*.5),c[o+4]*b*(1-sq*.5)]);} K.push([nk.x,nk.y,nk.z,.42,.40]);
    const P0=tube(PART.torso,K,.11,.05);
    // tail chain
    { const o=TL,N=10,k=[]; let p=V(c[SP],c[SP+1]+c[o],c[SP+2]+c[o+1]); for(let i=0;i<N;i++){ const u=i/(N-1),w=sin(this.tailPh-i*.62); const pt=c[o+2]+c[o+4]*u+c[o+6]*u*u+c[o+8]*sin(this.tailPh*.83-i*.7+1)*u,yw=c[o+3]+c[o+5]*u+c[o+7]*w*u*1.5-cl(this.turn*.16,-.6,.6)*u; const rr=.17+.05*sin(u*PI)+.03*u+.09*max(0,1-u*3.2); k.push([p.x,p.y,p.z,rr,rr]); p=p.clone().add(V(sin(yw)*cos(pt),sin(pt),-cos(yw)*cos(pt)).multiplyScalar(.435)); } tube(PART.tail,k,.03,.06,true,[1,0,0]); }
    // legs
    const ik=(a,b,l1,l2,dir)=>{ const d=b.clone().sub(a); let L=d.length(); const m=(l1+l2)*.985; const LL=min(L,m); const x=(l1*l1-l2*l2+LL*LL)/(2*LL),h=sqrt(max(.0,l1*l1-x*x)); d.divideScalar(L); const n=dir.clone().addScaledVector(d,-dir.dot(d)).normalize(); return a.clone().addScaledVector(d,x*L/LL).addScaledVector(n,h); };
    const paws=[]; for(let i=0;i<4;i++){ const o=PW+i*3,front=i<2,s=i%2?-1:1; let pw=V(c[o],c[o+1],c[o+2]); if(r.y<=0.01&&abs(c[RT+2])<.4) pw.y=max(pw.y,.13); const pit=c[PP+i]; const wr=pw.clone().add(V(0,.10,-.06).applyAxisAngle(V(1,0,0),pit)); const ho=(front?SH:HP)+(i%2)*3, hip=V(c[ho],c[ho+1]+(front?br:0),c[ho+2]);
      if(front){ const el=ik(hip,wr,1.02,1.0,V(s*.25,0,-1)); const u=this.sink||0; tube(PART.legFL+i,[[hip.x*(.70-.12*u),hip.y+.22+.75*u,hip.z-.30-.34*u,.26+.10*u,.30+.12*u],[hip.x*.95,hip.y-.05+.12*u,hip.z-.04-.16*u,.27+.05*u,.30+.06*u],[el.x,el.y,el.z,.215,.235],[mix(el.x,wr.x,.6),mix(el.y,wr.y,.6),mix(el.z,wr.z,.6),.175,.185],[wr.x,wr.y,wr.z,.185,.185]],.10,.06); }
      else { const hk=wr.clone().add(V(0,c[LG+3],c[LG+4]).applyAxisAngle(V(1,0,0),pit*.7)); const kn=ik(hip,hk,1.12,1.10,V(s*.28,.05,1)); const th=c[LG+1],kr=c[LG+2]; tube(PART.legFL+i,[[hip.x*.85,hip.y+.10,hip.z-.12,th*.72,th*.95],[mix(hip.x,kn.x,.45),mix(hip.y,kn.y,.45),mix(hip.z,kn.z,.45),th*.72,th],[kn.x,kn.y,kn.z,kr*.72,kr*.80],[mix(kn.x,hk.x,.62),mix(kn.y,hk.y,.62),mix(kn.z,hk.z,.62),.22,.25],[hk.x,hk.y,hk.z,.165,.175],[wr.x,wr.y,wr.z,.17,.165]],.12,.04); }
      const m=new THREE.Matrix4().makeTranslation(pw.x,pw.y,pw.z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pit,s*(front?.06:.16),0,'YXZ'))).scale(V(1.12,1.1,1.12)); m.premultiply(W); wm(PART.pawFL+i,m); paws.push(V().setFromMatrixPosition(m)); }
    // contact occluders, centre, fur wind
    const O=this.occ; O[0].set(P0[5].x,P0[5].y,P0[5].z,.80*S*1.15);O[1].set(P0[13].x,P0[13].y,P0[13].z,.85*S*1.15);O[2].set(P0[21].x,P0[21].y,P0[21].z,.70*S*1.15);O[3].set(P0[29].x,P0[29].y,P0[29].z,.55*S*1.15); const hc=V().setFromMatrixPosition(this.headM); O[4].set(hc.x,hc.y,hc.z,1.35*S); paws.forEach((p,i)=>O[5+i].set(p.x,p.y-.004,p.z,.27*S)); { const o=PART.tail*stride+20*12; O[9].set(D[o],D[o+1],D[o+2],.30*S); }
    const vel=hc.clone().sub(this.prevHead).divideScalar(max(dt,.004)); this.prevHead.copy(hc); if(vel.length()<6) this.wind.lerp(vel.multiplyScalar(-.32).clampLength(0,.5),1-exp(-dt*9));
    this.center.set(mix(r.x,hc.x,.35),mix(.30,hc.y*.62,.7),mix(r.z,hc.z,.35)); this.headPos=hc;
  }
}
