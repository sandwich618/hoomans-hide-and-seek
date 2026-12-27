// 自動畫質：依實測的每格時間調整，變慢就降、順了會再升回來。純邏輯，不碰畫面，方便單獨測試。
// one row per step, best first: picture sharpness (on a computer: share of the full sharpness), edge smoothing, share of the fur, shadows drawn every nth frame, portrait every nth frame
export const PHONE=[[1.8,4,1,1,3],[1.5,4,1,1,3],[1.5,2,.75,2,4],[1.35,2,.6,2,6],[1.2,2,.42,2,6],[1,2,.32,2,6],[.8,2,.24,2,8]];
export const DESK=Array.from({length:8},(_,l)=>[Math.pow(.86,l),l>3?0:l>1?2:4,Math.max(.24,Math.pow(.8,l)),1,l>3?6:3]);
// on a phone the picture stays sharp down to step 4; the last two are only for phones that would otherwise stutter badly
export function pilot({phone,saved=NaN,set}){
  const max=phone?6:7,sharp=phone?4:7; let lvl=phone?1:0,skip=20,win=[],hist=[],good=0,need=10,trial=false,settled=false,mode='';
  const go=n=>{lvl=n;skip=12;win=[];good=0;set(n);};
  if(saved>=0&&saved<=max)lvl=Math.min(Math.max(saved-1,lvl),sharp); set(lvl);
  return{get lvl(){return lvl;},hold(){skip=Math.max(skip,4);},
    frame(ms,film){ if(ms>400)return; const k=film?'film':'play';if(k!==mode){mode=k;skip=Math.max(skip,12);win=[];hist=[];good=0;need=10;trial=false;}
      if(skip>0){skip--;return;} win.push(ms);if(win.length<24)return; const m=win.sort((a,b)=>a-b)[14];win=[];
      const slow=m>(film?36:lvl>=sharp&&phone?38:20.5);
      if(trial){trial=false;if(slow||m>20.5){need=Math.min(320,need*2.5);hist=[];go(lvl+1);return;}}
      if(!slow){hist=[];if(m<=18.5&&lvl>0&&++good>=need){trial=true;go(lvl-1);}return;}
      good=0;if(settled||lvl>=max)return;
      // steps that bring nothing (a screen held at 30, or a slow processor) are taken back
      hist.push([lvl,m]);const h=hist.at(-3);if(h&&m>h[1]*.93){settled=true;go(h[0]);return;}go(lvl+1);}};
}
