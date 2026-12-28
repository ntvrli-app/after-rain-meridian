// Port Meridian. Districts are seeded and batched once at load time.
export function buildDistrict(T, scene, route) {
  const {sin,cos,PI}=Math;
  let seed=9216;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const choose=a=>a[Math.floor(rnd()*a.length)];
  const ink=0x101932, blue=0x243865, steel=0x476299, ice=0x9defff, hot=0xff441e, peach=0xffb694;
  function texture(w,h,draw) {
    const c=document.createElement('canvas'); c.width=w;c.height=h;
    draw(c.getContext('2d'));
    const tex=new T.CanvasTexture(c);
    tex.colorSpace=T.SRGBColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    return tex;
  }
  // Continuous city texture: 32 bays x 64 floors. Mipmaps prefilter distant windows.
  const facade=texture(1024,1024,g=>{
    g.fillStyle='#0a162f';g.fillRect(0,0,1024,1024);
    for(let y=0;y<1024;y+=16){
      const tone=choose(['#789ffc','#66cff8','#ffe6b8','#bddcff','#a5d8ff','#ffad84','#f6fcff']);
      const busy=rnd()<.12?.86:rnd()*.42;
      for(let x=0;x<1024;x+=32){
        g.globalAlpha=1;
        g.fillStyle=choose(['#1c2a51','#1c335c','#111e40','#11294a']);g.fillRect(x+1,y+1,31,13);
        if(rnd()<busy){
          const lit=.4+rnd()*.6;
          g.fillStyle=tone;g.globalAlpha=lit;g.fillRect(x+2,y+2,29,9);
          g.fillStyle='#fff';g.globalAlpha=.65*lit;g.fillRect(x+2,y+2,29,2);
          g.fillStyle='#091e45';g.globalAlpha=.8;g.fillRect(x+3+Math.floor(rnd()*23),y+4,5,7);
          g.globalAlpha=.55;g.fillRect(x+2,y+8,28,4);
        }
        g.globalAlpha=.66;g.fillStyle='#0e1630';
        g.fillRect(x+16,y+1,1,13);g.fillRect(x+7,y+1,1,13);
      }
    }
    g.globalAlpha=1;
    g.globalCompositeOperation='lighter';
    // Tinted curtain wall reflections and spandrels.
    for(let j=0;j<16;j++) {
      const a=j*64, edge=g.createLinearGradient(a,0,a+64,0);
      edge.addColorStop(0,'rgba(35,60,90,0)');
      edge.addColorStop(.06,j%4?'rgba(52,89,130,.45)':'rgba(165,92,61,.54)');
      edge.addColorStop(1,'rgba(20,11,7,0)');
      g.fillStyle=edge;g.fillRect(a,0,64,1024);
    }
    g.globalCompositeOperation='source-over';
    for(let i=0;i<1024;i+=96){
      g.fillStyle='#0a132c';g.fillRect(0,i,1024,4);
      g.fillStyle='#759ad8';g.fillRect(0,i,1024,1);
    }
    for(let x=0;x<1024;x+=128){g.fillStyle='#101831';g.fillRect(x,0,4,1024);g.fillStyle='#334b74';g.fillRect(x+4,0,1,1024)}
  });
  // Original wide-format graphic plates.
  const print=texture(1024,1024,g=>{
    const titles=['MERIDIAN','NIVALIS','2096','AFTER RAIN'];
    titles.forEach((title,i)=>{
      g.save();g.translate(0,256*i);g.beginPath();g.rect(0,0,1024,256);g.clip();
      const bright=['#81eeff','#ff572d','#73a5ff','#ffc79f'][i];
      g.fillStyle='#080f24';g.fillRect(0,0,1024,256);
      g.fillStyle=bright;
      if(i===0||i===3)for(let k=0;k<3;k++){
        const x=46+k*60;
        g.beginPath();g.moveTo(x,188);g.lineTo(x+64,57);g.lineTo(x+110,57);g.lineTo(x+46,188);g.fill()
      }
      else for(let y=0;y<155;y+=9){
        const half=Math.sqrt(80**2-(y-76)**2);
        g.fillRect(155-half,50+y,half*2,8-y/25);
      }
      g.fillStyle='#f3ffff';g.font='italic 900 144px Arial, sans-serif';
      g.fillText(title,302,176,666);
      g.font='bold 22px monospace';g.fillStyle=bright;g.fillText('NTVRLI       /       PORT MERIDIAN                              0'+(i+1)+'     +',60,228,900);
      for(let k=0;k<125;k++)g.fillRect(k*8,16,k%10===0?5:2,k%10===0?12:4);
      g.fillStyle='rgba(20,27,59,.25)';for(let y=0;y<256;y+=4)g.fillRect(0,y,1024,1);
      g.restore();
    })
  });
  const colors=new Map();
  function batch(map=null,glow=false){
    const xyz=[],uv=[],col=[],idx=[];
    function quad(a,b,c,d,tint,u=0,v=0,w=1,h=1){
      const n=xyz.length/3;
      xyz.push(...a,...b,...c,...d);
      uv.push(u,v,u+w,v,u+w,v+h,u,v+h);
      if(!colors.has(tint))colors.set(tint,new T.Color(tint));
      const {r,g,b:bl}=colors.get(tint);
      if(map===facade){
        const scale=.46+.44*Math.abs((a[2]-b[2])/Math.hypot(a[0]-b[0],a[2]-b[2]));
        for(const vtx of [a,b,c,d]){
          const intensity=scale*(.71+.6*Math.min(1,vtx[1]/91));
          const warm=Math.max(0,1-vtx[1]/40);
          col.push(r*intensity+.18*warm,g*intensity,bl*intensity)
        }
      }else for(let j=0;j<4;j++)col.push(r,g,bl);
      idx.push(n,n+1,n+2);if(c[0]!==d[0]||c[1]!==d[1]||c[2]!==d[2])idx.push(n,n+2,n+3);
    }
    function build(){
      if(!idx.length)return;
      const geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      if(map)geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geom.setAttribute('color',new T.Float32BufferAttribute(col,3));geom.setIndex(idx);
      const material=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,transparent:glow,depthWrite:!glow,blending:glow?T.AdditiveBlending:T.NormalBlending});
      material.forceSinglePass=true;
      const mesh=new T.Mesh(geom,material);
      mesh.renderOrder=glow?1:0;
      scene.add(mesh);return mesh;
    }
    return {quad,build};
  }
  const blocks=batch(),signs=batch(print),bridge=batch(),tunnel=batch();
  const halo=texture(128,128,g=>{
    const grad=g.createRadialGradient(64,64,0,64,64,64);
    for(const [s,a] of [[0,1],[.04,.85],[.13,.36],[.33,.12],[.7,.03],[1,0]])grad.addColorStop(s,'rgba(255,255,255,'+a+')');
    g.fillStyle=grad;g.fillRect(0,0,128,128)
  });
  const bloom=batch(halo,true);
  function beacon([x,y,z],tint,r=2){
    bloom.quad([x-r,y-r,z],[x+r,y-r,z],[x+r,y+r,z],[x-r,y+r,z],tint);
    bloom.quad([x,y-r,z+r],[x,y-r,z-r],[x,y+r,z-r],[x,y+r,z+r],tint)
  }
  function beam(q,a,b,w,tint){
    const p=new T.Vector3(...a),d=new T.Vector3(...b).sub(p).normalize();
    const n=new T.Vector3().crossVectors(d,Math.abs(d.y)>.96?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize().multiplyScalar(w*.5);
    const m=new T.Vector3().crossVectors(n,d);
    const box=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>n.clone().multiplyScalar(i).addScaledVector(m,j));
    const at=(v,i)=>[v[0]+box[i].x,v[1]+box[i].y,v[2]+box[i].z];
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      const base=tint===blue?[0x273b65,0x182344,0x192548,0x46638d]:tint===steel?[0x597bb4,0x1c2c4d,0x364e7d,0x587bb8]:null;
      q.quad(at(a,i),at(a,j),at(b,j),at(b,i),base?base[i]:tint)
    }
  }
  function track(s){
    const {x,y,z,angle}=route(s),c=cos(angle),k=sin(angle);
    return (r,h,f=0)=>[x+c*r-k*f,y+h,z-k*r-c*f]
  }
  // Keep occupied lots clear of other roads, even on the inside of a turn.
  const road=[];
  for(let s=0;s<route.lengthM;s+=6)road.push({...route(s),s});
  const near=(x,z)=>{
    let d=Infinity,at=0;
    for(const a of road){
      const d2=(a.x-x)**2+(a.z-z)**2;
      if(d2<d){d=d2;at=a.s}
    }
    return [Math.sqrt(d),at]
  };
  const towerPalette=[0x55d9fc,0x5394ec,0xff6f49,0x67d5ff,0x9595ff,0xffbe89];
  const zones=Array.from({length:9},()=>[batch(),batch(facade)]);
  function tower(x,z,w,h,distance){
    const [blocks,windows]=zones[(x<107?0:x<487?1:2)+(z<-227?0:z<116?3:6)];
    const neon=choose(towerPalette),orientation=choose([0,.12,0,-.24,.52,.78]);
    const c=cos(orientation),s=sin(orientation);
    const local=(u,y,v)=>[x+u*c-v*s,y,z+v*c+u*s];
    const shade=choose([0x9ec8ff,0xffffff,0xa6c2ee,0x778abb,0xc4dbff]);
    const style=rnd();
    const depth=w*(.67+rnd()*.33);
    function tier(base,top,r,d,lit,detail){
      const k=style<.28?.4:.83;
      const perimeter=style<.5?[[r,k*d],[k*r,d],[-k*r,d],[-r,k*d],[-r,-k*d],[-k*r,-d],[k*r,-d],[r,-k*d]]:[[r,d],[-r,d],[-r,-d],[r,-d]];
      const off=rnd(),v=rnd();
      for(let i=0;i<perimeter.length;i++){
        const [u,p]=perimeter[i],[a,b]=perimeter[(i+1)%perimeter.length];
        const span=Math.hypot(u-a,p-b);
        const corners=(from,to,scale=1)=>[local(u*scale,from,p*scale),local(a*scale,from,b*scale),local(a*scale,to,b*scale),local(u*scale,to,p*scale)];
        const side=lit&&(span>5||k<.5);
        if(side)windows.quad(...corners(base,top),i%2===0?shade:0x8999bc,off,v,span/128,(top-base)/212);
        else blocks.quad(...corners(base,top),i%2?blue:ink);
        if(detail&&i%2===0){
          blocks.quad(...corners(top-1.6,top-.5,1.004),neon);
          if(distance<199)bloom.quad(...corners(top-10,top+8,1.014),neon,.26,0,.48,1);
        }
        if(lit&&span>12&&distance<140&&base===4){
          const band=base+12+h%7;
          blocks.quad(...corners(band-1.45,band+1.25,1.012),ink);
          blocks.quad(...corners(band-.2,band+.2,1.027),neon);
          bloom.quad(...corners(band-6,band+6,1.036),neon,.24,0,.52,1);
          if(i%3===0&&top-band>10)signs.quad(...corners(band+2,band+2+span*.235,1.01),0xffffff,.998,.75-.25*(Math.floor(w)%4)+.002,-.996,.246)
        }
        if(detail&&style>.45&&span>5){
          const head=local(u*1.01,top,p*1.01),bottom=local(u*1.01,base,p*1.01);
          const aa=local(u*.93+a*.08,top,p*.93+b*.08),bb=local(u*.93+a*.08,base,p*.93+b*.08);
          blocks.quad(head,bottom,bb,aa,i===0||i===2?neon:steel);
        }
        blocks.quad(local(u,top,p),local(a,top,b),local(0,top,0),local(0,top,0),blue)
      }
    }
    tier(-3,4,w*1.15,depth*1.15,false,h<93);
    // Rooftop cooling plant, microcell arrays and maintenance rails.
    const unitHeight=h>83?h+2:h;
    if(distance<240){
      for(const j of [-1,1]){
        const u=w*.28*j;
        beam(blocks,local(u,unitHeight,-depth*.5),local(u,unitHeight,depth*.5),3.5,blue);
        beam(blocks,local(u,unitHeight+1.99,-depth*.48),local(u,unitHeight+1.99,depth*.48),.4,steel);
      }
      if(h<=83&&h>36&&style>.43){
        const x=-w*.6,tip=local(x,h+8,0);
        beam(blocks,local(x,h,0),tip,.36,steel);
        beam(blocks,local(x-1.7,h+5,0),local(x+1.7,h+5,0),.34,steel);
        beacon(tip,hot,3)
      }
    }
    tier(4,h,w,depth,true,h>73);
    if(h>83){
      const crown=h*(1.02+rnd()*.15);
      tier(h,crown,w*.76,depth*.76,style<.75,true);
      if(rnd()<.42){
        const tip=local(0,crown+4+rnd()*26,0);
        beam(blocks,local(0,crown,0),tip,.72,steel);beacon(tip,hot,4);
        if(distance<370){
          beam(blocks,local(-2.5,crown+2,0),local(2.5,crown+2,0),2,ink);
          beam(blocks,local(0,crown+1,0),local(0,crown+5,0),1.6,hot)
        }
      }
    }
  }
  const minX=Math.min(...road.map(a=>a.x)),maxX=Math.max(...road.map(a=>a.x)),minZ=Math.min(...road.map(a=>a.z)),maxZ=Math.max(...road.map(a=>a.z));
  for(let x=minX-530;x<maxX+530;x+=62)for(let z=minZ-530;z<maxZ+530;z+=62){
    const xx=x+rnd()*17,zz=z+rnd()*17;
    const [distance,station]=near(xx,zz),w=10+rnd()*12;
    if(station>1940&&station<2150&&distance<160)continue;
    if(distance>380&&w<15)continue;
    if(distance<1.67*w+15||distance>545||rnd()<.175)continue;
    if((station<310||station>route.lengthM-85)&&distance<132)continue;
    const height=Math.min(1.35*distance,27+Math.pow(rnd(),2)*174);
    tower(xx,zz,w,height,distance);
  }
  // Billboards line the outside of the viaduct. Face the incoming car.
  for(let s=386,n=0;s<route.lengthM-55;s+=94,n++){
    const side=n%2?-1:1,pt=track(s),[x,,z]=pt(21*side,0);
    if(near(x,z)[0]<20)continue;
    const panel=(r,h,f=0)=>pt(r+21*side,h+6,f-r*.68*side);
    for(let i of [-1,1])beam(blocks,panel(i*5,-26,.4),panel(i*5,2,.4),.55,blue);
    blocks.quad(panel(-9,-2.95,.08),panel(9,-2.95,.08),panel(9,2.95,.08),panel(-9,2.95,.08),ink);
    signs.quad(panel(-8.75,-2.6),panel(8.75,-2.6),panel(8.75,2.6),panel(-8.75,2.6),0xffffff,.002,.75-.25*(n%4)+.002,.996,.246);
    beam(blocks,panel(-9,-2.8),panel(9,-2.8),.14,n%2?hot:ice);
  }
  // Tide Gate. Paired, inclined pylons carry a fan of tension stays.
  for(const distance of [76,182,288]){
    const at=track(distance);
    for(const side of [-1,1]){
      const p=(x,y,z=0)=>at(x*side,y,z);
      beam(bridge,p(12,-23),p(12,4),4,blue);
      beam(bridge,p(12,0),p(14,19),2.6,steel);
      beam(bridge,p(14,19),p(.6,60),2.5,steel);
      beam(bridge,p(12,1,-1.34),p(14,19,-1.34),.46,ice);
      beam(bridge,p(14,19,-1.34),p(.6,60,-1.34),.46,ice);
      bloom.quad(p(10,19,-1.65),p(18,19,-1.65),p(4.6,60,-1.65),p(-3.4,60,-1.65),0x5a91c8,0,.45,1,.1);
      for(let k=0;k<8;k++){
        const l=13.4-k*1.55,h=21+k*4.75;
        beam(bridge,p(l-.87,h,-1.36),p(l+.87,h,-1.36),.11,ink);
        beam(bridge,p(l+1,h,-1.36),p(l+1.4,h,-1.36),.28,hot)
      }
      beam(bridge,p(13,19,1.34),p(0,59,1.34),.3,peach);
      beam(bridge,p(13.2,21),p(0,44),1.1,blue);
      beam(bridge,p(13.2,21,-.66),p(0,44,-.66),.22,hot);
      beam(bridge,p(10,29),p(0,29),1.1,blue);
      beam(bridge,p(10,28.6,-.62),p(0,28.6,-.62),.2,ice);
      for(let j=0;j<3;j++){
        beam(bridge,p(10.35,2+j*.55,-1.4),p(13.18,2+j*.55,-1.4),.22,hot)
      }
      beacon(p(11.3,2.45,-1.5),hot,3.5);
      for(let k=-1;k<=1;k+=2)for(let j=1;j<=10;j++){
        const h=17+j*3.34,top=p(14-(h-19)*.33,h,k*.75),bottom=track(distance+k*j*4.95)(10.4*side,.1);
        beam(bridge,bottom,top,.127,j%3===0?0xbdcfff:steel);
        const q=bottom.map((v,i)=>v+(top[i]-v)*.073);
        beam(bridge,bottom,q,.29,0x779ce1);
        beacon(q,ice,1.15);
      }
    }
    beam(bridge,at(0,59),at(0,64),.7,hot);
    beacon(at(0,64),hot,6);
  }
  for(const side of [-1,1])for(let s=18;s<346;s+=8){
    const a=track(s),b=track(s+8);
    beam(bridge,a(side*10,-.24),b(side*10,-.24),1.32,blue);
    bridge.quad(a(side*8,-.2),b(side*8,-.2),b(side*10,-.2),a(side*10,-.2),ink);
    beam(bridge,a(side*9.45,.47),b(side*9.45,.47),.18,ice);
  }
  // Shell built from a parametric swept cross-section. Each rib twists along the bank.
  function arch(i,k){
    const t=k/12,theta=t*PI;
    const d=1190+5*i;
    const p=track(d+2.1*sin(theta+i*.12));
    const twist=sin(i*.21+theta)*sin(theta);
    return p(-10.7*cos(theta)+twist*3,2+sin(theta)*(10+3*cos(i*.18))+twist*1.8)
  }
  for(let i=0;i<=52;i++){
    for(let k=0;k<12;k++){
      const a=arch(i,k),b=arch(i,k+1);
      beam(tunnel,a,b,.54,k<7?steel:blue);
      if(i>4&&i<48&&((k>=2&&k<10)||k<2)){
        const c=arch(i+1,k+1),d=arch(i+1,k);
        tunnel.quad(a,b,c,d,k===7?blue:ink);
        const lintel=pt=>[pt[0],pt[1]-.08,pt[2]];
        if(k===3||k===7||k===9){
          const side=(j,n)=>[arch(j,n-.9),arch(j,n+.9)].map(lintel);
          const [p1,p2]=side(i,k),[p3,p4]=side(i+1,k);
          bloom.quad(p1,p2,p4,p3,k===7?0x4e7cbb:0xbc5030,0,.46,1,.08)
        }
      }
      if((k===3||k===9||k===7)&&i<52){
        const lower=pt=>[pt[0],pt[1]-.4,pt[2]];
        beam(tunnel,lower(a),lower(arch(i+1,k)),k===7?.55:.26,k===7?0x8fdaff:0xff672e)
      }
      if((i%4===1||i===0||i===52)&&k>=1&&k<11){
        const offset=pt=>[pt[0],pt[1]-.4,pt[2]];
        beam(tunnel,offset(a),offset(b),.21,k<7?ice:peach);
        if(i>0&&i<52){
          const p=(j,l)=>offset(arch(j,l));
          bloom.quad(p(i-.33,k),p(i+.33,k),p(i+.33,k+1),p(i-.33,k+1),k<7?0x587ed3:0xcb8050,0,.45,1,.09)
        }
      }
    }
    for(const k of [0,12]){
      const a=arch(i,k),b=[a[0],-1,a[2]];
      beam(tunnel,a,b,1.3,blue);
      if(i<52){
        const tip=arch(i+1,k),low=pt=>[pt[0],pt[1]-3,pt[2]];
        tunnel.quad(a,tip,low(tip),low(a),ink);
        const inset=pt=>[pt[0]-.7*(k===0?-1:1)*cos(route(1190+i*5).angle),pt[1]-.42,pt[2]+.7*(k===0?-1:1)*sin(route(1190+i*5).angle)];
        beam(tunnel,inset(a),inset(tip),.12,k===0?ice:peach);
      }
      if(i%2===0)beacon(a,k===0?ice:hot,2.3)
    }
  }
  // Harbour-side observation wheel with twin illuminated rims.
  const wheel=track(2110),rim=(a,r,h=0)=>wheel(-103+cos(a)*r,56+sin(a)*r,h);
  for(let i=0;i<72;i++){
    const a=i/36*PI,b=(i+1)/36*PI;
    for(const h of [-2,2]){
      beam(blocks,rim(a,52,h),rim(b,52,h),1.1,blue);
      beam(blocks,rim(a,52.7,h),rim(b,52.7,h),.42,h===2?ice:hot);
      if(i%3===0)beam(blocks,rim(a,7,-h),rim(b,51.8,h),.24,steel)
    }
    beam(blocks,rim(a,8),rim(b,8),1.6,0xff824e);
    if(i%2===0){
      beam(blocks,rim(a,52,-3),rim(a,52,3),3.2,blue);
      beacon(rim(a,52,-3),hot,4)
    }
  }
  for(let side of [-1,1])beam(blocks,wheel(-103+side*26,-24),rim(0,0),5,blue);
  // A suspended magnetic train crosses the viaduct in two districts. Moving
  // geometry is shared between the spans, with each train using a single draw.
  const consist=batch();
  for(let i=0;i<6;i++){
    const left=21*i-62,right=left+20;
    for(let side of [-1,1]){
      const p=(x,y,z=0)=>[x,y,side*(1.8+z)];
      const pane=(a,b,l,h,col,z)=>consist.quad(p(a,l,z),p(b,l,z),p(b,h,z),p(a,h,z),col);
      pane(left,right,0,3.6,0xaec9ff,0);
      pane(left+.1,right-.1,.09,.33,0xf54524,.02);
      pane(left,right,.9,3,ink,.02);
      for(let j=0;j<11;j++)pane(left+.34+j*1.79,left+1.89+j*1.79,1.15,2.64,rnd()<.64?0xffe0c0:ice,.04);
      const end=side<0?left:right;
      consist.quad([end,0,-1.8],[end,0,1.8],[end,3.6,1.8],[end,3.6,-1.8],blue);
      const level=side<0?0:3.6;
      consist.quad([left,level,-1.8],[left,level,1.8],[right,level,1.8],[right,level,-1.8],blue)
    }
  }
  const trains=[],train=consist.build();
  for(const d of [412,2236]){
    const a=track(d);
    beam(blocks,a(-233,16),a(233,16),2.4,blue);
    for(const side of [-1,1]){
      beam(blocks,a(-216,14.9,side*1.1),a(216,14.9,side*1.1),.42,steel);
      for(let h=-144;h<=144;h+=12)beam(blocks,a(h,15,side*1.24),a(h+11,17,side*1.24),.2,steel)
    }
    for(const k of [-1,1]){
      beam(blocks,a(-232,15.8,1.4*k),a(232,15.8,1.4*k),.24,ice);
      for(const dir of [-1,1]){
        const x=k*215;
        beam(blocks,a(x,-24,3*dir),a(x,24,3*dir),7,ink);
      }
      for(let x=26;x<209;x+=42){
        const [xx,,zz]=a(k*x,0);
        if(near(xx,zz)[0]>15){
          beam(blocks,a(k*x,-28),a(k*x,16),2.5,steel);
          for(const dir of [-1,1])beam(blocks,a(k*x,10),a(k*x+dir*5,15),1.16,blue);
          beam(blocks,a(k*x,3,-1.29),a(k*x,12,-1.29),.35,hot);
          beacon(a(k*x,12,-1.4),hot,2.6)
        }
      }
    }
    const car=trains.length?train.clone():train;
    car.rotation.y=route(d).angle;
    if(car!==train)scene.add(car);
    trains.push([car,a]);
  }
  // Aerial commuter lanes follow the open space above the road deck,
  // in opposite directions. All the nav lights share one instanced batch.
  const skiff=batch(),exhaust=batch(halo,true);
  for(const side of [-1,1]){
    const shell=(y,z)=>[side*1.7,y,z];
    skiff.quad(shell(-.4,3),shell(-.4,-2),shell(.6,-1),shell(.6,2),ink);
    skiff.quad([-1.7,-.4,3],[1.7,-.4,3],[1.7,-.4,-2],[-1.7,-.4,-2],blue);
    skiff.quad([side*1.7,-.44,-1.65],[side*1.7,-.44,-1.25],[side*.5,-.44,-1.25],[side*.5,-.44,-1.65],ice);
    skiff.quad([side*1.7,-.44,2.6],[side*1.7,-.44,3],[side*.5,-.44,3],[side*.5,-.44,2.6],hot);
    exhaust.quad([side*1.7-2,-.55,-4],[side*1.7+2,-.55,-4],[side*1.7+2,-.55,.8],[side*1.7-2,-.55,.8],ice);
    exhaust.quad([side*1.7-1.8,-.55,-3],[side*1.7+1.8,-.55,-3],[side*1.7+1.8,-.55,16],[side*1.7-1.8,-.55,16],hot);
  }
  const craftCount=40,rotor=new T.Object3D();
  const flow=[skiff.build(),exhaust.build()].map(m=>{
    const mesh=new T.InstancedMesh(m.geometry,m.material,craftCount);
    mesh.frustumCulled=false;mesh.renderOrder=m.renderOrder;
    scene.remove(m);scene.add(mesh);return mesh
  });
  const slots=Array.from({length:craftCount},(_,i)=>i*route.lengthM/craftCount+rnd()*99);
  function flight(time){
    for(let i=0;i<craftCount;i++){
      const direction=i%2?1:-1;
      const s=slots[i]+direction*(44+(i%5)*4)*time;
      const {x,y,z,angle}=route(s);
      const offset=direction*6+3*sin(s*.017+i);
      const u=(s%route.lengthM+route.lengthM)%route.lengthM;
      const approach=Math.min(u>355?u-355:0,route.lengthM-u);
      const height=42+34*Math.max(0,1-approach/154);
      rotor.position.set(x+offset*cos(angle),y+height+direction*8+2*cos(s*.04+i),z-offset*sin(angle));
      rotor.rotation.y=angle+(direction===1?0:PI);
      rotor.updateMatrix();for(const mesh of flow)mesh.setMatrixAt(i,rotor.matrix)
    }
    for(const mesh of flow)mesh.instanceMatrix.needsUpdate=true
  }
  for(const group of [...zones.flat(),blocks,signs,bridge,tunnel,bloom])group.build();
  function update(elapsed=0){
    flight(elapsed);
    for(let i=0;i<trains.length;i++){
      const [car,a]=trains[i];
      car.position.set(...a(((elapsed*34+649+i*45)%610-305)*(1-2*i),17.2))
    }
  }
  update(0);return update;
}
