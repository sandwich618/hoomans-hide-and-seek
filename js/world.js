// 夢境房間的規則層：碰撞、地面高度、視線、尋路，以及每一局的隨機擺設。單位：公尺。
import { MAKE, COVER, BALLS, ITEMS, step } from './props.js';
import { Bubbles } from './bubbles.js';
const { sin, cos, abs, sqrt, min, max, PI, floor, hypot, atan2 } = Math, TAU=PI*2;
const cl=(x,a=0,b=1)=>min(b,max(a,x)), ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x);};
export const rng=s=>{let a=s>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};};
export const KEYS='ABCDEF', BEDS='GHI', STUD='JKL', REAL={living:'A',bed:'G',study:'J'};
export const LAMPS=[['flamp',-2.52,1.44,-2.12],['tv',2.46,.95,.84],['fix',.2,2.55,4.03]];
export const ROOMS={living:{x0:-3.1,x1:2.75,z0:-2.8,z1:4.2,h:2.7},bed:{x0:-2.8,x1:2.8,z0:-2.8,z1:3.4,h:2.7},study:{x0:-2.8,x1:2.8,z0:-2.8,z1:3.4,h:2.7}}, sceneOf=L=>BEDS.includes(L)?'bed':STUD.includes(L)?'study':'living';
export const ROOM={...ROOMS.living}, STEP=.036;
/* furniture in its original place; one list per group. notop: nobody can stand on it. air: does not block sight */
const b=(x0,x1,y0,y1,z0,z1,o={})=>({t:'b',x:(x0+x1)/2,z:(z0+z1)/2,yaw:0,hx:(x1-x0)/2,hz:(z1-z0)/2,y0,y1,...o});
const c=(x,z,r,y0,y1,o={})=>({t:'c',x,z,yaw:0,hx:r,hz:r,y0,y1,...o});
const LEDGES=(L,z)=>L.map(([y,x])=>b(x-.1,x+.1,y-.028,y,z-.1,z+.1,{nc:1,thin:1})), PAD=(y,x,z)=>b(2.2+x-.12,2.2+x+.12,y-.03,y,2.35+z-.12,2.35+z+.12,{nc:1});
const SIDE=(L,x)=>L.map(([y,z])=>b(x-.1,x+.1,y-.028,y,z-.1,z+.1,{nc:1,thin:1}));
const FURN={
  sofa:[b(-3.01,-2.11,.16,.49,-1.42,.78,{notop:1,seat:1,e:2.9,D:6.3}),b(-3.06,-2.42,.16,1.0,-1.42,.78,{notop:1}),b(-3.02,-2.10,.16,.62,.635,.885,{notop:1,seat:1,e:3,D:6.3}),b(-3.02,-2.10,.16,.62,-1.525,-1.275,{notop:1,seat:1,e:3,D:6.3}),b(-2.72,-2.30,.5,.95,-1.36,-.64,{notop:1}),
    ...[[-2.2,-1.40],[-2.2,.76],[-2.92,-1.40],[-2.92,.76]].map(([x,z])=>c(x,z,.032,0,.16,{notop:1,thin:1}))],
  table:[{t:'c',x:-1.52,z:-.38,yaw:0,hx:.396,hz:.645,y0:.335,y1:.384},...[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,d])=>c(-1.52+a*.245,-.38+d*.43,.03,0,.335,{notop:1,thin:1})),b(-1.64,-1.44,.384,.44,-.815,-.545),c(-1.44,-.26,.046,.384,.47,{notop:1}),c(-1.62,-.03,.115,.384,.46,{notop:1})],
  tv:[b(2.26,2.70,.18,.54,-1.45,1.05),b(2.51,2.57,.6,1.38,-1.10,.26,{notop:1}),b(2.44,2.64,.54,.6,-.67,-.17,{notop:1}),c(2.46,.50,.075,.54,.76,{notop:1}),c(2.46,.84,.12,.54,.8,{notop:1}),...[[2.32,-1.38],[2.32,.98],[2.64,-1.38],[2.64,.98]].map(([x,z])=>c(x,z,.026,0,.18,{notop:1,thin:1}))],
  // three leaning legs, each as a few short posts: open floor between them
  flamp:[c(-2.52,-2.12,.10,.62,1.2,{notop:1}),...[0,1,2].flatMap(i=>[[0,.2],[.2,.42],[.42,.62]].map(([y0,y1])=>{const a=i*TAU/3+.5,r=.27-.2*(y0+y1)/2;return c(-2.52+cos(a)*r,-2.12+sin(a)*r,.024,y0,y1,{notop:1,thin:1});}))],
  plant:[c(2.17,-2.22,.19,0,.38,{notop:1}),c(2.17,-2.22,.30,.42,1.5,{notop:1,air:1})],
  basket:[c(-2.55,1.45,.215,0,.26,{notop:1})],
  // raised on legs: she can crawl underneath; the wall steps beside it lead to the top
  case:[b(-2.12,-2.08,.225,1.18,3.86,4.18,{notop:1}),b(-.62,-.58,.225,1.18,3.86,4.18,{notop:1}),b(-1.39,-1.35,.2675,1.18,3.86,4.18,{notop:1}),b(-2.10,-.60,.27,1.19,4.165,4.2,{notop:1}),
    ...[[-.70,-.294,.2675,.52],[.03,.423,.2675,.52],[-.70,-.254,.5875,.84],[.03,.562,.5875,.84],[-.70,-.128,.9075,1.15],[.03,.38,.9075,1.15]].map(([p,q,a,d])=>b(-1.35+p,-1.35+q,a,d,3.90,4.18,{notop:1})),
    ...[-2.03,-1.35,-.67].flatMap(x=>[3.905,4.135].map(z=>c(x,z,.022,0,.225,{notop:1,thin:1}))),
    b(-2.105,-.595,.2325,.2675,3.858,4.18),b(-2.10,-.60,.5525,.5875,3.86,4.18),b(-2.10,-.60,.8725,.9075,3.86,4.18),b(-2.127,-.573,1.1925,1.2275,3.858,4.18),
    c(-1.80,4.02,.10,1.2275,1.48,{notop:1}),c(-1.23,4.06,.07,1.2275,1.35,{notop:1}),...LEDGES([[.155,-.475],[.31,-.265],[.465,-.475],[.62,-.265],[.775,-.475],[.93,-.265],[1.085,-.475]],4.1)],
  // cat tree: four steps winding up to a deck; the second-highest box has a door
  post:[b(1.93,2.47,0,.035,2.08,2.62),c(2.2,2.35,.045,.05,.75,{notop:1}),PAD(.17,.13,.13),PAD(.32,.13,-.13),PAD(.47,-.13,-.13),PAD(.62,-.13,.13),b(2.18,2.45,.75,.78,2.10,2.60,{nc:1}),b(2.35,2.44,.78,.88,2.13,2.57,{notop:1}),
    ...[-.22,.22].map(z=>c(2.42,2.35+z,.014,.05,.75,{notop:1,thin:1})),b(1.95,2.19,.05,.44,2.10,2.114,{notop:1,nc:1}),b(1.95,2.19,.05,.44,2.326,2.34,{notop:1,nc:1}),b(2.176,2.19,.05,.44,2.11,2.33,{notop:1,nc:1}),b(1.949,1.965,.05,.44,2.10,2.146,{notop:1,nc:1}),b(1.949,1.965,.05,.44,2.294,2.34,{notop:1,nc:1}),b(1.949,1.965,.242,.44,2.10,2.34,{notop:1,nc:1})],
  // the two side walls: steps up to a long shelf. wl has a cubby with half a front and a pile of books, wr a pot and books to duck behind
  wl:[...SIDE([[.155,2.24],[.31,2.03],[.465,2.24],[.62,2.03],[.775,2.24]],-3.0),b(-3.1,-2.85,.9025,.9375,2.35,3.65),b(-3.1,-2.85,1.205,1.225,3.06,3.64,{notop:1,nc:1}),b(-2.870,-2.852,.94,1.205,3.065,3.335,{notop:1,nc:1}),b(-2.877,-2.859,.94,1.205,3.61,3.64,{notop:1,nc:1}),b(-3.1,-2.976,.9375,1.07,2.655,2.83,{notop:1})],
  wr:[...SIDE([[.155,3.81],[.31,4.02],[.465,3.81],[.62,4.02],[.775,3.81]],2.65),b(2.5,2.75,.9025,.9375,2.72,3.70),c(2.675,3.36,.062,.9375,1.05,{notop:1}),b(2.64,2.75,.9375,1.13,2.895,3.145,{notop:1})],
};
/* fixed to the room: curtains with a gap behind them, wall shelf with a small cabinet, cat steps leading up to it */
const FIX=[b(.105,.575,0,2.36,-2.663,-2.607,{notop:1,nc:1}),b(1.465,1.935,0,2.36,-2.663,-2.607,{notop:1,nc:1}),
  b(-1.83,-.33,.9025,.9375,-2.8,-2.55),b(-1.84,-1.30,1.205,1.225,-2.8,-2.55,{notop:1,nc:1}),b(-1.829,-1.811,.94,1.205,-2.8,-2.56,{notop:1,nc:1}),b(-1.823,-1.571,.94,1.205,-2.572,-2.55,{notop:1,nc:1}),b(-1.327,-1.309,.94,1.205,-2.8,-2.76,{notop:1,nc:1}),b(-1.327,-1.309,.94,1.205,-2.602,-2.566,{notop:1,nc:1}),b(-1.327,-1.309,1.135,1.205,-2.8,-2.566,{notop:1,nc:1}),
  c(-.62,-2.728,.062,.9375,1.05,{notop:1}),c(-.95,-2.745,.042,.9375,1.01,{notop:1}),...LEDGES([[.155,-.22],[.31,-.01],[.465,-.22],[.62,-.01],[.775,-.22]],-2.7)];
/* where a stair may stand: top block centre, downhill direction, target height, in group coordinates */
const STAIRS={
  sofa:{h:.53,n:[.13,.26,.395],at:[[-1.982,.52,0,1],[-1.982,.10,0,1],[-1.982,-.30,0,-1],[-1.982,-.62,0,-1],[-1.982,.52,1,0],[-1.982,-.45,1,0]]},
  table:{h:.384,n:[.128,.256],at:[[-1.52,.365,0,1],[-1.52,-1.125,0,-1],[-1.52,.365,1,0],[-1.52,-1.125,1,0],[-1.52,.365,-1,0]]},
  tv:{h:.54,n:[.135,.27,.405],at:[[2.145,.27,0,1],[2.145,.20,0,-1],[2.145,-.90,0,1],[2.145,.25,-1,0],[2.145,-1.0,-1,0],[2.145,-.6,-1,0]]},
  case:{h:.5875,n:[.145,.29,.44],at:[[-1.51,3.745,-1,0],[-1.51,3.745,0,-1],[-1.51,3.745,1,0]]},
};
/* alarm clock places: x,y,z (y<0: use the soft seat surface), yaw it faces, difficulty */
const SPOTS={
  sofa:[[-2.27,-1,-.45,PI/2,2.2],[-2.36,-1,.76,PI/2,2.8],[-2.82,0,-1.10,PI/2,1.9],[-2.80,0,.40,PI/2,1.6]],
  table:[[-1.30,.384,-.62,PI/2,1.8]],
  tv:[[2.40,.54,-1.32,-PI/2,2.8],[2.42,.54,.36,-PI/2,1.7],[2.55,0,-1.1,-PI/2,1.4]],
  case:[[-1.49,.5875,4.0,PI,1.8],[-1.45,1.2275,4.0,PI,1.7],[-1.0,0,4.05,PI,1.4]],
  post:[[2.27,.78,2.22,-PI/2,2.0],[2.09,.035,2.22,-PI/2,1.4]],
  wl:[[-2.985,.9375,3.22,PI/2,2.0],[-2.985,.9375,2.52,PI/2,1.1]],wr:[[2.64,.9375,2.82,-PI/2,1.6]],
  fix:[[-1.70,.9375,-2.68,.3,2.0],[-.80,.9375,-2.70,0,1.1],[.34,0,-2.735,0,1.7]],
};
/* feet of the built-in routes (wall steps, cat tree, the gap behind the curtains): always kept clear and reachable */
/* furniture the cat can jump onto: height, extent of the top, and where its body fits (x0,x1,z0,z1), in group coordinates */
const TOPS=[{g:'sofa',y:.53,at:[-3.02,-2.08,-1.54,.90],lo:.44,hi:.74,c:[-2.38,-2.24,-1.05,.45]},{g:'table',y:.384,at:[-1.94,-1.10,-1.05,.29],lo:.36,hi:.50,c:[-1.32,-1.24,-.64,-.12]},{g:'tv',y:.54,at:[2.24,2.72,-1.47,1.07],lo:.52,hi:.68,c:[2.34,2.38,-1.28,.34]},{g:'post',y:.78,at:[2.16,2.47,2.08,2.62],lo:.76,hi:.92,c:[2.24,2.28,2.28,2.42]}];
const ID=[0,0,0,0,0], WAYS=[['post',2.33,2.72],['post',1.85,2.22],['case',-.475,3.90],['case',-1.0,3.80],['fix',-.22,-2.50],['fix',1.02,-2.60],['wl',-2.78,2.24],['wr',2.43,3.81]];
/* ---- the bedroom, same tables; numbers match bed.py ---- */
const X=(a,d,...r)=>[a-d,a+d,...r], legs=(xs,zs,r,h)=>xs.flatMap(x=>zs.map(z=>c(x,z,r,0,h,{notop:1,thin:1})));
const FURN_B={
  // the cloth hangs down on three sides: it hides her, but the cat's nose fits under it (cloth: no wall for its map)
  bed:[b(-2.70,-.662,.345,.63,-1.462,.262,{notop:1,seat:1,e:2.9,D:6.3}),b(-2.775,-2.69,.24,1.16,-1.46,.26,{notop:1}),b(-2.56,-2.18,.62,.80,-1.30,.10,{notop:1}),
    b(-1.98,-.66,.235,.36,.225,.262,{notop:1,nc:1,cloth:1}),b(-1.98,-.66,.235,.36,-1.462,-1.425,{notop:1,nc:1,cloth:1}),b(-.705,-.665,.235,.36,-1.44,.24,{notop:1,nc:1,cloth:1}),
    ...legs([-2.67,-.81],[-1.32,.12],.034,.345),b(-2.67,-2.13,0,.22,-1.23,-.81,{notop:1}),b(-2.67,-2.13,0,.22,-.71,-.29,{notop:1})],
  nstand:[b(-2.75,-2.31,.49,.52,.43,.85),b(-2.74,-2.32,.22,.25,.44,.84),b(-2.74,-2.32,.25,.49,.4375,.4625,{notop:1}),b(-2.74,-2.32,.25,.49,.8175,.8425,{notop:1}),b(-2.74,-2.72,.25,.49,.45,.83,{notop:1}),b(-2.67,-2.45,.25,.36,.47,.65,{notop:1}),c(-2.57,.67,.12,.52,.77,{notop:1}),...legs([-2.705,-2.355],[.475,.805],.016,.22)],
  desk:[b(2.22,2.78,.705,.74,.525,1.775),b(2.26,2.76,.585,.705,.57,1.01,{notop:1}),b(2.365,2.595,.74,.756,.985,1.315),b(2.60,2.66,.756,.97,.985,1.335,{notop:1}),c(2.62,.85,.045,.74,.86,{notop:1}),c(2.58,1.57,.09,.74,.77),c(2.58,1.57,.02,.77,1.05,{notop:1}),...legs([2.27,2.73],[.58,1.72],.022,.705),
    b(1.78,2.18,.38,.46,.89,1.31),...legs([1.80,2.16],[.91,1.29],.018,.38),b(1.728,1.758,.46,.88,.89,1.31,{notop:1,air:1}),
    ...[[2.42,2.28,.15],[2.66,2.28,.30],[2.66,2.03,.45],[2.43,1.95,.60]].map(([x,z,y])=>b(...X(x,.102),0,y,...X(z,.107),{step:1}))],
  wardrobe:[b(2.22,2.80,.2325,1.54,-2.36,-1.08),b(2.57,2.775,1.54,1.78,-2.17,-1.67,{notop:1}),c(2.62,-1.36,.147,1.54,1.716,{notop:1}),...legs([2.29,2.73],[-2.26,-1.18],.022,.2325),
    ...Array.from({length:9},(_,i)=>{const y=.155+.155*i,z=-1.10+(i%2?.35:.13);return b(2.6,2.8,y-.028,y,z-.1,z+.1,{nc:1,thin:1});})],
  dresser:[b(-2.025,-.875,.72,.75,2.955,3.385),b(-2.025,-.875,.2325,.2625,2.96,3.38),b(-2.025,-1.995,.26,.72,2.96,3.38,{notop:1}),b(-.905,-.875,.26,.72,2.96,3.38,{notop:1}),
    b(-1.45,-.915,.19,.30,2.55,2.95),b(-1.985,-1.45,.185,.20,2.55,2.96),b(-2.01,-1.45,.185,.3075,2.548,2.572,{notop:1}),b(-1.985,-1.97,.185,.31,2.56,2.96,{notop:1}),b(-1.985,-.915,.335,.45,2.68,3.0),b(-1.985,-.915,.485,.60,2.81,3.0),
    b(-1.52,-1.28,.75,.86,3.04,3.26,{notop:1}),b(-1.9,-1.72,.75,.815,3.145,3.275),c(-1.05,3.22,.075,.75,.97,{notop:1}),...legs([-1.965,-.935],[3.01,3.33],.02,.2325)],
  plant:[c(-.12,-2.42,.19,0,.38,{notop:1}),c(-.12,-2.42,.30,.42,1.3,{notop:1,air:1})],
  basket:[c(-2.45,-1.95,.215,0,.26,{notop:1})],
  wl:[...SIDE([[.155,1.94],[.31,1.73],[.465,1.94],[.62,1.73],[.775,1.94]],-2.7),b(-2.8,-2.55,.9025,.9375,2.05,3.35),b(-2.8,-2.55,1.205,1.225,2.76,3.34,{notop:1,nc:1}),b(-2.570,-2.552,.94,1.205,2.765,3.035,{notop:1,nc:1}),b(-2.577,-2.559,.94,1.205,3.31,3.34,{notop:1,nc:1}),b(-2.8,-2.676,.9375,1.07,2.355,2.53,{notop:1})],
};
/* ---- the study, same tables; numbers match study.py ---- */
const LV=[.2675,.5875,.9075,1.2275,1.5475,1.8675,2.1875,2.5075], BZ=[-1.90,-1.3167,-.7333,-.15], NT={notop:1}, TH={notop:1,thin:1}, books=(k,z,l,h=.25)=>b(-2.77,-2.55,LV[k],LV[k]+h,z,z+l,NT);
const FURN_S={
  // solid front, a chest of drawers at either end, a hollow for the knees that opens to the owner's side
  desk:[b(-1.41,-.69,.69,.74,-1.37,.27),b(-.775,-.72,0,.69,-1.37,.27,NT),b(-1.385,-.72,0,.69,-1.36,-.92,NT),b(-1.385,-.72,0,.69,-.18,.26,NT),
    {...b(-1.39,-.75,.835,1.225,-1.17,-1.12,NT),yaw:-.22},{...b(-1.19,-.95,.74,.76,-1.27,-1.09),yaw:-.22},b(-1.09,-1.02,.76,.9,-1.215,-1.18,NT),{...b(-1.36,-1.0,.74,.764,-.9225,-.7975),yaw:-1.32},c(-.83,-.83,.04,.74,.78,NT),b(-1.365,-1.135,.74,.833,.02,.20),c(-.81,-.13,.045,.74,.86,NT),c(-.89,.11,.092,.74,.765),c(-.87,.15,.03,.765,1.10,TH),c(-1.05,-.05,.10,1.15,1.33,TH),
    c(-1.73,-.53,.045,0,.56,NT),...[0,1,2,3,4].map(i=>{const a=i*TAU/5+.3;return c(-1.73+cos(a)*.24,-.53+sin(a)*.24,.028,0,.09,TH);}),b(-1.96,-1.50,.56,.68,-.77,-.29),b(-2.06,-1.93,.76,1.21,-.75,-.31,NT),...[-.272,.272].map(z=>b(-1.86,-1.62,.787,.813,-.53+z-.025,-.53+z+.025,{notop:1,nc:1,thin:1}))],
  case:[...LV.map((y,k)=>b(-2.8,-2.49,y-.035,y,-1.91,k<4?.46:-.14)),...BZ.map((z,k)=>{const q=min(max(z,-1.8825),-.1675);return b(-2.8,-2.49,.245,2.5,q-.0175,q+.0175,NT);}),b(-2.8,-2.5,.245,1.215,.415,.45,NT),b(-2.8,-2.768,.25,2.5,-1.90,-.15,NT),b(-2.8,-2.768,.25,1.22,-.15,.45,NT),
    ...[-1.83,-1.3167,-.7333,-.15,.38].flatMap(z=>[-2.76,-2.54].map(x=>c(x,z,.022,0,.235,TH))),...[0,1,2,3].flatMap(k=>BZ.slice(0,3).map(z=>books(k,z+.02,.53))),b(-2.76,-2.54,LV[0],LV[0]+.22,-.13,.38,NT),c(-2.70,.29,.062,.5875,.70,NT),books(2,-.13,.27),books(2,.14,.26,.11),
    b(-2.76,-2.54,1.2275,1.40,-.12,.01,NT),c(-2.70,.36,.055,1.2275,1.33,NT),...SIDE([[.155,.58],[.31,.79],[.465,.58],[.62,.79],[.775,.58],[.93,.79],[1.085,.58]],-2.7),
    ...[-1.71,-1.33].flatMap(z=>[0,.3,.6,.9].map(y=>c(-2.453+.36*(1-(y+.15)/2.1),z,.03,y,y+.3,TH)))],
  arm:[b(1.86,2.50,.175,.45,.20,.90,{notop:1,seat:1,e:2.9,D:6.3}),b(2.42,2.68,.175,.94,.17,.93,NT),b(1.86,2.56,.175,.57,.105,.275,{notop:1,seat:1,e:3,D:6.3}),b(1.86,2.56,.175,.57,.825,.995,{notop:1,seat:1,e:3,D:6.3}),...legs([1.91,2.53],[.22,.88],.024,.18),b(2.225,2.415,0,.147,1.06,1.28)],
  case2:[b(2.47,2.8,0,2.18,-2.235,-1.165,NT)],
  flamp:[c(2.36,-.42,.10,.62,1.2,NT),...[0,1,2].flatMap(i=>[[0,.2],[.2,.42],[.42,.62]].map(([y0,y1])=>{const a=i*TAU/3+.5,r=.27-.2*(y0+y1)/2;return c(2.36+cos(a)*r,-.42+sin(a)*r,.024,y0,y1,TH);}))],
  cab:[b(-1.90,-.80,.57,.60,-2.78,-2.34),b(-1.90,-.80,.2325,.2625,-2.78,-2.35),...[-1.8875,-1.35,-.8125].map(x=>b(x-.0125,x+.0125,.26,.57,-2.78,-2.36,NT)),b(-1.90,-.80,.26,.57,-2.78,-2.76,NT),b(-1.885,-1.365,.266,.566,-2.364,-2.346,NT),b(-.821,-.803,.266,.566,-2.35,-1.83,{notop:1,nc:1}),b(-1.313,-1.107,.2625,.505,-2.75,-2.51,NT),
    b(-1.79,-1.35,.60,.77,-2.75,-2.41,NT),b(-1.275,-1.105,.60,.665,-2.70,-2.58),c(-.93,-2.64,.095,.60,.82,NT),b(-1.13,-.91,0,.135,-2.30,-2.10),...legs([-1.84,-.86],[-2.72,-2.40],.02,.2325)],
  globe:[c(-2.44,-2.40,.235,.44,.86,NT),...[0,1,2,3].map(i=>{const a=i*PI/2+.4;return c(-2.44+cos(a)*.21,-2.40+sin(a)*.21,.02,0,.62,TH);})],
  plant:FURN_B.plant,basket:[c(-2.45,1.18,.168,0,.28,NT),c(-2.235,1.28,.045,0,.085,TH)],wl:FURN_B.wl,
};
const SCN={
  living:{furn:FURN,fix:FIX,stairs:STAIRS,spots:SPOTS,tops:TOPS,ways:WAYS,lamps:LAMPS,seat:'sofa',c:[-.1,.7],mid:[-.15,.7],
    bx:[-2.8,2.4],bz:[-2.5,3.8],sx:[-2.8,2.45],sz:[-2.5,3.85],ix:[-2.9,2.55],iz:[-2.6,4.0],need:1100,min:1000,
    high:[['table',-1.36,.384,.02],['table',-1.70,.384,-.45],['tv',2.36,.54,-.30],['sofa',-2.24,-1,.05]],sw:['fix',.052,-2.799,0]},
  bed:{furn:FURN_B,seat:'bed',c:[.3,.5],mid:[.45,.6],bx:[-2.5,2.5],bz:[-2.5,3.1],sx:[-2.5,2.5],sz:[-2.5,3.1],ix:[-2.6,2.6],iz:[-2.6,3.2],need:800,min:700,
    fix:[b(.135,.605,0,2.36,-2.663,-2.607,{notop:1,nc:1}),b(1.495,1.965,0,2.36,-2.663,-2.607,{notop:1,nc:1})],
    stairs:{bed:{h:.63,n:[.12,.245,.37,.495],at:[[-.555,-.1,0,-1],[-.555,-1.1,0,1],[-.555,-.6,1,0],[-1.0,.375,-1,0],[-1.0,.375,0,1],[-1.75,.375,1,0],[-1.0,-1.575,-1,0],[-1.0,-1.575,0,-1]]},
      nstand:{h:.52,n:[.13,.26,.39],at:[[-2.19,.66,1,0],[-2.19,.66,0,1],[-2.53,.97,0,1],[-2.53,.97,1,0]]},dresser:{h:.30,n:[.15],at:[[-1.08,2.43,0,-1],[-1.08,2.43,1,0],[-1.3,2.43,0,-1]]}},
    spots:{bed:[[-1.15,-1,-.55,PI/2,2.0],[-1.95,-1,-.15,PI/2,2.2],[-2.45,0,-.76,PI/2,2.4],[-1.1,0,-1.0,PI/2,1.1]],nstand:[[-2.40,.52,.78,PI/2,1.3]],desk:[[2.42,.74,.645,-PI/2,2.0],[2.70,.74,1.68,-PI/2,1.2]],
      dresser:[[-1.22,.75,3.10,PI,1.7],[-1.72,.20,2.78,PI,2.4],[-1.45,0,3.2,PI,1.4]],wardrobe:[[2.36,1.54,-1.45,-PI/2,2.4],[2.55,0,-1.72,-PI/2,1.4]],wl:[[-2.685,.9375,2.92,PI/2,2.0],[-2.685,.9375,2.22,PI/2,1.1]],fix:[[.37,0,-2.735,0,1.7]]},
    tops:[{g:'bed',y:.63,at:[-2.70,-.64,-1.47,.27],lo:.52,hi:.86,c:[-1.35,-1.05,-1.10,-.10],far:1.5},{g:'desk',y:.74,at:[2.20,2.80,.50,1.80],lo:.70,hi:.92,c:[2.36,2.40,.74,1.56],far:1.25}],
    ways:[['desk',2.24,2.30],['wardrobe',2.44,-.97],['fix',1.05,-2.60],['wl',-2.48,1.94]],
    lamps:[['desk',2.58,1.11,1.57],['nstand',-2.57,.91,.67],['fix',.55,2.28,3.23]],
    high:[['bed',-1.1,-1,-.35],['desk',2.38,.74,1.42],['dresser',-1.62,.75,3.05],['nstand',-2.40,.52,.75]],sw:['wl',-2.799,1.73,PI/2],
    // where the projector throws its picture: middle on the wall, direction into the room
    screen:{G:[-1.405,-2.8,0,1],H:[2.8,.33,-1,0],I:[2.8,-1.75,-1,0]}},
  study:{furn:FURN_S,seat:'arm',c:[.3,.5],bx:[-2.5,2.5],bz:[-2.5,3.1],sx:[-2.5,2.5],sz:[-2.5,3.1],ix:[-2.6,2.6],iz:[-2.6,3.2],need:800,min:700,
    fix:[b(.135,.605,0,2.36,-2.663,-2.607,{notop:1,nc:1}),b(1.495,1.965,0,2.36,-2.663,-2.607,{notop:1,nc:1})],
    stairs:{desk:{h:.74,n:[.13,.28,.43,.585],at:[[-.578,-.95,0,1],[-.578,-.34,0,-1],[-.578,-.45,1,0],[-.578,-.42,0,1],[-1.05,.382,1,0],[-1.15,.382,-1,0],[-1.0,.382,0,1],[-1.522,.12,0,1],[-1.522,.12,-1,0]]},
      case:{h:.5875,n:[.145,.29,.44],at:[[-2.388,.12,1,0],[-2.388,.20,0,-1],[-2.388,.05,0,-1]]},arm:{h:.46,n:[.115,.23,.345],at:[[1.748,.50,-1,0],[1.748,.50,0,1],[1.748,.60,0,-1]]},cab:{h:.60,n:[.15,.30,.45],at:[[-1.255,-2.228,-1,0],[-1.255,-2.228,0,1]]}},
    spots:{desk:[[-.80,.74,-.42,PI/2,2.0],[-1.70,.686,-.45,PI/2,1.6],[-.92,0,-.55,-PI/2,1.5]],case:[[-2.62,.5875,.10,PI/2,2.0],[-2.62,1.2275,.17,PI/2,1.9],[-2.66,0,-1.0,PI/2,1.3]],arm:[[2.06,-1,.42,-PI/2,2.2],[2.35,0,.55,-PI/2,1.5]],cab:[[-1.19,.60,-2.45,0,1.4],[-.96,.2625,-2.50,0,2.2]],
      wl:[[-2.685,.9375,2.92,PI/2,2.0],[-2.685,.9375,2.22,PI/2,1.1]],fix:[[.37,0,-2.735,0,1.6]]},
    tops:[{g:'desk',y:.74,at:[-1.43,-.67,-1.39,.29],lo:.70,hi:.92,c:[-1.12,-.98,-.75,-.20],far:1.35},{g:'arm',y:.46,at:[1.84,2.60,.08,1.02],lo:.36,hi:.72,c:[2.04,2.12,.48,.62]}],
    ways:[['case',-2.47,.58],['case',-2.36,-.90],['wl',-2.48,1.94],['fix',1.05,-2.60],['cab',-1.02,-1.97]],
    lamps:[['flamp',2.36,1.44,-.42],['desk',-1.0866,1.2174,-.0684,[-.30,-.80,-.52]],['fix',.55,2.28,3.23]],
    high:[['desk',-.85,.74,-.55],['case',-2.62,1.2275,.2],['cab',-1.2,.60,-2.45],['arm',2.05,-1,.6]],sw:['wl',-2.789,1.73,PI/2],
    big:pick=>[['carton',1],['bag',1],['carton',1],[pick(['tunnel','carton']),1],[pick(['cathouse','bag','tunnel']),.5]],
    first:['standbook','tissue','block'],small:['standbook','standbook','standbook','mugtall','mugtall','block','block','pad','mouse','tissue','slipper','milk']},
};
// small square things on the floor that give way when she leans on them
const MOV=new Set(['block','tissue','milk','standbook']);
export class World{
  constructor(layouts){this.layouts=layouts;this.seatGrid=null;this.dyn=[];}
  xf(g,x,z){const[px,pz,tx,tz,ry]=this.L[g]??ID,dx=x-px,dz=z-pz,C=cos(ry),S=sin(ry);return[tx+dx*C+dz*S,tz-dx*S+dz*C];}
  inv(g,x,z){const[px,pz,tx,tz,ry]=this.L[g],dx=x-tx,dz=z-tz,C=cos(ry),S=sin(ry);return[px+dx*C-dz*S,pz+dx*S+dz*C];}
  /* ---- shape tests ---- */
  loc(q,x,z){const dx=x-q.x,dz=z-q.z;if(!q.yaw)return[dx,dz];const C=q.cs??=cos(q.yaw),S=q.sn??=sin(q.yaw);return[dx*C-dz*S,dx*S+dz*C];}
  inside(q,x,z,r=0){const[u,v]=this.loc(q,x,z);if(q.t==='b')return abs(u)<=q.hx+r&&abs(v)<=q.hz+r;const a=u/(q.hx+r),d=v/(q.hz+r);return a*a+d*d<=1;}
  get S(){return SCN[sceneOf(this.key)];}
  // where a small round thing comes to rest on cloth: on the highest fold under it, a little pressed in
  rest(x,z,r){let h=this.seatAt(x,z);const c=h;for(let a=0;a<8;a++)h=Math.max(h,this.seatAt(x+r*Math.cos(a*PI/4),z+r*Math.sin(a*PI/4)));return Math.max(c,Math.min(h-.002,c+.02));}
  seatAt(x,z){const G=this.seatGrid;if(!G)return .53;const[u,v]=this.inv(this.S.seat,x,z),a=cl((u-G.x0)/G.s,0,G.nx-1.001),d=cl((v-G.z0)/G.s,0,G.nz-1.001),i=floor(a),j=floor(d),f=a-i,g=d-j,k=j*G.nx+i,H=G.h;return(H[k]*(1-f)+H[k+1]*f)*(1-g)+(H[k+G.nx]*(1-f)+H[k+G.nx+1]*f)*g;}
  // the top she is on, if the cat can follow her there, and the place on it closest to her
  topAt(x,y,z){for(const t of this.S.tops){if(y<t.lo||y>t.hi)continue;const[u,v]=this.inv(t.g,x,z),A=t.at,C=t.c;if(u<A[0]||u>A[1]||v<A[2]||v>A[3])continue;const[a,b]=this.xf(t.g,cl(u,C[0],C[1]),cl(v,C[2],C[3]));const e=t.far?this.xf(t.g,cl(u,A[0]+.22,A[1]-.22),cl(v,A[2]+.2,A[3]-.2)):[a,b];return{g:t.g,y:t.y,x:a,z:b,ux:e[0],uz:e[1],far:t.far||1.15,wide:!!t.far};}return null;}
  floorAt(x,z){const R=this.rug;if(!R)return 0;if(this.S===SCN.living)return .022*(1-ss(1.24,1.32,hypot(x-R[0],z-R[1])));const[u,v]=this.inv('rug',x,z),a=max(0,abs(u-.45)-.89),d=max(0,abs(v-.15)-.62);return .024*(1-ss(.13,.17,hypot(a,d)));}
  // which way a thing on a shelf can be pushed so that it drops on open floor where the cat can walk: [direction, way to the edge, landing point]
  brink(x,y,z){let B=null;for(let i=0;i<24;i++){const a=i*TAU/24,s=sin(a),c=cos(a);let e=0;for(let d=.02;d<.50;d+=.02){const p={x:x+s*d,z:z+c*d};if(min(p.x-ROOM.x0,ROOM.x1-p.x,p.z-ROOM.z0,ROOM.z1-p.z)<.05)break;const q={...p};this.push(q,.022,y+.012,y+.07,.01);if(hypot(q.x-p.x,q.z-p.z)>.002)break;if(this.ground(p.x,p.z,y+.01,.004,.02)<y-.12){e=d;break;}}if(!e||(B&&e>=B.e))continue;
      for(const o of[.13,.19,.26]){const X=x+s*(e+o),Z=z+c*(e+o),q={x:X,z:Z};if(this.ground(X,Z,y,.045,.02)>.05||this.isLow(X,Z))continue;this.push(q,.05,.03,y-.02,.01);if(hypot(q.x-X,q.z-Z)>.002)continue;const n=this.near(this.nav,X,Z,.2);if(!n)continue;B={a,e,x:X,z:Z};break;}}return B;}
  // a shelf the cat never gets up to, with such a drop beside it; the pouch stands close to the edge
  ledge(R,K){const T=new Set(this.S.tops.map(t=>t.g)),L=[];for(const g in this.S.spots)if(!T.has(g))for(const[u,y,v]of this.S.spots[g])if(y>.4){const[x,z]=this.xf(g,u,v);if(hypot(x-K.x,z-K.z)<.35&&abs(y-K.y)<.3)continue;const b=this.brink(x,y,z);if(b)L.push([x,y,z,b,g]);}if(!L.length)return null;const G=[...new Set(L.map(q=>q[4]))],k=G[floor(R()*G.length)],M=L.filter(q=>q[4]===k),[x,y,z,b]=M[floor(R()*M.length)],d=max(0,min(.08,b.e-.06));return[x+sin(b.a)*d,y,z+cos(b.a)*d];}
  // highest surface under a small footprint that is not above y+up
  ground(x,z,y,r=.012,up=STEP){let g=this.floorAt(x,z),at=null;for(const q of this.cols){if(q.soft){const[u,v]=this.loc(q,x,z),d=hypot(u,v),h=q.y1*(1-ss(q.hx*.80,q.hx*1.12,d));if(h>g&&h<=y+.075){g=h;at=q;}continue;}if(q.seat){if(q.y0<y+.4&&this.inside(q,x,z,r)){const h=this.seatAt(x,z);if(h>g&&h<=y+up+.03){g=h;at=q;}}continue;}if(q.notop||q.y1<=g||q.y1>y+up)continue;if(this.inside(q,x,z,r)){g=q.y1;at=q;}}this.on=at;return g;}
  // the open end of a tent-like book, a step ahead: she ducks by herself
  tent(x,z,yaw){for(const q of this.cols)if(q.tent){const[u,v]=this.loc(q,x,z),a=yaw-(q.yaw||0);if(abs(u)<.045&&abs(v)<q.hz+.085&&abs(cos(a))>.80&&(abs(v)<q.hz||v*cos(a)<0))return true;}return false;}
  ceil(x,z,y,r=.03){let h=9;for(const q of this.cols){if(q.soft||q.air)continue;if(q.y0>y+.03&&q.y0<h&&this.inside(q,x,z,r))h=q.y0;}return h;}
  // push a standing cylinder out of everything; returns the last thing touched with its outward normal
  push(p,r,y0,y1,up=STEP,skip=null){let hit=null;for(let it=0;it<3;it++){let any=0;for(const q of this.cols){if(q.soft||q.air||q===skip||(skip&&q.mov===skip)||q.y1<=y0+up||q.y0>=y1)continue;if(q.seat&&y0>.40)if(y0+up+.03>=this.seatAt(p.x,p.z))continue;const[u,v]=this.loc(q,p.x,p.z);let nx=0,nz=0,d=0;
        if(q.t==='b'){const a=q.hx-abs(u),e=q.hz-abs(v);if(a<=-r||e<=-r)continue;if(a>0||e>0){if(a<e){nx=u<0?-1:1;d=a+r;}else{nz=v<0?-1:1;d=e+r;}}else{const l=hypot(a,e);if(l>=r)continue;nx=(u<0?-1:1)*-a/l;nz=(v<0?-1:1)*-e/l;d=r-l;}}
        else{const a=u/(q.hx+r),e=v/(q.hz+r),l=sqrt(a*a+e*e);if(l>=1)continue;let gx=a/(q.hx+r),gz=e/(q.hz+r),m=hypot(gx,gz)||1;if(m<1e-6){gx=1;m=1;}nx=gx/m;nz=gz/m;d=(1-l)*min(q.hx,q.hz)+(1-l)*r;}
        const C=q.yaw?q.cs:1,S=q.yaw?q.sn:0,wx=nx*C+nz*S,wz=-nx*S+nz*C;p.x+=wx*(d+1e-5);p.z+=wz*(d+1e-5);hit={q,nx:wx,nz:wz};any=1;}
      const e=r+.005;if(p.x<ROOM.x0+e){p.x=ROOM.x0+e;hit??={nx:1,nz:0};}if(p.x>ROOM.x1-e){p.x=ROOM.x1-e;hit??={nx:-1,nz:0};}if(p.z<ROOM.z0+e){p.z=ROOM.z0+e;hit??={nx:0,nz:1};}if(p.z>ROOM.z1-e){p.z=ROOM.z1-e;hit??={nx:0,nz:-1};}if(!any)break;}return hit;}
  // first hit of a segment, 0..1 (1 = clear). pad widens the shapes; sight=true ignores thin legs and leaves
  ray(a,d,pad=0,sight=false,balls=true,cam=false){let best=1;for(const q of this.cols){if(cam&&(q.nc||q.thin||q.air||q.g==='rug'||!(q.g in this.L||q.g==='fix')))continue;if(sight&&(q.air||q.thin||q.soft))continue;const[ox,oz]=this.loc(q,a.x,a.z),C=q.yaw?q.cs:1,S=q.yaw?q.sn:0,dx=d.x*C-d.z*S,dz=d.x*S+d.z*C;let t0=0,t1=best;
        {const v=d.y||1e-9,p=(q.y0-pad-a.y)/v,e=(q.y1+pad-a.y)/v;t0=max(t0,min(p,e));t1=min(t1,max(p,e));if(t0>=t1)continue;}
        if(q.t==='b'){let ok=1;for(const[o,v,h]of[[ox,dx,q.hx+pad],[oz,dz,q.hz+pad]]){const w=abs(v)<1e-9?1e-9:v,p=(-h-o)/w,e=(h-o)/w;t0=max(t0,min(p,e));t1=min(t1,max(p,e));if(t0>=t1){ok=0;break;}}if(!ok)continue;}
        else{const X=q.hx+pad,Z=q.hz+pad,A=dx*dx/X/X+dz*dz/Z/Z||1e-12,B=ox*dx/X/X+oz*dz/Z/Z,Q=ox*ox/X/X+oz*oz/Z/Z-1,D=B*B-A*Q;if(D<0)continue;const s=sqrt(D);t0=max(t0,(-B-s)/A);t1=min(t1,(-B+s)/A);if(t0>=t1)continue;}
        if(t0<best)best=t0;}
    if(balls)for(const o of this.balls){const ox=a.x-o.x,oy=a.y-o.y,oz=a.z-o.z,r=o.r+pad,A=d.x*d.x+d.y*d.y+d.z*d.z,B=ox*d.x+oy*d.y+oz*d.z,Q=ox*ox+oy*oy+oz*oz-r*r,D=B*B-A*Q;if(D<0||Q<0)continue;const t=(-B-sqrt(D))/A;if(t>0&&t<best)best=t;}
    return best;}
  /* ---- random room ---- */
  gen(seed,layout){const R=rng(seed);for(let k=0;k<60;k++){const L=layout||KEYS[floor(R()*KEYS.length)];if(this.build(R,L))return this;}throw new Error('no room');}
  build(R,L){this.key=L;this.main0=undefined;const S=this.S,{furn:FURN,fix:FIX,stairs:STAIRS,spots:SPOTS,ways:WAYS}=S,bedr=S===SCN.bed;Object.assign(ROOM,ROOMS[this.scene]);this.L=this.layouts[L];this.cols=[];this.balls=[];this.props=[];this.movs=[];this.moved=0;this.stairs=[];this.items=[];this.hides=[];const pick=a=>a[floor(R()*a.length)],range=(a,d)=>a+(d-a)*R();
    this.rug=[this.L.rug[2],this.L.rug[3]];
    for(const g in FURN)for(const q of FURN[g]){const[x,z]=this.xf(g,q.x,q.z);let ry=this.L[g][4];const n={...q,x,z,g};if(q.t==='b'||q.hx!==q.hz)n.yaw=ry+q.yaw;this.cols.push(n);}
    for(const q of FIX)this.cols.push({...q,g:'fix'});
    const keep=[]; // circles that must stay clear
    if(FURN.flamp){const q=FURN.flamp[0];keep.push([...this.xf('flamp',q.x,q.z),.34]);} // a way through under the floor lamp
    const free=(x,z,r,m=0)=>{if(x<ROOM.x0+r||x>ROOM.x1-r||z<ROOM.z0+r||z>ROOM.z1-r)return false;for(const q of this.cols){if(q.y0>.36)continue;if(q.g==='rug')continue;if(this.inside(q,x,z,r+m))return false;}for(const o of this.balls)if(hypot(o.x-x,o.z-z)<o.r+r+m)return false;for(const k of keep)if(hypot(k[0]-x,k[1]-z)<k[2]+r)return false;return true;};
    this.free=free;
    const put=(P,x,z,yaw,o={})=>{const cs=cos(yaw),sn=sin(yaw),y=o.y??this.flat(x,z,P.r);const e={geo:P.geo,x,z,yaw,y,r:P.r,name:o.name,hide:P.hide},mv=MOV.has(o.name);(mv?this.movs:this.props).push(e);for(const q of P.col)this.cols.push({...q,x:x+q.x*cs+q.z*sn,z:z-q.x*sn+q.z*cs,yaw:q.t==='c'&&q.hx===q.hz?0:q.yaw+yaw,y0:q.y0+(q.y0>.001?y:0),y1:q.y1+y,soft:P.soft,small:P.small,g:o.name,mov:mv?e:undefined});if(mv){e.own=this.cols.slice(-P.col.length).map((q,i)=>({q,x:P.col[i].x,z:P.col[i].z,y0:P.col[i].y0,y1:P.col[i].y1}));e.col=P.hull?{...P.hull,x,z,yaw,y0:0,y1:y+P.hull.y1}:e.own[0].q;e.h=e.col.y1-y;}return e;};
    // stairs first: every raised place gets one
    for(const g in STAIRS){const T=STAIRS[g],w=.215;let ok=0;const cand=[...T.at].map(a=>[R(),a]).sort((a,d)=>a[0]-d[0]);for(const[,[x,z,dx,dz]]of cand){const n=T.n.length,P=T.n.map((h,i)=>{const k=n-1-i;return[x+dx*k*(w+.004),z+dz*k*(w+.004),h];});const W=P.map(([a,d,h])=>[...this.xf(g,a,d),h]);
        const lo=W[0],dir=this.xf(g,x+dx,z+dz).map((v,i)=>v-this.xf(g,x,z)[i]);const bad=W.some(([a,d])=>{if(a<ROOM.x0+.11||a>ROOM.x1-.11||d<ROOM.z0+.11||d>ROOM.z1-.11)return true;return this.cols.some(q=>{if(q.g===g&&(q.y0>.12||(g==='case'&&!q.thin)))return false;return this.inside(q,a,d,.112);});});if(bad)continue;const ax=lo[0]+dir[0]*.26,az=lo[1]+dir[1]*.26;if(!free(ax,az,.09))continue;
        const yaw=this.L[g][4];for(const[a,d,h]of W){const s=step(R,h);put(s,a,d,yaw,{name:'step',y:0});}this.stairs.push({g,x:ax,z:az,top:W[n-1]});keep.push([ax,az,.14]);ok=1;break;}
      if(!ok)return false;}
    for(const[g,x,z]of WAYS)keep.push([...this.xf(g,x,z),.13]);
    // big hiding places, mostly along the walls with the opening toward the room
    const big=S.big?S.big(pick).map(([k,p])=>[k,p===1||R()<p]):bedr?[['laundry',1],['carton',1],['bag',1],[pick(['tunnel','carton']),1],[pick(['cathouse','bag','tunnel']),R()<.5]]:[['carton',1],['cathouse',1],['bag',1],[pick(['tunnel','carton']),1],[pick(['tunnel','bag','carton']),R()<.5]];
    for(const[k,on]of big){if(!on)continue;const P=MAKE[k](R);let done=0;for(let i=0;i<90&&!done;i++){const x=range(ROOM.x0+P.r*.8,ROOM.x1-P.r*.8),z=range(ROOM.z0+P.r*.8,ROOM.z1-P.r*.8),wall=min(x-ROOM.x0,ROOM.x1-x,z-ROOM.z0,ROOM.z1-z);if(i<60&&wall>1.1&&k!=='tunnel')continue;if(!free(x,z,P.r*.86,.05))continue;const yaw=atan2(S.c[0]-x+range(-.8,.8),S.c[1]-z+range(-.8,.8));if(!free(x+sin(yaw)*.42,z+cos(yaw)*.42,.10))continue;if(P.even&&[-.36,0,.36].some(d=>[-.13,0,.13].some(a=>abs(this.floorAt(x+a*cos(yaw)+d*sin(yaw),z-a*sin(yaw)+d*cos(yaw))-this.floorAt(x,z))>.003)))continue;/* level ground, on or off the rug */const e=put(P,x,z,yaw,{name:k});keep.push([x+sin(yaw)*.40,z+cos(yaw)*.40,.14]);if(P.open===2)keep.push([x-sin(yaw)*.46,z-cos(yaw)*.46,.12]);for(const[a,d,f]of P.hide)this.hides.push({x:x+a*cos(yaw)+d*sin(yaw),z:z-a*sin(yaw)+d*cos(yaw),yaw,k,y:e.y+f});done=1;}if(!done&&k==='cathouse')return false;}
    // cover in the middle of the room, so that crossing it is not a run over open ground
    {const L=Object.keys(COVER).map(k=>[R(),k]).sort((a,d)=>a[0]-d[0]).slice(0,4),P0=[];for(const[,k]of L){const P=COVER[k](R);for(let t=0;t<70;t++){const a=R()*TAU,q=.25+1.35*sqrt(R()),x=(S.mid||this.rug)[0]+cos(a)*q,z=(S.mid||this.rug)[1]+sin(a)*q*1.15;if(P0.some(o=>hypot(o[0]-x,o[1]-z)<.85)||!free(x,z,P.r+.04,.06))continue;put(P,x,z,R()*TAU,{name:k});P0.push([x,z]);if(k==='stool'||k==='arch')this.hides.push({x,z,yaw:0,k});break;}}if(P0.length<3)return false;}
    // balls
    const nb=3+floor(R()*3),bk=['beach','yarn','felt','beach'];for(let i=0;i<nb;i++){const B=BALLS[bk[floor(R()*4)]](R);for(let t=0;t<60;t++){const x=range(...S.bx),z=range(...S.bz);if(free(x,z,B.r+.05,.05)){this.balls.push({...B,x,z,y:B.r+this.floorAt(x,z),vx:0,vz:0,q:[0,0,0,1],q0:R()*6});break;}}}
    // low cover: just big enough for her
    const smalls=S.small||(bedr?['block','slipper','slipper','clothes','clothes','clothes','sockball','tissue','mugtall','standbook','standbook','milk','mouse','pad']:['block','block','block','slipper','tissue','milk','mugtall','bowl','standbook','standbook','mouse','pad']);const n=9+floor(R()*4);const cl0=[];for(let i=0;i<n;i++){const k=i<3?(S.first||(bedr?['slipper','clothes','standbook']:['block','tissue','standbook']))[i]:pick(smalls);const P=MAKE[k](R);for(let t=0;t<50;t++){const x=range(...S.sx),z=range(...S.sz);if(!free(x,z,P.r+.03,.05))continue;if(cl0.some(q=>hypot(q[0]-x,q[1]-z)<.55))continue;const yaw=k==='slipper'?range(-1,1):R()*TAU;put(P,x,z,yaw,{name:k});cl0.push([x,z]);
        if(k==='slipper'){const s2=MAKE.slipper(R),q=[x+cos(yaw)*.16,z-sin(yaw)*.16];if(free(...q,.12,.0))put(s2,...q,yaw+range(-.4,.4),{name:k});}
        if(k==='block'&&R()<.6){const s2=MAKE.block(R),a=R()*TAU,q=[x+cos(a)*.21,z+sin(a)*.21];if(free(...q,.09,.0))put(s2,...q,R()*TAU,{name:k});}break;}}
    // navigation
    this.nav=this.grid(.08,.105,q=>!q.cloth&&q.y0<.30&&q.y1>.05);this.navG=this.grid(.06,.040,q=>q.y0<.075&&q.y1>.04);
    const rugC=this.near(this.nav,this.rug[0],this.rug[1]);if(!rugC)return false;const main=this.flood(this.nav,rugC);if(main.n<S.need)return false;this.main=main;
    // alarm clock: hard places preferred, always one that can be reached on foot
    const reach=this.flood(this.navG,this.near(this.navG,this.rug[0],this.rug[1]));this.reach=reach;const okG=(x,z)=>{const n=this.near(this.navG,x,z,.16);return n&&reach.d[n[1]*this.navG.nx+n[0]]>=0;};for(const s of this.stairs)if(!okG(s.x,s.z))return false;
    for(const[g,x,z]of WAYS)if(!okG(...this.xf(g,x,z)))return false;
    const C=[];for(const g in SPOTS)for(let[x,y,z,a,w]of SPOTS[g]){const[X,Z]=this.xf(g,x,z),Y=y<0?this.seatAt(X,Z):y;if(Y<.05&&!okG(X,Z))continue;if(Y>.13){const s=this.stairs.find(s=>s.g===g);if(s&&hypot(s.top[0]-X,s.top[1]-Z)<.42&&Y<.6)w*=.25;}C.push({x:X,y:y<0?this.rest(X,Z,.055):Y,z:Z,yaw:a+(this.L[g]??ID)[4],w,g});}for(const h of this.hides)if(h.k!=='stool'&&h.k!=='arch'&&okG(h.x,h.z))C.push({x:h.x,y:h.y,z:h.z,yaw:h.yaw,w:1.1});
    let s=C.reduce((a,q)=>a+q.w,0)*R(),K=C[0];for(const q of C){s-=q.w;if(s<=0){K=q;break;}}{const P=ITEMS.clock();this.clock={...K,geo:P.geo,r:P.r};this.cols.push({...P.col[0],x:K.x,z:K.z,y0:K.y,y1:K.y+.125,notop:1,small:1,g:'clock'});}
    // the player starts far from the clock, at the edge of the room, next to some cover
    const F=[];const G=this.navG;for(let j=0;j<G.nz;j++)for(let i=0;i<G.nx;i++){if(reach.d[j*G.nx+i]<0)continue;const x=G.x0+i*G.s,z=G.z0+j*G.s;if(!free(x,z,.10))continue;const wall=min(x-ROOM.x0,ROOM.x1-x,z-ROOM.z0,ROOM.z1-z);if(wall>.9||wall<.14)continue;F.push([hypot(x-K.x,z-K.z)+R()*.8,x,z]);}
    if(F.length<20)return false;F.sort((a,d)=>d[0]-a[0]);const sp=F[floor(R()*F.length*.10)];this.start={x:sp[1],z:sp[2],yaw:atan2(this.rug[0]-sp[1],this.rug[1]-sp[2])};if(sp[0]<2.6)return false;
    // the cat starts in the middle, away from her
    const A=[];const N=this.nav;for(let j=0;j<N.nz;j++)for(let i=0;i<N.nx;i++){if(main.d[j*N.nx+i]<0||N.low[j*N.nx+i])continue;const x=N.x0+i*N.s,z=N.z0+j*N.s,d=hypot(x-this.start.x,z-this.start.z);if(d<2.1||!free(x,z,.24))continue;if(min(x-ROOM.x0,ROOM.x1-x,z-ROOM.z0,ROOM.z1-z)<.6)continue;A.push([x,z]);}if(A.length<10)return false;const q=pick(A);this.catStart={x:q[0],z:q[1],yaw:R()*TAU};
    // useful things: a random few, lying around
    const some=(L,n)=>L.map(k=>[R(),k]).sort((a,d)=>a[0]-d[0]).slice(0,n).map(a=>a[1]),kinds=[...some(['remote','phone','laser'],R()<.5?1:2),...some(['can','bubble','nip'],2)];this.bub=new Bubbles();
    const high=S.high;
    const spot=(r,far)=>{for(let t=0;t<200;t++){const x=range(...S.ix),z=range(...S.iz);if(!free(x,z,r,.03)||!okG(x,z))continue;/* not across the edge of the rug: half of it would sink in */if([[.12,0],[-.12,0],[0,.12],[0,-.12]].some(([a,d])=>abs(this.floorAt(x+a,z+d)-this.floorAt(x,z))>.004))continue;const d=hypot(x-this.start.x,z-this.start.z);if(d<far||hypot(x-K.x,z-K.z)<.5)continue;if(this.items.some(i=>hypot(i.x-x,i.z-z)<(t<120?1.0:.55)))continue;return[x,this.floorAt(x,z),z];}return null;};
    for(const k of kinds){const P=ITEMS[k]();let p=null;const down=k==='can';if(k==='nip'){p=this.ledge(R,K);if(p&&this.items.some(i=>hypot(i.x-p[0],i.z-p[2])<.3))p=null;if(!p)continue;/* no good shelf: no catnip this time */}else if(!down&&R()<.30){const h=pick(high),[X,Z]=this.xf(h[0],h[1],h[3]);if(hypot(X-K.x,Z-K.z)>.3&&!this.items.some(i=>hypot(i.x-X,i.z-Z)<.4))p=[X,h[2]<0?this.rest(X,Z,.035):h[2],Z];}p??=spot(.10,.5);if(!p)return false;const e={k,geo:P.geo,x:p[0],y:p[1],z:p[2],yaw:R()*TAU,r:P.r,parts:P.parts,wait:0,run:0};this.items.push(e);if(down){e.col={...P.col[0],x:e.x,z:e.z,y0:e.y,y1:e.y+P.col[0].y1,small:1,g:k};this.cols.push(e.col);}}
    // a wind-up robot on the floor, and the switch of the wall lamp above the second wall step
    {const P=ITEMS.robot(),p=spot(.09,.6);if(!p)return false;const e={k:'robot',geo:P.geo,parts:P.parts,x:p[0],y:p[1],z:p[2],yaw:R()*TAU,r:P.r,run:0,wind:0};this.items.push(e);e.col={...P.col[0],x:e.x,z:e.z,y0:e.y,y1:e.y+.13,small:1,g:'robot'};this.cols.push(e.col);const W=ITEMS.light(),[g,x0,z0,a]=S.sw,[x,z]=this.xf(g,x0,z0);this.items.push({k:'light',geo:W.geo,parts:W.parts,x,y:.31,my:.43,z,yaw:a+(this.L[g]??ID)[4],r:W.r});}
    // every lamp has its own brightness; now and then one is out, but one is always bright enough to see by
    {const a=[0,1,2].map(()=>.15+.95*R());if(R()<.45)a[floor(R()*3)]=0;const m=a.indexOf(max(...a));a[m]=max(a[m],1+.2*R());this.lamps=a;this.wallLamp=a[2]||.95;}
    this.phone=null;if(kinds.includes('phone')){const P=ITEMS.landline();let p=null;if(!p){const q=spot(.15,1.2);if(!q)return false;p=[...q,atan2(this.rug[0]-q[0],this.rug[1]-q[2])];}this.phone={x:p[0],y:p[1],z:p[2],yaw:p[3],geo:P.geo,r:P.r};this.cols.push({...P.col[0],x:p[0],z:p[2],yaw:p[3],y0:p[1],y1:p[1]+.10,notop:1,small:1,g:'phone'});}
    this.placeTv();const{x:tx,z:tz}=this.tv,tvD=bedr?.52:S===SCN.study?1.5:.85;if(bedr)keep.push([tx+this.tv.nx*.4,tz+this.tv.nz*.4,.3]);{const f=this.near(this.nav,tx+this.tv.nx*tvD,tz+this.tv.nz*tvD,.8);if(!f)return false;this.tv.sx=this.nav.x0+f[0]*this.nav.s;this.tv.sz=this.nav.z0+f[1]*this.nav.s;}
    // refresh the cat's map now that the phone and clock stand
    this.nav=this.grid(.08,.105,q=>!q.cloth&&q.y0<.30&&q.y1>.05);this.main=this.flood(this.nav,this.near(this.nav,this.catStart.x,this.catStart.z));return this.main.n>S.min;}
  // the real living room, before and after the dream
  get scene(){return sceneOf(this.key);}
  bare(L){this.bub=new Bubbles();this.key=L;Object.assign(ROOM,ROOMS[this.scene]);this.L=this.layouts[L];this.cols=[];this.balls=[];this.props=[];this.movs=[];this.moved=0;this.items=[];this.hides=[];this.stairs=[];this.phone=null;this.rug=[this.L.rug[2],this.L.rug[3]];const F=this.S.furn;for(const g in F)for(const q of F[g]){const[x,z]=this.xf(g,q.x,q.z),n={...q,x,z,g};if(q.t==='b'||q.hx!==q.hz)n.yaw=this.L[g][4]+q.yaw;this.cols.push(n);}this.clock={};this.placeTv();return this;}
  // the telly, or the picture the projector throws on the bedroom wall
  placeTv(){const s=this.S.screen?.[this.key];if(s){this.tv={x:s[0],y:1.35,z:s[1],nx:s[2],nz:s[3]};return;}if(this.scene==='study'){const[x,z]=this.xf('desk',-1.07,-1.15),a=this.L.desk[4]-.22;this.tv={x,y:1.03,z,nx:sin(a),nz:cos(a)};return;}const[tx,tz]=this.xf('tv',2.50,-.42),ty=this.L.tv[4];this.tv={x:tx,z:tz,y:.99,nx:-cos(ty),nz:sin(ty)};}
  /* ---- light ---- */
  // how much lamp light falls on a point: 1 is well lit, below about .2 is a dark corner
  light(x,y,z){let s=0;if(!this.lamps)return 1;for(let k=0;k<3;k++){const v=this.lamps[k];if(v<.02)continue;const[g,a,h,c,ax]=this.S.lamps[k],[X,Z]=this.xf(g,a,c),d={x:X-x,y:h-y,z:Z-z},q=d.x*d.x+d.y*d.y+d.z*d.z,n=sqrt(q),e=min(.5,.25/n);d.x*=1-e;d.y*=1-e;d.z*=1-e;const o=this.ray({x,y,z},d,0,true);let cone=1;if(ax){const[p,r]=this.xf(g,a+ax[0],c+ax[2]);cone=.06+.94*ss(.50,.72,((x-X)*(p-X)+(y-h)*ax[1]+(z-Z)*(r-Z))/n);}s+=v*cone*(o>=.99?1:.10)*3.4*max(.25,d.y/n+.2)/(q+.4);}return s;}
  toggleLamp(){const on=this.lamps[2]<.02;if(!on)this.wallLamp=this.lamps[2];this.lamps[2]=on?this.wallLamp:0;return on;}
  // the robot marches on, turning a little when something is in its way
  march(o,dt){o.run=max(0,o.run-dt);const v=.28*min(1,o.run*2),p={x:o.x+sin(o.yaw)*v*dt,z:o.z+cos(o.yaw)*v*dt},hit=this.push(p,.042,o.y,o.y+.12,.03,o.col);if(hit){const s=hit.nx*cos(o.yaw)-hit.nz*sin(o.yaw);o.yaw+=dt*2.2*(s>=0?1:-1);}o.x=p.x;o.z=p.z;o.y=this.ground(o.x,o.z,o.y,.02,.03);o.col.x=o.x;o.col.z=o.z;o.col.y0=o.y;o.col.y1=o.y+.13;}
  /* ---- small boxes she can push along ---- */
  // points round the outline of a box or a disc, no more than 4 cm apart
  rim(q,x,z,yaw){const O=[],C=cos(yaw),S=sin(yaw),at=(u,v)=>O.push([x+u*C+v*S,z-u*S+v*C]);if(q.t!=='b'){for(let i=0;i<12;i++)at(q.hx*cos(i*PI/6),q.hz*sin(i*PI/6));return O;}const a=q.hx-.003,b=q.hz-.003,n=Math.ceil(a/.02),m=Math.ceil(b/.02);for(let i=0;i<n;i++)for(const s of[-1,1])at(s*a*(2*i/n-1),s*b);for(let i=0;i<m;i++)for(const s of[-1,1])at(-s*a,s*b*(2*i/m-1));return O;}
  // can box m stand there? what it already touches only counts when it would get closer
  fits(m,x,z,yaw){const P=this.rim(m.col,x,z,yaw),me={...m.col,x,z,yaw,cs:cos(yaw),sn:sin(yaw)},R=hypot(me.hx,me.hz);if(P.some(([a,d])=>a<ROOM.x0+.004||a>ROOM.x1-.004||d<ROOM.z0+.004||d>ROOM.z1-.004))return false;
    for(const q of this.cols){if(q.mov===m||q.air||q.g==='rug'||q.y0>=m.y+m.h-.004||q.y1<=m.y+.004)continue;const f=q.soft?.85:1,l=hypot(q.x-x,q.z-z);if(l>R+hypot(q.hx,q.hz)*f)continue;const s=q.soft?{...q,hx:q.hx*f,hz:q.hz*f}:q;if(!P.some(p=>this.inside(s,...p))&&!this.inside(me,q.x,q.z)&&!this.rim(s,q.x,q.z,q.yaw||0).some(p=>this.inside(me,...p)))continue;if(l>hypot(q.x-m.x,q.z-m.z)+1e-6&&!this.apart(m,s))continue;return false;}return true;}
  apart(m,q){const P=this.rim(m.col,m.x,m.z,m.yaw);return!P.some(p=>this.inside(q,...p))&&!this.inside(m.col,q.x,q.z)&&!this.rim(q,q.x,q.z,q.yaw||0).some(p=>this.inside(m.col,...p));}
  // push box m by d along (nx,nz), leaning on it at (px,pz): off the middle it also turns. false when something is in the way
  shove(m,nx,nz,d,px,pz,cat=null){const q=m.col,x=m.x+nx*d,z=m.z+nz*d,tq=(pz-m.z)*nx-(px-m.x)*nz,w=m.yaw+max(-.6,min(.6,tq/(q.hx*q.hx+q.hz*q.hz)*.55*q.hx))*d/q.hx;let yaw=w;if(!this.fits(m,x,z,w)){yaw=m.yaw;if(!this.fits(m,x,z,yaw))return false;}
    const me={...q,x,z,yaw,cs:cos(yaw),sn:sin(yaw)};if(cat&&cat.base<.05)for(const o of[-.10,.02,.14])if(this.inside(me,cat.root.x+sin(cat.root.yaw)*o,cat.root.z+cos(cat.root.yaw)*o,.07))return false;
    // loose things in front are pushed along, unless they are stuck
    const go=[];for(const o of this.items){if(o.taken||o.col||o.drop||o.k==='light'||o.y>.08||!this.inside(me,o.x,o.z,.035))continue;const p={x:o.x+nx*d,z:o.z+nz*d},a={...p};this.push(p,.03,o.y+.01,o.y+.05,.01,m);if(hypot(p.x-a.x,p.z-a.z)>.001)return false;go.push([o,a]);}
    for(const b of this.balls){if(!this.inside(me,b.x,b.z,b.r*.9))continue;const s=max(.10,d*70);b.by=cat?'girl':'cat';b.vx=nx*s;b.vz=nz*s;const p={x:b.x+nx*d,z:b.z+nz*d};this.push(p,b.r*.96,0,b.r*1.9,.02,m);b.x=p.x;b.z=p.z;if(this.inside(me,b.x,b.z,b.r*.55))return false;}
    for(const[o,a]of go){const y=this.floorAt(a.x,a.z);if(o.mesh){o.mesh.position.x=a.x;o.mesh.position.z=a.z;o.mesh.position.y+=y-o.y;}o.x=a.x;o.z=a.z;o.y=y;}
    m.x=q.x=x;m.z=q.z=z;m.yaw=q.yaw=yaw;q.cs=me.cs;q.sn=me.sn;let y=this.floorAt(x,z);for(const[a,b]of this.rim({t:'b',hx:q.hx,hz:q.hz},x,z,yaw))y=max(y,this.floorAt(a,b));m.y=y;q.y1=y+m.h;if(q!==m.own[0].q)for(const w of m.own){const c=w.q;c.x=x+w.x*me.cs+w.z*me.sn;c.z=z-w.x*me.sn+w.z*me.cs;c.yaw=yaw;c.cs=me.cs;c.sn=me.sn;c.y0=w.y0>.001?y+w.y0:0;c.y1=y+w.y1;}this.moved=.2;return true;}
  // once they rest, or now and then on the way, the cat learns the new paths; boxes never wall a part of the room off for good
  settle(dt){if(!this.moved)return false;this.mt=(this.mt||0)+dt;this.moved-=dt;if(this.moved>0&&this.mt<.6)return false;this.moved=max(0,this.moved);this.mt=0;const F=q=>!q.cloth&&q.y0<.30&&q.y1>.05,C=this.catStart,go=f=>{this.nav=this.grid(.08,.105,f);this.main=this.flood(this.nav,this.near(this.nav,C.x,C.z));};this.main0??=this.main.n;go(F);if(this.main.n<this.main0*.94)go(q=>F(q)&&!q.mov);return true;}
  flat(x,z,r){return max(this.floorAt(x,z),this.floorAt(x+r*.6,z),this.floorAt(x-r*.6,z),this.floorAt(x,z+r*.6),this.floorAt(x,z-r*.6));}
  /* ---- grids ---- */
  grid(s,r,solid){const nx=floor((ROOM.x1-ROOM.x0)/s)-1,nz=floor((ROOM.z1-ROOM.z0)/s)-1,G={s,nx,nz,x0:ROOM.x0+s,z0:ROOM.z0+s,b:new Uint8Array(nx*nz),low:new Uint8Array(nx*nz)};const mark=(q,a,v,rr)=>{const R=hypot(q.hx,q.hz)+rr,i0=max(0,floor((q.x-R-G.x0)/s)),i1=min(nx-1,floor((q.x+R-G.x0)/s)+1),j0=max(0,floor((q.z-R-G.z0)/s)),j1=min(nz-1,floor((q.z+R-G.z0)/s)+1);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(this.inside(q,G.x0+i*s,G.z0+j*s,rr))a[j*nx+i]=v;};
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=G.x0+i*s,z=G.z0+j*s;if(min(x-ROOM.x0,ROOM.x1-x,z-ROOM.z0,ROOM.z1-z)<r)G.b[j*nx+i]=1;}
    for(const q of this.cols){if(q.air||q.soft)continue;if(solid(q))mark(q,G.b,1,q.small?r*.62:q.thin?r*.7:r);else if(!q.cloth&&q.y0>=.30&&q.y0<.56)mark(q,G.low,1,r+.06);}return G;}
  near(G,x,z,lim=9){const ci=(x-G.x0)/G.s,cj=(z-G.z0)/G.s;let B=null,bd=lim/G.s;const I=Math.round(ci),J=Math.round(cj),m=Math.ceil(min(bd,26));for(let j=max(0,J-m);j<=min(G.nz-1,J+m);j++)for(let i=max(0,I-m);i<=min(G.nx-1,I+m);i++){if(G.b[j*G.nx+i])continue;if(G===this.nav&&this.main&&this.main.G===G&&this.main.d[j*G.nx+i]<0)continue;const d=hypot(i-ci,j-cj);if(d<bd){bd=d;B=[i,j];}}return B;}
  flood(G,c){const d=new Int16Array(G.nx*G.nz).fill(-1);if(!c)return{d,n:0};const Q=[c[1]*G.nx+c[0]];d[Q[0]]=0;for(let h=0;h<Q.length;h++){const k=Q[h],i=k%G.nx,j=(k-i)/G.nx;for(const[a,e]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+a,y=j+e;if(x<0||y<0||x>=G.nx||y>=G.nz)continue;const m=y*G.nx+x;if(d[m]<0&&!G.b[m]){d[m]=d[k]+1;Q.push(m);}}}return{d,n:Q.length,G};}
  // A*-free: a flood from the goal, then the straightest visible point along the way
  route(ax,az,bx,bz,avoidLow=false){const G=this.nav,a=this.near(G,ax,az),e=this.near(G,bx,bz);if(!a||!e)return null;const D=new Float32Array(G.nx*G.nz).fill(1e9),Q=[[],[],[],[]];let cur=0,cnt=1;const s=e[1]*G.nx+e[0],goal=a[1]*G.nx+a[0];D[s]=0;Q[0].push(s);let step=0;while(cnt>0){const L=Q[cur%4];if(!L.length){cur++;if(++step>4000)break;continue;}const k=L.pop();cnt--;if(floor(D[k])<cur-0)continue;if(k===goal)break;const i=k%G.nx,j=(k-i)/G.nx;for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){if(!u&&!v)continue;const x=i+u,y=j+v;if(x<0||y<0||x>=G.nx||y>=G.nz)continue;const m=y*G.nx+x;if(G.b[m]||(u&&v&&(G.b[j*G.nx+x]||G.b[y*G.nx+i])))continue;const w=D[k]+(u&&v?1.414:1)+(avoidLow&&G.low[m]?1.4:0);if(w<D[m]-1e-3){D[m]=w;Q[floor(w)%4].push(m);cnt++;}}}
    if(D[goal]>=1e9)return null;const P=[];let k=goal;for(let n=0;n<600;n++){const i=k%G.nx,j=(k-i)/G.nx;P.push([G.x0+i*G.s,G.z0+j*G.s]);if(k===s)break;let bm=-1,bv=D[k];for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){const x=i+u,y=j+v;if(x<0||y<0||x>=G.nx||y>=G.nz)continue;const m=y*G.nx+x;if(u&&v&&(G.b[j*G.nx+x]||G.b[y*G.nx+i]))continue;if(D[m]<bv){bv=D[m];bm=m;}}if(bm<0)break;k=bm;}
    const O=[];let c=0;while(c<P.length-1){let n=min(P.length-1,c+40);while(n>c+1&&!this.clear(P[c],P[n]))n--;O.push(P[n]);c=n;}if(!O.length)O.push(P[0]);O.len=D[goal]*G.s;return O;}
  clear(a,e){const G=this.nav,n=Math.ceil(hypot(e[0]-a[0],e[1]-a[1])/(G.s*.5));for(let i=1;i<n;i++){const t=i/n,x=Math.round((a[0]+(e[0]-a[0])*t-G.x0)/G.s),z=Math.round((a[1]+(e[1]-a[1])*t-G.z0)/G.s);if(G.b[z*G.nx+x])return false;}return true;}
  isLow(x,z){const G=this.nav,i=Math.round((x-G.x0)/G.s),j=Math.round((z-G.z0)/G.s);return i>=0&&j>=0&&i<G.nx&&j<G.nz&&!!G.low[j*G.nx+i];}
  roam(R){const G=this.nav;for(let t=0;t<200;t++){const i=floor(R()*G.nx),j=floor(R()*G.nz),k=j*G.nx+i;if(this.main.d[k]<0||G.low[k])continue;const x=G.x0+i*G.s,z=G.z0+j*G.s;if(this.free(x,z,.17))return[x,z];}return[this.catStart.x,this.catStart.z];}
  /* ---- rolling balls ---- */
  rollBalls(dt,ev){for(const o of this.balls){const sp=hypot(o.vx,o.vz);if(sp<.004){o.vx=o.vz=0;o.roll=0;continue;}const n=Math.ceil(sp*dt/.02);for(let i=0;i<n;i++){const h=dt/n,px=o.x,pz=o.z;o.x+=o.vx*h;o.z+=o.vz*h;const hit=this.push(o,o.r*.96,.0,o.r*1.9,.02);if(hit){const vn=o.vx*hit.nx+o.vz*hit.nz;if(vn<0){o.vx-=1.55*vn*hit.nx;o.vz-=1.55*vn*hit.nz;if(-vn>.1)ev?.(o,-vn);}}
        for(const e of this.balls)if(e!==o){const dx=o.x-e.x,dz=o.z-e.z,d=hypot(dx,dz)||1e-5,m=o.r+e.r;if(d<m){const a=dx/d,g=dz/d;o.x+=a*(m-d);o.z+=g*(m-d);const vn=(o.vx-e.vx)*a+(o.vz-e.vz)*g;if(vn<0){e.by=o.by;const j=-.85*vn;o.vx+=a*j;o.vz+=g*j;e.vx-=a*j;e.vz-=g*j;}}}
        const dx=o.x-px,dz=o.z-pz,l=hypot(dx,dz);if(l>1e-7){const a=l/o.r*.5,s=sin(a)/l,w=cos(a),x=dz*s,z=-dx*s,[bx,by,bz,bw]=o.q;o.q=[w*bx+x*bw-z*by,w*by+z*bx-x*bz,w*bz+z*bw+x*by,w*bw-x*bx-z*bz];const m=hypot(...o.q);o.q=o.q.map(v=>v/m);}}
      const f=Math.exp(-dt*(.42+(this.floorAt(o.x,o.z)>.01?.35:0))),drag=max(0,1-.05*dt/max(sp,.01));o.vx*=f*drag;o.vz*=f*drag;o.y=o.r+this.floorAt(o.x,o.z);}}
}
