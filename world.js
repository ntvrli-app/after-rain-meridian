import * as T from 'three';
import {route} from './route.js';
import {makeCar} from './car.js';
import {buildDistrict} from './district.js';
const {sin,cos,PI,round,abs,max,min}=Math, N=route.lengthM;
const V=(...a)=>new T.Vector3(...a);
function clampCamera(dx,x){return max(-7.2-x,min(7.2-x,dx))}
function point(s,x=0,h=0,z=0){
 const p=route(s);
 return V(p.x+x*cos(p.angle)+z*sin(p.angle),p.y+h-z*p.pitch,p.z-x*sin(p.angle)+z*cos(p.angle));
}
function paint(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function atmosphere(scene,renderer){
 const map=paint(2048,1024,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h);
  for(const [t,c] of [[0,'#446ad2'],[.23,'#9db8ee'],[.384,'#ffdbb4'],[.45,'#857fab'],[.5,'#141b3b'],[.6,'#152346'],[1,'#030716']])grad.addColorStop(t,c);
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  for(let i=0;i<63;i++){
   let x=(i*273)%w,y=470-(i*137)%181;
   g.fillStyle=['#203265','#0a1a38','#101932'][i%3];g.fillRect(x,y,38,534-y);
   g.fillStyle=['#dcfaff','#7dd9ff','#ff7241'][i%3];g.fillRect(x+2,y+1,2,531-y);
   for(let j=y+6;j<540;j+=10) if((i*j)%8>1)g.fillRect(x+3,j,28,2);
  }
  g.fillStyle='#fff';g.fillRect(60,285,460,56);g.fillRect(1400,300,380,44);g.fillRect(854,170,130,176);
 });
 map.mapping=T.EquirectangularReflectionMapping;
 const gen=new T.PMREMGenerator(renderer), env=gen.fromEquirectangular(map);
 scene.environment=env.texture;scene.environmentIntensity=1.12;gen.dispose();map.dispose();
 scene.add(new T.HemisphereLight(0xc4e8ff,0x62749b,1.24));
 const key=new T.DirectionalLight(0xffdfbb,1.55);key.position.set(-6,5,-9);scene.add(key);
 const fill=new T.DirectionalLight(0x99dfff,.96);fill.position.set(4,3,4);scene.add(fill);
 scene.fog=new T.FogExp2(0x59608a,.0028);
 const sky=new T.Mesh(new T.SphereGeometry(2200,44,20),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 d;void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;
  float hash(vec2 p){vec3 t=fract(p.xyx*.1031);t+=dot(t,t.yzx+33.33);return fract((t.x+t.y)*t.z);}
  float cloud(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
  void main(){vec3 v=normalize(d);
   float h=max(0.,v.y),sun=length(v-normalize(vec3(-.24,.162,-1.)));
   vec2 p=v.xz/(h+.06)*vec2(1.2,3.);
   float n=cloud(p)*.5+cloud(p*2.5)*.25+cloud(p*6.)*.14+cloud(p*18.)*.065+cloud(p*48.)*.03;
   vec3 c=mix(vec3(.49,.22,.234),vec3(.022,.053,.169),smoothstep(.025,.44,h));
   c=mix(c,vec3(.005,.013,.046),smoothstep(.39,.93,h));
   c+=vec3(1.1,.42,.13)*exp(-sun*5.)+vec3(3.,2.,1.02)*(1.-smoothstep(.056,.058,sun));
   c=mix(c,vec3(.032,.054,.141)+vec3(.33,.142,.11)*exp(-h*7.),smoothstep(.34,.75,n)*smoothstep(.035,.17,h));
   c+=vec3(1.,.49,.22)*.33*exp(-sun*2.)*(1.-smoothstep(.01,.12,abs(n-.46)));
   c=mix(vec3(.1,.113,.257),c,smoothstep(-.02,.11,v.y));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`}));
 sky.renderOrder=-99;scene.add(sky);
 const sea=new T.Mesh(new T.PlaneGeometry(5200,5200),new T.MeshBasicMaterial({color:0x162542}));
 sea.rotation.x=-PI/2;scene.add(sea);
 return {sky,sea};
}
function motorway(scene,mirror,proj){
 const p=[],uv=[],ix=[],side=[],colors=[];
 const tri=(a,b,c,d,color)=>{
  let v=new T.Color(color);
  for(const pt of [a,b,c,a,c,d]){side.push(...pt);colors.push(v.r,v.g,v.b)}
 };
 function panel(s,t,x1,y1,x2,y2,c){
  tri(point(s,x1,y1),point(t,x1,y1),point(t,x2,y2),point(s,x2,y2),c);
 }
 for(let i=0;i<=N;i+=2){
  let j=p.length/3;
  for(let x of [-7.6,7.6]){p.push(...point(i,x));uv.push(x,i)}
  if(!i)continue;
  ix.push(j-2,j-1,j,j,j-1,j+1);
  const bend=route(i+17).curve;
  for(let k of [-1,1]){
   let rail=k*7.57, outer=bend*k>.0045;
   panel(i-2,i,rail,-.08,rail,.72,0x212c43);
   panel(i-2,i,rail,.72,rail+.19*k,1.02,0x415476);
   panel(i-2,i,rail+.19*k,1.02,8.26*k,1.02,0x8595ab);
   panel(i-2,i,rail-.01*k,.32,rail-.01*k,.405,i%28?0x435772:0xffb06b);
   panel(i-2,i,rail-.01*k,.76,rail+.038*k,.86,outer?(i%6?0xff5124:0xffeedf):i%14?0x6fadc9:0xe1fbff);
   if(i%8===0)panel(i-8,i,8.26*k,1.02,8.26*k,-1.36,0x192338);
   if(i%60===0){
    const post=(x,h,u,v,w,c)=>{const a=point(i,k*x,h),b=point(i,k*u,v),d=point(i+ w,k*x,h),e=point(i+w,k*u,v);tri(a,b,e,d,c);tri(a,b,point(i,k*(u+.13),v),point(i,k*(x+.13),h),c)};
    post(8.05,1,8.05,7,.15,0x2b3b52);post(8.05,7,5.2,7.7,.17,0x374768);post(6.5,7.29,5.1,7.61,.35,0xe1fdff);
   }
  }
 }
 const sides=new T.BufferGeometry();sides.setAttribute('position',new T.Float32BufferAttribute(side,3));sides.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 scene.add(new T.Mesh(sides,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})));
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);
 const noise=paint(512,512,g=>{let seed=109;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  let data=g.createImageData(512,512);
  for(let i=0;i<data.data.length;i+=4){data.data[i]=rng()*255;data.data[i+1]=rng()*255;data.data[i+2]=rng()*255;data.data[i+3]=255}g.putImageData(data,0,0)});
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.colorSpace=T.NoColorSpace;
 const uniforms={mirror:{value:mirror.texture},proj:{value:proj},grain:{value:noise},driver:{value:new T.Vector2()},pulse:{value:0},glow:{value:new T.Color()},beams:{value:new T.Color()},tail:{value:0},lit:{value:1}};
 const surface=new T.Mesh(geo,new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,vertexShader:`uniform mat4 proj;varying vec2 lane;varying vec4 refl;varying float depth;
  void main(){vec4 pos=modelMatrix*vec4(position,1.);lane=uv;refl=proj*pos;gl_Position=projectionMatrix*viewMatrix*pos;depth=gl_Position.w;}`,
  fragmentShader:`uniform sampler2D mirror,grain;uniform vec2 driver;uniform vec3 glow,beams;uniform float pulse,tail,lit;
   varying vec4 refl;varying vec2 lane;varying float depth;
   float band(float x,float w,float aa){return 1.-smoothstep(w-aa,w+aa,abs(x));}
   void main(){
    float x=abs(lane.x),z=lane.y,aa=min(.2,max(.008,fwidth(x)*.55)),d=abs(depth);
    vec2 uv=clamp(refl.xy/refl.w*.5+.5,.002,.998);
    vec3 grit=texture2D(grain,lane*.084).rgb-.5;
    vec3 wet=texture2D(grain,lane*.0009).rgb;
    float puddle=smoothstep(.33,.61,wet.r*.6+texture2D(grain,lane*.0045).r*.4);
    float rough=.25+.72*(1.-puddle);
    uv+=rough*(grit.rg*vec2(.016,.067)+(texture2D(grain,lane*vec2(.006,.019)).bg-.5)*vec2(.016,.036));
    vec3 r=texture2D(mirror,uv).rgb*.5+texture2D(mirror,uv+vec2(.001,.012)*rough).rgb*.25+texture2D(mirror,uv-vec2(.001,.012)*rough).rgb*.25;
    float fresnel=.21+.38*smoothstep(0.,19.,d);
    vec3 c=vec3(.016,.024,.047)*(1.1+grit.g*.85+wet.b*.43)+r*fresnel*(1.08-.54*rough)*lit;
    float strip=band(x-7.04,.089,aa),dash=band(x-2.52,.075,aa)*step(mod(z,10.),4.3);
    float seam=band(mod(z,8.)-4.,.016,max(.004,fwidth(z)*.45));
    c*=1.-.19*seam*(1.-smoothstep(8.,24.,d));
    c+=vec3(.62,.74,.8)*max(strip,dash)*(.59+grit.r*.36);
    c+=vec3(.82,.22,.05)*band(x-7.4,.18,aa)*step(mod(z,4.),2.);
    c+=vec3(.7,.77,.8)*band(min(z,3310.-z),.98,.05)*step(.5,fract((floor(x)+floor(z*2.))*.5));
    c+=vec3(.034,.117,.19)*pow(x/7.6,12.);
    float dz=mod(z-driver.x+1655.,3310.)-1655.,dx=abs(lane.x-driver.y),l=length(vec2(max(dx-.82,0.),max(abs(dz)-1.88,0.)));
    c+=beams*(.24+.4*puddle)*smoothstep(2.,3.3,dz)*(1.-smoothstep(3.,17.,dz))*(1.-smoothstep(1.,2.+dz*.18,dx))*(.81+grit.r*.8);
    c+=glow*.43*exp(-l*2.5);
    c*=.22+.78*smoothstep(0.,.6,l);
    c+=mix(vec3(.34,.001,.003)*(1.+tail),vec3(.02,.76,1.95),pulse)*exp(-abs(dx-.76)*3.-abs(dz+3.)*.5)*(.68+grit.r);
    c=mix(c,vec3(.1,.115,.25),1.-exp(-.000008*d*d));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`}));
 scene.add(surface);
 for(let [s,name] of [[0,'AFTER RAIN'],[1050,'02   /   THE ARCADE'],[2130,'03   /   HARBOUR'],[3030,'300 M   /   FINISH']]){
  const map=paint(1024,112,(g,w,h)=>{
   g.fillStyle='#101928';g.fillRect(0,0,w,h);g.fillStyle='#dcfeff';g.textAlign='center';
   g.font='900 italic 76px Arial,sans-serif';g.fillText(name,512,83);
   for(let a of [0,1])for(let i=0;i<4;i++){g.fillStyle=i===3?'#f6fdff':'#ff5329';let x=a*857+i*36+20;g.beginPath();g.moveTo(x,91);g.lineTo(x+26,21);g.lineTo(x+46,21);g.lineTo(x+20,91);g.fill()}
   g.fillStyle='#98ecff';g.fillRect(0,108,1024,4);
  });
  let board=new T.Mesh(new T.PlaneGeometry(16.4,1.79),new T.MeshBasicMaterial({map,side:T.FrontSide}));
  board.position.copy(point(s,0,6.3));board.rotation.y=route(s).angle;scene.add(board);
  for(let k of [-1,1]){
   const post=new T.Mesh(new T.BoxGeometry(.36,7,.42),new T.MeshBasicMaterial({color:0x324768}));post.position.copy(point(s,k*7.99,3.6));scene.add(post)
  }
 }
 return {surface,u:uniforms}
}
export function createWorld(canvas,initial){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.09,3200),reflectionCam=camera.clone();
 const {sky,sea}=atmosphere(scene,renderer);
 const motion=buildDistrict(T,scene,route);
 const target=new T.WebGLRenderTarget(512,256,{depthBuffer:true}),matrix=new T.Matrix4();
 const {surface,u}=motorway(scene,target,matrix);
 const cars=[],colors=[0xffffff,0xf54c24,0x5243fc,0x22decc,0xffb924,0xb5d4ee];
 let build;
 function change(next){
  if(cars[0]){
   scene.remove(cars[0]);cars[0].traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});
  }
  build={...next};cars[0]=makeCar(T,build.color,true,build);scene.add(cars[0]);
  u.glow.value.setHex(build.glow||0);u.beams.value.setHex(build.lights||0xc1eaff);
 }
 change(initial);
 for(let i=1;i<6;i++){cars[i]=makeCar(T,colors[i],false,{model:i%3,wing:i%3,kit:1,livery:i%2,accent:0x131832});scene.add(cars[i])}
 let speed=0,cockpit=false,quality='auto',scale=1,frame=0;
 function resize(q=quality){
  quality=q;
  const w=innerWidth,h=innerHeight;
  const pixels=q==='ultra'?3200000:q==='eco'?540000:1360000*scale;
  const ratio=min(max(1,devicePixelRatio),Math.sqrt(pixels/(w*h)));
  renderer.setSize(round(w*ratio),round(h*ratio),false);
  camera.aspect=w/h;target.setSize(round(w*ratio*.49),round(h*ratio*.49));
  camera.updateProjectionMatrix();
 }
 resize();window.addEventListener('resize',()=>resize());
 const rainGeometry=new T.BufferGeometry(),segments=new Float32Array(360*6);
 rainGeometry.setAttribute('position',new T.BufferAttribute(segments,3));
 const rain=new T.LineSegments(rainGeometry,new T.LineBasicMaterial({color:0xb9dcff,transparent:true,opacity:.19,depthWrite:false,blending:T.AdditiveBlending}));
 rain.frustumCulled=false;scene.add(rain);
 const sprayGeometry=new T.BufferGeometry(),pts=new Float32Array(300*3);
 sprayGeometry.setAttribute('position',new T.BufferAttribute(pts,3));
 const sprayMap=paint(64,64,g=>{let v=g.createRadialGradient(32,32,1,32,32,32);v.addColorStop(0,'#d9f3ff');v.addColorStop(1,'#d9f3ff00');g.fillStyle=v;g.fillRect(0,0,64,64)});
 const spray=new T.Points(sprayGeometry,new T.PointsMaterial({size:1.42,map:sprayMap,transparent:true,depthWrite:false,opacity:.17}));
 spray.frustumCulled=false;scene.add(spray);
 const key=new T.PointLight(0xe7f6ff,40,10);scene.add(key);
 function render(field,t,dt,mode,view=0,spin=0,zoom=1,reduce=false){
  frame++;
  const p=field[0],hero=cars[0],stat=mode==='home'||mode==='garage',garage=mode==='garage',portrait=camera.aspect<=1;
  const s=stat?118:p.s,x=stat?0:p.x,a=route(s),yaw=a.angle;
  cockpit=!stat&&view===2;
  motion?.(t,s);
  for(let i=0;i<6;i++){
   const o=cars[i],r=field[i],d=i?r.s:s,b=route(d);
   o.visible=i?!stat&&abs(d-s)<275:!cockpit;
   o.position.copy(point(d,i?r.x:x,.024));
   o.rotation.set(b.pitch,b.angle+(stat?0:r.yaw),stat?0:r.steer*.024,'YXZ');
   o.userData.update(stat?0:r.speed,stat?0:r.steer,!stat&&r.braking,!stat&&r.boost,dt);
  }
  const pos=(rx,h,z)=>point(s,x+rx,h,z);
  let look,fov=54,offsetX=0,offsetY=0;
  if(stat){
   const phi=garage?spin:-.71+(reduce?0:.19*sin(t*.24)),dist=(portrait?6.95:7.14)*zoom;
   camera.position.copy(pos(sin(phi)*dist,garage?1.56*zoom:1.17+cos(phi)*.28,cos(phi)*dist));
   look=pos(0,.69,0);fov=portrait?max(51,2*Math.atan(.48/camera.aspect)*180/PI):max(38,2*Math.atan(.689/camera.aspect)*180/PI);
   offsetX=portrait?0:garage?-.225:.147;offsetY=portrait?garage?-.223:.033:garage?0:.065;
   if(garage&&innerHeight<500&&!portrait)offsetX=-.225;
  }else{
   const far=view===1,v=p.speed/80;
   fov=54+v*9+(p.boost&&!reduce?7:0)+(portrait?10:0);
   if(cockpit){
    camera.position.copy(pos(0,1.11,-.8));look=point(s+15,x-p.yaw*5,.74);
   }else if(view===3){
    camera.position.copy(pos(0,1.9,-6.9));look=pos(0,.92,3);fov=53;
   }else if(view===4){
    const phi=spin,dist=6.3,dx=sin(phi)*dist,edge=clampCamera(dx,x);camera.position.copy(pos(edge,1.42+sin(t*.8)*.37+(Math.abs(dx-edge)*.72),cos(phi)*dist));look=pos(0,.69,0);fov=portrait?max(55,2*Math.atan(.48/camera.aspect)*180/PI):44;
   }else if(view===5){
    camera.position.copy(pos(0,45,12));look=point(s+6,x);fov=48;
   }else if(view===6){
    camera.position.copy(pos(0,.42,5.7));look=pos(0,.75,-2);fov=48;
   }else{
    const lag=far?10.8:portrait?8.9:7.15;
    camera.position.copy(pos(clampCamera(-p.yaw*1.45,x),far?4.15:portrait?2.93:2.33,lag));
    look=point(s+min(12,5+v*9),x*.81-p.yaw*1.5,far?.34:portrait?1.1:.93);
    if(p.impact&&!reduce)camera.position.y+=p.impact*.13*sin(t*92);
    offsetY=portrait?-.063:(innerHeight<520?-.11:-.037);
   }
  }
  key.position.copy(pos(-2.2,4,2));key.intensity=stat?33:12;
  camera.fov=fov;camera.lookAt(look);
  if(!stat&&!reduce&&view<3)camera.rotateZ(p.steer*.026+p.slip*.08);
  camera.updateProjectionMatrix();camera.projectionMatrix.elements[8]=-offsetX*2;camera.projectionMatrix.elements[9]=offsetY*2;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  sky.position.copy(camera.position);
  u.driver.value.set(s,x);u.pulse.value=stat?0:+p.boost;u.tail.value=stat?0:+p.braking;
  // Mirror about the road tangent under the hero. Jittering the projected
  // lookup with a multiscale roughness field breaks up the reflection.
  if(quality!=='eco'||frame%2||stat||mode==='review'){
   const n=V(sin(yaw)*a.pitch,1,cos(yaw)*a.pitch).normalize(),origin=point(s);
   const reflect=v=>v.clone().sub(origin).reflect(n).add(origin);
   reflectionCam.position.copy(reflect(camera.position));reflectionCam.lookAt(reflect(look));
   reflectionCam.aspect=camera.aspect;reflectionCam.fov=min(140,fov*1.39);reflectionCam.updateProjectionMatrix();reflectionCam.updateMatrixWorld();
   matrix.multiplyMatrices(reflectionCam.projectionMatrix,reflectionCam.matrixWorldInverse);
   surface.visible=sea.visible=rain.visible=spray.visible=false;
   renderer.setRenderTarget(target);renderer.render(scene,reflectionCam);renderer.setRenderTarget(null);
   surface.visible=sea.visible=true;
  }
  rain.visible=!reduce;
  for(let i=0;i<360;i++){
   let j=i*6,dx=(i*7.31)%22-11,h=9-((i*3.71+t*13)%14),z=(i*3.17+t*(stat?0:12))%24-17;
   segments[j]=camera.position.x+dx;segments[j+1]=camera.position.y+h;segments[j+2]=camera.position.z+z;
   segments[j+3]=segments[j]+.022+sin(yaw)*p.speed*.006;segments[j+4]=segments[j+1]-.176;segments[j+5]=segments[j+2]+cos(yaw)*p.speed*.006;
  }
  rainGeometry.attributes.position.needsUpdate=true;
  spray.visible=!stat&&p.speed>8&&view!==2;
  if(spray.visible){
   for(let i=0;i<300;i++){
    let j=i*3,id=i%6,b=field[id],age=(t*2.8+i*.373)%1,r=route(b.s-1.7-age*b.speed*.17),w=b.x+(i%12>=6?1:-1)*(.9+.38*age)+cos(i*56)*age*.59;
    pts[j]=r.x+w*cos(r.angle);pts[j+1]=r.y+age*(.51+.46*sin(i*33))*(b.drift?1.8:1);pts[j+2]=r.z-w*sin(r.angle);
   }
   spray.material.opacity=min(.1,p.speed*.00155);sprayGeometry.attributes.position.needsUpdate=true;
  }
  renderer.render(scene,camera);
 }
 function adapt(fps){
  if(quality!=='auto')return;
  let next=fps<32?max(.32,scale*.69):fps>55?min(1,scale*1.12):scale;
  if(abs(next-scale)>.025){scale=next;resize()}
 }
 return {render,change,resize,adapt,renderer}
}
