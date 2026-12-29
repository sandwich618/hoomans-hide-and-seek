// opened with ?bench (or #bench): what makes a picture late on this phone? The same close-up again and again, seven ways, three rounds.
// "30": a picture on every other beat of the screen, as the game does. "free": as many as the phone manages. If free is faster for the same picture, the chip was only dozing; if every way gets slower from round to round, it is warm
export async function bench(A,E){
  const beat=()=>new Promise(r=>requestAnimationFrame(r)),g=E.renderer.getContext();
  const e=document.createElement('div');e.style.cssText='position:fixed;inset:0;z-index:999;font:13px/1.5 monospace;color:#fff;background:#000c;padding:calc(12px + env(safe-area-inset-top,0px)) 16px;overflow:auto';document.body.append(e);
  const say=s=>e.textContent=s;say('測速中，約 2 分鐘，請不要切換畫面…');
  // the opening on the sofa, cat and hair close to the camera
  A.begin.o={layout:'A',seed:3};A.intro();while(A.busy||A.phase!=='intro')await new Promise(r=>setTimeout(r,200));for(let i=0;i<180;i++)A.sim(1/30);
  const two=E.two,base=()=>{E.furLit?.(two);E.fullFilm=false;E.catOff=E.noRoom=false;E.girlM.visible=true;E.tune(4);},old=()=>{E.fullFilm=true;};
  const L=[['新 30',30,()=>{}],['新 不鎖',0,()=>{}],['舊 30',30,old],['舊 不鎖',0,old],['舊毛光 不鎖',0,()=>{old();E.furLit?.(false);}],['沒貓 30',30,()=>{E.catOff=true;}],['沒主人 30',30,()=>{E.girlM.visible=false;}],['step 1 不鎖',0,()=>E.tune(1)]];
  const T=L.map(()=>[]),run=async([,fps,set],ms)=>{base();set();E.flush();let last=await beat(),n=0,t1=0;const t0=last;for(;;){const t=await beat();if(fps&&t-last<29)continue;last=t;A.draw();if(!t1){if(t-t0>1200)t1=t;}else n++;if(t-t0>ms)return n*1000/(t-t1);}};
  for(let k=0;k<3;k++)for(let j=0;j<L.length;j++){const i=k===1?L.length-1-j:j;T[i].push(await run(L[i],4700));say(`測速中 ${Math.round((k*L.length+j+1)/(3*L.length)*100)}%，請不要切換畫面…`);}
  base();E.flush();const row=c=>`<tr>${c.map((x,i)=>`<td style="padding:0 16px 0 0;text-align:${i?'right':'left'}">${x}</td>`).join('')}</tr>`;
  e.innerHTML=`測速完成，請截圖這一頁<br><br><table>${row(['每秒幾張','第1輪','第2輪','第3輪'])}${L.map(([n],i)=>row([n,...T[i].map(v=>v.toFixed(0))])).join('')}</table><br>${g.canvas.width}x${g.canvas.height} ${E.two?'two':'one'} ${E.twoBad?'self-check failed':'ok'} ${(navigator.userAgent.match(/(iPhone OS|Android|Windows NT|Mac OS X) [\d_.]+/)||[''])[0]}`;
  return T;
}
