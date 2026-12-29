// 所有材質的 GLSL。房間 = 預先烘焙的真實光照 + 貓的即時陰影；貓 = 即時雙燈光照的毛髮著色。
import { NR, NPART } from './catmodel.js';
import { weak } from './quality.js';
// phones and weak graphics chips look a shadow up fewer times per pixel
const PH=weak||typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches,[Sa,Sb,Sc,Sd]=PH?[6,9,5,7]:[8,12,7,9];
export const LIGHTS = /*glsl*/`
uniform vec3 uLP[3];        // lamp positions (floor lamp, table lamp, wall lamp)
uniform vec4 uFan;          // ceiling fan: centre and angle
uniform vec3 uWarm;         // warm white
uniform highp sampler2D uShA; uniform mat4 uShM[6]; uniform float uShOn; uniform float uShD[6]; uniform float uShR[2]; // one sheet of 3x2 maps; 0-2: around the cat, 3-5: around the player
uniform highp samplerCube uCu0,uCu1,uCu2;  // everything that stands still, seen from each lamp
uniform vec4 uTv; uniform vec3 uTvN,uTvC; uniform float uCov;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 vogel(int i,float n,float a){float r=sqrt((float(i)+.5)/n),t=float(i)*2.399963+a;return r*vec2(cos(t),sin(t));}
float shTap(int k,vec2 uv){return texture(uShA,(clamp(uv,.0015,.9985)+vec2(k%3,k/3))/vec2(3.,2.)).r;}
float li1(float x){ return 1.5*x/(1.+.32*x); } // a lamp very close by must not burn her out
// the turning blades, worked out from where the ray from the lamp crosses the fan: soft edges come from the size of the bulb
float fanSh(int k,vec3 P){ vec3 L=uLP[k]; float a=L.y-uFan.y,b=P.y-uFan.y; if(a*b>=0.)return 1.; float t=a/(a-b); vec2 q=mix(L.xz,P.xz,t)-uFan.xz; float r=length(q); if(r>.76)return 1.; float w=.010+.055*(1.-t),an=mod(atan(q.y,q.x)-uFan.w+.7854,1.5708)-.7854; float m=(1.-smoothstep(-w,w,abs(r*sin(an))-mix(.040,.072,smoothstep(.12,.62,r))))*smoothstep(.10-w,.10+w,r)*(1.-smoothstep(.66-w,.66+w,r)); return 1.-.90*max(m,1.-smoothstep(.09-w,.09+w,r)); }
bool shUv(int k,vec3 wp,out vec2 uv){vec4 q=uShM[k]*vec4(wp,1.);uv=q.xy/q.w*.5+.5;return q.w>0.&&uv.x>0.&&uv.y>0.&&uv.x<1.&&uv.y<1.;}
// percentage-closer soft shadow: penumbra widens with distance from the caster, like a real lampshade
float oneShadow(int k,vec3 wp,float bias,float size,float maxR){ vec2 uv; if(!shUv(k,wp,uv))return 1.; float R=uShR[k/3];
  float D0=uShD[k],d=distance(wp,uLP[k%3])-bias-D0,a=ign(gl_FragCoord.xy)*6.283,bs=0.,bn=0.;size*=R;maxR*=R;float sr=maxR*.8;
  for(int i=0;i<${Sa};i++){float z=shTap(k,uv+vogel(i,${Sa}.,a)*sr); if(z<d){bs+=z;bn+=1.;}}
  if(bn<.5)return 1.; bs/=bn; float r=clamp(size*(d-bs)/(bs+D0),.0025*R,maxR),s=0.;
  for(int i=0;i<${Sb};i++) s+=step(d,shTap(k,uv+vogel(i,${Sb}.,a)*r)); return s/${Sb}.; }
float catShadow(int k,vec3 wp,float bias,float size,float maxR){ if(uShOn<.5) return 1.; return fanSh(k,wp)*min(oneShadow(k,wp,bias,size,maxR),oneShadow(k+3,wp,min(bias,.004),size,maxR)); }
float cuTap(int k,vec3 d){return k==0?texture(uCu0,d).r:k==1?texture(uCu1,d).r:texture(uCu2,d).r;}
float cubeShadow(int k,vec3 wp,float bias,float r,int n){ if(uShOn<.5) return 1.; vec3 d=wp-uLP[k]; float L=length(d); d/=L; vec3 t=normalize(cross(d,vec3(.31,.2,.93))),b=cross(d,t); float a=ign(gl_FragCoord.xy)*6.283,s=0.; for(int i=0;i<n;i++){vec2 v=vogel(i,float(n),a)*r; s+=step(L-bias,cuTap(k,d+t*v.x+b*v.y));} return s/float(n); }
float cubeSoft(int k,vec3 wp,float bias){ if(uShOn<.5) return 1.; vec3 d=wp-uLP[k]; float L=length(d); d/=L; vec3 t=normalize(cross(d,vec3(.31,.2,.93))),b=cross(d,t); float a=ign(gl_FragCoord.xy)*6.283,s=0.,bs=0.,bn=0.;
  int n=k==2?5:${Sc},m=k==2?6:${Sd}; for(int i=0;i<n;i++){vec2 v=vogel(i,float(n),a)*.035;float z=cuTap(k,d+t*v.x+b*v.y);if(z<L-bias){bs+=z;bn+=1.;}} if(bn<.5)return 1.; if(bn>float(n)-.5)return 0.; bs/=bn; float r=clamp(.10*(L-bs)/bs/L,.0025,.045);
  for(int i=0;i<m;i++){vec2 v=vogel(i,float(m),a)*r;s+=step(L-bias,cuTap(k,d+t*v.x+b*v.y));} return s/float(m); }
vec3 tvLight(vec3 P,vec3 N){ if(uTv.w<.002)return vec3(0.); vec3 L=uTv.xyz-P; float d2=dot(L,L)+.9; L/=sqrt(d2); return uTvC*uTv.w*clamp(dot(N,L)*.75+.25,0.,1.)*clamp(dot(-L,uTvN)*1.2,0.,1.)/d2; }
// cheaper lookup for the fur itself, which covers many overlapping fragments
float smallShadow(int k,vec3 wp,float bias,float r,int n){ vec2 uv; if(!shUv(k,wp,uv))return 1.; float d=distance(wp,uLP[k%3])-bias-uShD[k],a=ign(gl_FragCoord.xy)*6.283,s=0.; for(int i=0;i<n;i++) s+=step(d,shTap(k,uv+vogel(i,float(n),a)*r*uShR[k/3])); return s/float(n); }
float furShadow(int k,vec3 wp,float bias){ return fanSh(k,wp)*min(min(smallShadow(k,wp,bias,.011,k==2?3:5),smallShadow(k+3,wp,bias,.011,k==2?2:3)),cubeShadow(k,wp,.03,.010,k==2?2:4)); }
`;
const RIG = /*glsl*/`
uniform highp sampler2D uB;   // skeleton texture: one row per part, 3 texels per ring
uniform float uS;             // cat units -> metres
uniform float uTime;
uniform vec4 uLidA[2],uLidB[2];
vec4 bt(int j,int k,int row){return texelFetch(uB,ivec2(j*3+k,row),0);}
void tubePoint(vec3 root,int row,out vec3 P,out vec3 N,out vec3 T,out vec3 A){
  float x=root.z*float(${NR-1}); int i=int(min(floor(x),float(${NR-2}))); float f=x-float(i);
  vec4 a0=bt(i,0,row),a1=bt(i+1,0,row),b0=bt(i,1,row),b1=bt(i+1,1,row),c0=bt(i,2,row),c1=bt(i+1,2,row);
  vec4 a=mix(a0,a1,f),b=mix(b0,b1,f),c=mix(c0,c1,f); T=normalize(a1.xyz-a0.xyz+c.xyz*1e-6);
  P=a.xyz+b.xyz*root.x*a.w+c.xyz*root.y*b.w; float rx=max(a.w,1e-4),ry=max(b.w,1e-4);
  N=normalize(normalize(b.xyz*root.x*ry+c.xyz*root.y*rx)-T*c.w); A=normalize(cross(T,N)); T=normalize(cross(N,A)); }
mat4 partM(int row){vec4 a=bt(0,0,row),b=bt(0,1,row),c=bt(0,2,row);return transpose(mat4(a,b,c,vec4(0,0,0,1)));}
// eyelid opening. q: -1..1 eye coords (x>0 = outer corner). A=(top,bottom,tilt,topCurve) B=(bottomCurve,..)
vec2 lids(vec2 q,vec4 A,vec4 B){float o=1.-q.x*q.x; return vec2(A.x+A.z*q.x+A.w*(o-.5),A.y+B.y*q.x+B.x*(o-.5));}
`;
const FURLIT = /*glsl*/`
uniform vec3 uAmbUp,uAmbDn; uniform vec3 uLI; uniform vec3 uRim;
vec3 furShade(vec3 P,vec3 N,vec3 T,vec3 V,vec3 alb,float occ,float spec,float t){
  float nv=clamp(dot(N,V),0.,1.); vec3 col=vec3(0.);
  for(int k=0;k<3;k++){ if(uLI[k]<.04)continue; vec3 L=uLP[k]-P; float d2=dot(L,L); L/=sqrt(d2); float sh=furShadow(k,P,.035);
    float nl=dot(N,L); float dif=clamp((nl+.30)/1.30,0.,1.); dif*=dif*.4+.6;
    vec3 H=normalize(L+V); float th=dot(T,H),s=sqrt(max(0.,1.-th*th)); float sp=pow(s,22.)*.075+pow(s,120.)*.17;
    float back=pow(clamp(dot(-V,L)*.5+.5,0.,1.),3.)*pow(1.-nv,2.2)*1.6;   // light glowing through the fur edge
    vec3 I=uWarm*li1(uLI[k]/d2)*mix(.12,1.,sh);
    col+=I*(alb*dif+spec*sp*(.35+.65*t)*clamp(nl*1.6+.35,0.,1.)*vec3(.070,.098,.150)+uRim*back*(.25+.75*t)*1.15); }
  col+=alb*tvLight(P,N)*.8; vec3 amb=mix(uAmbDn,uAmbUp,N.y*.5+.5)*uCov; col=col*occ+amb*alb*occ*occ+amb*uRim*pow(1.-nv,3.)*.75*t*occ; return col; }
`;
export const bodyVS = `
in vec4 aA,aB,aC; out vec3 vP,vN,vT; out float vCol; uniform float uInflate;
${RIG}
void main(){ int part=int(aA.w+.5); vec3 P,N,T,A;
  if(aB.w<.5){ tubePoint(aA.xyz,part,P,N,T,A);} else { mat4 M=partM(part); P=(M*vec4(aA.xyz,1.)).xyz; N=normalize(mat3(M)*aB.xyz); T=normalize(cross(N,vec3(.3,.1,1.))); }
  P+=N*uInflate; vP=P;vN=N;vT=T;vCol=aC.w; gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`;
export const bodyFS = `
precision highp float; in vec3 vP,vN,vT; in float vCol; out vec4 o; ${LIGHTS} ${FURLIT}
void main(){ vec3 V=normalize(cameraPosition-vP),N=normalize(vN); float inner=step(.5,vCol)*step(vCol,1.5),pad=step(1.5,vCol);
  vec3 alb=vec3(.0055,.0078,.0140); float occ=.8; if(inner>.5){alb=vec3(.27,.062,.040);occ=.8; if(dot(N,V)<0.)N=-N;} if(pad>.5){alb=vec3(.50,.17,.19);occ=.95;}
  o=vec4(furShade(vP,N,normalize(vT),V,alb,occ,inner>.5?.25:.4,.4),1.); }`;
export const depthFS = `precision highp float; in vec3 vP; out vec4 o; uniform vec3 uFrom; uniform float uD0; void main(){o=vec4(distance(vP,uFrom)-uD0,0.,0.,1.);}`;
export const strandVS = `
in vec4 aA,aB,aC,aD; out vec3 vP,vN,vT; out vec3 vI; uniform vec3 uWind; uniform float uWid;
${RIG}
void main(){ int part=int(aA.w+.5); vec3 P,N,T,A,C; float t=position.y,len=aC.w,kind=aB.w,vis=1.;
  if(kind<.5){ tubePoint(aA.xyz,part,P,N,T,A); C=normalize(T*aB.x+A*aB.y); }
  else { mat4 M=partM(part); mat3 R=mat3(M); P=(M*vec4(aA.xyz,1.)).xyz; N=normalize(R*aB.xyz); C=R*aC.xyz; C=normalize(C-N*dot(C,N)*.8);
    if(kind>1.5&&kind<2.5){ int e=part-13; vec2 q=vec2(e==0?aA.x:-aA.x,aA.y); vec2 l=lids(q,uLidA[e],uLidB[e]); float up=q.y-l.x,dn=l.y-q.y; float shut=1.-smoothstep(.04,.12,l.x-l.y); vis=step(mix(.05,.21,shut),max(up,dn)); P+=N*.05*uS; C=normalize(R*vec3(aC.x,(up>dn?.95:-.95),-.2)); C=normalize(C-N*dot(C,N)*.8); } }
  float r1=aD.y,r2=aD.w; vec3 w=vec3(sin(r2*91.),cos(r1*77.),sin(r1*53.+r2*20.));
  vec3 d0=normalize(N*aD.z*1.25+C+w*.17); vec3 sway=uWind*(.6+.8*r1)+w*.02*sin(uTime*1.7+r2*30.);
  float L=len*uS*vis; vec3 bend=(C*.45-N*aD.z*.25+vec3(0.,-.20,0.)+sway)*L;
  vec3 c=P+d0*L*t+bend*t*t, tan=normalize(d0*L+2.*bend*t+N*1e-6), V=normalize(cameraPosition-c), S=normalize(cross(tan,V));
  float wd=aD.x*uWid*uS*(t<.01?.75:1.)*pow(1.-t*.985,.62)*vis; vec3 p=c+S*position.x*wd;
  vP=p; vT=tan; vN=normalize(N*1.0+S*position.x*.55+w*.13+tan*.12); vI=vec3(t,part>8&&part<13?min(1.,r1*.5+.75):r1,kind>2.5?1.:0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
export const strandFS = `
precision highp float; in vec3 vP,vN,vT,vI; out vec4 o; ${LIGHTS} ${FURLIT}
void main(){ vec3 V=normalize(cameraPosition-vP); float t=vI.x,r=vI.y;
  vec3 root=vec3(.0040,.0055,.0095),mid=mix(vec3(.0050,.0068,.0115),vec3(.0085,.0120,.0205),r),tip=mix(vec3(.0075,.0110,.0195),vec3(.0175,.0260,.0460),r*r);
  vec3 alb=mix(mix(root,mid,smoothstep(0.,.45,t)),tip,smoothstep(.45,1.,t)); if(vI.z>.5)alb=vec3(.62,.42,.34);
  float occ=mix(.22,1.,smoothstep(0.,.75,t)); o=vec4(furShade(vP,normalize(vN),normalize(vT),V,alb,occ,1.,t),1.); }`;
/* ---- eyes: one ellipsoid; the shell version draws the lids ---- */
export const eyeVS = `out vec3 vP,vN; out vec3 vQ; uniform float uGrow; void main(){ vQ=normalize(position); vec3 p=position*uGrow; vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vN=normalize(transpose(inverse(mat3(modelMatrix)))*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;
export const eyeFS = `
precision highp float; in vec3 vP,vN,vQ; out vec4 o; uniform int uE; uniform float uSide,uIsLid; uniform vec4 uPup,uPup2; uniform vec4 uLidA[2],uLidB[2]; uniform float uShine,uHappy; ${LIGHTS} ${FURLIT}
vec2 lids(vec2 q,vec4 A,vec4 B){float o=1.-q.x*q.x; return vec2(A.x+A.z*q.x+A.w*(o-.5),A.y+B.y*q.x+B.x*(o-.5));}
void main(){ vec3 V=normalize(cameraPosition-vP),N=normalize(vN); vec2 q=vec2(vQ.x*uSide,vQ.y); if(vQ.z<-.2)discard; vec2 l=lids(q,uLidA[uE],uLidB[uE]); float up=q.y-l.x,dn=l.y-q.y,lid=max(up,dn);
  if(uIsLid>.5){ if(lid<0.&&l.x>l.y)discard; vec3 c=furShade(vP,N,normalize(cross(N,vec3(1.,0.,0.))),V,vec3(.0070,.0100,.0180),.85,.6,.5);
    float open=l.x-l.y; if(open<.10){ float e=abs(q.y-(l.x+l.y)*.5); c=mix(c,uWarm*mix(vec3(.34,.33,.34),vec3(.95,.86,.72),uHappy)*(uAmbUp.r*2.+.12),(1.-smoothstep(.030+.055*uHappy,.055+.060*uHappy,e))*smoothstep(.10,.03,open)*smoothstep(.98,.8,abs(q.x))); }
    o=vec4(c,1.); return; }
  // matte, evenly lit sclera: no gloss and almost no normal-dependent shading, so the eye reads as a drawn shape
  vec3 col=vec3(0.); for(int k=0;k<3;k++){if(uLI[k]<.04)continue; vec3 L=uLP[k]-vP;float d2=dot(L,L);L/=sqrt(d2);col+=uWarm*li1(uLI[k]/d2)*mix(.56,clamp((dot(N,L)+.6)/1.6,0.,1.),.14);}
  col=col*.62+mix(uAmbDn,uAmbUp,.6)*.95; col=mix(col,vec3(dot(col,vec3(.3,.5,.2))),.35);
  float edge=min(-up,-dn); float ao=mix(.66,1.,smoothstep(0.,.13,-up)); vec3 alb=vec3(.93);
  vec2 g=(vQ.xy-uPup.xy)/uPup.zw; float sl=uPup2.x; float pd=pow(pow(abs(g.x),mix(2.,1.15,sl))+pow(abs(g.y),mix(2.,1.35,sl)),mix(.5,.8,sl)); float fw=fwidth(pd); float pm=1.-smoothstep(1.-fw,1.+fw,pd);
  vec3 c=col*alb*ao; vec3 iris=col*vec3(.007,.008,.012); c=mix(c,iris,pm);
  float big=uPup2.y; vec2 hq=(vQ.xy-uPup.xy)/uPup.zw; float h1=1.-smoothstep(.24,.29,length((hq-vec2(-.34,.40)))),h2=1.-smoothstep(.10,.15,length(hq-vec2(.32,-.38))); c+=h1*big*pm*col*.9;
  c+=mix(vec3(.40,.47,.20),vec3(.0),pm)*uShine*(.55+.45*smoothstep(1.1,.2,length(vQ.xy-uPup.xy))); c*=smoothstep(-.01,.03,edge); o=vec4(c,1.); }`;
/* ---- mouth patch ---- */
// whiskers on an iPhone: never thinner than the picture can show, or they break up into dots
export const whiskVS=`in float aT; uniform float uBufH; out vec2 vQ; out vec3 vP,vN; void main(){vQ=position.xy;float s=length(modelMatrix[0].xyz),r=.0095*(1.-pow(aT,1.6)*.92);vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);
 float z=-(viewMatrix*w).z,m=.68*2.*z/(projectionMatrix[1][1]*uBufH);w.xyz+=vN*max(0.,m*(1.-.25*aT)-r*s);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const mouthVS=`out vec2 vQ; out vec3 vP,vN; void main(){vQ=position.xy;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
export const mouthFS=`
precision highp float; in vec2 vQ; in vec3 vP,vN; out vec4 o; uniform vec4 uM1,uM2; ${LIGHTS} ${FURLIT}
// uM1=(curve,width,open,wShape) uM2=(smirk,fang,grin,unused)
float ul(float x){float u=clamp(abs(x)/uM1.y,0.,1.); return -.385-uM1.w*.085*sin(3.1416*min(u*1.25,1.))+uM1.x*u*u*.30+uM2.x*x*.32;}
void main(){ vec2 q=vQ; float w=uM1.y,u=abs(q.x)/w,y0=ul(q.x),e=.004,s=(ul(q.x+e)-ul(q.x-e))/(2.*e),aa=fwidth(q.y)*1.1+.002;
  float dl=abs(q.y-y0)/sqrt(1.+s*s); if(u>1.){vec2 c=vec2(sign(q.x)*w,ul(w*sign(q.x)));dl=distance(q,c);} float lw=.0125*(1.-.35*min(u,1.)); float line=1.-smoothstep(lw,lw+aa,dl);
  float ph=abs(q.x)+max(0.,0.); if(q.y<-.20&&q.y>y0) line=max(line,(1.-smoothstep(.009,.009+aa,ph))*step(-.40,q.y));
  float amb=dot(mix(uAmbDn,uAmbUp,.5),vec3(.33)); vec3 L=vec3(0.); for(int k=0;k<3;k++){if(uLI[k]<.04)continue; vec3 l=uLP[k]-vP;float d2=dot(l,l);L+=uWarm*li1(uLI[k]/d2)*clamp((dot(normalize(vN),l/sqrt(d2))+.4)/1.4,0.,1.);} L=L*.6+amb;
  vec4 c=vec4(L*vec3(.50,.40,.34),line);
  float op=uM1.z,yl=min(y0,y0+uM1.w*.085*(sin(3.1416*min(u*1.25,1.))-1.)*smoothstep(0.,.12,op)*(1.-u*u))-op*pow(max(0.,1.-u*u),.62); float ins=op>.004&&u<1.?smoothstep(0.,aa,y0-q.y)*smoothstep(0.,aa,q.y-yl):0.;
  if(ins>0.){ float dep=clamp((y0-q.y)/max(op,.01),0.,1.); vec3 m=mix(vec3(.025,.006,.010),vec3(.045,.009,.013),dep);
    float tw=.082,tx=(fract(q.x/tw+.5)-.5)*tw; float th=min(op*.80,.17); float teeth=uM2.z*step(q.y,y0)*smoothstep(-aa,aa,q.y-(y0-th*(1.-.55*pow(abs(tx)/(tw*.5),2.)))); teeth*=smoothstep(.003,.003+aa,tw*.5-abs(tx)); m=mix(m,vec3(.90,.88,.80),clamp(teeth,0.,1.));
    c=mix(c,vec4(L*m*1.1,1.),ins); c.rgb=mix(c.rgb,L*vec3(.05,.035,.035),line*step(.5,ins)*.6); }
  for(int k=0;k<2;k++){ float sx=k==0?1.:-1.,fx=sx*w*.60,f=uM2.y; float yb=ul(fx); float hh=.20*f; float xx=(q.x-fx)/.050,yy=(yb-q.y)/max(hh,.001); float fg=(f>.02)?smoothstep(0.,aa/.05,(1.-pow(clamp(yy,0.,1.),1.3))-abs(xx))*step(0.,yy)*step(yy,1.):0.; c=mix(c,vec4(L*vec3(.92,.90,.84)*(1.-.25*abs(xx)),1.),fg); }
  if(c.a<.01)discard; o=c; }`;
export const solidFS=`
precision highp float; in vec3 vP,vN; out vec4 o; uniform vec3 uCol; uniform float uGloss; ${LIGHTS} ${FURLIT}
void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);vec3 c=mix(uAmbDn,uAmbUp,N.y*.5+.5)*uCol;for(int k=0;k<3;k++){if(uLI[k]<.04)continue; vec3 L=uLP[k]-vP;float d2=dot(L,L);L/=sqrt(d2);vec3 I=uWarm*li1(uLI[k]/d2);float nl=clamp((dot(N,L)+.3)/1.3,0.,1.);vec3 H=normalize(L+V);c+=I*(uCol*nl*.7+uGloss*pow(max(dot(N,H),0.),70.));}
 c+=uCol*pow(1.-clamp(dot(N,V),0.,1.),2.5)*.10; o=vec4(c,1.);}`;
/* ---- nose: painted, not lit like plastic. Nearly flat light, brush-mixed tones, dry-brush grain, no highlight ---- */
export const noseFS=`
precision highp float; in vec2 vQ; in vec3 vP,vN; out vec4 o; uniform sampler2D uBrush; ${LIGHTS} ${FURLIT}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
void main(){ vec3 V=normalize(cameraPosition-vP),N=normalize(vN); vec2 q=vQ/.158; float a=.38+.5*q.x; // strokes fan out from the tip
  vec2 b=mat2(cos(a),sin(a),-sin(a),cos(a))*q; float st=vn(b*vec2(17.,3.4))*.62+vn(b*vec2(37.,6.)+7.)*.38-.5, bl=vn(q*3.1+3.)-.5, gr=texture(uBrush,vQ*5.5).r-.832, w=st*.34+bl*.22;
  vec3 c=vec3(.660,.235,.245);
  c=mix(c,vec3(.470,.125,.165),smoothstep(-.06,.12,-q.y-.10+.14*abs(q.x)+w*1.1)*.80);          // shaded lower part
  c=mix(c,vec3(.800,.365,.330),smoothstep(-.03,.10,.17-length((q-vec2(-.24,.17))*vec2(.50,1.25))+w*.60)*.50); // dry, warm light patch
  c*=1.+st*.40+bl*.14+gr*1.0;
  float rim=1.-clamp(dot(N,V),0.,1.); c=mix(c,vec3(.270,.062,.092),smoothstep(.34,.80,rim+w*.40)*.75);    // soft drawn edge
  vec3 L=vec3(0.); for(int k=0;k<3;k++){if(uLI[k]<.04)continue; vec3 l=uLP[k]-vP;float d2=dot(l,l);L+=uWarm*li1(uLI[k]/d2)*mix(.50,clamp((dot(N,l/sqrt(d2))+.6)/1.6,0.,1.),.28);}
  o=vec4((L*.72+mix(uAmbDn,uAmbUp,.6)*.95)*c,1.); }`;
/* ---- room ---- */
export const roomVS=`uniform vec4 uPad; in vec2 uv1; out vec2 vU,vL; out vec3 vP,vN; void main(){vU=uv;vL=uv1;vec4 w=modelMatrix*vec4(position,1.);if(w.y<.085){float d=distance(w.xz,uPad.xy);if(d<.235){w.y*=1.-uPad.w*(1.-.55*d/uPad.z);w.xz+=(w.xz-uPad.xy)*uPad.w*.10*step(.006,w.y);}}vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
export const roomFS=`
precision highp float; in vec2 vU,vL; in vec3 vP,vN; out vec4 o; ${LIGHTS}
uniform vec3 uTint; uniform float uRough,uSpec,uHas,uUvS,uEnvOn,uKind; uniform sampler2D uTex,uLmI,uLmJ,uLmD,uLmW,uFab; uniform vec3 uLW; uniform float uFill,uEnvK; uniform vec3 uKd; uniform vec2 uLmS; uniform samplerCube uEnv; uniform vec3 uBox0,uBox1,uEnvP; uniform vec4 uOcc[14]; uniform vec4 uDot; uniform sampler2D uAO; uniform float uTime; uniform vec3 uGlow;
uniform float uHole,uShift,uWpS; uniform vec3 uInk1,uInk2; uniform vec4 uCut; float cutAt(vec3 P){ if(uCut.w<.5)return 1.; vec3 a=uCut.xyz-cameraPosition,p=P-cameraPosition; float L=length(a),t=dot(p,a)/L; if(t>L-.042||t<-.10)return 1.; float r=length(p-a*(t/L)),R=mix(.10,.085,clamp(t/L,0.,1.)); { vec3 c=cameraPosition,q=max(c-uBox1,uBox0-c); R*=1.+4.2*smoothstep(-.10,.06,max(q.x,q.z)); } return smoothstep(R*.72,R,r); }
void cutaway(vec3 P){ float k=cutAt(P); if(k<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; }
void main(){ if(uHole>.5){ vec3 c=cameraPosition; if(((c.z<uBox0.z&&vP.z<uBox0.z+.036)||(c.z>uBox1.z&&vP.z>uBox1.z-.036)||(c.x<uBox0.x&&vP.x<uBox0.x+.036)||(c.x>uBox1.x&&vP.x>uBox1.x-.036)))discard; cutaway(vP); } vec3 N=normalize(vN),V=normalize(cameraPosition-vP); 
  vec3 tx=uHas>.5?texture(uTex,vU+vec2(uShift,0.)).rgb:vec3(1.); vec3 alb=uTint*tx;
  if(uKind>2.5&&uKind<3.5){ vec2 p=vec2(abs(N.x)>.5?vP.z:vP.x,.07-vP.y)*uWpS; vec3 k=texture(uTex,p).rgb; tx=vec3(.80+.35*(texture(uFab,p*2.3).r-.69)); alb=mix(mix(uTint,uInk1,k.r),uInk2,k.g)*tx; } // printed paper
  if(N.y>.7&&vP.y<.05){ float n1=texture(uFab,vP.xz*9.).r-.69,n2=texture(uFab,vP.zx*23.+.3).r-.69,near=1.-smoothstep(.5,1.6,distance(cameraPosition,vP)); alb*=1.+near*(uRough>.9?(n1*.5+n2*1.0):(texture(uFab,vec2(vP.x*2.2,vP.z*26.)).r-.69)*.9); } // close-up fibre and grain
  vec3 li=texture(uLmI,vL).rgb; li*=li*uLmS.x; vec3 lj=texture(uLmJ,vL).rgb; lj=lj*lj+2e-4; li*=uFill*dot(lj,uLW)/(lj.r+lj.g+lj.b); // share of each lamp in the bounced light
  vec3 ld=vec3(texture(uLmD,vL).rg,texture(uLmW,vL).r); ld*=ld*uLmS.y*uLW*uKd;
  bool head=uKind>4.5; if(head){ li=mix(vec3(.125,.10,.075),vec3(.17,.145,.115),N.y*.5+.5)*(.40+.55*dot(uLW,vec3(.40,.28,.32)))*mix(1.5,.7,vL.x); for(int k=0;k<3;k++){vec3 L=uLP[k]-vP;float d2=dot(L,L);ld[k]=uLW[k]*uKd[k]*1.15/(d2+.45)*clamp((dot(N,L)/sqrt(d2)+.55)/1.55,0.,1.)*(1.-vL.x);} ld.y+=vL.x*uLW.y*uKd.y*mix(5.,2.6,vL.y); }
  float ao=1.; if(vP.y<1.2&&!head) for(int i=0;i<14;i++){vec3 d=uOcc[i].xyz-vP;float d2=dot(d,d),r=uOcc[i].w;ao*=1.-.88*clamp(max(dot(N,d)/sqrt(d2)*.9+.1,0.)*r*r/d2,0.,1.);}
  if(N.y>.7&&vP.y<.05)ao*=texture(uAO,(vP.xz-uBox0.xz)/(uBox1.xz-uBox0.xz)).r;
  vec3 sh=vec3(1.); float lt=.008+.03*(ld.x+ld.y+ld.z); for(int k=0;k<3;k++)if(ld[k]>lt)sh[k]=mix(1.,min(catShadow(k,vP,.006,.10,.045),head?1.:cubeSoft(k,vP,.012)),smoothstep(lt,lt*2.,ld[k]));
  float dk=(dot(ld,sh)+.015)/(ld.x+ld.y+ld.z+.015); li*=mix(.50,1.,dk); // the lamps also fill the room by bouncing, so a shadow dims that share too
  vec3 E=uWarm*(li*ao+dot(ld,sh)*mix(1.,ao,.35))+tvLight(vP,N)*ao; E=E*1.75/(1.+dot(E,vec3(.33))*1.15); vec3 c=alb*E;
  if(uKind>.5&&uKind<1.5){ c=tx*uTint*.16+c*.05; }                       // night window
  if(uKind>1.5&&uKind<2.5&&uTv.w>.002){ vec3 sd=normalize(cross(vec3(0.,1.,0.),uTvN)); vec2 q=vec2(dot(vP-uTv.xyz,sd),vP.y-uTv.y)*(uShift>0.?uShift:1.45); vec3 k=mix(vec3(.02,.16,.34),vec3(.10,.55,.72),smoothstep(-.6,.6,q.y)+.10*sin(q.x*5.+uTime*.8)*sin(q.y*7.-uTime)); // fish on the telly
    k=mix(k,vec3(.85,.70,.42),smoothstep(-.42,-.50,q.y+.03*sin(q.x*9.)));
    for(int i=0;i<5;i++){ float f=float(i),dir=mod(f,2.)<.5?1.:-1.,sp=.16+.07*f; vec2 c=vec2((fract(f*.37+uTime*sp*.45)*2.8-1.4)*dir,.30-.17*f+.05*sin(uTime*1.7+f*2.)); vec2 g=(q-c)*vec2(dir,1.); float w=.02*sin(uTime*9.+f)*smoothstep(.05,-.2,g.x); g.y+=w; float bd=length(g/vec2(.13,.065)),tl=max(abs(g.y)-(-g.x-.10)*.75,max(-g.x-.21,g.x+.10)); vec3 col=i==0?vec3(1.,.42,.10):i==1?vec3(1.,.78,.16):i==2?vec3(.95,.30,.34):i==3?vec3(.98,.95,.85):vec3(1.,.55,.2); float in1=max(1.-smoothstep(.95,1.03,bd),1.-smoothstep(-.004,.006,tl)); col*=1.-.35*step(.5,fract(g.x*9.+.2)); k=mix(k,col,in1); k=mix(k,vec3(.02),1.-smoothstep(.010,.014,length(g-vec2(.075,.012)))); }
    c=k*k*1.5*min(1.,uTv.w)+c*.3; }
  if(uKind>3.5&&uKind<4.5)c=pow(texture(uTex,vU).rgb,vec3(1.15))*.62+c*.10; // the computer at work
  c+=uGlow*tx;
  // light dot spill
  vec3 dd=uDot.xyz-vP; c+=alb*vec3(1.,.42,.26)*uDot.w*.0075/(dot(dd,dd)+.006)*max(0.,N.y*.7+.3);
  if(uEnvOn>.5&&uSpec>.01){ vec3 Nn=N; if(uHas>.5&&uSpec>.3){ float h=dot(tx,vec3(.33)); vec3 dx=dFdx(vP),dy=dFdy(vP); float hx=dFdx(h),hy=dFdy(h); vec3 r1=cross(dy,N),r2=cross(N,dx); float det=dot(dx,r1); vec3 gr=sign(det)*(hx*r1+hy*r2); Nn=normalize(abs(det)*N-.0016*gr); }
    vec3 R=reflect(-V,Nn); vec3 a=(uBox1-vP)/R,b=(uBox0-vP)/R,m=max(a,b); float t=min(min(m.x,m.y),m.z); vec3 D=vP+R*t-uEnvP; float f=.04+.96*pow(1.-clamp(dot(N,V),0.,1.),5.); f=mix(f,.04+.5*f,uRough);
    vec3 env=textureLod(uEnv,vec3(D.x,D.y,D.z),uRough*7.5).rgb; float so=clamp(dot(E,vec3(.4))*3.5,0.,1.)*mix(1.,ao,.8); c+=env*f*uSpec*2.0*so*uEnvK; }
  o=vec4(c,1.); }`;
export const shadeFS=`precision highp float; in vec2 vU,vL; in vec3 vP,vN; out vec4 o; uniform vec3 uTint; uniform float uPow;
void main(){ vec3 V=normalize(cameraPosition-vP),N=normalize(vN); float h=vU.y,nv=abs(dot(N,V)); float hot=exp(-pow((h-.42)/.38,2.)); float weave=.965+.035*sin(vP.y*900.)*sin(atan(vN.x,vN.z)*160.);
  vec3 c=mix(vec3(1.,.52,.22),vec3(1.,.78,.50),hot)*(.55+1.15*hot)*mix(.62,1.,nv)*weave; c*=1.-.45*smoothstep(.965,.985,h)-.45*smoothstep(.035,.015,h); if(!gl_FrontFacing) c=vec3(1.,.86,.62)*1.9; o=vec4(c*uPow,1.); }`;
export const finalFS=`precision highp float; uniform sampler2D tDiffuse; uniform float uTime,uExp,uBlur,uWarp,uFade,uFlash,uDream; uniform vec3 uIris; uniform vec2 uRes; in vec2 vUv; out vec4 o;
vec3 aces(vec3 v){ const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); v=a*v; v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081); return clamp(b*v,0.,1.);}
void main(){ vec2 as=vec2(uRes.x/uRes.y,1.),d=vUv-.5,uv=vUv; if(uWarp>.001){ vec2 q=d*as; float r=length(q),an=uWarp*(1.6*exp(-r*1.8)*sin(uTime*1.3)+.9*sin(r*9.-uTime*3.)); float cs=cos(an),sn=sin(an); q=mat2(cs,sn,-sn,cs)*q; q+=uWarp*.05*vec2(sin(q.y*13.+uTime*2.6),cos(q.x*11.+uTime*2.1)); uv=clamp(q/as*(1.-.12*uWarp)+.5,.002,.998); }
  vec3 c; if(uBlur>.001){ c=vec3(0.); float w=0.; for(int i=0;i<22;i++){ float f=float(i),r=sqrt((f+.5)/22.),t=f*2.39996+fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*437.5)*.7; vec2 g=r*vec2(cos(t),sin(t))*uBlur/as; c+=texture(tDiffuse,clamp(uv+g,.002,.998)).rgb; w+=1.; } c/=w; } else c=texture(tDiffuse,uv).rgb;
  if(any(isnan(c))||any(isinf(c)))c=vec3(0.); c*=uExp; float v=dot(d*vec2(min(1.,uRes.x/uRes.y),1.),d); c*=1.-.62*smoothstep(.05,.62,v);
  float l=dot(c,vec3(.25,.6,.15)); c=mix(vec3(l),c,1.10); c+=vec3(-.0012,.0006,.0034)*(1.-smoothstep(0.,.25,l));
  if(uDream>0.){ float e=smoothstep(.10,.55,length(d*vec2(1.,1.05))+.018*sin(atan(d.y,d.x)*5.+uTime*.5)); c=mix(c,vec3(l)*vec3(.50,.62,1.05)+vec3(.006,.010,.030),e*.55*uDream); }
  c=aces(max(c,0.)); c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(sin(dot(gl_FragCoord.xy+uTime,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;
  if(uIris.z<3.){ float a=fwidth(vUv.y)*1.5; c*=1.-smoothstep(uIris.z-a,uIris.z+a,length((vUv-uIris.xy)*as)); }
  c=mix(c,vec3(1.,.97,.90),uFlash); o=vec4(c*(1.-uFade),1.);}`;
/* ---- small things made in code: boxes, books, balls, toys ---- */
export const propVS=`in vec3 aCol; in float aK; out vec3 vP,vN,vC; out vec2 vU; out float vK,vH; void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vC=aCol;vU=uv;vK=aK;vH=position.y;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const propFS=`precision highp float; in vec3 vP,vN,vC; in vec2 vU; in float vK,vH; out vec4 o; ${LIGHTS}
uniform sampler2D uFab,uWood,uWall; uniform samplerCube uEnv; uniform float uEnvOn,uPulse; uniform vec3 uAmbUp,uAmbDn; uniform vec3 uLIP; uniform float uEnvK; uniform vec4 uDot,uOcc[14];
uniform vec4 uCut; float cutAt(vec3 P){ if(uCut.w<.5)return 1.; vec3 a=uCut.xyz-cameraPosition,p=P-cameraPosition; float L=length(a),t=dot(p,a)/L; if(t>L-.075||t<-.10)return 1.; float r=length(p-a*(t/L)),R=mix(.10,.085,clamp(t/L,0.,1.)); return smoothstep(R*.72,R,r); }
void cutaway(vec3 P){ float k=cutAt(P); if(k<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; }
void main(){ cutaway(vP); vec3 V=normalize(cameraPosition-vP),N=normalize(vN); if(dot(N,V)<0.)N=-N; int k=int(vK+.5); vec3 alb=vC; float gl=0.;
  if(k==1){float a=texture(uFab,vU).r-.69,b=texture(uFab,vU.yx*.31+.2).r-.69;alb*=1.+a*.9+b*.6;}
  if(k==2){vec3 w=texture(uWood,vU).rgb;alb*=clamp(.35+w/max(dot(w,vec3(.33)),.2)*.0+w.r*1.05,0.,1.4);gl=.12;}
  if(k==3){float a=texture(uWall,vU*1.7).r-.832,b=texture(uFab,vec2(vU.x*.7,vU.y*3.1)).r-.69;alb*=1.+a*1.6+b*.22;}
  if(k==0)gl=.15; if(k==5)gl=.6;
  float ao=1.; for(int i=0;i<14;i++){vec3 d=uOcc[i].xyz-vP;float d2=dot(d,d),r=uOcc[i].w;ao*=1.-.8*clamp(max(dot(N,d)/sqrt(d2)*.9+.1,0.)*r*r/d2,0.,1.);}
  float g=mix(.50,1.,smoothstep(0.,.07,vP.y-.01+max(N.y,0.)*.2)); vec3 E=mix(uAmbDn,uAmbUp,N.y*.5+.5)*1.15*g*ao,S=vec3(0.);
  for(int j=0;j<3;j++){ if(uLIP[j]<.02)continue; vec3 L=uLP[j]-vP; float d2=dot(L,L); L/=sqrt(d2); float w=k==1?.20:.06,nl=dot(N,L); if(nl<=-w)continue; float sh=min(catShadow(j,vP+N*.003,.006,.10,.045),cubeSoft(j,vP+N*.004,.010)); vec3 I=uWarm*uLIP[j]*1.08/(d2+.45)*mix(.05,1.,sh); E+=I*clamp((nl+w)/(1.+w),0.,1.); if(gl>0.){vec3 H=normalize(L+V);S+=I*gl*pow(max(dot(N,H),0.),mix(18.,90.,gl))*.35*step(0.,nl);} }
  E+=tvLight(vP,N); E=E*1.75/(1.+dot(E,vec3(.33))*1.15); vec3 c=alb*E+S*.5;
  if(gl>.3&&uEnvOn>.5){float f=.04+.96*pow(1.-clamp(dot(N,V),0.,1.),5.);c+=textureLod(uEnv,reflect(-V,N),3.).rgb*f*.6*ao*uEnvK;}
  vec3 dd=uDot.xyz-vP; c+=alb*vec3(1.,.42,.26)*uDot.w*.004/(dot(dd,dd)+.004);
  if(k==4)c+=alb*.32; c+=(alb*.5+vec3(.10,.075,.035))*uPulse*(.10+.90*pow(1.-clamp(dot(N,V),0.,1.),2.2)); o=vec4(c,1.); }`;
export const stDepthVS=`out vec3 vP; void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;

/* the round portrait in the corner */
export const faceFS=`precision highp float; uniform sampler2D tD; uniform vec3 uBg; in vec2 v; out vec4 o;
vec3 aces(vec3 v){ const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); v=a*v; v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081); return clamp(b*v,0.,1.);}
void main(){ vec4 t=texture(tD,v); vec3 c=aces(max(t.rgb,0.)*2.3); vec3 bg=uBg*(1.06-.42*length(v-vec2(.5,.62))); c=mix(bg,c,t.a); c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); float r=length(v-.5),w=fwidth(r)*1.2; o=vec4(c,1.-smoothstep(.5-w,.5,r)); }`;

/* ---- dark ground outside the walls, for when the camera backs out through one ---- */
export const outFS=`precision highp float; in vec3 vP; out vec4 o; uniform vec3 uBox0,uBox1; void main(){ vec2 d=max(max(uBox0.xz-vP.xz,vP.xz-uBox1.xz),0.); float k=exp(-length(d)*2.6); o=vec4(vec3(.030,.017,.010)*k+vec3(.0022,.0016,.0014),1.); }`;

/* ---- iPhone: first only the depth of the room and its things (with the holes cut), then the full picture without holes ----
   its graphics chip skips hidden surfaces by itself, but not for a shader that can throw points away: then everything behind the furniture is lit and shaded too */
const cutOf=s=>s.slice(s.indexOf('float cutAt('),s.indexOf('void main(){'));
export const HOLE='if(uHole>.5){ vec3 c=cameraPosition; if(((c.z<uBox0.z&&vP.z<uBox0.z+.036)||(c.z>uBox1.z&&vP.z>uBox1.z-.036)||(c.x<uBox0.x&&vP.x<uBox0.x+.036)||(c.x>uBox1.x&&vP.x>uBox1.x-.036)))discard; cutaway(vP); }', roomPreFS=`precision highp float; in vec3 vP; out vec4 o; uniform float uHole; uniform vec3 uBox0,uBox1; uniform vec4 uCut; ${cutOf(roomFS)}
void main(){ ${HOLE} o=vec4(0.); }`, propPreFS=`precision highp float; in vec3 vP; out vec4 o; uniform vec4 uCut; ${cutOf(propFS)}
void main(){ cutaway(vP); o=vec4(0.); }`, whole=s=>s.replace(HOLE,'').replace('void main(){ cutaway(vP);','void main(){').replace(/void cutaway\(vec3 P\)\{.*\n/,'\n');
// iPhone: the glow is added here, at the very end, instead of being painted into the large picture, which would have to be fetched and stored once more
export const finalLeanFS=finalFS.replace('uniform sampler2D tDiffuse;','uniform sampler2D tDiffuse,tBloom; uniform float uBl; vec3 pic(vec2 p){ vec3 c=texture(tDiffuse,p).rgb; if(uBl>.5){ vec4 b=texture(tBloom,p); c+=b.rgb*b.a; } return c; }').replace(/texture\(tDiffuse,(clamp\(.*?\.998\)|uv)\)\.rgb/g,'pic($1)');
// iPhone: fur is thousands of hairs one or two points wide, and a chip always shades points in blocks of four, so most of that work is thrown away.
// The costly part, whether a lamp reaches the hair, is worked out at the seven corners of each hair instead of at every point
const furLean=s=>s.replace('float t){\n','float t,vec3 lit){\n').replace('furShadow(k,P,.035)','lit[k]');
export const strandLeanVS=strandVS.replace('out vec3 vI;','out vec3 vI,vS; uniform float uLite; uniform vec3 uLI;'+LIGHTS.replaceAll('gl_FragCoord.xy','(wp.xz*997.)')+`
float hairLit(int k,vec3 P){ if(uLI[k]<.04)return 0.; if(uLite>.5)return min(smallShadow(k,P,.035,.011,1),smallShadow(k+3,P,.035,.011,1)); return fanSh(k,P)*min(min(smallShadow(k,P,.035,.011,2),smallShadow(k+3,P,.035,.011,2)),cubeShadow(k,P,.03,.010,1)); }`).replace('gl_Position=','vS=vec3(hairLit(0,p),hairLit(1,p),hairLit(2,p)); gl_Position='),
  strandLeanFS=strandFS.replace(FURLIT,furLean(FURLIT)).replace('in vec3 vP,vN,vT,vI;','in vec3 vP,vN,vT,vI,vS;').replace('occ,1.,t)','occ,1.,t,vS)');
// one step further: the whole light of a hair is worked out at its corners, and a point only takes the colour in between
export const strandCornerVS=strandLeanVS.replace('out vec3 vI,vS;','out vec3 vCol; vec3 pI;').replace('out vec3 vP,vN,vT; out vec3 vI','vec3 vP,vN,vT; out vec3 vCol').replace('out vec3 vP,vN,vT;','').replace('void main(){',furLean(FURLIT).replace('uniform vec3 uLI;','')+'void main(){').replace(/vI=vec3/,'vec3 vI=vec3').replace(/vP=p; vT=tan; vN=/,'vec3 vN=').replace('vS=vec3(','vec3 lit=vec3(').replace('gl_Position=',`float r=vI.y; vec3 root=vec3(.0040,.0055,.0095),mid=mix(vec3(.0050,.0068,.0115),vec3(.0085,.0120,.0205),r),tip=mix(vec3(.0075,.0110,.0195),vec3(.0175,.0260,.0460),r*r);
  vec3 alb=mix(mix(root,mid,smoothstep(0.,.45,t)),tip,smoothstep(.45,1.,t)); if(vI.z>.5)alb=vec3(.62,.42,.34); vCol=furShade(p,vN,tan,V,alb,mix(.22,1.,smoothstep(0.,.75,t)),1.,t,lit); gl_Position=`).replace(' vec3 pI;','').replace('float r1=aD.y,r2=aD.w;',`{ // a hair that grows on the far side of the cat, or out of the picture, is left out before anything is worked out for it
    vec3 e=cameraPosition-P; float far=length(e); vec4 q=projectionMatrix*viewMatrix*vec4(P,1.); float m=q.w+len*uS*4.; if(uCull>.5&&(vis<.5||dot(N,e)<-.55*far||abs(q.x)>m||abs(q.y)>m)){ gl_Position=vec4(2.,2.,2.,1.); vCol=vec3(0.); return; } }
  float r1=aD.y,r2=aD.w;`).replace('out vec3 vCol;','out vec3 vCol; uniform float uCull;'),
  strandCornerFS='precision highp float; in vec3 vCol; out vec4 o; void main(){o=vec4(max(vCol,0.),1.);}';
// fewer looks at the shadows for the room
export const roomLean=s=>s.replace(`i<${Sa};`,'i<4;').replace(`${Sa}.,a)*sr`,'4.,a)*sr').replace(`i<${Sb};`,'i<6;').replace(`${Sb}.,a)*r`,'6.,a)*r').replace(`return s/${Sb}.;`,'return s/6.;').replace(`k==2?5:${Sc},m=k==2?6:${Sd}`,'3,m=5');
