// 開頭、過關、失敗三段動畫。每段都是一條時間軸：t 秒時鏡頭、貓、主人各在什麼狀態。
import * as THREE from 'three';
import { S, F, FC, HD, SP, SH, PW, PP, TL } from './catanim.js';
import { IX, GS } from './girl.js';
import { Geo, GLOSS, PLAIN } from './props.js';
const { sin, cos, abs, min, max, PI, floor, exp } = Math;
const cl=(x,a=0,b=1)=>min(b,max(a,x)), ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x);}, mix=(a,b,t)=>a+(b-a)*t, V=(x,y,z)=>new THREE.Vector3(x,y,z);
// the dream opens with three pictures of an ordinary day, hard cuts, each in the same cloud; NEW is how long they push the rest back
const CUTS=[2.2,3.6,5.0],NEW=4.5;
const GNR=32, BED={cat:[-1.28,-.22],base:.60,hip:[-1.80,.69,-.22],phi:.17,leg:4.36}, DESK={cat:[-1.225,-.47],base:.722,hip:[-1.452,.722,-.63]}, LIE={living:{cat:[-2.235,.500],base:.515},bed:BED,study:DESK};
export class Story{
  constructor(E,cat,girl,world,snd,overlay){Object.assign(this,{E,cat,girl,world,snd,cv:overlay,x:overlay.getContext('2d')});this.run=null;this.im={};this.love=V();}
  load(){const base=new URL('../img/',import.meta.url);return this.ready??=Promise.all(['d_cloud','d_o1','d_o2','d_c1','d_c2','d_c3','d_tick','d_n1','d_n2','d_n3'].map(n=>new Promise(r=>{const i=new Image();i.onload=()=>{this.im[n]=i;r();};let k=0;const src=new URL(n+'.webp',base).href;i.onerror=()=>{if(++k>2)r();else setTimeout(()=>{i.src=src+'?r='+k;},900*k);};i.src=src;})));}
  cam(p,q,fov,sx=0,sy=0){const c=this.E.camera;c.position.set(...p);c.lookAt(...q);this.E.lens(fov);if(sx||sy){c.projectionMatrix.elements[8]+=sx;c.projectionMatrix.elements[9]+=sy;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();}c.updateMatrixWorld();}
  /* ---- owner asleep on the sofa, head on the cat ---- */
  sofa(dt,t,o={}){const g=this.girl,T=g.T,c=this.cat,X=this.E.XF;const br=sin(t*1.5);
    g.pose('stand');T[IX.a0]=.02;T[IX.a1]=.30;T[IX.hp]=.10;T[IX.hy]=-.42;T[IX.hr]=.10;T[IX.sm]=.55;T[IX.br]=.1;T[IX.fl]=.62;T[IX.fl+1]=.40;T[IX.fl+2]=.30;T[IX.fl+3]=.55;T[IX.fr]=-.50;T[IX.fr+1]=1.35;T[IX.fr+2]=.55;T[IX.fr+3]=.45;
    T[IX.hl]=.18;T[IX.hl+1]=5.55;T[IX.hl+2]=.82+.03*br;T[IX.hl+3]=1;T[IX.hl+4]=0;T[IX.hr_]=-.95;T[IX.hr_+1]=-1.9;T[IX.hr_+2]=.20;g.time+=dt;g.t+=dt;g.root.x=g.root.z=g.root.yaw=g.root.y=0;g.y=0;g.yo=0;g.gy=0;g.gf=()=>0;g.climbing=0;g.clq=null;g.fg=0;g.sf=null;g.fly=0;g.vr.set(0,0,0);g.st='lie';g.om=8;g.solve(dt);g.hair.set(.05,.12,-.42);g.eye.z=0;g.sway.multiplyScalar(0);
    const k=7.1,al=.135,be=.34,ca=cos(al),sa=sin(al),y=V(0,sa,ca),up=V(0,ca,-sa),x0=V(-1,0,0),z=up.clone().multiplyScalar(cos(be)).addScaledVector(V(1,0,0),sin(be)),x=y.clone().cross(z);X.uXf.value.makeBasis(x.multiplyScalar(k),y.multiplyScalar(k),z.multiplyScalar(k)).setPosition(-2.235,.578+.0015*br,-.385);X.uXs.value=k;
    c.camPos.set(...(o.look||[1,.7,.6]));}
  /* ---- owner awake in bed, scrolling on the phone, both feet up on the cat ---- */
  bed(dt,t){const g=this.girl,T=g.T,c=this.cat,X=this.E.XF,B=BED,br=sin(t*1.5),tau=.40,phi=B.phi,q=phi+tau,Lg=B.leg,D=[-cos(q),sin(q)];
    // a thumb flick every couple of seconds; now and then a wiggle of the toes
    const fl=t%2.3,fk=ss(0,.12,fl)*(1-ss(.16,.55,fl)),wg=sin(t*7)*ss(2.6,2.9,t%5.4)*(1-ss(3.6,4.0,t%5.4));
    g.pose('stand');T[IX.a0]=.04;T[IX.a1]=.30;T[IX.hp]=.66+.03*sin(t*.7);T[IX.hy]=.05*sin(t*.5);T[IX.hr]=.05;T[IX.sm]=.55;T[IX.br]=.15;T[IX.gy]=-.45;
    const hy=4.86,f=(o,x,up,p)=>{T[o]=x;T[o+1]=hy+D[0]*Lg+up*sin(tau)-.09;T[o+2]=D[1]*Lg+up*cos(tau);T[o+3]=p;};f(IX.fl,-.16,0,-q+.42+.07*wg);f(IX.fr,.20,.50,-q+.34-.10*wg);
    T[IX.hl]=-.25;T[IX.hl+1]=-1.00;T[IX.hl+2]=1.80;T[IX.hl+3]=0;T[IX.hl+4]=0;T[IX.hr_]=.21-.05*fk;T[IX.hr_+1]=-1.08+.20*fk;T[IX.hr_+2]=1.74;T[IX.hr_+3]=0;T[IX.hr_+4]=0;
    g.time+=dt;g.t+=dt;g.root.x=g.root.z=g.root.yaw=0;g.root.y=.06;g.y=g.yo=g.gy=0;g.gf=()=>0;g.climbing=0;g.clq=null;g.fg=0;g.sf=null;g.fly=0;g.vr.set(0,0,0);g.st='lie';g.om=9;g.solve(dt);g.hair.set(0,.05,-.42);g.eye.x=0;g.eye.y=-.35;g.sway.multiplyScalar(0);
    for(const p of[18,19])g.data.fill(0,p*GNR*12,(p+1)*GNR*12); // no slippers in bed, warm socks instead
    X.uSock.value=1;
    const k=7.1,y=V(-cos(tau),sin(tau),0),z=V(sin(tau),cos(tau),0),x=V(0,0,-1);X.uXf.value.makeBasis(x.multiplyScalar(k),y.multiplyScalar(k),z.multiplyScalar(k)).setPosition(B.hip[0]-y.x*GS*hy,B.hip[1]-y.y*GS*hy+.0015*br,B.hip[2]);X.uXs.value=k;
    if(!this.ph){const e=new Geo();e.box(.062,.128,.0075,'#e8a06a',GLOSS,.007);e.at(.017,.046,-.0045).box(.020,.024,.004,'#3a3f48',GLOSS,.004);const m=new THREE.Mesh(e.build(),this.E.propMat());const sc=new THREE.Mesh(new THREE.PlaneGeometry(.055,.118),new THREE.MeshBasicMaterial({color:new THREE.Color(.55,.72,.85)}));sc.position.z=.0041;m.add(sc);m.scale.setScalar(1.15);this.E.scene.add(m);this.ph=m;}
    const P=V(-.03,6.28,2.36).multiplyScalar(GS).applyMatrix4(X.uXf.value),H=g.headPos.clone().applyMatrix4(X.uXf.value);this.ph.visible=true;this.ph.position.copy(P);this.ph.up.set(-cos(tau),sin(tau),0);this.ph.lookAt(H);
    const n=H.clone().sub(P).normalize(),U=this.E.U;U.uTv.value.set(P.x,P.y,P.z,.16);U.uTvN.value.copy(n);this.E.phoneOn=true;}
  /* ---- owner asleep at the computer desk, cheek on the cat's head, both arms fallen around it; only the breath moves ---- */
  desk(dt,t){const g=this.girl,T=g.T,X=this.E.XF,B=DESK,k=7.1,u=GS*k,py=4.79,br=sin(t*1.5);
    // a place in the room, in the owner's own units
    const L=(o,x,y,z,fl)=>{T[o]=-(z-B.hip[2])/u;T[o+1]=(y-B.hip[1])/u+py;T[o+2]=(x-B.hip[0])/u;T[o+3]=1;T[o+4]=fl;};
    g.pose('stand');T[IX.a0]=.78;T[IX.a1]=.45;T[IX.a0]=.65+.012*br;T[IX.a1]=.45+.010*br;T[IX.px]=-.36;T[IX.hp]=.10;T[IX.hy]=.08;T[IX.hr]=1.08;T[IX.sm]=.45;T[IX.br]=0;
    for(const[o,m]of[[IX.fl,1],[IX.fr,-1]]){T[o]=m*.55;T[o+1]=.75;T[o+2]=.10-.35*m;T[o+3]=.30;}
    L(IX.hr_,-1.09,.84,-.32,.75);L(IX.hl,-.98,.752,-.64,1);
    g.time+=dt;g.t+=dt;g.root.x=g.root.z=g.root.yaw=g.root.y=0;g.y=g.yo=g.gy=0;g.gf=()=>0;g.climbing=0;g.clq=null;g.fg=0;g.sf=null;g.fly=0;g.vr.set(0,0,0);g.st='lie';g.om=14;g.solve(dt);g.hair.set(-.03,-.42+.01*br,.12);g.eye.z=0;g.sway.multiplyScalar(0);
    const y=V(0,1,0),z=V(1,0,0),x=V(0,0,-1);X.uXf.value.makeBasis(x.multiplyScalar(k),y.multiplyScalar(k),z.multiplyScalar(k)).setPosition(B.hip[0],B.hip[1]-py*u,B.hip[2]);X.uXs.value=k;
    const w=this.world.tv,U=this.E.U;U.uTv.value.set(w.x+w.nx*.04,w.y,w.z+w.nz*.04,.22);U.uTvN.value.set(w.nx,0,w.nz);}
  own(dt,t){({living:()=>this.sofa(dt,t),bed:()=>this.bed(dt,t),study:()=>this.desk(dt,t)})[this.world.scene]();if(this.kind==='win')this.awake();}
  // the dream is over: same pose, but the owner's eyes are open (with a blink now and then)
  awake(){const g=this.girl,[x,y]={living:[0,0],bed:[0,-.35],study:[0,0]}[this.world.scene];g.eye.set(x,y,1-sin(min(1,max(0,g.blink))*PI),0);}
  catSofa(face,f){const c=this.cat,O=LIE[this.world.scene],[cx,cz]=O.cat,st=O===DESK;c.manual=dt=>{c.root.x=cx;c.root.z=cz;c.root.yaw=PI/2;c.root.y=0;c.base=O.base;c.tailMin=0;c.state='brain';c.eyeH=2;c.pose('loaf');const T=c.T;T[SP+6]-=.10;T[SP+9]-=.12;T[SP+11]-=.10;T[HD]=.05;T[HD+1]+=.10;T[HD+2]+=.12;T[HD+4]-=.10;T[HD+5]=0;T[TL+7]=.05;c.look.w=0;f?.(T,dt);if(st){T[HD+1]-=.12;T[HD+3]+=.05;for(const i of[6,11,16])T[SP+i]-=.10;T[FC+F.es]+=.15;T[FC+F.ef]-=.08;c.om=13;}else c.om=8;c.solve(dt,0,1.7,1.15);};}
  shift(...a){if(this.world.scene==='study')for(const p of a)[DESK.cat[0]-BED.cat[0],DESK.base-BED.base,DESK.cat[1]-BED.cat[1]].forEach((d,i)=>p[i]+=d);}
  reality(L=this.L||'A'){this.L=L;this.world.bare(L);this.world.lamps={A:[1,1,.45],G:[.95,.40,.95],J:[.95,.80,.95]}[L];this.E.world=this.world;this.E.nearK=L==='J'?.05:1;this.E.work=L==='J';this.E.XF.uXs.value=7.1;return this.E.setWorld(this.world);}
  stopReal(){this.hush=true;this.snd.purr(0);this.E.XF.uSock.value=0;if(this.ph)this.ph.visible=false;this.E.phoneOn=false;this.E.nearK=1;this.E.work=false;this.E.U.uHappy.value=0;const X=this.E.XF;X.uXf.value.identity();X.uXs.value=1;this.cat.manual=null;this.cat.base=0;this.cat.tailMin=undefined;this.girl.eye.z=1;this.E.fx.iris.value.set(.5,.5,9);this.E.fx.blur.value=this.E.fx.warp.value=0;this.clear();}
  clear(){this.x.clearRect(0,0,this.cv.width,this.cv.height);this.cv.style.cssText='';}
  start(kind){this.hush=false;this.kind=kind;this.t=0;this.done=false;this.flags={};this.clear();const c=this.cat;c.w=c.w||this.world;
    if(kind==='intro')this.catSofa('bored',(T,dt)=>{const t=this.t;if(t<8.8){c.setFace('bored');const fed=ss(3.6,4.6,t),up=ss(4.7,5.1,t)*(1-ss(6.0,6.4,t)),cam=ss(6.4,6.9,t),sigh=ss(6.9,7.3,t)*(1-ss(7.7,8.5,t));
        // rolls its eyes up at the weight on its back, then a flat stare at us, then the sigh
        T[FC+F.top]+=.06*sin(t)+.10*up-.04*cam;T[FC+F.bot]+=.30*fed;T[FC+F.tilt]-=.30*fed;T[FC+F.mc]-=.55*fed;T[FC+F.mw]+=.07*fed;T[FC+F.es]=.55*fed;T[FC+F.ef]=-.26*fed;T[FC+F.gy]+=.66*up+.10*cam;T[FC+F.gx]-=.12*up;T[HD+5]+=.10*up;
        T[HD+1]+=.20*ss(6.9,7.2,t)*(1-ss(7.2,7.5,t))-.34*ss(7.2,7.9,t);T[HD+3]+=.14*ss(7.2,7.9,t);T[HD+2]+=.10*ss(7.2,7.9,t);T[SP+9]+=.14*ss(6.8,7.2,t)*(1-ss(7.2,7.9,t));T[FC+F.mo]=.10*sigh;T[FC+F.top]-=.16*sigh;}
      else if(t<11.3){const k=ss(8.8,9.6,t)*(1-ss(10.4,11.1,t));c.setFace('bored');T[FC+F.top]=mix(.07,-.30,k);T[FC+F.bot]=mix(-1.05,-.32,k);T[FC+F.tc]=.55*k;T[FC+F.bc]=.40*k;T[FC+F.mc]=mix(-.40,.05,k);T[FC+F.mw]=mix(.125,.27,k);T[FC+F.mo]=.50*k;T[FC+F.mm]=.6*k;T[FC+F.fa]=.75*k;T[FC+F.ef]=-.30*k;T[FC+F.es]=.22*k;T[HD+3]-=.34*k;T[HD+1]+=.24*k;if(t>11)T[FC+F.top]=-.05;}
      else{const k=ss(11.3,12.2,t);c.setFace('asleep');T[FC+F.top]=mix(-.02,-.34,k);T[HD+1]-=.16*k;T[HD+3]+=.10*k;const b=sin(c.time*1.1);T[HD+1]+=.05*b;T[FC+F.mo]=.02+.03*max(0,b);if(floor(c.time/1.6)!==floor((c.time-dt)/1.6))c.events.push('z');}});
    if(kind==='win')this.catSofa('bored',(T,dt)=>{const t=this.t;c.setFace('bored');T[FC+F.mc]-=.35;T[FC+F.es]=.26;T[FC+F.ef]=-.12;T[FC+F.top]=.10;const e=ss(2.2,2.6,t%6)*(1-ss(4.4,4.9,t%6));T[FC+F.gy]+=.42*e;T[HD+3]+=.03*sin(t*.9);if(t<1.1){c.setFace('wow');}});
    c.sink=kind==='fail'?1:0;this.E.U.uHappy.value=c.sink;if(kind==='fail'){const r=c.root,[x,z]=this.world.rug;this.fx0=x;this.fz0=z;c.manual=dt=>{const t=this.t,T=c.T,w=t*6.4,q=sin(w),h=cos(w);r.x=x;r.z=z-.10;r.yaw=0;r.y=0;c.base=0;c.state='brain';c.eyeH=2;c.look.w=0;c.pose('sit');c.setFace('happy');T[FC+F.gr]=0;T[FC+F.mo]=0;T[FC+F.mc]=.06;T[FC+F.mw]=.115;T[FC+F.ms]=0;T[FC+F.mm]=.55;
        // bolt upright, looking down its nose; only the right front leg works, back and forth
        const hah=ss(2.0,2.4,t);T[HD]=-.05;T[HD+1]+=.05-.10*(1-hah)+.05*abs(sin(t*6.4))*hah;T[HD+2]+=.34-.16*hah;T[HD+3]=.40-.32*hah;T[HD+4]=-.06*(1-hah);T[HD+5]=.13+.03*q;T[SP+15]-=.03*q;T[SP+20]-=.02*q;
        T[PW]=-.34;T[PW+1]=.47+.05*h;T[PW+2]=2.52+.34*q;T[PP]=-.12+.16*q;T[SH+2]+=.22+.05*q;T[SH+1]-=.10;T[SH]-=.04;T[FC+F.fa]=0;T[TL+7]=.45;T[TL+9]=2.6;c.om=20;c.solve(dt,0,1.2,2);};for(let i=0;i<40;i++)c.manual(1/40);}
    if(kind==='intro'||kind==='win'){for(let i=0;i<50;i++){c.manual(1/40);this.own(1/40,i/40);}c.events.length=0;} }
  // flat on her back under the paw, arms and legs going in all directions
  squashed(dt){const g=this.girl,T=g.T,X=this.E.XF,t=this.t,q=sin(t*6.4-.15);g.pose('stand');T[IX.a0]=-.05+.10*sin(t*8);T[IX.a1]=.22;T[IX.hp]=.30+.12*sin(t*7);T[IX.hy]=.55*sin(t*5.2);T[IX.hr]=.15*q;T[IX.sm]=-.85;T[IX.br]=.95;T[IX.mo]=.45+.35*max(0,sin(t*9));T[IX.mw]=.25;
    for(const[o,m]of[[IX.fl,1],[IX.fr,-1]]){const a=sin(t*13+(m>0?0:PI));T[o]=m*(.62+.18*sin(t*7+m));T[o+1]=1.35+.95*a;T[o+2]=1.55+.85*cos(t*13+(m>0?0:PI));T[o+3]=-.35+.3*a;}
    for(const[o,m]of[[IX.hl,1],[IX.hr_,-1]]){const a=t*14.5+(m>0?0:2.4);T[o]=m*(1.35+.45*sin(a*.7));T[o+1]=.15+1.15*sin(a);T[o+2]=1.25+.55*cos(a);}
    g.time+=dt;g.root.x=g.root.z=g.root.yaw=g.root.y=0;g.y=g.yo=g.gy=0;g.gf=()=>0;g.climbing=0;g.clq=null;g.fg=0;g.sf=null;g.vr.set(0,0,0);g.st='lie';g.om=26;g.solve(dt);g.hair.set(0,-.05,-.30);
    const up=V(0,1,0),y=V(-.99,0,.12).normalize(),be=.05+.26*q,s=up.clone().cross(y).negate(),z=up.clone().multiplyScalar(cos(be)).addScaledVector(V(0,0,1),sin(be));z.addScaledVector(y,-z.dot(y)).normalize();const x=y.clone().cross(z);X.uXf.value.makeBasis(x,y,z).setPosition(this.fx0+.082,.030,this.fz0+.078+.013*q);X.uXs.value=1;}
  /* returns true when finished */
  update(dt){this.t+=dt;this.cat.update(dt);const t=this.t,E=this.E,k=this.kind,P=E.W<E.H,once=(n,f)=>{if(!this.flags[n]){this.flags[n]=1;f();}};
    if(k==='fail'){this.squashed(dt);const X=this.fx0,Z=this.fz0+.08,e=ss(.5,3.2,t),sh=ss(2.6,4.2,t),a=mix(-.70,-.34,e),R=mix(.40,P?.80:.68,e),y=mix(.13,.115,e);this.cam([X+sin(a)*R,y,Z+cos(a)*R],[X,mix(.05,.255,e),Z-.03],mix(44,P?52:56,e),P?0:.40*sh,P?-.26*sh:0);E.fx.fade.value=1-ss(0,.7,t);this.hearts(t-2.0);if(!this.hush)this.snd.purr(.5*ss(.3,1,t));once('m',()=>this.snd.meow('mrr',.2));if(t>2.3)once('m2',()=>this.snd.meow('chirp',.12));return t>4.0;}
    this.own(dt,t);
    if(k==='intro'){E.fx.fade.value=1-ss(0,1.2,t);const s=ss(0,3.9,t),c=ss(4.1,5.0,t),u=ss(8.4,9.6,t),v=ss(17.6+NEW,20.2+NEW,t);const bd=this.world.scene!=='living',far=bd?(P?[1.5,1.6,1.3]:[1.35,1.42,1.25]):P?[1.7,1.45,1.7]:[1.55,1.20,2.05],mid=bd?(P?[.35,1.22,.60]:[.10,1.13,.52]):[-.75,.93,.62],
        // low and close, right in front of the face, so the look says it all
        tight=bd?(P?[-.30,.80,-.06]:[-.40,.78,-.08]):P?[-1.22,.60,.62]:[-1.34,.585,.62],near=bd?(P?[-.03,.90,0]:[-.205,.86,.08]):P?[-.98,.80,.72]:[-1.16,.745,.80];const L=bd?[[-1.7,.72,-.45],[-1.55,.82,-.22],[-1.16,.775,-.24],[-1.04,P?.84:.80,P?-.25:-.32]]:[[-1.9,.55,-.1],[-2.15,.68,.12],P?[-2.12,.70,.44]:[-2.12,.69,.44],[-1.98,P?.74:.70,P?.47:.40]],m3=(A,i)=>mix(mix(mix(A[0][i],A[1][i],s),A[2][i],c),A[3][i],u);const p=[0,1,2].map(i=>m3([far,mid,tight,near],i)),q=[0,1,2].map(i=>m3(L,i));this.shift(p,q);if(v>0){p[0]-=.28*v;p[1]+=.05*v;}this.cam(p,q,mix(mix(42,36,c),33,u));
      if(t>7.2)once('s',()=>this.snd.play('sigh'));if(t>9.1)once('y',()=>this.snd.play('yawn'));if(t>12.6)once('p',()=>{this.snd.play('pop');});if(t>19.9+NEW)once('w',()=>this.snd.play('warp'));if(t<12.6)this.fedUp(t);else this.bubble(t-12.6);E.fx.warp.value=1.5*ss(19.6,22.4,t-NEW);E.fx.blur.value=.030*ss(19.9,22.4,t-NEW);E.fx.dream.value=.9*ss(19.4,22,t-NEW);E.fx.flash.value=ss(21.6,22.6,t-NEW);return t>22.65+NEW;}
    if(k==='win'){E.fx.flash.value=1-ss(0,.9,t);const f=mix(33,30,ss(0,4,t))*(P?1.1:1),bd=this.world.scene!=='living',p=bd?(P?[-.07,.90,-.02]:[-.205,.86,.02]):P?[-1.02,.80,.70]:[-1.16,.76,.74],q=bd?[-1.05,P?.76:.78,P?-.22:-.26]:[-2.0,P?.66:.68,P?.50:.46],e=ss(1.2,3.2,t);this.shift(p,q);this.cam(p,q,f);
      // slide the picture so that the face ends up exactly in the circle's place: left and half way down, or upper middle on a tall phone
      let h=this.cat.headPos.clone().project(E.camera);this.cam(p,q,f,(h.x-(P?0:-.42))*e,(h.y-(P?.36:0))*e);h=this.cat.headPos.clone().project(E.camera);const a=E.W/E.H,r=mix(1.6,P?min(.215,.385*a):min(.33,.25*a),ss(1.4,3.2,t));E.fx.iris.value.set(h.x*.5+.5,h.y*.5+.5,t<1.4?9:r+.004*sin(t*2.2));if(t>1.2)once('m',()=>this.snd.meow('mrr',.12));return t>4.2;} }
  page(){const cv=this.cv,D=min(2,devicePixelRatio||1),W=innerWidth,H=innerHeight;if(cv.width!==(W*D|0)||cv.height!==(H*D|0)){cv.width=W*D|0;cv.height=H*D|0;}this.x.setTransform(D,0,0,D,0,0);this.x.clearRect(0,0,W,H);return[W,H];}
  // comic marks around the fed-up face: gloom lines, three dots, a drop of sweat, the sigh
  fedUp(t){const[W,H]=this.page();if(t<4.4||t>9.2)return;const x=this.x,E=this.E,h=this.cat.headPos.clone(),R=V(1,0,0).applyQuaternion(E.camera.quaternion),U=V(0,1,0).applyQuaternion(E.camera.quaternion),at=(a,b)=>{const p=h.clone().addScaledVector(R,a).addScaledVector(U,b).project(E.camera);return[(p.x*.5+.5)*W,(.5-p.y*.5)*H];},[ox,oy]=at(0,0),k=Math.hypot(at(.1,0)[0]-ox,at(.1,0)[1]-oy)/.1,out=1-ss(8.5,9.1,t),j=()=>0;
    x.lineCap=x.lineJoin='round';x.strokeStyle=x.fillStyle='#eaddc6';
    // gloom lines sliding down over the brow
    for(let i=0;i<6;i++){const g=ss(4.6+i*.09,5.2+i*.09,t);if(g<=0)continue;const a=.030+i*.0135,L=(.060-.006*abs(i-2.5)*1.5)*g,[px,py]=at(a,.118);x.globalAlpha=.85*out;x.lineWidth=k*.0042;x.beginPath();x.moveTo(px+j(i),py);x.lineTo(px+j(i+9),py+L*k);x.stroke();}
    // dots, one after the other
    for(let i=0;i<3;i++){const g=ss(6.35+i*.28,6.5+i*.28,t)*(1-ss(8.0,8.4,t));if(g<=0)continue;const[px,py]=at(-.300+i*.036,.10);x.globalAlpha=g;x.beginPath();x.arc(px+j(i+3),py-k*.012*sin(cl((t-6.35-i*.28)/.3)*PI),k*.0095*g,0,7);x.fill();}
    // sweat drop
    {const g=ss(5.4,5.7,t)*(1-ss(7.9,8.4,t)),d=.05*ss(5.7,7.9,t);if(g>0){const[px,py]=at(this.world.scene==='study'?-.085:-.150,.055-d+(this.world.scene==='study'?.045:0)),r=k*.016*g;x.globalAlpha=.95*g;x.fillStyle='#eaddc6';x.beginPath();x.moveTo(px,py-r*1.9);x.bezierCurveTo(px+r*.5,py-r*.9,px+r,py-r*.3,px+r,py+r*.25);x.arc(px,py+r*.25,r,0,PI);x.bezierCurveTo(px-r,py-r*.3,px-r*.5,py-r*.9,px,py-r*1.9);x.fill();}}
    // sigh: a little puff rolling out of the mouth
    {const g=cl((t-7.3)/1.6);if(g>0&&g<1){const e=1-(1-g)**2,[px,py]=at(-.05-.17*e,-.075-.02*e),r=k*(.012+.030*e);x.globalAlpha=(1-ss(.55,1,g))*.92;x.fillStyle='#eaddc6';x.beginPath();for(const[a,b,c]of[[0,0,1],[.95,.18,.72],[-.85,.25,.66],[.35,-.55,.70],[-.4,-.45,.6]]){x.moveTo(px+a*r+c*r,py+b*r);x.arc(px+a*r+j(a*9),py+b*r,c*r,0,7);}x.fill();}}
    x.globalAlpha=1;}
  // hearts drifting up beside its cheeks
  hearts(t){const[W,H]=this.page(),x=this.x,E=this.E,h=this.cat.headPos.clone(),R=V(1,0,0).applyQuaternion(E.camera.quaternion),U=V(0,1,0).applyQuaternion(E.camera.quaternion),at=(a,b)=>{const p=h.clone().addScaledVector(R,a).addScaledVector(U,b).project(E.camera);return[(p.x*.5+.5)*W,(.5-p.y*.5)*H];},[ox,oy]=at(0,0),[qx,qy]=at(.1,0),k=Math.hypot(qx-ox,qy-oy)/.1;x.fillStyle='#ff7a5c';
    for(const[a,b,r,o]of[[.165,.015,.025,0],[-.172,.045,.020,.95],[.200,.080,.017,1.75]]){const u=t-o;if(u<0)continue;const c=(u%2.7)/2.7,g=ss(0,.12,c)*(1-ss(.72,1,c)),[px,py]=at(a+.008*sin(c*7+o*3),b+.075*c),s=k*r*(.55+.45*ss(0,.16,c)+.10*sin(c*PI)),w=.16*sin(c*6+o);if(g<=.01)continue;x.globalAlpha=g;x.save();x.translate(px,py);x.rotate(w);x.scale(s,s);x.beginPath();x.moveTo(0,.95);x.bezierCurveTo(-1.55,-.10,-1.05,-1.05,-.48,-1.0);x.bezierCurveTo(-.18,-.97,0,-.72,0,-.52);x.bezierCurveTo(0,-.72,.18,-.97,.48,-1.0);x.bezierCurveTo(1.05,-1.05,1.55,-.10,0,.95);x.fill();x.restore();}
    x.globalAlpha=1;}
  /* the hand-drawn dream, one scene in one cloud: owner towers over the cat, shrinks, the cat grows, stares, and slowly grins */
  bubble(age){const cv=this.cv,x=this.x,I=this.im,t=age-NEW;if(age<0||!I.d_cloud)return;const[W,H]=this.page();
    const h=this.cat.headPos.clone().project(this.E.camera),hx=(h.x*.5+.5)*W,hy=(.5-h.y*.5)*H,P=W<H,bw=P?min(W*.98,H*.62):min(W*.54,H*.86),bh=bw*2/3;const cx=P?W*.5:min(W-bw*.50,hx+bw*.62+H*.10),cy=P?max(bh*.52,hy-H*.13-bh*.5):max(bh*.52,hy-bh*.38);
    const Z=7.0,zoom=1+2.6*ss(Z,Z+2.5,t)**1.6,pop=k=>{k=cl(k/.42);return k<=0?0:1-Math.pow(1-k,3)*cos(k*5.5);};
    const j=()=>0; // the drawing itself stays perfectly still
    const s=pop(age-.42)*zoom;if(s<=0)return;const wob=ss(Z-.4,Z+1.7,t),fy=.10*ss(Z,Z+2.2,t)*bh*zoom*.6;x.save();x.translate(mix(cx,W*.5,ss(Z+.1,Z+2.3,t)),mix(cy,H*.5,ss(Z+.1,Z+2.3,t))+fy);x.rotate(.05*wob*sin(t*5));x.scale(s*(1+.05*wob*sin(t*6.1)),s*(1+.06*wob*cos(t*5.3)));const G=1-ss(Z+1.1,Z+2.4,t),u=bw/1536;
    // every figure keeps its feet on the same spot of the shared picture while its size changes
    const X=v=>(v-768)*u,Y=v=>(v-512)*u,fig=(n,b,f,K,a,dx=0,dy=0)=>{if(a<=.003)return;x.globalAlpha=G*a;x.drawImage(I[n],X(f[0]+dx)+(b[0]-f[0])*K*u+j(n.length+b[0])*.5,Y(f[1]+dy)+(b[1]-f[1])*K*u,(b[2]-b[0])*K*u,(b[3]-b[1])*K*u);};
    const pic=age<CUTS[0]?'d_n1':age<CUTS[1]?'d_n2':age<CUTS[2]?'d_n3':null;if(pic&&I[pic]){x.globalAlpha=G;x.drawImage(I[pic],-bw/2,-bh/2,bw,bh);x.restore();x.globalAlpha=1;cv.style.filter='';return;}
    x.globalAlpha=G;x.drawImage(I.d_cloud,-bw/2+j(1)*.4,-bh/2+j(2)*.4,bw,bh);
    const o=ss(1.9,3.5,t),g=ss(2.6,4.4,t),A=.365,B=1.67,Ko=mix(1,A,o),Kc=mix(1,B,g),ow=t>3.62?1:0,cw=g>.38?1:0,sly=t>5.5,ha=0; // one drawing replaces the other from one frame to the next, never both at once
    const fo=[mix(554,498,o),929],fc=[mix(915,880,g),925],O1=[384,108,820,936],O2=[418,622,572,936],C1=[810,440,1240,940],C2=[520,118,1405,940];
    const onto=(n,b,f0,to,K,a,dy)=>fig(n,b,f0,K,a,to[0]-f0[0],to[1]-f0[1]+dy);
    onto('d_c1',C1,[915,925],fc,Kc,1-cw,0);onto(sly?'d_c3':'d_c2',C2,[880,925],fc,Kc/B,cw,0);
    onto('d_o1',O1,[554,924],fo,Ko,1-ow,0);onto('d_o2',O2,[498,925],fo,Ko/A,ow,0);
    const tk=ss(4.3,4.45,t);if(tk>0){x.globalAlpha=G*tk;const m=1;x.drawImage(I.d_tick,X(500)+j(7),Y(310-ha),90*u*m,330*u);}
    x.restore();x.globalAlpha=1;const b=8*ss(Z+.6,Z+2.3,t);cv.style.filter=b>.1?`blur(${b.toFixed(1)}px)`:'';}
}
