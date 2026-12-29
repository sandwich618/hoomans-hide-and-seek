// 自動畫質：依實測的每格時間調整，變慢就降、順了會再升回來。純邏輯，不碰畫面，方便單獨測試。
// one row per step, best first: picture sharpness (on a computer: share of the full sharpness), edge smoothing, share of the fur, shadows drawn every nth frame, portrait every nth frame, 1 = a calm 30 pictures a second.
// a phone keeps its sharpness all the way to step 4: fur, shadows and edges give way first, then the pace. A steady 30 is easier on the eye than an uneven 45
export const PHONE=[[1.8,4,1,1,3,0],[1.5,4,1,2,4,0],[1.5,2,.7,2,5,0],[1.5,2,.45,2,6,0],[1.5,4,.8,1,3,1],[1.5,2,.5,1,4,1],[1.2,2,.42,2,4,1],[.9,2,.3,2,6,1]];
export const DESK=Array.from({length:8},(_,l)=>[Math.pow(.86,l),l>4?0:l>1?2:4,Math.max(.24,Math.pow(.8,l)),l>5?2:1,l>3?6:3]);
// an iPhone draws the room in two passes and uses smaller shadow sheets, so its lower steps can keep more sharpness than those of other phones
export const iphone=typeof navigator!=='undefined'&&/iP(hone|od)/.test(navigator.userAgent||'');
// its portrait has fewer hairs, so it can move along with every picture of the calm pace
export const IPHONE=PHONE.map((r,i)=>i===4?[1.5,2,.70,1,1,1]:i===5?[1.5,2,.45,1,1,1]:i===6?[1.35,2,.40,1,1,1]:i===7?[1.15,2,.28,2,1,1]:[r[0],r[1],r[2],r[3],2,0]);
// a computer's sharpness: never more than 5 million points (a 4K screen would need 7 to 8 for hardly any gain), then the share of the step, but not below what is still pleasant to look at
export const deskPR=(dpr,w,h,share)=>{const full=Math.min(dpr,1.6,Math.sqrt(5e6/(w*h)));return Math.min(full,Math.max(.5,Math.min(.62,Math.sqrt(1.1e6/(w*h))),full*share));};
// a computer that draws with the small graphics chip inside its processor, or with none at all. Many laptops do, even with a strong card on board. They start lower and look shadows up fewer times
export const weakName=n=>/swiftshader|llvmpipe|basic render|software/i.test(n)||/intel/i.test(n)&&!/\barc\b/i.test(n)||/radeon(\(tm\))?( vega \d+)? graphics/i.test(n)&&!/\brx\b/i.test(n);
export const weak=(()=>{try{if(matchMedia('(pointer:coarse)').matches)return false;const g=document.createElement('canvas').getContext('webgl'),x=g.getExtension('WEBGL_debug_renderer_info'),n=String(g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER));g.getExtension('WEBGL_lose_context')?.loseContext();return weakName(n);}catch{return false;}})();
// the last step is blurry, so it is only for phones that stay under 22 a second.
// tick() gets every beat of the screen, drawn or not. A phone may hold its screen at 30 (to save power or stay cool): then no lower step can make it faster, so it goes straight to step 4 and keeps its sharpness
// wise: an iPhone's chip runs slower when there is less to do, so a lighter picture often takes just as long. If a step down brought nothing, the sharper one comes back and stays for a while
// It also begins at the calm pace, films included, and game.js keeps it there (top 4): after half a minute flat out the chip is warm, and a warm chip draws the same picture less than half as fast for minutes
// ramp: pictures to wait before judging a better step. A phone's chip slows itself down while there is little to do and needs a moment to speed up again
// start: the step to begin with when nothing was saved
// top: the best step it may use. An iPhone stays at 1: the step above costs much more and is hardly visible there
export function pilot({phone,wise=false,ramp=0,top=0,start=0,saved=NaN,set}){
  const max=7,sharp=phone?4:7; let lvl=Math.max(top,wise?sharp:phone?1:start),skip=20,win=[],hist=[],good=0,need=10,near=6,bad=0,clock=0,warm=-1e9,held=false,beats=[],trial=false,rest=0,nap=wise?30:120,mode='';
  const log=[];let lastM=0;const go=n=>{log.push(lvl+'>'+n+' '+Math.round(lastM));if(log.length>5)log.shift();lvl=n;skip=12;win=[];good=0;set(n);};
  if(saved>=0&&saved<=max)lvl=Math.min(Math.max(saved-1,lvl),sharp); set(lvl);
  return{get lvl(){return lvl;},get held(){return held;},log,
    // free: nothing heavy was drawn just before, so a long beat is the screen's own and not a slow picture
    tick(gap,free){if(!phone||gap>60)return;beats.push([gap,free]);if(beats.length<40)return;const b=beats;beats=[];
      if(b.filter(v=>v[0]<24).length>2)held=false;else if(b.every(v=>v[1])&&b.filter(v=>v[0]>29&&v[0]<38).length>=32)held=true;},hold(){skip=Math.max(skip,4);},
    frame(ms,film,kind){ if(ms>(phone?400:2500))return; clock+=ms; const k=kind||(film?'film':'play');if(k!==mode){mode=k;skip=Math.max(skip,12);win=[];hist=[];good=0;need=10;trial=false;if(wise&&k==='play'&&lvl>sharp)go(sharp);/* the opening is heavier than the game: what it needed says little */if(wise&&film&&lvl<max&&clock-warm<180000)go(max);}
      // on a computer the pauses and the judging go by time as well, or a very slow one would wait for ever before anything gets better
      if(skip>0){skip-=phone?1:Math.max(1,Math.round(ms/16.7));return;} win.push(ms);
      // five pictures in a row at under 15 a second: jump down several steps at once, the slower the further
      if(!phone&&rest<=0&&lvl<max&&win.length>=5){const s=win.slice(-5),q=[...s].sort((a,b)=>a-b)[2];if(s.every(v=>v>66)){trial=false;hist.push([lvl,q]);go(Math.min(max,lvl+Math.min(4,Math.max(2,Math.round(Math.log(q/22)/.36)))));return;}}
      const n=win.length;if(n<30&&(phone||n<8||win.reduce((a,b)=>a+b)<900))return; win.sort((a,b)=>a-b);const cut=Math.floor(n/10),mid=win.slice(cut,n-cut),m=mid.reduce((a,b)=>a+b)/mid.length,late=win.filter(v=>v>24).length*30/n;win=[];lastM=m;
      // smooth means hardly a late picture; a few late ones in every half second are felt as stutter even if most are on time
      const calm=phone&&lvl>=sharp,slow=film&&!wise?m>36:calm?m>38:late>5;
      // the wait before leaving the calm pace and the wait between calm steps grow apart: failing to reach 60 must not keep the picture blurry
      // the films of an iPhone are close-ups of fur and hair. A cool phone shows them in full; once it is warm it takes the light version at once (step 7), and for the next three minutes as well
      if(wise&&film&&lvl>=sharp){if(slow&&(m>42||++bad>1)){warm=clock;bad=0;if(lvl<max)go(max);}return;}
      if(trial){trial=false;if((wise&&calm?m>41:slow)||late>(calm?30:2)){if(calm)near=Math.min(60,near*1.8);else need=Math.min(320,need*2.5);hist=[];go(lvl+1);return;}}
      if(phone&&held&&!film&&lvl<sharp){hist=[];go(sharp);return;}
      const back=(n=hist[0][0])=>{rest=nap;nap*=3;hist=[];go(n);};
      if(!phone&&!slow&&late>5&&hist.length>2&&m>hist[0][1]*.95){back();return;}
      if(!slow){bad=0;if(late<=5||calm)hist=[];const easy=calm?m<=35:late<=1;if(easy&&lvl>top&&!(held&&lvl===sharp)&&!(wise&&film&&lvl===sharp)&&++good>=(calm&&lvl>sharp?near:need)){trial=true;go(lvl-1);skip=Math.max(skip,ramp);}else if(!easy)good=0;return;}
      good=0;if(rest>0){rest--;return;}// at the bottom: if a better picture on the way down was just as fast, take that one
      if(lvl>=max){const h=phone?(wise&&hist.find(v=>v[0]>=sharp&&m>v[1]*.92)):hist.find(v=>m>v[1]*.95);if(h)back(h[0]);else hist=[];return;}
      // one hiccup is no reason to blur the picture: at the calm pace it takes two slow stretches in a row
      if(calm&&(++bad<2||!wise&&lvl===max-1&&m<45))return;bad=0;
      // a screen shows whole steps of time, so one step down may seem to bring nothing: judge after three.
      // if those bring nothing either (a screen held at 30, or a slow processor) they are taken back, and it is left alone for a while
      hist.push([lvl,m]);const h=hist.at(-4);if(!phone&&h&&m>h[1]*.95){hist=[h];back();return;}go(lvl+1);}};
}
