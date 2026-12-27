// 泡泡：飄動、碰到東西會滑開、過一會兒就破。Bubbles 只管位置，bubbleMesh 負責畫。
const { sin, cos, min, max, PI, hypot, exp } = Math;
export const MAXB=36;
export class Bubbles{
  constructor(){this.list=[];this.t=0;this.R=Math.random;}
  // (x,y,z) is the mouth of the machine, a the way it blows; idle ones are small, stay close by and are not worth chasing
  blow(x,y,z,a,idle){if(this.list.length>=MAXB-6)return null;const R=this.R,q=a+(R()-.5)*(idle?1.6:.50),v=idle?.03:.34+.24*R(),b={x,y,z,r:idle?.008+.006*R():.017+.021*R()*R(),vx:sin(q)*v,vz:cos(q)*v,h:idle?y+.10:.15+.17*R(),t:0,d:idle?1.6+R():4.8+2.8*R(),s:R()*6.28,idle:!!idle,pop:0};this.list.push(b);return b;}
  burst(b){if(b.pop)return false;b.pop=1e-3;if(b.idle||this.list.length>MAXB-5)return true;for(let i=0;i<5;i++){const a=i*1.257+b.s;this.list.push({x:b.x+cos(a)*b.r,y:b.y+sin(a)*b.r*.8,z:b.z+sin(a*1.7)*b.r,r:.0032+.0022*this.R(),vx:cos(a)*.22,vy:sin(a)*.20+.08,vz:sin(a*1.7)*.22,t:0,d:.34,drop:1,s:a,pop:0,h:0});}return true;}
  get live(){return this.list.filter(b=>!b.pop&&!b.drop&&!b.idle);}
  // returns the ones that burst by themselves
  update(dt,w){this.t+=dt;const out=[],L=this.list;for(const b of L.slice()){b.t+=dt;if(b.pop){b.pop+=dt;continue;}if(b.drop){b.vy-=1.6*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;continue;}
      const k=exp(-dt*(b.idle?.6:.16));b.vx*=k;b.vz*=k;b.x+=(b.vx+.035*sin(this.t*1.1+b.s))*dt;b.z+=(b.vz+.035*cos(this.t*.9+b.s*1.7))*dt;b.y+=(b.h+.02*sin(this.t*1.7+b.s)-b.y)*(1-exp(-dt*.8));
      if(!b.idle&&w){const p={x:b.x,z:b.z},h=w.push(p,b.r+.01,b.y-b.r,b.y+b.r,.0);if(h){b.x=p.x;b.z=p.z;const n=b.vx*h.nx+b.vz*h.nz;if(n<0){b.vx-=1.5*n*h.nx;b.vz-=1.5*n*h.nz;}}}
      if(b.t>b.d){this.burst(b);out.push(b);}}
    this.list=L.concat(this.list.slice(L.length)).filter(b=>b.drop?b.t<b.d:b.pop<.13);return out;}
}
export function bubbleMesh(THREE){const g=new THREE.InstancedBufferGeometry(),s=new THREE.PlaneGeometry(2,2);g.index=s.index;g.attributes.position=s.attributes.position;const A=new THREE.InstancedBufferAttribute(new Float32Array(MAXB*4),4),B=new THREE.InstancedBufferAttribute(new Float32Array(MAXB*2),2);A.setUsage(THREE.DynamicDrawUsage);B.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aP',A);g.setAttribute('aQ',B);g.instanceCount=0;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,transparent:true,depthWrite:false,premultipliedAlpha:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{uLum:{value:1}},
    vertexShader:'in vec4 aP;in vec2 aQ;out vec2 vP;out vec2 vQ;void main(){vP=position.xy;vQ=aQ;vec4 c=viewMatrix*vec4(aP.xyz,1.);float w=.035*sin(aQ.x*3.);c.xy+=position.xy*aP.w*vec2(1.+w,1.-w);c.z+=aP.w*.6;gl_Position=projectionMatrix*c;}',
    // a thin film: clear in the middle, rainbow towards the rim, with the reflection of a window
    fragmentShader:'in vec2 vP;in vec2 vQ;uniform float uLum;out vec4 o;void main(){float d=length(vP);if(d>1.)discard;float e=fwidth(d),in1=1.-smoothstep(1.-e*1.6,1.,d),z=sqrt(max(0.,1.-d*d)),f=pow(1.-z,2.2);float h=vQ.x+2.2*z+.9*sin(vP.y*2.3+vQ.x)+.5*vP.x;vec3 c=.55+.45*cos(6.283*(h*.42+vec3(0.,.33,.67)));c=mix(vec3(1.),c,.72);float s=smoothstep(.17,.09,length((vP-vec2(-.42,.46))*mat2(.8,.6,-.6,.8)*vec2(1.,1.9)))+.55*smoothstep(.09,.04,length(vP-vec2(.45,-.5)));float a=(.045+.62*f)*in1*vQ.y;o=vec4((c*(.05+.80*f)+vec3(1.,.97,.9)*s*.85)*uLum*in1*vQ.y,a*.55);}'}));
  m.frustumCulled=false;m.renderOrder=4;m.sync=L=>{let n=0;for(const b of L){if(n>=MAXB)break;const k=b.pop?1+b.pop*2.4:min(1,.25+b.t*3.2);A.setXYZW(n,b.x,b.y,b.z,b.r*k);B.setXY(n,b.s+b.t*.55,b.pop?max(0,1-b.pop/.12):b.drop?1-b.t/b.d:min(1,b.t*6));n++;}g.instanceCount=n;m.visible=n>0;A.needsUpdate=B.needsUpdate=true;};m.visible=false;return m;}
