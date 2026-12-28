// Nivalis 01 / Vesper GT / Rook RS • sectional coachwork, drawn in metres, nose along -Z.
// One indexed batch per finish. Moving rims share a separate geometry.
export function makeCar(T, color=0xe8ede8, hero=true, build={}) {
  const car = new T.Group(), {sin,cos,PI,sqrt,abs,max,min} = Math, tau=2*PI
  const {
    model=0,finish=0,wing=2,rims:rim=0,rimColor=0x9eaab3,accent=0xff5033,
    livery=hero?2:0,glass:tintLevel=1,lights=0xe6fbff,kit=1,ride=0
  }=build
  const nivalis=model===0, vesper=model===1, rook=model===2
  const paint = new T.MeshStandardMaterial({
    color,metalness:[.38,.16,.77][finish],roughness:[.206,.71,.29][finish]
  })
  const glass = new T.MeshStandardMaterial({
    color:[0x537381,0x122638,0x030811][tintLevel],
    metalness:[.46,.59,.68][tintLevel],roughness:[.182,.135,.103][tintLevel]
  })
  const drop=[0,.038,.069][ride]
  let sprung=true
  // Warp all coachwork and its trim together. Axles stay at road level.
  function body(x,y,z) {
    const scale=rook?1.13+.24*max(0,-z-1.35):vesper?1.028+.16*max(0,-z-1.52):1
    return [x,y*scale-drop,z]
  }
  const carbon = new T.MeshStandardMaterial({metalness:.29,roughness:.48})
  const rear = new T.MeshBasicMaterial({color:0xff3345})
  const lamp = new T.MeshBasicMaterial()
  const boost = new T.MeshBasicMaterial({color:0x511824})
  const batches = new Map(), rims = new T.MeshStandardMaterial({metalness:.52,roughness:.29})
  let current, tint
  function use(mat,col=0xffffff) {
    if(!batches.has(mat)) batches.set(mat,{p:[],c:[],i:[],uv:[]})
    current = batches.get(mat)
    tint = new T.Color(col)
  }
  function sheet(m,n,point) {
    const {p,c,i,uv}=current
    for(let y=0;y<=n;y++) for(let x=0;x<=m;x++) {
      const j=p.length/3
      const pos=point(x/m,y/n,x,y)
      p.push(...(sprung?body(...pos):pos)); c.push(tint.r,tint.g,tint.b);uv.push(x/m,y/n)
      if(x&&y) i.push(j-2-m,j-1,j,j-2-m,j,j-1-m)
    }
  }
  const lerp=(a,b,t)=>a+(b-a)*t
  function band(a,b){
    sheet(a.length-1,1,(u,v,i)=>v?b[i]:a[i])
  }
  function rectangle(x,y,z,w,h,d,tilt=0, slant=0) {
    const points=s=>[[-1,-1],[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>[x+a*w/2,y+b*h/2+a*w*slant/2,z+s*d/2+b*h*tilt/2])
    for(const s of [-1,1]) {
      const p=points(s)
      band([p[0],p[1]],[p[3],p[2]])
    }
    band(points(-1),points(1))
  }
  function pipe(path,r,sides=hero?6:4) {
    const pts=path.map(p=>new T.Vector3(...p))
    const frames=pts.map((p,i)=>{
      const v=pts[min(pts.length-1,i+1)].clone().sub(pts[max(0,i-1)]).normalize()
      const a=(abs(v.y)>.997?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).cross(v).normalize()
      return [a,v.cross(a)]
    })
    sheet(sides,path.length-1,(t,q,j,i)=>pts[i].clone().addScaledVector(frames[i][0],r*cos(t*tau)).addScaledVector(frames[i][1],r*sin(t*tau)).toArray())
  }
  const black=0x080c12, slate=0x212b34, nickel=0x9fb0b9
  const axle=[-1.41,1.401], arch=z=> {
    const k=min(...axle.map(a=>abs(z-a)))
    return k>.408 ? .163:.331+(rook?0:drop*.84)+sqrt(max(0,.408**2-k*k))
  }
  // z, beam, wing crown, belt, centreline, tumblehome
  const stations=[
    [-2.33,.764,.482,.397,.444,.11],[-2.18,.926,.561,.47,.521,.037],
    [-1.84,.988,.704,.56,.589,.018],[-1.44,1.006,.803,.615,.636,.016],
    [-1.01,.974,.772,.605,.691,.028],[-.68,.949,.741,.607,.703,.046],
    [-.11,.94,.771,.638,.704,.093],[.49,.957,.799,.69,.743,.127],
    [.88,1.003,.848,.724,.773,.047],[1.39,1.037,.884,.754,.803,.019],
    [1.84,1.009,.862,.747,.804,.031],[2.12,.962,.821,.7,.803,.038],
    [2.244,.902,.803,.687,.794,.072]]
  function dim(z) {
    let i=0
    while(i<stations.length-2&&stations[i+1][0]<z) i++
    const B=stations[i], C=stations[i+1], A=stations[max(0,i-1)], D=stations[min(i+2,stations.length-1)],t=(z-B[0])/(C[0]-B[0])
    return B.map((b,k)=>b+.5*t*((C[k]-A[k])+t*((2*A[k]-5*b+4*C[k]-D[k])+t*(3*(b-C[k])+D[k]-A[k]))))
  }
  function profile(z,s) {
    const [,w,high,belt,mid,inset]=dim(z), low=arch(z), level=k=>max(k,low+.008)
    if(rook) {
      return [[0,mid],[.44,mid-.009],[.57,mid-.017],[.68,lerp(mid,high,.62)],[.771,high],[.834,high+.008],[.926,high],[.975,high-.024],[.995,level(high-.037)],[1,level(belt)],[1,level(belt-.105)],[.981,level(.287)],[.98,low],[.853,low-.006]].map(([x,y],i)=>[x*w*s,i>4?max(y,low-.006):y,z-(i>=7 ? .096:i>5 ? .014:0)*max(0,z-2.01)/.234])
    }
    return [[0,mid],[.44,mid-.019],[.57,mid-.029],[.68,lerp(mid,high,.39)],[.77,high-.015],[.825,high],[.89,high-.009],[.955,high-.043],[.994,level(lerp(high,belt,.68))],[1,level(belt)],[1-.47*inset,level(belt-.085)],[1-inset,level(.301)],[.974,low],[.853,low-.006]].map(([x,y],i)=>[x*w*s,i>4?max(y,low-.006):y,z-(i>=7 ? .096:i>5 ? .014:0)*max(0,z-2.01)/.234])
  }
  const count=hero?90:44
  const zs=Array.from({length:count+1},(_,i)=>lerp(-2.33,2.244,i/count))
  for(const z of axle)for(const s of [-1,1]) zs.push(z+s*.408,z+s*.409,z+s*.405,z+s*.39)
  zs.sort((a,b)=>a-b)
  use(carbon,black)
  rectangle(0,.163,0,1.48,.078,4.46)
  rectangle(0,.339,.07,1.516,.361,4.12)
  for(const s of [-1,1]) {
    use(paint)
    const rows=zs.map(z=>profile(z,s))
    sheet(13,zs.length-1,(_,v,i,j)=>rows[j][i])
    // panel seams, rocker, flared intake and door blade
    use(carbon,black)
    rectangle(.91*s,.142,0,.204,.077,2.04)
    if(kit>0){
      use(carbon,accent)
      rectangle(.977*s,.153,0,.084,.018,1.981)
    }
    if(kit===2){
      use(carbon,black)
      band([[s*1.038,.119,.578],[s*1.038,.12,.952]],[[s*1.041,.183,.753],[s*1.043,.335,.945]])
      use(carbon,accent)
      pipe([[s*1.037,.119,.565],[s*1.042,.347,.943]],.008)
    }
    use(carbon,black)
    if(nivalis){
      band([[.91*s,.175,.31],[.948*s,.685,.854],[.974*s,.728,.91]],[[.973*s,.16,.971],[.988*s,.69,.975],[.99*s,.729,.943]])
      use(paint)
      band([[s*.985,.155,.86],[s*.993,.591,.955],[s*.985,.715,.939]],[[s*.966,.163,.984],[s*.98,.59,.995],[s*.99,.718,.96]])
    } else if(vesper){
      const slat=[[.972*s,.571,-.999],[.967*s,.601,-.827],[.956*s,.621,-.471]]
      band(slat,slat.map(([x,y,z],i)=>[x,y-(.119-.058*i),z]))
      use(carbon,accent)
      pipe(slat,.012)
      pipe([[.939*s,.262,.683],[.97*s,.397,.844],[1.012*s,.602,.983]],.012)
    } else {
      rectangle(.971*s,.28,.041,.05,.062,1.937)
      use(carbon,accent)
      rectangle(.989*s,.296,.041,.037,.009,1.922)
      for(const z of axle) {
        const arc=Array.from({length:21},(_,i)=>[s*(dim(z+.429*cos(PI*i/20))[1]+.004),.305+.411*sin(PI*i/20),z+.429*cos(PI*i/20)])
        use(carbon,slate)
        band(arc,arc.map(([x,y,a])=>[x-.013*s,y+.05,z+1.095*(a-z)]))
        use(carbon,nickel)
        if(hero)for(let i=1;i<=20;i+=3) {
          const [x,y,a]=arc[i]
          rectangle(x,y+.016,a,.021,.013,.014)
        }
      }
    }
    if(hero) {
      // Marker lamp and panel break.
      use(lamp,lights)
      pipe([[.981*s,.619,-.98],[.963*s,.641,-.863]],.007)
      use(carbon,slate)
      pipe([[.975*s,.188,-.845],[.94*s,.33,-.895],[.959*s,.621,-.813],[.957*s,.703,-.737]],.005)
      pipe([[s*.967,.177,-.978],[s*1.01,.184,.686],[s*1.015,.336,.979]],.022)
      rectangle((rook ? .959:.929)*s,.619,.305,rook ? .027:.047,.025,.146)
      use(carbon,black)
      for(const z of axle) pipe(Array.from({length:31},(_,i)=>[s*(dim(z+.403*cos(PI*i/30))[1]-.014),.328+(rook?0:drop*.84)+.405*sin(PI*i/30),z+.405*cos(PI*i/30)]),.014)
    }
    // mirrors
    use(carbon,black)
    const mirror=vesper?-.21:rook?-.481:-.587
    pipe([[.86*s,.738,mirror-.043],[1.006*s,.854,mirror],[1.074*s,.864,mirror]],.022)
    use(paint)
    sheet(12,6,(u,v)=>[s*(1.019+.117*cos(v*PI)),.881+.048*sin(v*PI)*cos(u*tau)+.011*cos(v*PI),mirror+.073*sin(v*PI)*sin(u*tau)])
    if(hero){
      use(carbon,black)
      sheet(12,6,(u,v)=>[s*(1.023+.103*cos(v*PI)),.879+.041*sin(v*PI)*cos(u*tau)+.01*cos(v*PI),mirror+.054+.038*sin(v*PI)*sin(u*tau)])
      use(glass)
      sheet(12,1,(u,v)=>[s*(1.023+.094*cos(u*tau)*v),.879+.034*sin(u*tau)*v+.01*cos(u*tau)*v,mirror+.093])
    }

  }
  // Wraparound canopy. The roof sits on a finer glass buck, with painted roof rails.
  const roof=nivalis?
    [[-1.11,.625,.62],[-.96,.69,.733],[-.64,.753,.947],[-.294,.749,1.129],[-.092,.742,1.189],[.246,.737,1.205],[.509,.738,1.174],[.91,.737,1.054],[1.35,.716,.896],[1.673,.686,.802]]:
    vesper?
    [[-.732,.642,.648],[-.491,.709,.85],[-.286,.742,1.065],[.012,.746,1.219],[.246,.739,1.26],[.493,.74,1.249],[.813,.74,1.17],[1.096,.728,1.04],[1.414,.729,.934],[1.897,.687,.77]]:
    [[-.846,.712,.633],[-.671,.772,.779],[-.406,.793,1.048],[-.162,.793,1.21],[.11,.799,1.231],[.423,.799,1.235],[.838,.799,1.226],[1.079,.79,1.189],[1.393,.743,.934],[1.537,.739,.78]]
  const spline=new T.CatmullRomCurve3(roof.map(([z,w,h])=>new T.Vector3(z,w,h)))
  function canopy(u,t,s,h=0) {
    const {x:z,y:w,z:peak}=spline.getPoint(t)
    const y=peak-(peak-(.649+.125*t))*(rook ? .057*u*u+.943*u**13:.096*u*u+.904*u**8)
    return [u*(w+h)*s,y+h,z]
  }
  for(const s of [-1,1]) {
    use(glass)
    sheet(hero?16:9,hero?36:18,(u,v)=>canopy(u,v,s))
    use(paint)
    const roofLength=rook ? .373:.272
    sheet(8,9,(u,v)=>canopy(u*.716,.354+v*roofLength,s,.009))
    if(rook){
      sheet(5,5,(u,v)=>canopy(.64+.35*u,.646+.305*v-.026*u,s,.018))
      use(carbon,black)
      sheet(4,1,(u,v)=>canopy(.724+.263*u,.492+.039*v,s,.013))
      use(paint)
    }
    sheet(1,18,(u,v)=>canopy(.691+.075*u+.24*max(.34-v,0)+.09*max(v-.73,0),.014+.696*v,s,.011))
    if(!rook)sheet(6,10,(u,v)=>canopy(.647+.327*u,.584+v*.348-u*.051,s,.009))
    use(carbon,black)
    pipe([0,.4,.73,.94,1].map(a=>canopy(a,.34+roofLength,s,.015)),.009)
    if(hero){
      pipe([0,.4,.73,.94,1].map(a=>canopy(.72*a,.35,s,.012)),.009)
      if(nivalis)for(let i=0;i<7;i++){
        const p=Array.from({length:6},(_,k)=>canopy(.647*k/5,.667+i*.039,s,.016))
        pipe(p,.019)
      }
    }
  }
  // Painted stripes follow bonnet, cabin roof and deck at matching stations.
  if(livery)for(const s of [-1,1]) {
    const bands=livery===1?[[.034,.122,accent],[.174,.019,accent]]:
      [[0,.112,black],[.112,.034,accent],[.172,.009,accent]]
    for(const [start,width,col] of bands){
      use(carbon,col)
      sheet(1,16,(u,v)=>{
        const z=lerp(-2.321,roof[0][0]+.059,v), [,w,,,mid]=dim(z)
        const x=start+width*u
        return [x*s,mid-(rook ? .009:.019)*x/(w*.44)+.005,z]
      })
      sheet(1,13,(u,v)=>{
        const t=.355+(rook ? .359:.25)*v, w=spline.getPoint(t).y
        return canopy((start+width*u)/w,t,s,.015)
      })
      sheet(1,6,(u,v)=>{
        const z=lerp(roof[9][0],2.228,v), [,w,,,mid]=dim(z)
        const x=start+width*u
        return [x*s,mid-(rook ? .009:.019)*x/(w*.44)+.006,z]
      })
    }
  }
  // Visor fascia, folded rear light strip and floating ducktail.
  use(carbon,black)
  rectangle(0,.436,2.166,1.752,.568,.126)
  rectangle(0,.32,-2.227,1.511,.241,.193)
  for(const s of [-1,1]){
    const line=[[0,.637,2.285],[s*.36,.652,2.272],[s*.538,.696,2.261],[s*.809,.708,2.248],[s*.973,.733,2.199],[s*1.014,.756,1.999]]
    use(carbon,black)
    const top=[[0,.791,2.244],[s*.36,.79,2.244],[s*.538,.788,2.244],[s*.814,.779,2.244],[s*.969,.794,2.17],[s*1.007,.803,1.99]]
    const bottom=line.map(([x,y,z],k)=>[x,k<4 ? .48:k===4 ? .546:.661,z-.002])
    band(top,line); band(line,bottom)
    use(paint)
    band(top,top.map(([x,y,z])=>[x,y+.017,z-.11]))
    band(bottom,[[0,.397,2.267],[.353*s,.399,2.262],[.51*s,.435,2.258],[.796*s,.422,2.251],[.965*s,.487,2.153],[.998*s,.675,1.997]])
    band([[.803*s,.239,2.28],[.796*s,.424,2.272],[.818*s,.482,2.234]],[[.955*s,.244,2.005],[.983*s,.449,2.097],[.986*s,.56,2.117]])
    use(rear)
    if(nivalis) {
      pipe(line,.019)
      pipe([[.523*s,.653,2.274],[.802*s,.666,2.262],[.896*s,.681,2.213],[.849*s,.601,2.243]],.011)
      if(hero) {
        use(lamp,0xffc4b2)
        pipe(line.slice(1,5).map(([x,y,z])=>[x,y+.007,z+.017]),.004)
        use(carbon,slate)
        for(let i=0;i<5;i++)rectangle(s*.689,.514+i*.023,2.266,.266,.009,.017,.55,.051*s)
      }
    } else if(vesper) {
      use(rear)
      pipe([[.247*s,.634,2.289],[.49*s,.666,2.279],[.707*s,.739,2.264],[.835*s,.731,2.258],[.941*s,.701,2.233],[.855*s,.637,2.252],[.64*s,.585,2.263],[.426*s,.577,2.279]],.021)
      pipe([[.515*s,.622,2.278],[.723*s,.68,2.262],[.822*s,.686,2.259]],.012)
      use(carbon,nickel)
      pipe([[.409*s,.533,2.285],[.783*s,.537,2.258],[.851*s,.568,2.25]],.007)
    } else {
      for(const x of [.447,.731]){
        const ring=(radius,z)=>Array.from({length:hero?29:15},(_,i)=>{
          const a=tau*i/(hero?28:14)
          return [s*(x+cos(a)*radius),.629+sin(a)*radius*.881,z]
        })
        use(carbon,slate)
        band(ring(.139,2.284),ring(.139,2.233))
        use(carbon,black)
        band(ring(.139,2.284),ring(0,2.284))
        use(rear)
        band(ring(.112,2.287),ring(.082,2.287))
        band(ring(.042,2.287),ring(0,2.287))
        if(hero){
          use(lamp,0xff947c)
          band(ring(.114,2.288),ring(.108,2.288))
        }
      }
    }
    if(hero) {
      use(carbon,slate)
      const lip=[[s*.837,.486,2.262],[s*.961,.554,2.201],[s*.989,.632,2.06]]
      pipe(lip,.009)
      use(carbon,accent)
      pipe([[s*.852,.162,2.227],[s*.935,.171,2.17],[s*.96,.211,2.036]],.009)
    }
    use(carbon,black)
    for(const a of (kit===2?[.135,.242,.351,.787,.872]:kit===1?[.135,.326,.787,.872]:[.331,.796]))rectangle(s*a,.186,2.14-(a>.72 ? .052:0),.023,.161,.393,.27)
    use(carbon,0x121922)
    band([[0,.129,2.344],[s*.413,.128,2.337],[s*.918,.134,2.271]],[[0,.344,2.237],[s*.413,.327,2.243],[s*.96,.174,1.949]])
    use(carbon,black)
    if(wing===2) {
      const wh=rook?1.121:vesper?1.023:.947
      rectangle((rook ? .774:.52)*s,.777+(wh-.777)*.5,2.045,.049,wh-.776,.13,.492)
      rectangle(.953*s,wh,2.132,.022,.124,.278,.27)
      rectangle(.473*s,wh,2.139,.947,.046,.216,-.74,.04*s)
      use(paint)
      rectangle(.471*s,wh+.029,2.136,.941,.014,.197,-.74,.04*s)
      use(carbon,accent)
      rectangle(.969*s,wh+.027,2.137,.013,.015,.248,.27)
    } else if(wing===1){
      const lip=[[0,.878,2.284],[s*.56,.875,2.274],[s*.847,.848,2.244],[s*.924,.817,2.178]]
      band(lip,lip.map(([x,y,z])=>[x,y-.086,z-.053]))
      band(lip.map(([x,y,z])=>[x,y-.014,z-.083]),lip.map(([x,y,z])=>[x,y-.089,z-.117]))
      use(paint)
      band(lip,lip.map(([x,y,z])=>[x,y-.017,z-.084]))
      use(carbon,accent)
      pipe(lip,.008)
    }
    if(kit===2) {
      use(carbon,accent)
      pipe([[0,.133,2.349],[s*.413,.131,2.344],[s*.918,.138,2.281]],.013)
    }
    // Chamfered turbine outlets
    if(nivalis){
      const tip=(r,z)=>Array.from({length:9},(_,i)=>[s*(.576+r*1.53*cos(tau*(i+.5)/8)),.324+r*sin(tau*(i+.5)/8),z])
      use(carbon,nickel)
      band(tip(.096,2.337),tip(.108,2.337))
      use(carbon,black)
      band(tip(.109,2.336),tip(.11,2.108))
      band(tip(.096,2.337),tip(0,2.274))
      use(boost)
      band(tip(.07,2.339),tip(0,2.339))
    } else for(const x of (rook?[.526,.718]:[.574])) {
      const m=hero?24:12
      const tip=(r,z)=>Array.from({length:m+1},(_,i)=>[s*(x+r*(rook ? .85:1.61)*cos(tau*i/m)),.313+r*.884*sin(tau*i/m),z])
      use(carbon,nickel)
      band(tip(.087,2.338),tip(.104,2.338))
      use(carbon,black)
      band(tip(.104,2.337),tip(.104,2.184))
      band(tip(.087,2.338),tip(0,2.315))
      use(boost)
      band(tip(.069,2.339),tip(0,2.339))
    }
    use(carbon,black)
    band([[.412*s,.384,2.274],[.731*s,.416,2.264],[.822*s,.322,2.238]],[[.411*s,.218,2.303],[.731*s,.188,2.282],[.827*s,.198,2.244]])
    // Headlamps
    use(carbon,black)
    if(!vesper)band([[0,.465,-2.339],[s*.69,.485,-2.339],[s*.916,.554,-2.174]],[[0,.136,-2.349],[s*.747,.132,-2.349],[s*.93,.154,-2.176]])
    if(vesper) {
      band([[0,.456,-2.339],[s*.419,.45,-2.338]],[[0,.136,-2.356],[s*.371,.134,-2.355]])
    }
    if(hero) {
      use(carbon,slate)
      for(let i=0;i<5;i++)rectangle(.215*s,.209+.032*i,-2.353,.43,.009,.013)
      use(carbon,black)
    }
    if(!rook) {
      use(paint)
      band([[0,.46,-2.332],[.421*s,.471,-2.336],[.702*s,.486,-2.329]],[[0,.384,-2.382],[.421*s,.396,-2.38],[.702*s,.399,-2.348]])
      use(carbon,black)
    }
    if(nivalis){
      const lampPath=[[s*.442,.46,-2.348],[s*.726,.474,-2.35],[s*.892,.51,-2.238],[s*.957,.58,-2.029]]
      pipe(lampPath,.046)
      use(lamp,lights)
      for(const k of [-1,1]) pipe(lampPath.map(([x,y,z])=>[x*1.017,y+.019*k,z-.045]),.009)
      pipe([[s*.859,.483,-2.288],[s*.781,.273,-2.346]],.014)
    } else if(vesper) {
      const eye=[[s*.401,.45,-2.37],[s*.571,.481,-2.348],[s*.783,.523,-2.283],[s*.867,.572,-2.141],[s*.913,.64,-1.925]]
      use(carbon,black)
      pipe(eye,.059)
      use(paint)
      band([[.381*s,.387,-2.376],[.744*s,.397,-2.351],[.921*s,.453,-2.204]],[[.338*s,.157,-2.372],[.733*s,.145,-2.356],[.939*s,.157,-2.18]])
      use(carbon,black)
      band([[.469*s,.348,-2.395],[.714*s,.359,-2.382],[.881*s,.405,-2.236]],[[.528*s,.218,-2.392],[.731*s,.229,-2.381],[.871*s,.226,-2.26]])
      use(lamp,lights)
      pipe(eye.map(([x,y,z])=>[x*1.026,y+.054,z-.065]),.014)
      pipe(eye.slice(1,4).map(([x,y,z])=>[x*1.026,y+.018,z-.085]),.008)
      use(carbon,nickel)
      pipe([[0,.362,-2.379],[s*.421,.365,-2.382],[s*.337,.193,-2.39],[0,.176,-2.39]],.011)
    } else {
      use(carbon,black)
      rectangle(s*.656,.431,-2.328,.534,.161,.131)
      use(lamp,lights)
      for(const x of [.492,.719]) {
        rectangle(s*x,.445,-2.396,.181,.038,.005)
        rectangle(s*x,.405,-2.396,.181,.011,.005)
      }
      use(lamp,0xff8822)
      rectangle(s*.868,.426,-2.396,.035,.074,.004)
      use(carbon,slate)
      for(let i=0;i<4;i++)rectangle(.192*s,.401+.021*i,-2.359,.384,.011,.048)
      use(paint)
      band([[.851*s,.324,-2.357],[.876*s,.456,-2.357]],[[.94*s,.289,-2.157],[.939*s,.477,-2.171]])
      rectangle(s*.439,.319,-2.34,.876,.074,.103)
      rectangle(s*.822,.229,-2.32,.156,.183,.13)
    }
    use(paint)
    if(!rook)band([[s*.143,.433,-2.36],[s*.7,.422,-2.372],[s*.941,.481,-2.178]],[[s*.31,.39,-2.378],[s*.676,.362,-2.379],[s*.934,.392,-2.174]])
    band([[s*.349,.146,-2.367],[s*.743,.139,-2.379],[s*.931,.158,-2.209]],[[s*.496,.219,-2.383],[s*.731,.19,-2.384],[s*.937,.195,-2.222]])
    use(carbon,slate)
    band([[0,.119,-2.399],[s*.716,.123,-2.394],[s*.971,.139,-2.152]],[[0,.154,-2.25],[s*.716,.15,-2.291],[s*.971,.158,-1.982]])
    if(kit>0) {
      use(carbon,accent)
      pipe([[0,.121,-2.403],[s*.717,.125,-2.399],[s*.975,.142,-2.156]],kit===2 ? .017:.008)
    }
    if(kit===2) {
      use(carbon,black)
      for(let i=0;i<2;i++) {
        const y=.195+i*.059
        band([[s*.794,y,-2.351],[s*.982,y+.037,-2.124],[s*.993,y+.084,-1.942]],[[s*.827,y,-2.383],[s*1.031,y+.037,-2.161],[s*1.042,y+.084,-1.954]])
      }
    }
    if(hero&&nivalis) {
      use(carbon,black)
      sheet(5,15,(u,v)=>{
        const z=lerp(-1.921,-1.145,v)
        const x=lerp(.258-.081*v,.279+.146*v,u)
        return [x*s,dim(z)[4]+.005-.043*x,z]
      })
    } else if(hero) {
      use(carbon,black)
      for(let i=0;i<5;i++) {
        const z=(vesper?-1.121:-1.431)+i*.057
        pipe([[s*.237,dim(z)[4]-.001,z],[s*.406,dim(z)[4]-.013,z]],.015)
      }
    }
  }
  sprung=false
  // Satin rubber, forged turbine spokes and fixed brake calipers.
  const wheels=[], rubberFinish=new T.MeshStandardMaterial({roughness:.668,metalness:.066})
  const tyre=hero?rubberFinish:carbon
  for(const s of [-1,1]) for(const z of axle) {
    const x=(z<0 ? .838:.86)*s, y=.365
    if(hero) {
      wheels.push([x,y,z,s])
      if(wheels.length>1) continue
    }
    const radial=(r,u,d)=>hero?[d,r*cos(tau*u),r*sin(tau*u)]:[x+d*s,y+r*cos(tau*u),z+r*sin(tau*u)]
    const n=hero?36:20
    use(tyre,0x151821)
    const rubber=[[.27,-.131],[.341,-.133],[.365,-.091],[.365,.105],[.347,.139],[.323,.15],[.277,.148]]
    sheet(n,rubber.length-1,(u,v,i,j)=>radial(rubber[j][0],u,rubber[j][1]))
    use(tyre,black)
    sheet(n,1,(u,v)=>radial(.281*v,u,.127))
    sheet(n,1,(u,v)=>radial(.334*v,u,-.128))
    use(tyre,rimColor)
    sheet(n,1,(u,v)=>radial(.268+.011*v,u,.15))
    if(hero){
      use(tyre,0x646e78)
      sheet(n,1,(u,v)=>radial(.221*v,u,.13))
      use(tyre,0x333846)
      sheet(n,1,(u,v)=>radial(.146*v,u,.131))
      use(tyre,accent)
      rectangle(.132,0,.153,.015,.171,.084,.085)
      use(tyre,0x272d33)
      sheet(n,1,(u,v)=>radial(.312+.006*v,u,.152))
      use(tyre,0x11171c)
      for(let k=0;k<22;k++){
        const a=tau*k/22
        sheet(5,1,(u,v)=>[.132,.192*cos(a)+.007*sin(tau*u)*v,.192*sin(a)+.007*cos(tau*u)*v])
      }
    }
    const local=(r,u,d)=>hero?[d,r*cos(tau*u),r*sin(tau*u)]:radial(r,u,d)
    use(hero?rims:carbon,rimColor)
    const arms=[10,5,8][rim]
    for(let j=0;j<arms;j++) {
      const a=j/arms
      if(rim===0) {
        sheet(1,1,(u,v)=>local(.046+.224*v,a+lerp(.054*u,.016*u,v)+v*.055,.142+v*.012))
        if(hero){
          use(rims,0x282f3c)
          sheet(1,1,(u,v)=>local(.046+.224*v,a+lerp(.054*u,.02*u,v)+v*.055-.015,.141+v*.011))
          use(rims,rimColor)
        }
      } else if(rim===1) {
        sheet(4,3,(u,v)=>local(.046+.224*v,a+(u-.5)*lerp(.144,.045,v),.143+sin(u*PI)*.013+v*.006))
      } else {
        for(const k of [-1,1]) sheet(1,2,(u,v)=>local(.052+.219*v,a+k*(.038*v+.02*u),.144+.011*v))
      }
    }
    use(hero?rims:carbon,slate)
    sheet(16,1,(u,v)=>local(.079*v,u,.155))
    use(hero?rims:carbon,accent)
    sheet(12,1,(u,v)=>local(.032*v,u,.157))
    if(hero){
      use(rims,nickel)
      for(let i=0;i<5;i++){
        const a=tau*i/5
        sheet(6,1,(u,v)=>[.158,.056*cos(a)+.009*v*sin(tau*u),.056*sin(a)+.009*v*cos(tau*u)])
      }
      use(rims,0x252d3a)
      sheet(6,1,(u,v)=>local(.019*v,u,.161))
    }
  }
  sprung=true
  // Hand-painted badges and race numbers share an atlas.
  function texture(w,h,draw) {
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    draw(canvas.getContext('2d'),w,h)
    const tex = new T.CanvasTexture(canvas)
    tex.colorSpace=T.SRGBColorSpace
    return tex
  }
  if(hero) {
    const badges=texture(1024,512,(c,w,h)=>{
      c.fillStyle='#0a1219';c.fillRect(0,0,1024,221)
      c.fillStyle='#bce5ec';c.fillRect(0,0,1024,5);c.fillRect(0,216,1024,5)
      c.textAlign='center'
      c.font='italic 900 129px Arial, sans-serif'
      c.fillStyle='#f0fbff';c.fillText('AFTER RAIN',512,160,971)
      c.fillStyle='#151e24';c.fillRect(0,236,540,276)
      c.fillStyle='#f3f7f8';c.font='italic 900 298px Arial, sans-serif';c.fillText(['01','12','77'][model],265,478,480)
      c.fillStyle='#'+new T.Color(accent).getHexString();c.fillRect(551,236,42,276)
      c.fillStyle='#d7ebef';c.font='700 77px Arial, sans-serif';c.fillText('NTVRLI',817,390,385)
    })
    const decal=new T.MeshBasicMaterial({map:badges,alphaTest:.4})
    use(decal)
    function sticker(point,x0,y0,x1,y1) {
      sheet(1,1,point)
      current.uv.splice(-8,8,x0,y0,x1,y0,x0,y1,x1,y1)
    }
    sticker((u,v)=>[(u-.5)*.382,.511+.085*v,2.296],0,.568,1,1)
    sticker((u,v)=>[(u-.5)*.25,.276+.089*v,2.368],.59,.026,1,.53)
    if(wing===2) {
      const wh=rook?1.121:vesper?1.023:.947
      sticker((u,v)=>[(u-.5)*.151,wh-.016+v*.034,2.267],.59,.026,1,.53)
    }
    if(livery===2)for(const s of [-1,1]) {
      sticker((u,v)=>[s*(rook ? .944+.017*v:.929+.029*v),.36+.165*v,-.406-s*(u-.5)*.326],0,.002,.581,.536)
      sticker((u,v)=>[s*1.021,.119+v*.061,.364-s*(u-.5)*.219],.59,.026,1,.53)
    }
  }
  use(rear)
  rectangle(0,.207,2.341,.176,.032,.024)
  sprung=false
  // Baked elliptical contact and emission falloff. No real-time shadow pass.
  function glow(rgba) {
    return texture(128,128,(c,w,h)=>{
      const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,64)
      for(const [t,alpha] of rgba)g.addColorStop(t,'rgba(255,255,255,'+alpha+')')
      c.fillStyle=g;c.fillRect(0,0,w,h)
    })
  }
  const shade=new T.MeshBasicMaterial({map:glow([[0,1],[.61,.94],[.8,.39],[1,0]]),color:0x02050b,transparent:true,depthWrite:false})
  use(shade)
  sheet(1,1,(u,v)=>[(u-.5)*3.4,.024,(v-.5)*6.4])
  const haze=new T.MeshBasicMaterial({map:glow([[0,1],[.12,.73],[.44,.26],[1,0]]),blending:T.AdditiveBlending,fog:false,transparent:true,depthWrite:false})
  use(haze,0xff0723)
  for(const s of [-1,1]) {
    sheet(1,1,(u,v)=>[s*.606+(u-.5)*1.56,body(0,.697,2.306)[1]+(v-.5)*.39,2.306])
    sheet(1,1,(u,v)=>[s*.576+(u-.5)*1.34,.032,.75+v*3.2])
  }
  use(haze,lights)
  for(const s of [-1,1])sheet(1,1,(u,v)=>[s*.699+(u-.5)*1.038,body(0,.476,-2.427)[1]+(v-.5)*.359,-2.427])
  // Two crossed billboards per outlet keep the nitrous wash visible from the
  // chase and side cameras. The whole batch is culled when the driver lifts.
  const jets=hero?new T.MeshBasicMaterial({map:haze.map,blending:T.AdditiveBlending,fog:false,transparent:true,depthWrite:false}):null
  let flames=null,phase=0
  if(jets){
    for(const s of [-1,1])for(const x of rook?[.526,.718]:[.577]){
      const y=body(0,.315,2.342)[1]
      use(jets,0x27b7ff)
      sheet(1,1,(u,v)=>[x*s+(u-.5)*.52,y+.22*(v-.5),2.018+v*1.01])
      sheet(1,1,(u,v)=>[x*s+(u-.5)*.52,y,.998+v*2.337])
      use(jets,0xbafcff)
      sheet(1,1,(u,v)=>[x*s+(u-.5)*.44,y+.282*(v-.5),2.393])
    }
  }
  const spinners=[], hubs=[]
  for(const [mat,{p,c,i,uv}] of batches) {
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
    if(mat.map)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(i)
    if(mat.isMeshStandardMaterial)geo.computeVertexNormals()
    mat.vertexColors=true;mat.side=T.DoubleSide;mat.forceSinglePass=true
    if(mat===rims||mat===rubberFinish) {
      for(const [x,y,z,s] of wheels){
        const mesh=new T.Mesh(geo,mat)
        mesh.position.set(x,y,z);mesh.scale.x=s
        car.add(mesh);mesh.rotation.order="YXZ"
        if(mat===rims)spinners.push(mesh)
        if(z<0)hubs.push(mesh)
      }
    } else {
      const mesh=new T.Mesh(geo,mat)
      if(mat===jets)flames=mesh
      car.add(mesh)
    }
  }
  car.userData.update=(speed,steer,braking,accelerating,dt=.016)=>{
    rear.color.setRGB(braking ? 3 : 1,braking ? .157 : .015,braking ? .065 : .024)
    haze.opacity=braking ? .94:.49
    boost.color.setHex(accelerating?0x41edff:0x2a1420)
    for(const mesh of spinners)mesh.rotation.x-=speed*dt/.365
    if(flames){
      flames.visible=!!accelerating
      if(accelerating) {
        phase+=dt*26
        jets.opacity=.85+.16*sin(phase)+.074*sin(3.2*phase)
      }
    }
    const lock=-(steer||0)*(.039+.186/(1+.035*speed))
    for(const mesh of hubs)mesh.rotation.y=lock
  }
  car.userData.update(0,0,false,false)
  return car
}
