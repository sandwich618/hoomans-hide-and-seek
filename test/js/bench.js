// opened with #bench (or ?bench): the phone itself measures what each part of a picture costs. Every number is in thousandths of a second, lower is better
export async function bench(A,E){
  const nap=t=>new Promise(r=>setTimeout(r,t)),g=E.renderer.getContext(),px=new Uint8Array(4),cat=A.cat,girl=A.girl;
  const e=document.createElement('div');e.style.cssText='position:fixed;inset:0;z-index:999;font:14px/1.5 monospace;color:#fff;background:#000c;padding:calc(20px + env(safe-area-inset-top,0px)) 16px;white-space:pre;overflow:auto';document.body.append(e);e.textContent='測速中，約 20 秒，請不要切換畫面…';
  A.begin.o={layout:'A',seed:3};await A.begin();cat.free=false;for(let i=0;i<20;i++)A.sim(1/30);
  // the cat close by and in full view: the heaviest usual case
  const r=girl.root,v=E.camera.getWorldDirection(new A.THREE.Vector3()),l=Math.hypot(v.x,v.z)||1;cat.root.x=r.x+v.x/l*.55;cat.root.z=r.z+v.z/l*.55;cat.calm('sit');cat.snap();for(let i=0;i<4;i++)A.sim(1/60);
  // reading one point back waits until the picture is really finished
  const pic=()=>{const t=performance.now();A.draw();g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);return performance.now()-t;};
  const two=E.two,sheet=two?512:1024,base=()=>{E.tune(1);E.two=two;E.sheet(sheet);E.fur=1;E.bloom.enabled=true;E.U.uShOn.value=1;E.catOff=false;E.girlM.visible=true;};
  const L=[['現在這版',()=>{}],['舊的畫法',()=>{E.two=false;E.sheet(1024);}],['只有分兩次畫',()=>{E.two=true;E.sheet(1024);}],['只有小影子圖',()=>{E.two=false;E.sheet(512);}],['貓毛減半',()=>{E.fur=.5;}],['沒有貓',()=>{E.catOff=true;}],['沒有主人',()=>{E.girlM.visible=false;}],['沒有即時影子',()=>{E.U.uShOn.value=0;}],['沒有光暈',()=>{E.bloom.enabled=false;}],['step 2',()=>E.tune(2)],['step 4',()=>E.tune(4)],['step 6',()=>E.tune(6)],['step 7',()=>E.tune(7)]];
  const T=L.map(()=>[]);base();for(const t0=performance.now();performance.now()-t0<1500;){pic();await nap(0);}
  for(let k=0;k<2;k++)for(let i=0;i<L.length;i++){base();L[i][1]();E.flush();for(let j=0;j<12;j++){const t=pic();if(j>3)T[i].push(t);if(j%4===3)await nap(0);}}
  base();E.flush();const mid=a=>[...a].sort((x,y)=>x-y)[a.length>>1],w=s=>[...s].reduce((n,c)=>n+(c>'\u2e80'?2:1),0);
  const R=L.map(([n],i)=>[n,mid(T[i])]);e.textContent='測速完成，請截圖這一頁\n\n'+R.map(([n,t])=>n+' '.repeat(16-w(n))+t.toFixed(1).padStart(6)).join('\n')+`\n\n單位：毫秒，越小越快\n${g.canvas.width}x${g.canvas.height}  ${E.two?'two':'one'}  ${E.twoBad?'self-check failed':'ok'}\n${(navigator.userAgent.match(/(iPhone OS|Android|Windows NT|Mac OS X) [\d_.]+/)||[''])[0]}`;
  return R;
}
