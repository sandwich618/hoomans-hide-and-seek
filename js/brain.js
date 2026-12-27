// 貓咪的腦袋：自己過日子、看見主角、觀察、靠近、追逐、分心、忘記。
import { Cat, S, F, FC, HD, SP, HP, PW, PP, TL, RT } from './catanim.js';
const { sin, cos, abs, sqrt, exp, min, max, PI, floor, hypot, atan2 } = Math, TAU=PI*2;
const cl=(x,a=0,b=1)=>min(b,max(a,x)), ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x);}, mix=(a,b,t)=>a+(b-a)*t, wrap=a=>atan2(sin(a),cos(a));
const ALERT=new Set(['notice','watch','chase','ready','pounce','reach','search','miss','perch','leap','caught','doubt']);
export class Brain extends Cat{
  constructor(){super();this.w=null;this.p=null;this.base=0;this.mode='calm';this.sub='sit';this.mt=0;this.det=0;this.ex=.12;this.seen=0;this.lost=9;this.lp=null;this.path=null;this.cool=0;this.ev=[];this.spd=0;this.bored=0;this.lu=null;this.R=Math.random;this.poi=[0,.3,0];this.creepV=0;this.stare=0;this.free=true;}
  get alert(){return ALERT.has(this.mode);}
  start(w,p){this.w=w;this.p=p;const r=this.root;this.sink=0;r.x=w.catStart.x;r.z=w.catStart.z;r.yaw=w.catStart.yaw;r.y=0;this.base=0;this.det=0;this.ex=.12;this.lost=9;this.lp=null;this.path=null;this.cool=5;this.lu=null;this.caught=false;this.turn=0;this.stare=0;this.set('calm');this.calm(this.R()<.5?'sleep':'sit');this.dur=7+this.R()*4;this.dull={};this.heard=0;this.lt=0;this.upCool=0;this.pn=0;this.dark=0;p.dark=0;p.hidT=0;this.snap();}
  snap(){this.solveQuiet=1;for(let i=0;i<40;i++)this.update(1/30);this.solveQuiet=0;this.ev.length=0;this.events.length=0;}
  set(m){this.mode=m;this.mt=0;this.path=null;}
  calm(sub){this.sub=sub;this.mt=0;this.path=null;const R=this.R;if(sub==='walk'){this.goal=this.w.roam(R);this.dur=16;}else if(sub==='ball'){this.dur=6+R()*4;this.hits=0;}else{super.go(sub);this.yawGoal=this.root.yaw+(R()-.5)*1.4;this.dur={sit:6+R()*7,sleep:11+R()*12,bug:9+R()*8,belly:7+R()*7}[sub];if(sub==='sit'){this.autoI=floor(R()*3);this.faceT=0;}}
    const a=R()*TAU;this.poi=[this.root.x+cos(a)*1.5,.1+R()*.8,this.root.z+sin(a)*1.5];}
  nextCalm(){const R=this.R,e=this.ex;const near=this.w.balls.find(b=>hypot(b.x-this.root.x,b.z-this.root.z)<1.6);const L=[['sit',1.2],['walk',this.sub==='walk'?.15:1.7+e*2.4],['sleep',e<.35&&this.sub!=='sleep'?1.0:0],['bug',.8],['belly',e<.6?.6:.1],['ball',near?1.0+e:0]].filter(q=>q[0]!==this.sub||q[0]==='walk');let s=L.reduce((a,q)=>a+q[1],0)*R();for(const[k,w]of L){s-=w;if(s<=0){this.calm(k);return;}}this.calm('sit');}
  /* ---- senses ---- */
  sight(){const p=this.p,r=this.root,h=this.headPos,P=p.vr,yaw=r.yaw+this.look.yaw+(this.cur[HD+4]||0),low=p.crawling;const d=hypot(P.x-h.x,P.z-h.z);if(d>3.7)return 0;const a=abs(wrap(atan2(P.x-h.x,P.z-h.z)-yaw)),f=a<1.08?1:a<1.45?.35:d<.30?.35:0;if(!f)return 0;let v=0;const o={x:h.x,y:h.y,z:h.z};for(const[dy,k]of low?[[.055,.6],[.02,.4]]:[[.135,.45],[.08,.35],[.02,.2]]){const t={x:P.x-o.x,y:P.y+dy-o.y,z:P.z-o.z};if(this.w.ray(o,t,-.004,true)>=.985)v+=k;}return v>.3?f*v:0;}
  // sounds and moving things that catch its attention
  lure(k,o){const m=this.mode;if(m==='pounce'||m==='ready'||m==='leap'||m==='caught'||this.base>0)return false;if(this.lu?.k===k&&k!=='ball'){Object.assign(this.lu,o);return true;}if(this.dull?.[k]>0)return false;if(k==='ball'&&this.lu)return false;const d=hypot(o.x-this.root.x,o.z-this.root.z);this.lu={k,t:0,d0:d,hit:0,...o};this.set('lure');this.ev.push('lure');return true;}
  hear(x,z,v){const d=hypot(x-this.root.x,z-this.root.z);if(d>v*1.5||this.alert||this.mode==='lure')return;if(this.sub==='sleep'){if(d<v*.95){this.calm('sit');this.face='sleepy';this.yawGoal=atan2(x-this.root.x,z-this.root.z);this.poi=[x,.1,z];}return;}this.poi=[x,.1,z];this.poiT=1.4;if(this.sub==='sit'||this.sub==='bug')this.yawGoal=mix(this.root.yaw,this.root.yaw+wrap(atan2(x-this.root.x,z-this.root.z)-this.root.yaw),.8);}
  // running is heard after a few seconds, wherever it happens; it comes over to have a look, it does not hunt yet
  loud(dt){const p=this.p,q=this.mode==='calm'&&this.sub==='sleep',run=p.sp>.20&&!p.crawling&&!p.climbing;this.heard=cl(this.heard+(run?dt/(q?5:3):p.air?0:-dt/2),0,1);if(this.heard>=1){this.heard=.5;this.noiseAt(p.vr.x,p.vr.z);}}
  // a landing: the higher the drop the louder; from a shelf it is heard at once, from a sofa only just not. returns loudness 0..1.6
  thud(d,soft,low){const p=this.p,q=this.mode==='calm'&&this.sub==='sleep',v=(.06+1.5*max(0,d-.16)/.78)*(soft?.55:1)*(low?.7:1);this.heard=min(1,this.heard+v/(q?1.4:1));if(this.heard>=.995){this.heard=.9;this.noiseAt(p.vr.x,p.vr.z);}return min(1.6,v);}
  noise(v){this.heard=min(.98,this.heard+v);}
  noiseAt(x,z){if(this.mode==='search'){this.lp=[x,z];this.sp0=[x,z];this.sT=0;this.lost=min(this.lost,1);return;}if(this.alert||this.mode==='lure')return;if(this.mode==='heed'){this.hp=[x,z];this.hy=this.p.vr.y;this.at=0;return;}this.hp=[x,z];this.hy=this.p.vr.y;this.at=0;this.set('heed');this.ev.push('heard');}
  /* ---- walking ---- */
  follow(dt,x,z,v,rate=4){const r=this.root;this.rp=(this.rp||0)-dt;if(!this.path||this.rp<0||hypot(x-this.px,z-this.pz)>.25){this.path=this.w.route(r.x,r.z,x,z,!this.alert);this.px=x;this.pz=z;this.rp=.45;}const P=this.path;if(!P||!P.length){this.spd=mix(this.spd,0,.2);return 0;}let[tx,tz]=P[0],d=hypot(tx-r.x,tz-r.z);while(P.length>1&&d<.16){P.shift();[tx,tz]=P[0];d=hypot(tx-r.x,tz-r.z);}
    const a=wrap(atan2(tx-r.x,tz-r.z)-r.yaw);this.turn=mix(this.turn,cl(a*4.5,-rate,rate),1-exp(-dt*9));r.yaw+=this.turn*dt;const last=P.length===1,sp=v*max(.18,cos(a))*(last?cl(d*7,.25,1):1);this.spd+=(sp-this.spd)*(1-exp(-dt*7));if(!(last&&d<.05)){r.x+=sin(r.yaw)*this.spd*dt;r.z+=cos(r.yaw)*this.spd*dt;}
    const q={x:r.x,z:r.z};this.w.push(q,.085,.02,.20,.05);r.x=q.x;r.z=q.z;return last?d:9;}
  face2(dt,x,z,k=5){const d=wrap(atan2(x-this.root.x,z-this.root.z)-this.root.yaw);this.turn=mix(this.turn,cl(d*k,-4,4),1-exp(-dt*10));this.root.yaw+=this.turn*dt;return abs(d);}
  walkP(dt,v){const T=this.T,sp=v/S,A=2.15,duty=.62;this.pose('stand');this.ph+=dt*sp/(A/duty);const p=this.ph,k=cl(sp/3);this.gait(p,A*k,.62*k,[.25,.75,0,.5],duty);const b=cos(p*2*TAU)*k;for(const i of[1,6,11,16,21])T[SP+i]+=.07*b;T[HD+1]+=.10*cos(p*2*TAU+.8)*k;T[HD+2]+=.10*sin(p*2*TAU+.5)*k;T[SP]+=.16*sin(p*TAU)*k;T[SP+15]-=.08*sin(p*TAU)*k;T[RT+2]+=.05*sin(p*TAU+.6)*k;this.bend(.28);T[TL+7]=.35;T[TL+9]=4.2;this.om2=26;this.eyeH=5;}
  creepP(dt,v){const T=this.T,sp=v/S,A=1.25,duty=.66;this.pose('crouch');this.ph+=dt*sp/(A/duty);const p=this.ph,k=cl(sp/.7);this.gait(p,A*k,.40*k,[.25,.75,0,.5],duty);T[SP]+=.12*sin(p*TAU)*k;T[SP+15]-=.10*sin(p*TAU)*k;T[SP+16]+=.14*cos(p*2*TAU)*k;T[HD+1]+=.03*sin(p*2*TAU)*k;this.bend(.22);T[TL+7]=.22;T[TL+9]=3;this.om2=20;this.eyeH=1.8;}
  runP(dt,v){const T=this.T,sp=v/S,A=2.9,duty=.42;this.pose('stand');for(const i of[1,6,11,16,21])T[SP+i]-=.25;T[HD+1]-=1.35;T[HD+2]+=.45;T[SP+21]-=.55;T[SP+22]+=.25;const k=cl(sp/5);this.ph+=dt*sp/(A/duty)*.95;const p=this.ph,s=sin(p*TAU),q=cos(p*TAU);this.gait(p,A*k,.70*k,[.52,.60,0,.08],duty);T[RT+1]=.13*s*k;for(const i of[6,11])T[SP+i]+=.24*q*k;T[SP+1]+=.10*s*k;T[SP+2]+=.22*q*k;T[HD+1]+=.16*q*k;T[HP+2]+=.2*q*k;T[HP+5]+=.2*q*k;this.root.y=max(0,.36*sin(p*TAU+2.2))*k;this.bend(.12);T[TL+2]=.35;T[TL+4]=.2;T[TL+7]=.35;T[TL+9]=9;this.om2=30;this.eyeH=3.6;}
  sitP(face){this.pose('sit');this.setFace(face);this.om2=9;this.eyeH=6;this.look.w=.9;}
  low(k){ // under a table: everything folds down
    if(k<.01)return;const T=this.T,K=Float32Array.from(T);this.pose('crouch');for(let i=SP;i<HP+6;i++)T[i]=mix(K[i],T[i],k);for(let i=HP+6;i<T.length;i++)T[i]=K[i];}
  pounceAt(tx,tz,big){const r=this.root,d=hypot(tx-r.x,tz-r.z),a=atan2(tx-r.x,tz-r.z),f=max(0,d-.15);let ex=r.x+sin(a)*f,ez=r.z+cos(a)*f;const n=this.w.near(this.w.nav,ex,ez,.5);if(n){const G=this.w.nav,nx=G.x0+n[0]*G.s,nz=G.z0+n[1]*G.s;if(hypot(nx-ex,nz-ez)>.07){ex=nx;ez=nz;}}else{ex=r.x;ez=r.z;}this.pc={sx:r.x,sz:r.z,ex,ez,yaw:a,b0:this.base,b1:0,big,T:.40+.10*cl(f)};this.set('pounce');this.ev.push('pounce');}
  update(dt){dt=cl(dt,1e-4,.05);const w=this.w,p=this.p,r=this.root;if(!w||this.manual){if(this.manual){this.time+=dt;this.t+=dt;this.manual(dt);}else super.update(dt);return;}
    const m0=this.mode;this.mt+=dt;this.cool=max(0,this.cool-dt);this.upCool=max(0,(this.upCool||0)-dt);const top=this.top=this.free&&!p.air&&!p.climbing?w.topAt(p.vr.x,p.vr.y,p.vr.z):null;this.topT=top?(this.topT||0)+dt:0;this.poiT=max(0,(this.poiT||0)-dt);const px=p.vr.x,pz=p.vr.z,dist=hypot(px-r.x,pz-r.z);
    const asleep=m0==='calm'&&this.sub==='sleep',fast=p.sp>.20,slow=!fast&&p.sp>.02;
    // light: she is hard to make out in a dark place, but only while she keeps still or creeps
    if((this.lt-=dt)<=0){this.lt=.15;const P=p.vr,h=this.headPos;p.lit=w.light(P.x,P.y+.10,P.z);this.lit=h?w.light(h.x,h.y+.05,h.z):1;}
    p.dark=mix(p.dark||0,1-ss(.13,.23,p.lit??1),1-exp(-dt*6));this.dark=mix(this.dark||0,1-ss(.22,.60,this.lit??1),1-exp(-dt*3));const hid=p.dark>.5&&p.sp<.16&&!p.air&&p.land>.25;p.hidT=hid?(p.hidT||0)+dt:0;p.hid=p.hidT>.3;
    let vis=asleep||this.solveQuiet||!this.free?0:this.sight();if(p.hid&&(this.alert?dist>1.15&&p.hidT>1.2&&m0!=='ready':dist>2.0))vis=0;this.vis=vis;if(!this.solveQuiet&&this.free)this.loud(dt);
    const face=abs(wrap(atan2(r.x-px,r.z-pz)-p.root.yaw))<1.15&&!p.crawling;
    if(vis>0){this.seen+=dt;this.lost=0;this.lp=[px,pz];}else{this.seen=0;this.lost+=dt;}
    if(this.alert){this.ex=cl(this.ex+dt*(vis>0?(fast?.085:slow?.030:.008):-.006));}else this.ex=cl(this.ex-dt*(this.ex>.55?.010:.018),0,1);
    if(!this.alert){const calm=m0==='lure'?.20:this.sub==='bug'||this.sub==='ball'?.55:this.sub==='belly'?.5:1;const rate=vis*(dist<.8?3.2:mix(2.7,.32,cl((dist-.8)/2.7)))*(fast?1.9:slow?1:.55)*(p.crawling?.6:1)*(p.hid&&dist>.45?.2:1)*calm*(1+this.ex*.9);this.det=cl(this.det+dt*(this.cool>0?0:vis>0?rate:-.30),0,1);if(vis>0&&this.det>.35&&m0==='calm'){this.poi=[px,p.vr.y+.1,pz];this.poiT=.5;}if(this.det>=1&&this.cool<=0){this.set('notice');this.ex=cl(this.ex+.10);this.ev.push('notice');this.lu=null;}}
    else this.det=1;
    if(m0==='caught')this.mode='caught';
    const M=this.mode; // may have changed
    if(M==='calm'){this.calmStep(dt);return;}
    this.time+=dt;this.t+=dt;r.y=0;this.look.w=0;this.om2=12;let sq=0,breath=1,brF=2.2;const T=this.T;this.state='brain';this.yawGoal=undefined;
    const lookAt=(x,y,z,k=.9)=>{this.camPos.set(x,y,z);this.look.w=k;};
    if(this.base>0&&M!=='pounce'&&M!=='perch'&&M!=='caught'&&M!=='leap'){this.set('perch');}
    const X=this.mode;
    if(X==='notice'){const k=ss(0,.12,this.mt);this.sitP('wow');T[HD+1]+=.35*k;T[SP+16]+=.15*k;T[FC+F.ef]=.25;this.om2=20;lookAt(px,p.vr.y+.1,pz,1);if(this.mt>.15)this.face2(dt,px,pz,3);T[TL+7]=.6;T[TL+9]=6;if(this.mt>.95){this.set('watch');this.stare=0;this.mis=0;}}
    else if(X==='watch'){let v=0;const close=dist<.46;if(vis>0){if(fast){this.runT=(this.runT||0)+dt;}else this.runT=max(0,(this.runT||0)-dt*2);if(slow)v=.10+.05*this.ex;else if(!fast&&!face)v=.13+.08*this.ex;this.stare=v===0&&!fast?this.stare+dt:max(0,this.stare-dt*.5);
        // nothing moves for a while and it was not that excited to begin with: it must have imagined things
        this.mis=v===0&&!fast&&!slow&&p.still>.4&&!p.air&&this.ex<.48?(this.mis||0)+dt:max(0,(this.mis||0)-dt*2);
        if(this.mis>4.2){this.mis=0;this.ex=0;this.set('doubt');this.ev.push('doubt');}
        else if(this.canLeap())this.set('leap');
        else if(this.runT>.22){this.runT=0;this.set('chase');this.ev.push('chase');}
        else if(v>0&&close&&this.canPounce(dist)){this.set('ready');}
        else if(this.ex>.72&&this.stare>1.6+3*(1-this.ex)+2*sin(this.time)**2&&dist<1.1&&this.canPounce(dist))this.set('ready');
        else if(this.ex>.72&&this.stare>3.2&&dist>=1.1){this.set('chase');this.ev.push('chase');}}
      else if(this.lost>.9){this.set('search');}
      if(v>0&&!close)v=this.follow(dt,px,pz,v,2)&&this.spd;else{this.spd=mix(this.spd,0,1-exp(-dt*9));this.path=null;}
      this.creepP(dt,this.spd);if(v===0){this.face2(dt,px,pz,2.4);const q=sin(this.mt*15)*(this.ex>.5?ss(.5,.9,this.ex):0)*.6;T[SP]+=.14*q;T[SP+5]+=.08*q;}this.setFace('focus');T[HD+3]-=.10;T[TL+7]=.10+.4*this.ex;T[TL+8]=.10;lookAt(px,p.vr.y+.1,pz,1);brF=1.5+this.ex*2;}
    else if(X==='chase'){if(vis>0||this.lost<.5)this.lp=[px,pz];const ln=this.top?.far&&this.lost<5?this.launch(this.top):null,[gx,gz]=ln||(this.lp||=[px,pz]),v=.43+.25*this.ex+(dist>1.5?.10:0),d=this.follow(dt,gx,gz,v*ss(0,.35,this.mt),6);this.runP(dt,this.spd);this.setFace('play');T[FC+F.gy]=-.3;T[FC+F.ef]=-.12;T[HD+3]+=.18;this.low(this.lk0=mix(this.lk0||0,w.isLow(r.x,r.z)?1:0,1-exp(-dt*12)));lookAt(px,p.vr.y+.1,pz,.5);
      if(this.canLeap())this.set('leap');
      else if(vis>0&&dist<.60+.12*this.ex&&this.canPounce(dist))this.set('ready');
      else if(this.lost>(ln?5:1.0)&&(d<.12||this.lost>3)){this.set('search');}
      else if(d<.12&&vis>0&&this.mt>.5&&!(ln&&this.ex>=.5)){this.set('reach');}
      else if(vis>0&&!fast&&this.ex<.5&&dist>.9&&p.still>.8&&face){this.set('watch');}}
    else if(X==='ready'){this.pose('crouch');this.setFace('focus');T[FC+F.gy]=-.3;const q=sin(this.mt*25);T[SP]+=.20*q;T[SP+5]+=.12*q;T[SP+1]+=.25;this.eyeH=1.8;const a=this.face2(dt,px,pz,7);lookAt(px,p.vr.y+.08,pz,.6);this.spd=0;const tell=.74-.20*this.ex;if(this.mt>tell&&a<.5){const lead=.18;this.pounceAt(px+sin(p.dirYaw??0)*p.sp*lead,pz+cos(p.dirYaw??0)*p.sp*lead,p.vr.y>.3);}else if(this.mt>1.6)this.set('chase');else if(vis<=0&&this.lost>.5)this.set('search');}
    else if(X==='pounce'){const c=this.pc,s=cl(this.mt/c.T);r.x=mix(c.sx,c.ex,s);r.z=mix(c.sz,c.ez,s);r.yaw+=wrap(c.yaw-r.yaw)*(1-exp(-dt*12));this.base=mix(c.b0,c.b1,ss(.15,.75,s));r.y=(c.b1!==c.b0?3.4:2.6)*4*s*(1-s)*.8;this.pose('stand','crouch',.35);this.setFace('play');const up=1-ss(.15,.55,s),dn=ss(.5,.95,s);T[RT+1]=-.45*up+.50*dn;for(const i of[0,1]){const o=PW+i*3;T[o]*=.6;T[o+1]+=1.3*(1-dn);T[o+2]+=1.0;T[PP+i]=-.7*(1-dn);}for(const i of[2,3]){T[PW+i*3+1]+=.6*(1-dn*.5);T[PW+i*3+2]-=.7*up;T[PP+i]=.9*up;}T[HD+3]+=.35*dn;T[TL+2]=.8;this.om2=30;this.eyeH=3;
      if(s>=1){r.y=0;const hx=r.x+sin(r.yaw)*.13,hz=r.z+cos(r.yaw)*.13,hd=hypot(px-hx,pz-hz);const cover=w.ceil(px,pz,p.vr.y+.02,.0)-p.vr.y<.30;if(!c.jump&&this.free&&!cover&&hd<(c.big&&!c.b1?.30:.135)&&!(p.air&&p.vy>.2&&hd>.07)){this.set('caught');this.ev.push('caught');}else{this.ev.push('land');this.miss=1;if(c.jump)this.set(c.after||'watch');else this.set(this.base>0?'perch':'miss');}}}
    else if(X==='miss'){this.pose('crouch');const s=this.mt;T[SP+1]+=.45*exp(-s*4);for(const i of[0,1]){T[PW+i*3]*=.5;T[PW+i*3+2]=2.0;}T[HD+3]+=.38*(1-ss(.35,.6,s));this.setFace(s<.4?'evil':'wow');T[FC+F.gy]=-.28;this.eyeH=1.8;if(s>.4){lookAt(px,p.vr.y+.1,pz,1);this.face2(dt,px,pz,3);}if(s>.95+.25*(1-this.ex)){this.set(vis>0?(fast?'chase':'watch'):'search');}}
    // about to jump up: folds down, looks up at her and wiggles for a second and a half, long enough to get away
    else if(X==='leap'){this.pose('crouch');this.setFace('focus');T[FC+F.gy]=.10;const k=ss(.25,.6,this.mt),q=sin(this.mt*23)*k;T[SP]+=.24*q;T[SP+5]+=.14*q;T[SP+1]+=.32*k;T[HD+1]+=.10;T[TL+7]=.6;T[TL+9]=5;this.eyeH=2;this.spd=0;if(vis>0)this.lp=[px,pz];const t=this.top,[lx,lz]=this.lp||=[px,pz];this.face2(dt,lx,lz,6);if(t)this.lt0=t;lookAt(lx,(t||this.lt0).y+.1,lz,1);
      if(!t&&!p.air&&!p.climbing){this.set(vis>0?(fast?'chase':'watch'):'search');}else if(this.mt>1.5){const g=t||this.lt0;this.pn=0;this.leapTo(g.x,g.z,g.y);}}
    // up there: a few more tries while she is on the same top, then it looks about and hops down again
    else if(X==='perch'){this.pose('crouch');this.eyeH=1.8;this.spd=0;const t=this.top,on=t&&abs(t.y-this.base)<.05&&vis>0&&hypot(t.ux-r.x,t.uz-r.z)<(t.far?1.0:.60);const s=this.mt;
      if(on&&this.pn<2){this.setFace('focus');lookAt(px,p.vr.y+.08,pz,1);this.face2(dt,px,pz,5);const q=sin(s*24)*ss(.3,.6,s);T[SP]+=.18*q;T[SP+5]+=.10*q;if(s>1.0){this.pn++;this.leapTo(t.ux,t.uz,t.y);}}
      else{this.setFace(s<.6?'wow':'focus');if(vis>0)lookAt(px,p.vr.y+.1,pz,1);else{this.look.w=.2;T[HD+4]+=.8*sin(s*2.4);}T[HD+1]+=.35;
        if(s>(vis>0?1.5:3.0)){const G=w.nav;let b=null,bs=9;for(let i=0;i<G.nx;i++)for(let k=0;k<G.nz;k++){const x=G.x0+i*G.s,z=G.z0+k*G.s,d=hypot(x-r.x,z-r.z);if(d<.28||d>1.3||!this.w.main||this.w.main.d[k*G.nx+i]<0)continue;const c=abs(d-.5)+(vis>0?.35*hypot(x-px,z-pz):0);if(c<bs){bs=c;b=[x,z];}}
          this.upCool=6;if(b){this.leapTo(b[0],b[1],0);this.pc.yaw=atan2(b[0]-r.x,b[1]-r.z);this.pc.jump=1;this.pc.after=vis>0?'watch':'search';}else{this.base=0;this.set('search');}}}}
    else if(X==='reach'){const c=this.mt%1.5,n=floor(this.mt/1.5),i=n%2,up=sin(cl(c/.55)*PI);this.pose('crouch');this.setFace(c<.8?'play':'focus');T[HD+1]-=.35;T[FC+F.gy]=-.25;T[HD+5]+=.22*sin(this.mt*.9);const o=PW+i*3;T[o]*=.5;T[o+1]+=.55*up;T[o+2]+=1.5*up;T[PP+i]=-.5*up;T[SP+2+20]+=.2*up;this.eyeH=1.5;this.face2(dt,px,pz,3);lookAt(px,p.vr.y+.06,pz,1);this.spd=0;const ax=r.x+sin(r.yaw)*.24,az=r.z+cos(r.yaw)*.24;
      if(c>.2&&c<.45&&up>.6&&hypot(px-ax,pz-az)<.10){const o={x:this.headPos.x,y:max(.05,min(this.headPos.y,.10)),z:this.headPos.z};if(this.free&&w.ray(o,{x:px-o.x,y:p.vr.y+.06-o.y,z:pz-o.z},-.01,true)>.97){this.set('caught');this.ev.push('caught');}}if(c<dt)this.ev.push('swipe');
      if(this.mode==='reach'){if(this.canLeap())this.set('leap');else if(this.canPounce(dist)&&dist<.62&&vis>0)this.set('ready');else if(this.lost>1.2)this.set('search');else if(dist>.65&&vis>0)this.set(fast?'chase':'watch');else if(this.mt>4.5+7*this.ex){this.giveUp();}}}
    else if(X==='search'){const T0=2.4+9.5*this.ex,[lx,lz]=this.lp||[r.x,r.z];if(vis>0){this.set(fast?'chase':'watch');if(fast)this.ev.push('chase');}else{const at=this.sp0;if(!at){this.sp0=[lx,lz];this.sN=0;}const d=this.follow(dt,...this.sp0,.17+.20*this.ex,3);if(d>.14&&this.path){this.ex>.6?this.walkP(dt,this.spd):this.creepP(dt,this.spd);this.setFace('focus');T[HD+4]+=.35*sin(this.mt*2.1);}else{this.spd=0;this.sT=(this.sT||0)+dt;this.pose('stand','crouch',.25);this.setFace(this.sT<.8?'wow':'focus');T[HD+4]+=.85*sin(this.sT*2.3);T[HD+1]-=.5;T[HD+3]+=.10;this.eyeH=4;if(this.sT>1.7){this.sT=0;this.sN++;let b=null;for(let t=0;t<30&&!b;t++){const a=this.R()*TAU,q=.35+this.R()*.6,x=lx+cos(a)*q,z=lz+sin(a)*q,n=w.near(w.nav,x,z,.2);if(n)b=[x,z];}this.sp0=b||[r.x,r.z];}}
        if(this.lost>T0){this.giveUp();}}}
    else if(X==='doubt'){const s=this.mt;this.ex=0;this.spd=0;this.sitP(s<.9?'derp':s<1.7?'sleepy':'bored');T[HD+5]+=.42*ss(.05,.4,s)*(1-ss(1.2,1.6,s));T[FC+F.top]=s>.95&&s<1.25?-.3:T[FC+F.top];T[HD+4]+=.7*ss(1.5,1.9,s);if(s<1.4)lookAt(px,p.vr.y+.1,pz,.8);if(fast&&vis>0&&s>.3){this.set('chase');this.ev.push('chase');}
      else if(s>2.1){this.set('calm');this.det=0;this.cool=6;this.lp=null;this.calm('walk');let b=-1;for(let i=0;i<14;i++){const g=w.roam(this.R),d=hypot(g[0]-px,g[1]-pz)-.35*hypot(g[0]-r.x,g[1]-r.z);if(d>b){b=d;this.goal=g;}}this.dur=20;}}
    else if(X==='heed'){const[hx,hz]=this.hp,s=this.mt;lookAt(hx,(this.hy||0)+.12,hz,1);
      if(s<1.0){this.spd=0;this.sitP('wow');T[FC+F.ef]=.30;T[HD+1]+=.22*ss(0,.15,s);T[HD+5]+=.20*ss(.3,.5,s);this.om2=16;if(s>.2)this.face2(dt,hx,hz,3);}
      else if(!this.at){const d=this.follow(dt,hx,hz,.30+.16*this.ex,3.2);this.walkP(dt,this.spd);this.setFace('focus');T[FC+F.ef]=.12;if((this.path&&d<.34)||!this.path||s>16)this.at=s;}
      else{const a=s-this.at;this.spd=0;this.pose('stand','crouch',.2);this.setFace(a<.8?'wow':a<2.6?'focus':'derp');T[HD+4]+=.8*sin(a*2.2);T[HD+1]-=.45;T[HD+3]+=.10;this.eyeH=4;this.look.w=.2;if(a>3.4){this.ex=cl(this.ex+.05);this.set('calm');this.cool=1;this.calm(this.R()<.5?'sit':'walk');}}}
    else if(X==='lure')this.lured(dt,lookAt);
    else if(X==='caught'){this.pose('crouch');for(const i of[0,1]){T[PW+i*3]*=.45;T[PW+i*3+2]=2.0;}T[HD+3]+=.42;T[HD+1]+=.10;this.setFace('evil');T[FC+F.gy]=-.28;this.caught=true;this.eyeH=1.8;}
    if(this.mode!=='search'){this.sp0=null;this.sT=0;}
    this.om=mix(this.om,this.om2,1-exp(-dt*5));this.solve(dt,sq,breath,brF);}
  giveUp(){this.set('calm');this.det=0;this.cool=3.5*(1-this.ex*.6);this.lp=null;this.ev.push('forget');this.calm(this.ex>.5?'walk':this.R()<.5?'walk':'sit');}
  // from the floor it only reaches her on the floor, on low things and on the loose steps
  canPounce(d){const p=this.p,w=this.w,P=p.vr;if(d>.80||P.y>(p.on?.g==='step'?.45:.29))return false;if(w.ceil(P.x,P.z,P.y+.02,.02)-P.y<.30)return false;const h=this.headPos,o={x:h.x,y:min(h.y,P.y+.22),z:h.z};if(w.ray(o,{x:P.x-o.x,y:P.y+.09-o.y,z:P.z-o.z},.01,true)<.95)return false;return true;}
  calmStep(dt){const r=this.root,w=this.w,T=this.T;this.base=0;if(this.mt>this.dur&&!this.solveQuiet){this.nextCalm();}
    if(this.sub==='walk'){this.time+=dt;this.t+=dt;r.y=0;this.state='brain';const d=this.follow(dt,...this.goal,.27+.16*this.ex,2.4);this.look.w=this.poiT>0?.8:0;this.camPos.set(...this.poi);this.walkP(dt,this.spd);this.setFace(this.ex>.5?'focus':'bored');if(d<.10||!this.path)this.nextCalm();this.om=mix(this.om,26,1-exp(-dt*3));this.solve(dt,0,1,1.7);return;}
    if(this.sub==='ball'){const b=w.balls.reduce((a,q)=>!a||hypot(q.x-r.x,q.z-r.z)<hypot(a.x-r.x,a.z-r.z)?q:a,null);this.time+=dt;this.t+=dt;r.y=0;this.state='brain';this.playBall(dt,b);this.camPos.set(b.x,b.y,b.z);this.look.w=.7;this.om=mix(this.om,this.om2||20,1-exp(-dt*4));this.solve(dt,0,1,2);return;}
    this.camPos.set(...this.poi);this.eyeH=this.sub==='sit'?6:3;const vy=this.yawGoal;super.update(dt);this.yawGoal=vy;if(this.sub==='sit'&&this.poiT<=0&&this.R()<dt*.25){const a=this.R()*TAU;this.poi=[r.x+cos(a)*1.4,.05+this.R()*.9,r.z+sin(a)*1.4];if(this.R()<.4)this.yawGoal=r.yaw+wrap(atan2(this.poi[0]-r.x,this.poi[2]-r.z)-r.yaw)*.6;}}
  playBall(dt,b){const T=this.T,r=this.root,d=hypot(b.x-r.x,b.z-r.z);this.bt=max(0,(this.bt||0)-dt);if(d>b.r+.24){this.follow(dt,b.x,b.z,d>.9?.60:.32,5);if(this.spd>.42)this.runP(dt,this.spd);else this.walkP(dt,this.spd);this.setFace('play');}
    else{this.spd=0;this.pose('crouch');this.setFace('play');T[FC+F.gy]=-.3;this.om2=26;this.face2(dt,b.x,b.z,6);this.eyeH=2;if(this.bt<=0){this.bt=.75;this.bs=0;this.bi=this.R()<.5?0:1;}const s=.75-this.bt,k=sin(cl(s/.4)*PI),o=PW+this.bi*3;T[o+1]+=1.1*k;T[o+2]+=1.0*k;T[PP+this.bi]=-.6*k;const q=sin(this.time*18);T[SP]+=.10*q*(1-k);if(s>.18&&!this.bs){this.bs=1;const a=r.yaw+(this.bi?-.5:.5)*(.3+this.R()),v=(.45+.55*this.R())/sqrt(b.m*1.6);b.vx+=sin(a)*v;b.vz+=cos(a)*v;this.ev.push('bat');return true;}}return false;}
  lured(dt,lookAt){const l=this.lu,r=this.root,T=this.T,w=this.w;l.t+=dt;const end=()=>{this.lu=null;this.set('calm');this.det=0;this.cool=1.2;this.calm('sit');this.face='derp';this.faceHold=2.5;};
    if(l.k==='ball'){lookAt(l.b.x,l.b.y,l.b.z,.8);if(this.playBall(dt,l.b))l.hit++;if(l.hit>4+3*(1-this.ex)||l.t>15)end();return;}
    if(l.k==='laser'){const d=hypot(l.x-r.x,l.z-r.z);if(!l.on){l.off=(l.off||0)+dt;}else l.off=0;this.dull??={};lookAt(l.x,.02,l.z,.7);if(l.off>0){this.spd=0;this.sitP(l.off<1.2?'wow':'derp');T[HD+3]+=.35;T[HD+4]+=.5*sin(l.off*4);if(l.off>2.6)end();return;}
      if(d>.27){this.follow(dt,l.x,l.z,cl(.35+d*.45,.3,.85),6);this.spd>.36?this.runP(dt,this.spd):this.creepP(dt,this.spd);this.setFace('play');T[FC+F.gy]=-.3;this.low(this.lk0=mix(this.lk0||0,w.isLow(r.x,r.z)?1:0,1-exp(-dt*12)));}
      else{this.spd=0;this.pose('crouch');this.setFace('play');T[FC+F.gy]=-.35;this.om2=28;this.face2(dt,l.x,l.z,7);this.eyeH=2;const c=(this.time*2.3)%2,i=floor(c),k=sin((c-i)*PI),o=PW+i*3;T[o+1]+=.9*k;T[o+2]+=.7*k;T[PP+i]=-.6*k;T[HD+3]+=.2;}
      if(l.t>15+6*(1-this.ex)){this.dull.laser=1;setTimeout(()=>this.dull.laser=0,14000);end();}return;}
    if(l.k==='tv'){const t=w.tv,d=l.at?0:this.follow(dt,t.sx,t.sz,.42+.12*this.ex,4);lookAt(t.x,t.y,t.z,1);if(!l.at&&d>.10&&this.path){this.walkP(dt,this.spd);this.setFace('play');if(l.t>14)end();}else{if(!l.at){l.at=1;l.t=0;}this.spd=0;
      if(w.scene==='bed'){ // fish on the wall: crouch, wiggle, spring up and pat at them with both front paws, slide down again
        if(!l.bx){l.bx=r.x;l.bz=r.z;}const n=2.9,u=l.t%n,s=cl((u-.95)/.62),j=u>.95&&u<1.57,f=ss(.95,1.35,u)*(1-ss(2.2,2.8,u));this.face2(dt,t.x,t.z,4);r.x=l.bx-t.nx*.29*f;r.z=l.bz-t.nz*.29*f;
        if(u<.95){this.pose('sit','crouch',ss(.05,.45,u));this.setFace('focus');const q=sin(l.t*25)*ss(.35,.6,u);T[SP]+=.20*q;T[SP+5]+=.12*q;T[HD+3]-=.45;}
        else{const up=ss(.95,1.2,u)*(1-ss(1.75,2.25,u)),k=sin(u*17);this.sitP('play');r.y=j?3.4*4*s*(1-s):0;T[SP+21]+=.35*up;T[HD+3]-=.30;for(const i of[0,1]){const o=PW+i*3,g=i?-k:k;T[o]*=1+.3*up;T[o+1]+=(4.7+.6*g)*up;T[o+2]+=1.15*up;T[PP+i]=-1.3*up;}}
        T[TL+7]=.6;T[TL+9]=5;this.eyeH=2;if(l.t>11.4+2.9*Math.round(2*(1-this.ex))){r.y=0;end();}return;}
      this.face2(dt,t.x,t.z,3);this.sitP('play');T[TL+7]=.5;T[TL+9]=3;const c=l.t%5;T[HD+5]+=.16*sin(l.t*1.3);if(c>3.4&&c<4.4){const k=sin((c-3.4)*PI);T[PW+1]+=2.2*k;T[PW+2]+=.9*k;T[PP]=-.8*k;}if(l.t>11+5*(1-this.ex))end();}return;}
    if(l.k==='robot'){const o=l.o,d=hypot(o.x-r.x,o.z-r.z);lookAt(o.x,o.y+.08,o.z,.9);l.off=o.run>0?0:(l.off||0)+dt;
      if(d>.30&&!l.off){this.follow(dt,o.x,o.z,cl(.24+d*.40,.26,.80),6);this.spd>.40?this.runP(dt,this.spd):this.creepP(dt,this.spd);this.setFace('play');T[FC+F.gy]=-.25;}
      else{this.spd=0;this.pose('crouch');this.setFace(l.off>1.1?'derp':'play');T[FC+F.gy]=-.3;this.om2=24;this.eyeH=2;this.face2(dt,o.x,o.z,5);const c=(this.time*1.25)%2,i=floor(c),k=sin(cl((c-i)/.6)*PI)*(l.off>1.1?.3:1),q=PW+i*3;T[q+1]+=1.0*k;T[q+2]+=.55*k;T[PP+i]=-.6*k;T[HD+5]+=.22*sin(this.time*1.7);}
      if(l.off>2.4||l.t>26){this.dull.robot=1;const D=this.dull;setTimeout(()=>D.robot=0,3500);end();}return;}
    if(l.k==='phone'||l.k==='light'){if(l.k==='light'&&l.at&&l.t>4.2){this.dull.light=1;const D=this.dull;setTimeout(()=>D.light=0,12000);end();return;}const d=l.at?0:this.follow(dt,l.x,l.z,.46+.14*this.ex,4),far=hypot(l.x-r.x,l.z-r.z)-(l.k==='light'?.35:0);lookAt(l.x,l.y,l.z,1);if(!l.at&&(d>.12&&far>.36)&&this.path){this.walkP(dt,this.spd);this.setFace('focus');if(l.t>14)end();}else{if(!l.at){l.at=1;l.t=0;}this.spd=0;this.face2(dt,l.x,l.z,4);this.pose('sit');this.setFace(l.t%3<1.4?'wow':'derp');T[HD+3]+=l.y<.3?.5:.1;T[HD+1]-=l.y<.3?.7:0;T[HD+5]+=.35*sin(floor(l.t*1.2)*2.1);const c=l.t%2.6;if(c>1.6){const k=sin((c-1.6)*PI)*(l.k==='light'?0:1);T[PW+1]+=.9*k;T[PW+2]+=.9*k;}if(l.t>9+3*(1-this.ex))end();}return;}
    end();}
  // one word for how it feels, translated by the page
  // excited enough and she is in plain sight on something it can jump onto
  canLeap(){const t=this.top,r=this.root;if(!t||(this.vis<=0&&!(t.far&&this.lost<5))||this.ex<.5||this.upCool>0||this.topT<.5||this.base>0)return false;const d=hypot(t.x-r.x,t.z-r.z);return d>.22&&d<(t.far||1.0)&&!(t.far&&this.w.isLow(r.x,r.z));}
  // open floor beside a wide top: where the cat has to stand to jump up (never from underneath)
  launch(t){const G=this.w.nav,M=this.w.main,r=this.root;if(!M)return null;if(this.ln&&this.ln.g===t.g&&hypot(this.ln.tx-t.x,this.ln.tz-t.z)<.15&&this.time-this.ln.at<3)return this.ln.p;let b=null,bs=9;for(let i=0;i<G.nx;i++)for(let k=0;k<G.nz;k++){if(M.d[k*G.nx+i]<0)continue;const x=G.x0+i*G.s,z=G.z0+k*G.s,d=hypot(x-t.x,z-t.z);if(d<.3||d>t.far-.15)continue;const c=d+.35*hypot(x-r.x,z-r.z);if(c<bs&&!this.w.isLow(x,z)){bs=c;b=[x,z];}}this.ln={g:t.g,tx:t.x,tz:t.z,at:this.time,p:b};return b;}
  leapTo(x,z,y){const r=this.root,P=this.p.vr,f=hypot(x-r.x,z-r.z),q=hypot(P.x-x,P.z-z);this.pc={sx:r.x,sz:r.z,ex:x,ez:z,yaw:q>.05?atan2(P.x-x,P.z-z):atan2(x-r.x,z-r.z),b0:this.base,b1:y,big:1,T:.38+.12*cl(f)+.22*abs(y-this.base)};this.set('pounce');this.ev.push('pounce');}
  mood(){const m=this.mode;return m==='calm'?this.sub:['chase','ready','pounce','miss','reach','perch','leap','caught'].includes(m)?'chase':m==='doubt'?'sit':m;}
}
