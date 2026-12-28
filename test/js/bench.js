// opened with #bench (or ?bench): the phone itself measures what a picture costs. Two tables:
// 1. full speed: pictures sent one after the other, so the graphics chip never gets to slow itself down. Thousandths of a second for one picture
// 2. as in the game: 30 (or 60) pictures a second for a few seconds, before and after table 1, and how many came too late
export async function bench(A,E){
  const nap=t=>new Promise(r=>setTimeout(r,t)),beat=()=>new Promise(r=>requestAnimationFrame(r)),g=E.renderer.getContext(),px=new Uint8Array(4),cat=A.cat,girl=A.girl;
  const e=document.createElement('div');e.style.cssText='position:fixed;inset:0;z-index:999;font:13px/1.45 monospace;color:#fff;background:#000c;padding:calc(12px + env(safe-area-inset-top,0px)) 16px;overflow:auto';document.body.append(e);
  const say=s=>e.textContent=s;say('測速中，約 50 秒，請不要切換畫面…');
  A.begin.o={layout:'A',seed:3};await A.begin();cat.free=false;for(let i=0;i<20;i++)A.sim(1/30);
  // the cat close by and in full view: the heaviest usual case
  const r=girl.root,v=E.camera.getWorldDirection(new A.THREE.Vector3()),l=Math.hypot(v.x,v.z)||1;cat.root.x=r.x+v.x/l*.55;cat.root.z=r.z+v.z/l*.55;cat.calm('sit');cat.snap();for(let i=0;i<4;i++)A.sim(1/60);
  const done=()=>g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px); // waits until everything sent so far is really finished
  const two=E.two,sheet=two?512:1024,base=()=>{E.save?.(true);E.pack?.(false);E.tune(1);E.two=two;E.sheet(sheet);E.fur=1;E.bloom.enabled=true;E.U.uShOn.value=1;E.catOff=E.noShadow=E.noFace=E.noRoom=false;E.girlM.visible=true;};
  const msaa=n=>{for(const t of[E.comp.renderTarget1,E.comp.renderTarget2]){t.samples=n;t.dispose();}E.dirty=true;};
  const L=[['現在這版',()=>{}],['上一版',()=>E.save?.(false)],['小檔顏色',()=>E.pack?.(true)],['邊緣 2 點',()=>msaa(2)],['小檔＋2 點',()=>{E.pack?.(true);msaa(2);}],['沒有貓',()=>{E.catOff=true;}],['沒有房間',()=>{E.noRoom=true;}],['什麼都沒有',()=>{E.noRoom=E.catOff=E.noShadow=E.noFace=true;E.girlM.visible=false;E.bloom.enabled=false;}],['step 4',()=>E.tune(4)],['step 7',()=>E.tune(7)]];
  const T=L.map(()=>[]),run=async(i,ms)=>{base();L[i][1]();E.flush();A.draw();A.draw();done();await nap(0);let n=0;const t0=performance.now();do{for(let k=0;k<4;k++)A.draw();done();n+=4;}while(performance.now()-t0<ms);const t=(performance.now()-t0)/n;await nap(0);return t;};
  // the pace of the game, once before the full speed test (cool phone) and once after it (warm)
  const P=[],pace=async(n,lv,fps,set)=>{base();E.tune(lv);set?.();E.flush();let last=await beat(),D=[],w=last;const t0=last;while(last-t0<3400){const n=await beat();if(fps===30&&n-w<29){last=n;continue;}const d=n-w;w=last=n;A.sim(1/fps);A.draw();if(n-t0>800)D.push(d);}const lim=fps===30?40:24;P.push([n,1000*D.length/D.reduce((a,b)=>a+b,0),100*D.filter(d=>d>lim).length/D.length]);};
  await run(0,800);await pace('前 step 1',1,30);await pace('前 step 4',4,30);await pace('前 小檔＋2 點',1,30,L[4][1]);say('測速中 25%，請不要切換畫面…');
  await run(0,800);
  for(let k=0;k<3;k++)for(let j=0;j<L.length;j++){const i=k%2?L.length-1-j:j;T[i].push(await run(i,350));say(`測速中 ${25+Math.round((k*L.length+j+1)/(3*L.length)*45)}%，請不要切換畫面…`);}
  await pace('後 step 1',1,30);await pace('後 step 4',4,30);await pace('後 step 7',7,30);await pace('60 張 step 1',1,60);
  base();E.flush();const mid=a=>[...a].sort((x,y)=>x-y)[a.length>>1],R=L.map(([n],i)=>[n,mid(T[i]),Math.max(...T[i])-Math.min(...T[i])]);
  const row=c=>`<tr>${c.map((x,i)=>`<td style="padding:0 14px 0 0;text-align:${i?'right':'left'}">${x}</td>`).join('')}</tr>`;
  e.innerHTML=`測速完成，請截圖這一頁<br><br><table>${row(['全速（毫秒）','','誤差'])}${R.map(([n,t,d])=>row([n,t.toFixed(1),'±'+(d/2).toFixed(1)])).join('')}${row(['&nbsp;'])}${row(['每秒 30 張','每秒','太慢'])}${P.map(([n,f,q])=>row([n,f.toFixed(0),q.toFixed(0)+'%'])).join('')}</table><br>${g.canvas.width}x${g.canvas.height} ${E.two?'two':'one'} ${E.twoBad?'self-check failed':'ok'} ${(navigator.userAgent.match(/(iPhone OS|Android|Windows NT|Mac OS X) [\d_.]+/)||[''])[0]}`;
  return[R,P];
}
