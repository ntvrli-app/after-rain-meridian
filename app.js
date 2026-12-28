import {createWorld} from './world.js';
import {Race,ratings,hints,tuning} from './drive.js';
import {route} from './route.js';
import {Motor} from './sound.js';

const $=id=>document.getElementById(id),ui=$('ui'),canvas=$('screen'),motor=new Motor();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),num=x=>String(x).padStart(2,'0');
const clock=s=>num(Math.floor(s/60))+':'+num(Math.floor(s)%60)+'.'+String(Math.floor(s*1000)%1000).padStart(3,'0');
const glyph={
 left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',arrow:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',
 close:'M5 5l14 14M19 5 5 19',pause:'M8 5v14m8-14v14',play:'M6 4l14 8-14 8z',
 video:'M3 7h12v11H3zM15 11l6-4v11l-6-4',camera:'M3 7h4l2-3h6l2 3h4v13H3zM15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
 garage:'M3 20V8l9-5 9 5v12M6 20V10h12v10M7 14h10M7 18h10',settings:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h6m4 0h8M7 4v4h4V4zM13 10v4h4v-4zM9 16v4h4v-4z',
 expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.5',
 restart:'M4 11a8 8 0 1 1 2 7M4 5v6h6'
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyph[k]+'"/></svg>';
const btn=(id,label,g,cl='icon')=>'<button class="'+cl+'" data-do="'+id+'" aria-label="'+label+'" title="'+label+'">'+(cl==='icon'?icon(g):(g?icon(g):'')+label)+'</button>';
const normal=(a,b,c)=>btn(a,b,c,'glass'),primary=(action,label)=>'<button class="primary" data-do="'+action+'">'+label+icon('arrow')+'</button>';
const logo='<div class="logo"><img src="icon.svg" alt="">NTVRLI <span>World</span></div>';
const cars=['Nivalis 01','Vesper GT','Rook RS'],labels=['V10 · Balanced','V8 · Top speed','Inline 6 · Agility'];
const defaults=i=>({model:i,color:[0xc4dae5,0xe3421c,0x32b2bf][i],accent:[0xff4b22,0xffe7b9,0xff9e00][i],finish:i===0?2:0,livery:[2,0,1][i],glass:1,rimColor:[0xa4b2bb,0x202338,0xefeacf][i],rims:i,wing:[2,1,2][i],ride:0,kit:1,lights:0xc4f1ff,glow:0,...Object.fromEntries(Object.keys(tuning).map(k=>[k,0]))});
const palette=[0xd5e4ea,0x222739,0xff4b22,0xffb014,0x27c4af,0x3072ea,0x8642f7,0xdc2864],lamps=[0xffffff,0xc4f1ff,0x66ffec,0xffe29d,0xff853a,0xcc7bfa];
const options={color:palette,accent:palette,finish:['Gloss','Satin','Metallic'],livery:['Clean','Stripes','Works'],glass:['Clear','Smoke','Midnight'],wing:['Delete','Lip','Race'],kit:['Standard','Sprint','Wide'],ride:['Standard','Low','Slammed'],rims:['Turbine','Five spoke','Split eight'],rimColor:palette,lights:lamps,glow:[0,...lamps],...tuning};
const names={color:'Body colour',accent:'Trim & calipers',glass:'Window tint',kit:'Aero kit',wing:'Rear wing',ride:'Ride height',rims:'Wheels',rimColor:'Wheel colour',lights:'Headlights',glow:'Underglow',trans:'Gear ratios',bottle:'Nitrous'};
const tabs={Paint:['color','finish','accent','livery'],Body:['kit','wing','ride','glass'],Details:['rims','rimColor','lights','glow'],Tune:Object.keys(tuning)};
const paint=k=>typeof options[k][0]==='number';
const STORE='meridian-competition-1';let prefs={};
try{prefs=JSON.parse(localStorage.getItem(STORE))||{}}catch{}
let index=[0,1,2].includes(prefs.index)?prefs.index:0;
const builds=cars.map((_,i)=>{let b=defaults(i);for(let key of Object.keys(options)){
 const x=prefs.builds?.[i]?.[key];if(Number.isInteger(x)&&x>=0&&x<=(paint(key)?16777215:2))b[key]=x;
}return b});
let build=builds[index],sound=prefs.sound!==false,quality=['eco','auto','ultra'].includes(prefs.quality)?prefs.quality:'auto',assist=prefs.assist==='pro'?'pro':'sport',reduced=prefs.reduced??matchMedia('(prefers-reduced-motion: reduce)').matches;
let records=Array.from({length:6},(_,i)=>Number(prefs.records?.[i])||0);
function save(){try{localStorage.setItem(STORE,JSON.stringify({builds,index,sound,quality,assist,reduced,records}))}catch{notice('Storage unavailable · Changes last this session')}}
let toast;function notice(t){$('toast').textContent=t;$('toast').className='visible';clearTimeout(toast);toast=setTimeout(()=>$('toast').className='',2100)}
function audio(){return btn('sound',sound?'Mute sound':'Enable sound',sound?'sound':'mute')}
const fs=()=>document.fullscreenEnabled?btn('fs','Toggle full screen','expand'):'';
const back=()=>btn('home','Home','back');
const recIndex=()=>index+(assist==='pro'?3:0);
let world,race=new Race(route,assist,build),mode='load',tab='Paint',view=0,spin=-.82,zoom=1,drag=null,start=0,acc=0,elapsed=0,last=0,frames=0,interval=0,ticks=0,peak=0,drift=0,finishMessage='',lastGrid=-1,hasTouch=navigator.maxTouchPoints>0;
motor.mute(!sound);
const keys=new Set(),pointers=new Map();
function clear(){keys.clear();pointers.clear();drag=null;document.querySelectorAll('.key.down').forEach(e=>e.classList.remove('down'))}
function page(id,html){clear();mode=id;document.body.dataset.mode=id;ui.innerHTML=html;ui.classList.toggle('touch',hasTouch);last=performance.now();canvas.style.cursor=id==='garage'?'grab':'default'}
function home(){
 view=0;race=new Race(route,assist,build);
 page('home','<header class="top">'+logo+'<div class="row">'+audio()+btn('info','Race guide & settings','settings')+fs()+'</div></header>'+
 '<section class="home"><div class="kicker">Port Meridian &nbsp; / &nbsp; 2096</div><h1>After<span>Rain<em></em></span></h1><div class="homeActions"><p class="racedata">Meridian Run<i></i>3.31 km<i></i>6 drivers</p><div class="row">'+primary('race','Race now')+normal('garage','Garage','garage')+'</div></div></section>'+
 '<footer class="bottom"><button class="link" data-do="film">'+icon('play')+' Watch race</button><button data-do="garage"><div style="text-align:right"><small>'+assist+' &nbsp; / &nbsp; '+(records[recIndex()]?clock(records[recIndex()]):'01 lap')+'</small><div class="carname num">'+cars[index]+'</div></div>'+icon('right')+'</button></footer>');
}
function info(){
 page('info','<section class="sheet"><span class="tag">NTVRLI World &nbsp; / &nbsp; Astra 6.3</span><h2>Meridian Run</h2><p>Pass five rivals in a single lap. Acceleration is automatic. Steer into the bend, hold drift to charge, then boost on exit. Draft close behind a rival for extra charge.</p><p>Open Watch race or your replay, scrub to a corner and choose Take the wheel. Practice finishes stay separate from personal bests.</p><p>Tap the steering pads or use ← → / A D. Hold Shift to drift, Space to boost and ↓ / S to brake. C cycles cameras. Esc pauses.</p>'+settings()+
 '<p>Built with Astra 6.3. Cars, architecture, rain, reflections and engine sounds are generated in your browser. Garage builds and best times stay on this device.</p><div class="row">'+primary('home','Back')+normal('race','Race now')+'</div></section>');
}
function settings(){
 function sel(k,l,values,v){return '<label class="between">'+l+'<select id="'+k+'">'+values.map(([a,b])=>'<option value="'+a+'" '+(a===v?'selected':'')+'>'+b+'</option>').join('')+'</select></label>'}
 return (mode==='paused'||mode==='race'?'':sel('assist','Handling',[['sport','Sport · assisted'],['pro','Pro · less assistance']],assist))+
 sel('quality','Graphics',[['auto','Adaptive'],['ultra','Ultra'],['eco','Economy']],quality)+sel('motion','Motion',[['normal','Full'],['low','Reduced']],reduced?'low':'normal')+sel('soundSwitch','Audio',[['on','On'],['off','Off']],sound?'on':'off');
}
const hex=v=>'#'+v.toString(16).padStart(6,'0');
function garage(){
 page('garage','<header class="top"><div class="row">'+back()+'<strong class="carname">Garage</strong></div></header>'+
 '<div class="garageLeft"><div class="row"><span class="muted">Drag to orbit</span>'+btn('rotate','Rotate car','restart')+'<button class="icon" data-do="zoom" aria-label="Toggle close-up">'+icon('expand')+'</button></div><div id="stats" class="stats"></div></div>'+
 '<section class="garage"><div class="row carselect">'+btn('prev','Previous car','left')+'<div style="text-align:center"><small>'+labels[index]+'</small><h2>'+cars[index]+'</h2></div>'+btn('next','Next car','right')+'</div><div class="tabs">'+Object.keys(tabs).map(t=>'<button data-do="tab" data-id="'+t+'" class="tab '+(t===tab?'active':'')+'">'+t+'</button>').join('')+'</div><div class="scroll" id="config"></div><div class="row garageFoot">'+normal('reset','Reset car')+primary('race','Race now')+'</div></section>');config();
}
function config(){
 const root=$('config'),y=root.scrollTop;
 $('stats').innerHTML=Object.entries(ratings(build)).map(([k,v])=>'<div class="stat">'+k+'<b>'+v+'</b><div class="track"><i style="width:'+v+'%"></i></div></div>').join('');
 root.innerHTML=tabs[tab].map(k=>{
  const color=paint(k),name=names[k]||k[0].toUpperCase()+k.slice(1);
  return '<section class="config"><div class="between"><b>'+name+'</b>'+(color?'<small>'+(k==='glow'&&!build[k]?'Off':hex(build[k]))+'</small>':'')+'</div><div class="'+(color?'swatches':'choices')+'">'+options[k].map((v,i)=>{
   let x=color?v:i,txt=color?v===0?'Off':hex(v):v;
   return '<button data-do="set" data-id="'+k+'" data-val="'+x+'" aria-label="'+name+' '+txt+'" aria-pressed="'+(x===build[k])+'" title="'+txt+'" class="'+(color?'swatch':'choose')+(x===build[k]?' active':'')+'" '+(color?'style="background:'+hex(x)+'"':'')+'>'+(color?v?'':'×':v)+'</button>'
  }).join('')+(color?'<label class="pick"><input type="color" data-color="'+k+'" aria-label="Custom '+name+'" value="'+hex(build[k])+'"></label>':'')+'</div>'+(hints[k]?'<p>'+hints[k]+'</p>':'')+'</section>'
 }).join('');root.scrollTop=y;
}
function edit(k,v){
 build[k]=v;
 if(tab!=='Tune')world.change(build);
 if(k==='lights'||k==='glass')spin=2.58;
 if(k==='wing'||k==='glow')spin=-.65;
 if(k==='rims'||k==='rimColor'||k==='ride')spin=-1.32;
 config();save()
}
function newCar(dir){
 index=(index+dir+3)%3;build=builds[index];world.change(build);zoom=1;garage();save()
}
function controls(){return '<div class="pad left"><button class="key" data-key="left" aria-label="Steer left">'+icon('left')+'</button><button class="key" data-key="right" aria-label="Steer right">'+icon('right')+'</button></div><div class="pad right"><button class="key" data-key="brake">Brake</button><button class="key" data-key="drift">Drift</button><button class="key" data-key="boost">Boost</button></div><div class="keys"><span class="kbd">← →</span><b>Steer</b><span class="kbd">Shift</span><b>Drift</b><span class="kbd">Space</span><b>Boost</b><span class="kbd">↓</span><b>Brake</b></div>'}
function hud(){
 lastGrid=-1;
 page('race','<div class="raceTop"><div class="position"><div class="num"><b id="place">6</b><span> / 6</span></div><div><small>'+(practice?'Practice':'Lap 01 / 01')+'</small><div class="clock" id="time">00:00.000</div></div></div><div class="row">'+btn('cam','Change camera','camera')+btn('pause','Pause','pause')+'</div></div>'+
 '<div class="progress"><small id="area">Meridian Bridge</small><div class="track"><i id="distance"></i></div></div><canvas width="320" height="332" class="map" id="map"></canvas><div class="count" id="count"></div>'+
 '<div class="speedo"><div class="tag" id="effect"></div><span class="num" id="speed">0</span> <small>km/h</small><div class="track"><i id="nitro"></i></div><small id="boost">Boost</small></div>'+controls());
}
let practice=false,tape=[],playAt=0,pausedFilm=false,rate=1,reel=false,filmView=-1;
function record(){
 if(tape.length>=3600)tape.splice(0,600);
 tape.push({t:race.time,peak,drift,field:race.cars.map(car=>({...car}))})
}
// Snapshots share immutable tune and braking tables. Restoring all six
// driver states preserves traffic, cooldowns and the rivals’ decisions.
function takeWheel(){
 const i=clamp(Math.floor((playAt-tape[0].t)*20),0,tape.length-2),clip=tape[i];
 practice=true;race.time=clip.t;race.cars=clip.field.map(car=>({...car}));ticks=Math.round(clip.t*120);
 tape.length=i+1;peak=clip.peak;drift=clip.drift;acc=0;view=0;start=1.85;hud()
}
function begin(){
 practice=false;
 race=new Race(route,assist,build);acc=ticks=peak=drift=0;tape=[];record();start=2.55;lastGrid=-1;view=0;hud()
}
function pause(){if(mode!=='race')return;
 page('paused','<section class="sheet"><span class="tag">'+cars[index]+' &nbsp; / &nbsp; '+race.assist+'</span><h2>Paused</h2>'+settings()+'<div class="row">'+primary('resume','Resume')+normal('race','Restart')+normal('home','Home')+'</div></section>');motor.update(null,build,0,false)
}
function end(){
 const p=race.cars[0];motor.cue('finish');if(practice){finishMessage='Practice · No record';result();return}let i=recIndex(),pb=records[i];
 finishMessage=!pb||pb>p.finish?'Personal best':'Best &nbsp; '+clock(pb);
 records[i]=Math.min(pb||Infinity,p.finish);save();result()
}
function result(){
 let p=race.cars[0];
 page('finish','<section class="sheet"><span class="tag">'+cars[index]+' &nbsp; / &nbsp; '+finishMessage+'</span><h2>'+(p.place===1?'Victory':'Finished P'+p.place)+'</h2><div class="results"><div><small>Lap time</small><b>'+clock(p.finish)+'</b></div><div><small>Top speed</small><b>'+Math.round(peak*3.6)+' km/h</b></div><div><small>Drift</small><b>'+drift.toFixed(1)+' s</b></div></div><div class="row">'+primary('race','Race again')+normal('replay','Replay','video')+'</div><div class="row">'+normal('garage','Garage','garage')+normal('home','Home')+'</div></section>')
}
const views=['Chase','Wide','Bumper','Reverse','Orbit','Aerial','Low'];
function review(demo){
 reel=demo;
 if(demo){
  peak=drift=0;race=new Race(route,'sport',build);tape=[];record();const p=race.cars[0];let cmd={};
  for(let i=0;i<14000&&!p.finish;i++){
   if(i%24===0){const e=p.line-p.x-.25*p.lateral;cmd={steer:Math.abs(e)>1.4?Math.sign(e):0,boost:true,drift:Math.abs(p.line)>2.5}}
   race.step(1/120,cmd);peak=Math.max(peak,p.speed);if(p.drift)drift+=1/120;if(i%6===5||p.finish)record()
  }
 }
 filmView=-1;playAt=tape[0].t;pausedFilm=false;rate=1;
 page('review','<header class="top"><span class="kicker">'+(demo?'Show run':'Replay')+'</span><div class="row">'+primary('take','Take the wheel')+audio()+btn(demo?'home':'result','Exit replay','close')+'</div></header>'+
 '<div class="review"><div class="between"><div class="row">'+btn('play','Play or pause','pause')+'<button data-do="rate" class="pill" id="rate">1×</button><button data-do="filmCam" class="pill" id="filmCam">Director</button></div><div class="row"><span class="tag" id="action"></span><b id="km"></b><b id="timestamp"></b></div></div><input type="range" min="'+tape[0].t+'" max="'+tape.at(-1).t+'" step=".001" aria-label="Replay position" id="seek" value="'+playAt+'"></div>');
}
function togglePlay(){
 pausedFilm=!pausedFilm;
 if(playAt>=tape.at(-1).t&& !pausedFilm)playAt=tape[0].t;
 document.querySelector('[data-do=play]').innerHTML=icon(pausedFilm?'play':'pause')
}
function playback(dt){
 const end=tape.at(-1).t;
 if(!pausedFilm)playAt=Math.min(end,playAt+dt*rate);
 if(playAt>=end&&!pausedFilm)togglePlay();
 const i=clamp(Math.floor((playAt-tape[0].t)*20),0,tape.length-2),a=tape[i],b=tape[i+1],u=clamp((playAt-a.t)/(b.t-a.t),0,1);
 const field=a.field.map((v,j)=>{const c={...v};for(const k of ['s','x','speed','yaw','steer','slip','impact'])c[k]+=(b.field[j][k]-c[k])*u;return c});
 let p=field[0];$('seek').value=playAt;$('timestamp').textContent=clock(playAt);$('km').textContent=Math.round(3.6*p.speed)+' km/h';$('action').textContent='P'+p.place+' / '+(p.boost?'Boost':p.charge||'Racing');
 let camera=filmView===-1?[4,0,6,3,1,0,2,5,0,4,3,0,1,6,0,3,4][Math.floor(playAt/4)%17]:filmView;
 world.render(field,playAt,pausedFilm?0:dt*rate,'review',camera,-1.4+.38*(playAt%4),1,reduced);
 motor.update(field,build,dt,!pausedFilm)
}
function minimap(){
 const g=$('map').getContext('2d');g.clearRect(0,0,320,332);
 const xy=s=>{const p=route(s);return [60+p.x*.33,180+p.z*.304]};
 g.beginPath();for(let i=0;i<3310;i+=7)g.lineTo(...xy(i));g.closePath();g.strokeStyle='#070b1ab0';g.lineWidth=14;g.stroke();g.strokeStyle='#def1ffae';g.lineWidth=6;g.stroke();
 for(let i=5;i>=0;i--){g.beginPath();g.arc(...xy(race.cars[i].s),i?7:12,0,Math.PI*2);g.fillStyle=i?'white':'#ff592c';g.fill();g.lineWidth=3;g.strokeStyle=i?'#080e1d':'white';g.stroke()}
}
function drive(dt){
 const p=race.cars[0];
 const hold=k=>keys.has(k)||[...pointers.values()].includes(k);
 const cmd={steer:+hold('right')-hold('left'),brake:hold('brake'),boost:hold('boost'),drift:hold('drift')};
 if(start>0){
  start-=dt;const state=Math.ceil(start);
  if(lastGrid!==state){lastGrid=state;motor.cue(state?'tick':'go');
   $('count').innerHTML='<div class="num">'+(state||'GO')+'</div>'+(state?'<div class="countTitle">Auto throttle &nbsp; / &nbsp; '+race.assist+'</div>':'')}
 }else{
  acc+=dt;
  while(acc>=1/120&&!p.finish){
   race.step(1/120,cmd);acc-=1/120;ticks++;
   if(ticks%6===0||p.finish)record();
   peak=Math.max(peak,p.speed);if(p.drift)drift+=1/120;
  }
  if(race.time>.6)$('count').hidden=true;
 }
 $('speed').textContent=Math.round(p.speed*3.6);$('place').textContent=p.place;
 $('effect').textContent=p.impact>.3?'Contact':p.boost?'Boosting':p.charge;
 $('time').textContent=clock(race.time);$('distance').style.width=100*p.s/route.lengthM+'%';
 $('area').textContent=p.s<380?'Meridian Bridge':p.s<1100?'North Quay':p.s<1490?'The Arcade':p.s<2060?'East Bank':p.s<2700?'Harbour Loop':'The Switchback';
 $('nitro').style.width=100*p.nitro+'%';$('boost').textContent='Boost '+Math.round(p.nitro*100)+'%';minimap();
 if(p.finish)end();
}
const codes={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'brake',KeyS:'brake',Space:'boost',ArrowUp:'boost',KeyW:'boost',ShiftLeft:'drift',ShiftRight:'drift'};
function cam(){view=(view+1)%4;notice(views[view])}
function mute(flag){sound=flag;motor.mute(!flag);if(flag)motor.unlock();save();const el=document.querySelector('[data-do=sound]');if(el)el.outerHTML=audio()}
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||!world)return;
 if(mode==='race'&&codes[e.code]){e.preventDefault();keys.add(codes[e.code]);return}
 if(e.repeat)return;
 if(e.code==='Escape'){if(mode==='race')pause();else if(mode==='paused'){motor.unlock();hud()}else if(mode==='review'&&!reel)result();else home()}
 else if(mode==='race'&&e.code==='KeyC')cam();
 else if(mode==='home'&&e.code==='Enter'&&e.target===document.body){motor.unlock();begin()}
 else if(mode==='review'&&e.code==='Space'){e.preventDefault();togglePlay()}
});
window.addEventListener('keyup',e=>keys.delete(codes[e.code]));
window.addEventListener('resize',()=>{if(world&&['paused','finish','info'].includes(mode))world.render(race.cars,elapsed,0,mode==='info'?'home':'race',view,spin,zoom,reduced)});
window.addEventListener('blur',()=>{clear();pause()});
document.addEventListener('visibilitychange',()=>{
 last=performance.now();if(document.hidden){clear();pause();if(mode==='review'&&!pausedFilm)togglePlay();motor.update(null,build,0,false)}
});
window.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'){hasTouch=true;ui.classList.add('touch')}
 const k=e.target.closest('[data-key]');if(k){e.preventDefault();k.setPointerCapture(e.pointerId);pointers.set(e.pointerId,k.dataset.key);k.classList.add('down')}
 if(mode==='garage'&&e.target===canvas){drag={x:e.clientX,spin,id:e.pointerId};canvas.setPointerCapture(e.pointerId)}
});
window.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)spin=drag.spin+(drag.x-e.clientX)*.011});
function lift(e){if(drag?.id===e.pointerId)drag=null;pointers.delete(e.pointerId);e.target.closest?.('[data-key]')?.classList.remove('down')}
for(const k of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(k,lift);
document.addEventListener('contextmenu',e=>{if(mode==='race')e.preventDefault()});
ui.addEventListener('input',e=>{
 if(e.target.id==='seek'){playAt=+e.target.value;if(!pausedFilm)togglePlay()}
});
ui.addEventListener('change',e=>{
 let k=e.target.id,v=e.target.value;
 if(e.target.dataset.color){edit(e.target.dataset.color,parseInt(v.slice(1),16));return}
 if(k==='assist')assist=v;if(k==='motion')reduced=v==='low';if(k==='quality'){quality=v;world.resize(v)}
 if(k==='soundSwitch')mute(v==='on');save()
});
ui.addEventListener('click',e=>{
 const el=e.target.closest('[data-do]');if(!el||!world)return;
 const {do:action,id,val}=el.dataset;
 motor.unlock();if(action!=='sound')motor.cue('ui');
 switch(action){
 case 'home':home();break;
 case 'sound':mute(!sound);break;
 case 'fs':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notice('Full screen unavailable'));break;
 case 'info':info();break;
 case 'garage':spin=-.82;zoom=1;garage();break;
 case 'tab':tab=id;garage();break;
 case 'next':newCar(1);break;
 case 'prev':newCar(-1);break;
 case 'rotate':spin+=Math.PI*.5;break;
 case 'zoom':zoom=zoom===1?.73:1;break;
 case 'set':edit(id,+val);break;
 case 'reset':if(el.textContent==='Reset car'){el.textContent='Confirm reset';setTimeout(()=>el.textContent='Reset car',3200)}else{builds[index]=defaults(index);newCar(0)}break;
 case 'race':begin();break;
 case 'cam':cam();break;
 case 'pause':pause();break;
 case 'resume':hud();break;
 case 'film':review(true);break;
 case 'take':takeWheel();break;
 case 'replay':review(false);break;
 case 'result':result();break;
 case 'rate':rate=rate===1?.5:rate===.5?.25:1;el.textContent=rate+'×';break;
 case 'play':togglePlay();break;
 case 'filmCam':filmView=(filmView+2)%(views.length+1)-1;el.textContent=views[filmView]||'Director';break;
 }
});
let lost=false;
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;pause();notice('Graphics interrupted · Restoring')});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
function loop(now){
 requestAnimationFrame(loop);
 if(lost||document.hidden)return;
 let raw=Math.max(0,(now-last)*.001);
 if((mode==='home'||mode==='garage')&&raw<.032)return;
 last=now;
 const dt=Math.min(.1,raw);elapsed+=dt;
 if(mode==='review')playback(dt);
 else{
  if(mode==='race')drive(dt);
  if(mode==='race'||mode==='home'||mode==='garage'){
   world.render(race.cars,elapsed,dt,mode,view,spin,zoom,reduced);
  }
  motor.update(race.cars,build,dt,mode==='race'&&start<=0)
 }
 if(mode==='race'||mode==='review'){
  frames++;interval+=raw;if(interval>2){world.adapt(frames/interval);interval=frames=0}
 }
}
try{
 world=createWorld(canvas,build);world.resize(quality);
 home();world.render(race.cars,0,0,'home',0,spin,zoom,reduced);
 requestAnimationFrame(loop)
}catch(error){
 console.error(error);
 ui.innerHTML='<div class="loading"><b class="brand">After Rain</b><p>Could not start 3D graphics. Use a current browser with WebGL 2 and hardware acceleration enabled.</p><a class="glass" href="./">Retry</a></div>'
}
