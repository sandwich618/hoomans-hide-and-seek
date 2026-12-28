// 每一局的布置：家具擺法、壁紙、配色、地毯、掛畫。每一種都輪過一遍才會重複。
import { KEYS, BEDS, STUD } from './world.js';
export const PAPERS=['stripe','leaf','fish','dot','scallop','paw','check','moon','tulip','lattice',''];
/* w: three walls (paper, ink, ink), a: left wall (paint or paper, ink, ink), sofa, seat, curtain, two cushions */
export const THEMES=[
  {w:['#e8dccb','#c6d0bd','#c8775a'],a:['#7fa39b','#96b6ac','#e9dcc4'],s:['#4f8f92','#5b9c9d','#ecdcc3','#e7a63c','#cf6a4a']},
  {w:['#f0dacd','#e2b7a5','#b5654f'],a:['#c98d7b','#dba898','#f4e2d2'],s:['#8f5a63','#a06a72','#f1e2d0','#e9c9a0','#d98a63']},
  {w:['#d9e2d0','#adc6a8','#5e8a72'],a:['#7f9f80','#97b496','#e8ecd8'],s:['#d0964a','#dba75f','#eee6cf','#f0e2ca','#5e8a72']},
  {w:['#d6e0e3','#a9c1cb','#4f7891'],a:['#6f93a5','#8aabba','#e4ecea'],s:['#c56a4c','#d07c5e','#e6e4d8','#e7a63c','#4f7891']},
  {w:['#f1e0b8','#e2bd74','#b9713f'],a:['#cfa055','#deb673','#f7ead0'],s:['#40717c','#4f828c','#f2e6cb','#cf6a4a','#e9d9bf']},
  {w:['#e0d8e4','#bfb0cd','#7f6896'],a:['#9c90ab','#afa5bd','#ece4ee'],s:['#7d9a7e','#8ca98c','#e9e0e4','#e3b2a6','#7f6896']},
  {w:['#e7e0ce','#9cb096','#3d6457'],a:['#41655a','#557a6d','#d8c38f'],s:['#b9603f','#c67252','#e4dcc2','#d9a94f','#41655a']},
  {w:['#e6dacd','#cfbca9','#8a5f49'],a:['#b26c4e','#c4836a','#efd9c0'],s:['#6b7f9c','#7a8eaa','#ecdcc8','#efe2ca','#8a5f49']}];
const RUGS=['rug','rug1','rug2','rug3'], KEY='hooman-rooms', LISTS={l:[...KEYS],b:[...BEDS],s:[...STUD],p:PAPERS,t:THEMES.map((_,i)=>i),r:RUGS,a:[0,1,2,3,4,5]};
// shuffled bags kept between visits, so that a new game never shows the room just played
let bag=null; const load=()=>{if(bag)return;bag={};try{bag=JSON.parse(localStorage.getItem(KEY))||{};}catch{}};
const fill=k=>{const L=LISTS[k],q=bag[k]??={};q.n=(q.n||[]).filter(v=>L.includes(v));if(!q.n.length){const a=[...L];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}if(a.length>1&&a[0]===q.last)a.push(a.shift());q.n=a;}return q;};
const draw=k=>{const q=fill(k),v=q.n.shift();q.last=v;fill(k);return v;};
// which room comes next is drawn first (living room, bedroom or study, a third of the time each, never the one just played), then its layout
const room=()=>{if(!'lbs'.includes(bag.next||'?')){const q=(bag.past||'').slice(-1),L=[...'lbs'].filter(k=>k!==q);bag.next=L[Math.random()*L.length|0];}return bag.next;}, save=()=>{try{localStorage.setItem(KEY,JSON.stringify(bag));}catch{}};
export const nextStyle=()=>{load();const h=room();bag.past=((bag.past||'')+h).slice(-2);bag.next='';const s={l:draw(h),p:draw('p'),t:draw('t'),r:draw('r'),a:draw('a'),m:Math.random()};room();save();return s;};
// what the round after this one will need, to fetch it early
export const peekStyle=()=>{load();const h=room();save();return{l:fill(h).n[0],p:fill('p').n[0],r:fill('r').n[0],a:fill('a').n[0]};};
