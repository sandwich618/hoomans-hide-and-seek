// 玩家控制的主人：在展示頁的動作上加上搖桿移動、碰撞、跳躍、攀爬與互動動作。
import * as THREE from 'three';
import { Girl, GS, IX, WALK, RUN, CLIMB, SOLE, HZ, spline } from './girl.js';
import { STEP } from './world.js';
const { sin, cos, abs, sqrt, exp, min, max, PI, floor, hypot, atan2, pow } = Math, TAU=PI*2;
const cl=(x,a=0,b=1)=>min(b,max(a,x)), ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x);}, mix=(a,b,t)=>a+(b-a)*t, wrap=a=>atan2(sin(a),cos(a));
// both arms round something: hands x (outwards), y, z from the shoulder, left then right
const HUG={nip:[[.72,-1.25,1.62],[.72,-1.25,1.62]],laser:[[-.62,-1.30,1.55],[-.05,-1.48,.62]],bubble:[[-.50,-1.42,1.75],[.02,-1.62,.80]]};
const RUNV=.37, PUSHV=.085, WALKV=.135, CRAWLV=.088, G=2.35, JUMP=.68, CPACE=2.25, R=.034;
export class Player extends Girl{
  constructor(){super();this.world=null;this.y=0;this.vy=0;this.air=false;this.mx=0;this.mz=0;this.slow=false;this.low=false;this.crawling=false;this.clk=0;this.sp=0;this.ev=[];this.act=null;this.fear=0;this.land=9;this.airT=0;this.yo=0;this.cov=1;this.watch=null;this.still=0;this.ck=0;this.scr=0;this.sf=null;this.noise=0;}
  place(x,z,yaw){const r=this.root;r.x=x;r.z=z;r.yaw=yaw;r.y=0;this.y=this.world.ground(x,z,0);this.vy=0;this.air=false;this.act=null;this.clq=null;this.crawling=this.low=false;this.sp=0;this.yo=0;this.turn=0;this.state='stand';this.gy=this.y;this.vr.set(x,this.y,z);this.pose('stand');this.neutral();this.c.set(this.T);this.v.fill(0);this.prev=null;this.pT=null;this.gl=0;this.st='stand';this.hair.set(0,0,0);this.hv.set(0,0,0);this.sway.set(0,0,0);this.land=9;this.fear=0;this.goal=undefined;this.drape.set(0,0,0,0);this.kn=0;this.climbing=0;}
  get h(){return this.crawling?.078:.150;}
  jump(){if(this.act||this.clq)return false;if(this.crawling){if(this.world.ceil(this.root.x,this.root.z,this.y)<this.y+.19)return false;this.low=false;return false;}if(this.air){this.jb=.14;return false;}this.vy=this.carry?.42:JUMP;this.air=true;this.airT=0;this.ev.push('jump');return true;}
  // short acting: press, push, lift
  play(k,d){this.act={k,d,t:0};}
  neutral(){const T=this.T;T[IX.sm]=mix(-.10,-.55,this.fear);T[IX.mo]=this.fear*.22;T[IX.mw]=.05;T[IX.br]=mix(.08,.95,this.fear);}
  crawlPose(dt,v,tm){const T=this.T,A=1.62,HA=A,d=.60,p=this.ph,C=(f,n=1)=>cos((p-f)*n*TAU);this.pose('crawl');const amp=cl(v/2.2);
    const mv=f=>{const q=((f%1)+1)%1;if(q<d)return[A*(.5-q/d),0];const s=(q-d)/(1-d),m=-A*(1-d)/d,s2=s*s,s3=s2*s;return[A*(-.5+3*s2-2*s3)+m*(2*s3-3*s2+s),pow(sin(s*PI),2)];};
    for(const i of[0,1]){const m=i?-1:1,o=i?IX.fr:IX.fl,h=i?IX.hr_:IX.hl;let[z,l]=mv(p+i*.5);z*=amp;l*=amp;const hq=((p+i*.5+.56)%1+1)%1,zs=q=>HA*(.5-q/d),pe=ss(.46,.62,hq);let[hz,hy,hf,hu]=hq<d?[zs(hq),.15+.13*pe,1-.30*pe,0]:spline([[.56,zs(.56),.23,.80,0],[.60,zs(.60),.272,.72,0],[.71,-.46*1.2,.66,.36,0],[.82,.22*1.2,.66,.55,.10],[.92,.72*1.2,.38,.92,.38],[1,zs(0),.15,1,.05],[1.04,zs(.04),.15,1,0]],hq);hz*=amp;hy=mix(.15,hy,amp);hf=mix(1,hf,amp);hu*=amp;
      this.KT[i].set(m*.44,.53+.15*l,-.93+z);T[o]=m*.44;T[o+1]=.17+.10*l;T[o+2]=-.93+z-2.31;T[o+3]=2.88-.10*l;T[h]=m*(.60+.10*max(0,hy-.15));T[h+1]=hy;T[h+2]=HZ+hz;T[h+3]=1;T[h+4]=hf;this.lift[i]=hu;}
    T[IX.py]=2.56+.030*C(.05,2)*amp;T[IX.px]=.12*C(.30)*amp;T[IX.rl]=.035*C(.30)*amp;T[IX.tw0]=-.10*C(0)*amp;T[IX.tw1]=.13*C(-.06)*amp;T[IX.a0]+=.025*C(.2,2)*amp;T[IX.hy]=.10*sin(tm*.8)-.06*C(-.06)*amp+cl(this.turn*.1,-.4,.4);T[IX.hr]=-.05*C(.33)*amp;T[IX.hp]+=.035*C(.12,2)*amp;}
  update(dt){dt=cl(dt,1e-4,.05);this.time+=dt;this.t+=dt;const T=this.T,r=this.root,tm=this.time,w=this.world;this.noise=max(0,this.noise-dt*2.5);this.land+=dt;this.climbing=0;r.y=0;let st='stand',om=11;
    if(this.clq){st=this.climbStep(dt);om=24;}
    else{ const f=this.act; if(f){f.t+=dt;if(f.t>=f.d)this.act=null;}
      const mag=this.act?0:cl(hypot(this.mx,this.mz)),roof=w.ceil(r.x,r.z,this.y,.022)-this.y; // height of whatever is overhead
      const want=this.low||roof<.165||(this.y<.06&&mag>.06&&w.tent(r.x,r.z,atan2(this.mx,this.mz)));if(want!==this.crawling&&!this.air){if(want||roof>=.165){this.crawling=want;this.gl=0;}}
      let vmax=this.crawling?CRAWLV:this.slow||mag<.45?WALKV:RUNV;if(this.psT>0)vmax=min(vmax,this.crawling?.055:PUSHV); const tgt=mag>.06?vmax*(this.crawling||vmax<RUNV?min(1,.35+mag*.9):cl((mag-.2)/.6,.55,1)):0; this.sp+=(tgt-this.sp)*(1-exp(-dt*(this.air?2.2:tgt>this.sp?7:11)));if(this.sp<.004)this.sp=0;this.psT=max(0,(this.psT||0)-dt);
      if(mag>.06){const a=atan2(this.mx,this.mz),d=wrap(a-r.yaw);this.turn=mix(this.turn,cl(d*11,-10,10),1-exp(-dt*18));r.yaw+=this.turn*dt;this.dirYaw=a;this.still=0;}
      else{this.still+=dt;if(this.watch!=null&&this.still>.25&&!this.act&&!this.crawling){const d=wrap(this.watch-r.yaw);this.turn=mix(this.turn,cl(d*6,-5,5),1-exp(-dt*10));r.yaw+=this.turn*dt;}else this.turn*=exp(-dt*12);}
      const ty=this.dirYaw??r.yaw,al=mag>.06?max(0,cos(wrap(ty-r.yaw))):1,mvx=sin(this.air?ty:r.yaw)*this.sp*al,mvz=cos(this.air?ty:r.yaw)*this.sp*al,ox=r.x,oz=r.z; r.x+=mvx*dt;r.z+=mvz*dt;
      if(this.shove){r.x+=this.shove[0]*dt;r.z+=this.shove[1]*dt;this.shove=null;}
      const body=this.crawling?.040:R,up=this.air?.045:STEP; const p={x:r.x,z:r.z},hit=w.push(p,body,this.y+.004,this.y+this.h,up); r.x=p.x;r.z=p.z;
      // small boxes slide along when she leans on them; one that is stuck, or a jump, lets her climb it instead
      let lean=0;const mv=hit?.q?.mov;if(mv&&!this.air&&mag>.25&&!this.act){const a=-(sin(ty)*hit.nx+cos(ty)*hit.nz);if(a>.6){const tx=hit.nz,tz=-hit.nx,s=((r.x-ox)*tx+(r.z-oz)*tz)*.7;r.x-=tx*s;r.z-=tz*s;if(w.shove(mv,-hit.nx,-hit.nz,min(this.sp,this.crawling?.055:PUSHV)*.97*a*dt,r.x-hit.nx*body,r.z-hit.nz*body,this.catRef)){lean=1;w.nudge={o:mv,t:.25};this.psT=.16;if((this.scT=(this.scT||0)-dt)<=0){this.scT=.30;this.ev.push('scrape');}}}}
      // balls give way when walked into
      for(const b of w.balls){if(this.y>b.r*1.7)continue;const dx=b.x-r.x,dz=b.z-r.z,d=hypot(dx,dz)||1e-5,m=b.r*.92+R;if(d<m){if(this.sp>.02)w.nudge={o:b,t:.5};const k=(m-d);r.x-=dx/d*k*.75;r.z-=dz/d*k*.75;b.vx+=dx/d*(.05+this.sp*.35)*min(1,dt*9)/b.m;b.vz+=dz/d*(.05+this.sp*.35)*min(1,dt*9)/b.m;}}
      // she stops at a high edge; keep pushing for a moment to go over it
      if(!this.air&&this.y>.17){const far=(x,z)=>this.y-w.ground(x,z,this.y,.012,up)>.17;if(far(r.x,r.z)){this.edge=(this.edge||0)+dt;if(this.edge<.55&&!far(ox,oz)){if(!far(r.x,oz))r.z=oz;else if(!far(ox,r.z))r.x=ox;else{r.x=ox;r.z=oz;}}}else this.edge=max(0,(this.edge||0)-dt*3);}
      // step up, climb or fall
      const g=w.ground(r.x,r.z,this.y,.012,up); this.on=w.on;
      if(!this.air){ if(g<this.y-.05){this.air=true;this.vy=0;this.airT=.2;}else{this.yo+=this.y-g;this.y=g;}
        if(hit?.q&&mag>.3&&!this.act){const push=-(sin(ty)*hit.nx+cos(ty)*hit.nz);this.pushT=push>.62&&!lean?(this.pushT||0)+dt:0;if(this.pushT>(mv?.45:this.crawling?.30:.10)&&!hit.q.notopHard)this.tryUp(hit,ty);}else this.pushT=0;
        if(this.jb>0){this.jb-=dt;if(this.jb>0&&!this.crawling){this.jb=0;this.jump();}} }
      if(!this.air)this.pk=this.y;
      if(this.air){this.airT+=dt;this.pk=max(this.pk??this.y,this.y);this.vy-=G*dt;let ny=this.y+this.vy*dt;const c=w.ceil(r.x,r.z,this.y+.05,.02);if(ny+.155>c&&this.vy>0){this.vy=0;ny=min(ny,max(this.y,c-.155));}
        if(hit?.q&&mag>.3&&this.airT>.12&&-(sin(ty)*hit.nx+cos(ty)*hit.nz)>.5)this.tryUp(hit,ty,1);
        if(!this.clq){if(ny<=g&&this.vy<=0){const vv=-this.vy;this.y=g;this.air=false;this.land=0;this.lk=cl(vv/1.5,.18,1);this.drop=max(0,this.pk-g);this.soft=!!(w.on&&(w.on.seat||w.on.soft));this.pk=g;this.vy=0;this.ev.push('land');this.noise=max(this.noise,vv>.9?1:.6);}else this.y=ny;} }
      if(!this.clq){ const v=hypot(r.x-ox,r.z-oz)/dt/GS,q=min(v,this.sp/GS*1.05),old=floor(this.ph*2);
        if(this.air){st='air';om=24;this.airPose();}
        else if(this.crawling){st='crawl';om=11;this.ph+=dt*q/(1.62/.6);this.crawlPose(dt,q,tm);if(q>.5&&floor(this.ph*2)!==old)this.ev.push('crawl');}
        else if(q>.6){ const run=this.ph0=mix(this.ph0||0,this.sp>WALKV*1.35?1:0,1-exp(-dt*10)); if(run>.5){this.ph+=dt*q/(RUN.A/RUN.d)*.80;this.runPose(false);st='run';om=34;this.noise=max(this.noise,.8);}else{this.ph+=dt*q/(WALK.A/WALK.d);this.walkPose(tm);const k=ss(0,1,q/4);if(k<1){const K=Float32Array.from(T);this.pose('stand');for(let i=0;i<IX.br;i++)T[i]=mix(T[i],K[i],k);}st='walk';om=24;} if(floor(this.ph*2)!==old)this.ev.push(run>.5?'run':'step'); }
        else{this.pose('stand');const a=sin(tm*.8);T[IX.px]+=.10*a;T[IX.rl]=-.02*a;T[IX.hy]=(this.watch!=null?.06:.22)*sin(tm*.47);T[IX.hl+2]+=.08*sin(tm*1.1);T[IX.hr_+2]-=.08*sin(tm*1.1);const k=min(1,abs(this.turn)/1.5),s=sin(tm*15);T[IX.fl+1]+=.34*k*max(0,s);T[IX.fr+1]+=.34*k*max(0,-s);
          if(this.fear>.3){const e=this.fear;T[IX.py]-=.22*e;for(const[o,m]of[[IX.hl,1],[IX.hr_,-1]]){T[o]=mix(T[o],m*.52,e);T[o+1]=mix(T[o+1],-1.05,e);T[o+2]=mix(T[o+2],.95,e);}T[IX.px]+=.02*sin(tm*38)*e;} }
        if(this.land<.7&&!this.crawling&&!this.air){const z=exp(-this.land*6.5)*cos(this.land*8.5)*(this.lk||.5)*(st==='stand'?1:.45);if(z>0){const K=Float32Array.from(T);this.pose('stand','crouch',cl(z*.95));for(const o of[IX.hl,IX.hr_]){T[o+3]=T[o+4]=0;T[o+1]=-2.0+1.2*z;T[o+2]=.3+.6*z;}const k=st==='stand'?1:.5;for(let i=0;i<IX.br;i++)T[i]=mix(K[i],T[i],k);om=22;}}
        if(this.act)this.acting(this.act);
        this.neutral(); } }
    if(this.carry&&!this.clq&&!this.crawling&&!this.act){const H=HUG[this.carry.k];for(const i of[0,1]){const o=i?IX.hr_:IX.hl,h=H[i];T[o]=(i?-1:1)*h[0];T[o+1]=h[1];T[o+2]=h[2];T[o+3]=T[o+4]=0;}if(this.carry.k==='nip')T[IX.a0]-=.09;}
    this.pu=mix(this.pu||0,this.psT>0&&!this.crawling&&!this.clq&&!this.act?1:0,1-exp(-dt*12));if(this.pu>.02&&!this.crawling&&!this.clq){const k=this.pu;T[IX.a0]+=.24*k;T[IX.hp]-=.14*k;T[IX.py]-=.12*k;if(!this.carry)for(const[o,m]of[[IX.hl,1],[IX.hr_,-1]]){T[o]=mix(T[o],m*.46,k);T[o+1]=mix(T[o+1],-.62,k);T[o+2]=mix(T[o+2],1.75,k);T[o+3]*=1-k;T[o+4]*=1-k;}}
    this.fly=mix(this.fly,this.air?cl(-this.vy/GS*.010,0,.5):0,1-exp(-dt*9));
    this.sf=!this.clq&&!this.air&&this.on?.seat?((x,z)=>w.seatAt(x,z)):null;this.fg=this.sf&&!this.crawling?min(1,(this.fg||0)+dt*8):0;
    this.yo*=exp(-dt*16);if(!this.climbing){this.gy=this.y+this.yo;this.vr.set(r.x,this.gy,r.z);}
    const ov=w.ceil(r.x,r.z,this.y+.03,.0)-this.y;this.cov+=((ov<.7?mix(.30,1,ss(.12,.7,ov)):1)-this.cov)*(1-exp(-dt*6));
    this.state=st;this.st=st==='air'?'air':st;this.om=mix(this.om,om,1-exp(-dt*7));this.gf=()=>this.y;this.solve(dt);}
  // is there a ledge she can get on?
  tryUp(hit,ty,air=0){const w=this.world,r=this.root,q=hit.q;if(q.notop&&!q.seat)return;const ax=-hit.nx,az=-hit.nz,D=(q.D||5.6)*GS,tx=r.x+ax*D,tz=r.z+az*D;const top=q.seat?w.seatAt(tx,tz):q.y1,h=top-this.y;if(h<=(air?.045:STEP)||h>(air?.15:.178))return;
    const gt=w.ground(tx,tz,top,.0,.012);if(abs(gt-top)>.02)return;if(w.ceil(tx,tz,top,.02)-top<.172)return;const p={x:tx,z:tz};w.push(p,.026,top+.01,top+.13,.01);if(hypot(p.x-tx,p.z-tz)>.012)return;
    if(this.carry){if(!this.crawling&&!this.act&&!((this.hvT||0)>this.time)){this.hvT=this.time+6;this.ev.push('full');}return;} // both arms are full: no climbing
    if(!air&&h<.085){if(this.crawling)return;this.vy=sqrt(2*G*(h+.022));this.air=true;this.airT=.1;this.ev.push('jump');return;}
    this.crawling=false;this.low=false;this.clq={k:'climb',e:q.e||2.3,D:q.D||5.6,yaw:atan2(ax,az),t:air?.5:0,on:q.seat?(x,z)=>w.seatAt(x,z):()=>top,al:0,base:this.y};this.sp=0;this.air=false;this.vy=0;this.ev.push('climb');if(air){const y0=this.y,g=w.ground(r.x,r.z,this.y);this.y=max(g,top-.15);this.yo+=y0-this.y;}}
  climbStep(dt){const q=this.clq,r=this.root,T=this.T;const d=wrap(q.yaw-r.yaw);if(q.al<.12&&abs(d)>.02){q.al+=dt;r.yaw+=d*min(1,dt*20);this.pose('stand');this.neutral();return'stand';}r.yaw=q.yaw;
    if(!this.gfBase)this.gfBase=1;q.t+=dt*CPACE;this.gf=()=>this.y;if(q.t>=CLIMB){const fx=sin(r.yaw)*q.D*GS,fz=cos(r.yaw)*q.D*GS;r.x+=fx;r.z+=fz;const y1=q.on(r.x,r.z);for(const A of[this.c,this.pT]){A[IX.py]-=q.H;A[IX.pz]-=q.D;for(const o of[IX.fl,IX.fr]){A[o+1]-=q.H;A[o+2]-=q.D;}}this.y=y1;this.yo=0;this.clq=null;this.pose('stand');this.neutral();this.turn=0;this.dirYaw=r.yaw;this.ev.push('step');return'climb';}
    this.gy=this.y+this.yo;this.climb(q,q.t);this.neutral();this.climbing=1;return'climb';}
  airPose(){const T=this.T,s=cl(.5-this.vy/JUMP*.5),up=1-ss(.1,.6,s),dn=ss(.55,1,s),md=1-abs(cl(s)*2-1);this.pose('stand');if(this.sp>.1){T[IX.a0]=.22-.10*dn;T[IX.fl+2]+=1.15*md+.6*dn;T[IX.fl+1]+=.75*md+.2*up;T[IX.fl+3]=-.2;T[IX.fr+2]+=-1.4*md+.5*dn;T[IX.fr+1]+=.85*md;T[IX.fr+3]=.9*md;for(const[o,m,g]of[[IX.hl,1,-1],[IX.hr_,-1,1]]){T[o]=m*1.25;T[o+1]=mix(.35,-.9,dn);T[o+2]=.5+.5*g*md;}}
    else{for(const[o,g]of[[IX.fl,1],[IX.fr,-1]]){T[o]+=g*.15*md;T[o+1]+=.9*md;T[o+2]-=.55*md;T[o+3]=.8*md+.4*up;}for(const[o,m]of[[IX.hl,1],[IX.hr_,-1]]){T[o]=m*mix(.95,1.4,dn);T[o+1]=mix(-.2,-.6,dn);T[o+2]=.35;}}}
  acting(f){const T=this.T,s=f.t/f.d,k=ss(0,.22,s)*(1-ss(.72,1,s));
    // on her hands and knees: the left hand carries her, the right one reaches out
    if(this.crawling){const h=IX.hr_,big=f.k==='alarm',pr=f.k==='push'?-ss(.12,.3,s):ss(.32,.42,s)*(1-ss(.55,.70,s));T[h]=mix(T[h],-.30,k);T[h+1]=mix(T[h+1],(big?2.75:1.25)-(f.k==='push'?0:.55*pr),k);T[h+2]=mix(T[h+2],HZ+(big?.55:.75)+(f.k==='push'?-.55*pr:0),k);T[h+4]=mix(T[h+4],.35+.5*max(0,pr),k);T[IX.px]+=.14*k;T[IX.rl]-=.06*k;T[IX.tw1]+=.10*k;T[IX.hp]-=(big?.22:.02)*k;return;}
    if(f.k==='hold'){const c=this.charge||0,q=ss(0,.18,f.t);T[IX.a0]+=(.16+.16*c)*q;T[IX.py]-=(.15+.35*c)*q;T[IX.fr+2]-=(.6+.8*c)*q;T[IX.fr+3]+=.3*q;T[IX.fl+2]+=.5*q;for(const[o,m]of[[IX.hl,1],[IX.hr_,-1]]){T[o]=mix(T[o],m*.45,q);T[o+1]=mix(T[o+1],-.62,q);T[o+2]=mix(T[o+2],1.55-.5*c,q);}T[IX.px]+=.03*sin(this.time*40)*c;}
    if(f.k==='push'){const e=ss(0,.25,s)*(1-ss(.55,1,s));T[IX.a0]+=.34*e;T[IX.fl+2]+=.9*e;T[IX.fr+2]-=.7*e;T[IX.fr+3]+=.5*e;T[IX.py]-=.3*e;for(const[o,m]of[[IX.hl,1],[IX.hr_,-1]]){T[o]=m*.42;T[o+1]=mix(-1.6,-.45,e);T[o+2]=mix(.6,2.35,e);}}
    if(f.k==='press'){const pr=ss(.30,.42,s)*(1-ss(.50,.62,s));this.pose('stand','crouch',.62*k);for(const o of[IX.hl,IX.hr_]){T[o+3]=T[o+4]=0;}T[IX.hl]=.6;T[IX.hl+1]=mix(-2.2,-1.5,k);T[IX.hl+2]=mix(.2,-.2,k);T[IX.hr_]=mix(-.6,-.25,k);T[IX.hr_+1]=mix(-2.2,-2.02-.22*pr,k);T[IX.hr_+2]=mix(.2,1.5,k);T[IX.hp]+=.35*k;T[IX.gy]=-.4*k;}
    if(f.k==='alarm'){const pr=ss(.32,.40,s)*(1-ss(.6,.8,s));T[IX.fl+1]+=.42*k;T[IX.fr+1]+=.42*k;T[IX.fl+3]=T[IX.fr+3]=.6*k;T[IX.py]+=.35*k;for(const[o,m]of[[IX.hl,1],[IX.hr_,-1]]){T[o]=mix(T[o],m*.35,k);T[o+1]=mix(T[o+1],.95-.45*pr,k);T[o+2]=mix(T[o+2],1.45,k);}T[IX.hp]=-.25*k;} }
}
