// opened with ?bench (or #bench): what does a warm phone manage? First it is made warm, then the same close-up is drawn as fast as it can, six ways, two rounds, and the caught picture at last
export async function bench(A,E){
  const beat=()=>new Promise(r=>requestAnimationFrame(r)),g=E.renderer.getContext();
  const e=document.createElement('div');e.style.cssText='position:fixed;inset:0;z-index:999;font:13px/1.5 monospace;color:#fff;background:#000c;padding:calc(12px + env(safe-area-inset-top,0px)) 16px;overflow:auto';document.body.append(e);
  const say=s=>e.textContent=s;say('測速中，約 2 分鐘，請不要切換畫面…');
  // the opening on the sofa, cat and hair close to the camera
  A.begin.o={layout:'A',seed:3};A.intro();while(A.busy||A.phase!=='intro')await new Promise(r=>setTimeout(r,200));for(let i=0;i<180;i++)A.sim(1/30);
  const two=E.two,Q=E.Q,sharp=v=>{Q.pr=v;E.dirty=true;},base=()=>{E.cull?.(true);E.furLit?.(two?2:0);E.fullFilm=E.roomFull=E.catOff=E.noRoom=false;E.U.uShOn.value=1;E.girlM.visible=true;E.tune(4);},old=()=>{E.furLit?.(two?1:0);E.roomFull=true;};
  const L=[['完整版',()=>{}],['上一版',()=>{old();E.furLit?.(2);E.roomFull=false;E.cull?.(false);}],['省力版',()=>E.tune(7)],['省力，清晰度 1.5',()=>{E.tune(7);sharp(1.5);}],['省力，沒貓',()=>{E.tune(7);E.catOff=true;}],['省力，沒主人',()=>{E.tune(7);E.girlM.visible=false;}]];
  const T=L.map(()=>[]),run=async(set,ms)=>{base();set();E.flush();let last=await beat(),n=0,t1=0;const t0=last;for(;;){const t=await beat();last=t;A.draw();if(!t1){if(t-t0>1200)t1=t;}else n++;if(t-t0>ms)return n*1000/(t-t1);}};
  const cool=await run(()=>{},4000);say('先讓手機變熱，約 35 秒，請不要切換畫面…');await run(old,35000);const warm=await run(()=>{},4000);
  for(let k=0;k<2;k++)for(let j=0;j<L.length;j++){const i=k===1?L.length-1-j:j;T[i].push(await run(L[i][1],4500));say(`測速中 ${35+Math.round((k*L.length+j+1)/(2*L.length)*60)}%，請不要切換畫面…`);}
  await A.begin();for(let i=0;i<20;i++)A.sim(1/30);await A.finish('fail');for(let i=0;i<260;i++)A.sim(1/30);document.querySelector('#end').style.display='none';const end=[await run(()=>{},4500),await run(()=>E.tune(7),4500)];
  base();E.flush();const row=c=>`<tr>${c.map((x,i)=>`<td style="padding:0 16px 0 0;text-align:${i?'right':'left'}">${x}</td>`).join('')}</tr>`;
  e.innerHTML=`測速完成，請截圖這一頁<br><br><table>${row(['每秒幾張','第1輪','第2輪'])+row(['完整版，剛開始',cool.toFixed(0),''])+row(['完整版，跑熱後',warm.toFixed(0),''])}${L.map(([n],i)=>row([n,...T[i].map(v=>v.toFixed(0))])).join('')}${row(['被抓到了（完整／省力）',...end.map(v=>v.toFixed(0))])}</table><br>${g.canvas.width}x${g.canvas.height} ${E.two?'two':'one'} ${E.twoBad?'self-check failed':'ok'} ${(navigator.userAgent.match(/(iPhone OS|Android|Windows NT|Mac OS X) [\d_.]+/)||[''])[0]}`;
  return T;
}
