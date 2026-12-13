'use strict';
const byId = id => document.getElementById(id);
const field = byId('field');
const levelPick = byId('levelPick');
// Saved between visits. Older keys (ridge.level, ridge.sound) are plain strings; these are JSON.
const store={
  get(k,d){try{const v=localStorage.getItem('ridge.'+k);return v===null?d:JSON.parse(v);}catch{return d;}},
  set(k,v){try{localStorage.setItem('ridge.'+k,JSON.stringify(v));}catch{}}
};
const ctx = field.getContext('2d');
const W=640, H=256;
// The painted backdrop (sky, mountains, forest) never changes; each level paints its cliffs and obstacles on top.
const sky = document.createElement('canvas');
sky.width=W;sky.height=H;
const sk = sky.getContext('2d');
const landscape = document.createElement('canvas');
landscape.width=W;landscape.height=H;
const bg = landscape.getContext('2d');
// Night darkness, redrawn each frame with holes cut out where there is light.
const shade = document.createElement('canvas');
shade.width=W;shade.height=H;
const sh = shade.getContext('2d');
let embers=[];
function makeRng(s){
  s=s>>>0;
  return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
}
let random = makeRng(7846);
function rect(c,x,y,w,h,color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x),Math.round(y),w,h);
}
function poly(c,points,color) {
  c.fillStyle = color;
  c.beginPath();
  points.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
  c.closePath();
  c.fill();
}
function line(c,x,y,u,v,color,size=1) {
  const steps = Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
  for(let i=0;i<=steps;i++) rect(c,x+(u-x)*i/steps,y+(v-y)*i/steps,size,size,color);
}
function pine(c,x,y,h,color) {
  rect(c,x,y-h,2,h,color);
  for(let n=1;n<=5;n++) {
    const top=y-h+(n-1)*h*.13, width=n*h*.042;
    poly(c,[[x,top],[x-width,top+h*.34],[x+width,top+h*.34]],color);
  }
}
// Selectable backdrops. Night darkens the arena (see drawNight) and turns every arrow into a fire arrow.
const SCENES={
  twilight:{name:'Twilight', sky:['#74668f','#d695a3','#ffd298'], stars:[55,85,'#f2caba'],
    sun:[344,83,24,'#ffe3a6'], clouds:['#d49ca8','#edb2ae'], far:['#bf91a3','#ad869e'], mid:['#98859e','#877791'],
    forest:['#776f8b','#625e7b','#494b66','#373b54']},
  midday:{name:'Midday', sky:['#5f9fd8','#a6d0ee','#e9f2e4'], stars:null,
    sun:[150,42,16,'#fffbe8'], clouds:['#eef5fa','#ffffff'], far:['#a9bfd0','#98b0c4'], mid:['#8aa2b8','#7b93aa'],
    forest:['#6f8f7a','#5a7a66','#466352','#354d40']},
  autumn:{name:'Autumn', sky:['#8a76a2','#e59f7a','#ffd58c'], stars:[18,60,'#f6d0b4'],
    sun:[476,94,28,'#ffd27e'], clouds:['#df9a82','#f2b98f'], far:['#c48d84','#b07c78'], mid:['#a3747a','#8f6670'],
    forest:['#a0584a','#8a4a3f','#6e3d38','#53302f']},
  night:{name:'Night', night:true, sky:['#121a44','#243066','#3b4a88'], stars:[170,150,'#e8ecff'],
    moon:[470,50,14,'#eef1ff'], clouds:['#2e3870','#3a4682'], far:['#34407a','#2e386c'], mid:['#2a3262','#252c58'],
    forest:['#222a52','#1c2346','#171c3a','#12162e']}
};
let scene=store.get('scene','twilight');
if(!SCENES[scene])scene='twilight';
const isNight=()=>!!SCENES[scene].night;
function drawSky() {
  const S=SCENES[scene];
  random=makeRng(7846);
  const grad=sk.createLinearGradient(0,0,0,180);
  grad.addColorStop(0,S.sky[0]);grad.addColorStop(.42,S.sky[1]);grad.addColorStop(1,S.sky[2]);
  rect(sk,0,0,W,H,grad);
  if(S.stars){
    const [n,maxY,color]=S.stars;
    for(let i=0;i<n;i++){const big=S.night&&random()<.08;rect(sk,random()*W,random()*maxY,big?2:1,big?2:1,color);}
  }
  const disc=([cx,cy,r,color])=>{
    for(let y=-r;y<=r;y++){const w=Math.floor(Math.sqrt(r*r-y*y));rect(sk,cx-w,cy+y,2*w,1,color);}
  };
  if(S.sun)disc(S.sun);
  if(S.moon){
    const [mx,my,mr]=S.moon;
    sk.globalAlpha=.12;disc([mx,my,mr+8,'#c9d4ff']);sk.globalAlpha=.2;disc([mx,my,mr+3,'#c9d4ff']);sk.globalAlpha=1;
    disc(S.moon);
    rect(sk,mx-6,my-4,4,3,'#cfd6f0');rect(sk,mx+3,my+2,3,3,'#cfd6f0');rect(sk,mx-2,my+6,2,2,'#cfd6f0');
  }
  for(let i=0;i<34;i++){
    const x=random()*670-30,y=random()*97,w=8+random()*48;
    rect(sk,x,y,w,2,S.clouds[0]);rect(sk,x+7,y-2,w*.55,2,S.clouds[0]);
    rect(sk,x+3,y+2,w*.72,1,S.clouds[1]);
  }
  function mountains(base,spacing,height,light,shadow) {
    for(let x=-spacing;x<680;x+=spacing*.7){
      const peak=x+spacing*.5,y=base-height*(.55+random()*.45);
      poly(sk,[[x-15,base],[peak,y],[x+spacing+20,base]],light);
      poly(sk,[[peak,y],[peak+5,y+14],[peak+1,y+17],[peak+13,y+28],[peak+9,y+30],[peak+spacing*.3,base],[x+spacing+20,base]],shadow);
    }
    rect(sk,0,base,W,H-base,light);
  }
  mountains(157,95,65,...S.far);
  mountains(184,139,78,...S.mid);
  for(const [base,amp,h,color] of [[177,13,13,S.forest[0]],[196,17,20,S.forest[1]],[218,21,28,S.forest[2]],[247,18,34,S.forest[3]]]){
    for(let x=-2;x<645;x+=3){
      const y=base+Math.sin(x/47+base)*amp+Math.sin(x/20)*4;
      rect(sk,x,y,4,H-y,color);pine(sk,x,y+1,h*(.35+random()*.65),color);
    }
  }
}
drawSky();

// ---------------------------------------------------------------------------
// Levels. Each match moves to the next one. After the hand-made set,
// levels are generated from the level number, so it never runs out.
// L/R: [cliff edge x, cliff top y]. p: archer x positions.
// ---------------------------------------------------------------------------
const LEVEL_DEFS=[
  {name:'Twilight Ridge', L:[185,177], R:[452,175], p:[117,530]},
  {name:'Stone Needle',   L:[205,178], R:[440,176], p:[130,512], obs:[{type:'pillar',x:322,top:104,w:26}]},
  {name:'High Ground',    L:[235,204], R:[470,130], p:[95,545]},
  {name:'Close Quarters', L:[268,182], R:[372,176], p:[205,440], obs:[{type:'pillar',x:320,top:72,w:22}]},
  {name:'Floating Isles', L:[170,176], R:[468,180], p:[100,548], obs:[{type:'rock',x:262,y:104,w:56,h:16},{type:'rock',x:388,y:136,w:64,h:18}]},
  {name:'Barricades',     L:[212,180], R:[430,172], p:[112,528], obs:[{type:'wall',x:150,h:25},{type:'wall',x:490,h:25},{type:'pillar',x:322,top:148,w:30}]},
  {name:'Drifting Stone', L:[190,178], R:[452,178], p:[118,522], obs:[{type:'mover',x:320,y:118,w:48,h:16,amp:48,speed:.9}]},
  {name:'Pine Bluff',     L:[202,166], R:[462,190], p:[110,566], obs:[{type:'tree',x:500,h:64},{type:'rock',x:330,y:82,w:72,h:16}]},
  {name:'Long Shot',      L:[122,186], R:[520,182], p:[62,584],  obs:[{type:'pillar',x:322,top:158,w:40}]}
];
const NAME_A=['Ember','Hollow','Granite','Dusk','Raven','Amber','Frost','Thistle','Cinder','Lantern','Sorrow','Briar'];
const NAME_B=['Gap','Crag','Spire','Ledge','Pass','Bluff','Gorge','Teeth','Steps','Reach','Vault','Rise'];
function levelDef(n){
  if(n<LEVEL_DEFS.length)return LEVEL_DEFS[n];
  const r=makeRng(n*7919+13);
  const name=NAME_A[Math.floor(r()*NAME_A.length)]+' '+NAME_B[Math.floor(r()*NAME_B.length)];
  const Le=110+r()*150, Re=Math.max(Le+130,380+r()*150);
  const Ly=125+r()*80, Ry=clamp(Ly+(r()-.5)*130,125,205);
  let p0=40+r()*(Le-75), p1=Re+35+r()*(600-Re-35);
  if(p1-p0>540)p0=p1-540;
  if(p1-p0<260){p0=Math.max(40,Le-35);}
  const mid=(Le+Re)/2, obs=[], kinds=['pillar','rock','mover','wall','rock','pillar'];
  const count=1+Math.floor(r()*2);
  for(let i=0;i<count;i++){
    const k=kinds[Math.floor(r()*kinds.length)];
    if(k==='pillar')obs.push({type:'pillar',x:mid+(r()-.5)*(Re-Le-60),top:Math.min(Ly,Ry)-20-r()*70,w:20+r()*16});
    else if(k==='rock')obs.push({type:'rock',x:mid+(r()-.5)*160,y:70+r()*70,w:44+r()*30,h:14+r()*6});
    else if(k==='mover')obs.push({type:'mover',x:mid+(r()-.5)*80,y:95+r()*30,w:40+r()*16,h:15,amp:30+r()*25,speed:.6+r()*.7});
    else{const side=r()<.5;obs.push({type:'wall',x:side?p0+32:p1-32,h:20+r()*7});}
  }
  return {name,L:[Le,Ly],R:[Re,Ry],p:[p0,p1],obs};
}

let level=null, solids=[], movers=[], worldT=0;
function polyBox(pts){
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const [x,y] of pts){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
  return {x0,y0,x1,y1};
}
function inPoly(pts,x,y){
  let inside=false;
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const [xi,yi]=pts[i],[xj,yj]=pts[j];
    if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;
  }
  return inside;
}
function moverOffset(m,t=worldT){return Math.sin(t*m.speed)*m.amp;}
// Returns the solid at (x,y), or null. t lets the computer look ahead in time for moving rocks.
function solidAt(x,y,t=worldT){
  for(const s of solids){
    const dy=s.mover?moverOffset(s.mover,t):0, b=s.box;
    if(x<b.x0||x>b.x1||y-dy<b.y0||y-dy>b.y1)continue;
    if(inPoly(s.pts,x,y-dy))return s;
  }
  return null;
}
function cliffTop(side,edge,y,r){
  const pts=[];
  if(side===0){for(let x=-2;x<edge;x+=16+r()*10)pts.push([x,y+(r()-.5)*3]);pts.push([edge,y+(r()-.5)*2]);}
  else{pts.push([edge,y+(r()-.5)*2]);for(let x=edge+16;x<W+2;x+=16+r()*10)pts.push([x,y+(r()-.5)*3]);pts.push([W+2,y]);}
  return pts;
}
function cliffFace(side,edge,y,r){
  const face=[];let fx=edge,fy=y;
  while(fy<H){fy=Math.min(H+2,fy+7+r()*12);fx+=(side?1:-1)*(r()*10-2);face.push([fx,fy]);}
  return face;
}
let tops=[[],[]];
function surfaceY(x){
  for(const top of tops){
    for(let i=1;i<top.length;i++){
      const [ax,ay]=top[i-1],[bx,by]=top[i];
      if(x>=ax&&x<=bx)return ay+(by-ay)*(x-ax)/(bx-ax||1);
    }
  }
  return 300;
}
function rockShape(o,r){
  const {w,h}=o,j=()=>(r()-.5)*3;
  return [[-w/2,2+j()],[-w/4,-1+j()],[w/4,j()],[w/2,3+j()],[w/3,h*.6+j()],[w/8,h+j()],[-w/6,h*.8+j()],[-w/2.5,h*.5+j()]];
}
function paintRock(c,pts,r,cap=true){
  const b=polyBox(pts);
  poly(c,pts,'#3d3446');
  c.save();c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
  const n=Math.max(8,(b.x1-b.x0)*(b.y1-b.y0)/55);
  for(let i=0;i<n;i++){
    const x=b.x0+r()*(b.x1-b.x0),y=b.y0+r()*(b.y1-b.y0),w=2+r()*11;
    poly(c,[[x,y],[x+w,y-2],[x+w-3,y+8],[x-4,y+14]],i%2?'#514052':'#493a4c');
  }
  c.restore();
  if(!cap)return;
  // Sunlit rim on upward-facing, gently sloped edges.
  for(let i=0;i<pts.length;i++){
    const [ax,ay]=pts[i],[bx,by]=pts[(i+1)%pts.length];
    const mx=(ax+bx)/2,my=(ay+by)/2;
    if(Math.abs(by-ay)>Math.abs(bx-ax)*.7)continue;
    if(inPoly(pts,mx,my-2)||!inPoly(pts,mx,my+2))continue;
    line(c,ax,ay,bx,by,'#93655c',4);line(c,ax,ay-1,bx,by-1,'#d2a070',2);
  }
}
function buildLevel(n){
  const def=levelDef(n), r=makeRng(n*104729+7);
  level={n,...def};
  solids=[];movers=[];
  bg.drawImage(sky,0,0);
  // cliffs
  tops=[cliffTop(0,def.L[0],def.L[1],r),cliffTop(1,def.R[0],def.R[1],r)];
  const lf=cliffFace(0,def.L[0],def.L[1],r), rf=cliffFace(1,def.R[0],def.R[1],r);
  const left=[...tops[0],...lf,[-2,H+2]];
  const right=[...rf.slice().reverse(),...tops[1],[W+2,H+2]];
  for(const pts of [left,right]){solids.push({pts,box:polyBox(pts),label:'cliff'});paintRock(bg,pts,r);}
  const ax=def.p.map(Math.round);
  // obstacles
  for(const o of def.obs||[]){
    if(o.type==='pillar'){
      const hw=o.w/2,j=()=>(r()-.5)*4,mid=(o.top+H)/2;
      const pts=[[o.x-hw-8,H+2],[o.x-hw-3+j(),mid],[o.x-hw+j(),o.top+7],[o.x-hw+5,o.top+j()],[o.x+hw-4,o.top+1+j()],[o.x+hw+j(),o.top+8],[o.x+hw+3+j(),mid],[o.x+hw+8,H+2]];
      solids.push({pts,box:polyBox(pts),label:'stone pillar'});paintRock(bg,pts,r);
    }else if(o.type==='rock'){
      const pts=rockShape(o,r).map(([x,y])=>[o.x+x,o.y+y]);
      solids.push({pts,box:polyBox(pts),label:'floating rock'});paintRock(bg,pts,r);
    }else if(o.type==='mover'){
      const pts=rockShape(o,r).map(([x,y])=>[o.x+x,o.y+y]);
      const sprite=document.createElement('canvas');sprite.width=o.w+12;sprite.height=o.h+12;
      const sc=sprite.getContext('2d');sc.translate(-(o.x-o.w/2-6),-(o.y-6));paintRock(sc,pts,r);
      const m={...o,sprite};movers.push(m);
      solids.push({pts,box:polyBox(pts),label:'drifting stone',mover:m});
    }else if(o.type==='wall'){
      const y0=surfaceY(o.x);
      const pts=[[o.x-4,y0+2],[o.x-4,y0-o.h],[o.x+4,y0-o.h-1],[o.x+4,y0+2]];
      solids.push({pts,box:polyBox(pts),label:'barricade'});
      rect(bg,o.x-4,y0-o.h,8,o.h+2,'#6b4a3c');
      for(let y=y0-o.h+3;y<y0;y+=5)rect(bg,o.x-4,y,8,1,'#4a3330');
      rect(bg,o.x-1,y0-o.h,1,o.h,'#5a3e34');
      rect(bg,o.x-4,y0-o.h-1,8,2,'#a87a58');
      rect(bg,o.x-5,y0-o.h+3,1,3,'#3a2a2a');rect(bg,o.x+4,y0-o.h+3,1,3,'#3a2a2a');
      rect(bg,o.x-5,y0-8,1,3,'#3a2a2a');rect(bg,o.x+4,y0-8,1,3,'#3a2a2a');
    }else if(o.type==='tree'){
      const y0=surfaceY(o.x),w=o.h*.21;
      const pts=[[o.x+1,y0-o.h],[o.x+1+w,y0-o.h*.32],[o.x+3,y0-o.h*.32],[o.x+3,y0+2],[o.x-1,y0+2],[o.x-1,y0-o.h*.32],[o.x+1-w,y0-o.h*.32]];
      solids.push({pts,box:polyBox(pts),label:'pine tree'});
      pine(bg,o.x,y0+1,o.h,'#2f2a3a');
    }
  }
  // decoration: small pines and grass on the cliff tops, clear of archers and walls
  const busy=x=>ax.some(a=>Math.abs(a-x)<26)||(def.obs||[]).some(o=>(o.type==='wall'||o.type==='tree')&&Math.abs(o.x-x)<12);
  for(const [lo,hi] of [[4,def.L[0]-14],[def.R[0]+14,W-4]]){
    for(let x=lo;x<hi;x+=9+r()*18){
      if(busy(x)||r()<.45)continue;
      pine(bg,x,surfaceY(x)+4,16+r()*30,'#383242');
    }
  }
  for(let i=0;i<140;i++){
    const x=r()*W,y=surfaceY(x);
    if(y<300&&!busy(x))rect(bg,x,y-r()*3,1,3,'#b78b68');
  }
  return ax;
}

// ---------------------------------------------------------------------------
// Core constants & state
// ---------------------------------------------------------------------------
const GRAVITY=125, SUB=1/240, MAX_WIND=24;
let archers=[{x:117,y:177},{x:530,y:175}];
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const dirOf=p=>p?-1:1;
function gauss(){let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}

const roster=[
  {name:'Ridge Ranger', style:'ranger', coat:'#56694b', skin:'#bb855f'},
  {name:'Night Scout', style:'scout', coat:'#575271', skin:'#91684e'},
  {name:'Dusk Warden', style:'hat', coat:'#323d4b', skin:'#dfb799'},
  {name:'Old Fletcher', style:'beard', coat:'#51444b', skin:'#e1bba1'}
];
const LEVELS={
  easy:  {sigma:14, decay:.9,  min:7,   windErr:10, think:1.25},
  normal:{sigma:8.5,decay:.84, min:3.2, windErr:5,  think:1.0},
  hard:  {sigma:4.5,decay:.74, min:1.3, windErr:2,  think:.8}
};
const DAMAGE={head:[48,55], body:[30,38], legs:[17,23]};
// Arrow types. Each player gets one special arrow (any non-normal type) per match.
// g: gravity multiplier, wind: how much the wind pushes it, dmg: damage multiplier.
const ARROWS={
  normal:{name:'Arrow',       key:'1', g:1,    wind:1,  dmg:1,   fletch:'#eab988'},
  heavy: {name:'Heavy arrow', key:'2', g:1.35, wind:.4, dmg:1.4, fletch:'#b9b2c4'},
  split: {name:'Split arrow', key:'3', g:1,    wind:1,  dmg:.6,  fletch:'#8fd3e8'},
  rope:  {name:'Rope arrow',  key:'4', g:1,    wind:1,  dmg:.5,  fletch:'#d9b36c'}
};

let progress=store.get('progress',{level:0,max:0});
if(!Number.isInteger(progress.level)||progress.level<0)progress={level:0,max:0};
let stats=store.get('stats',{}); // level number -> {shots: fewest shots to win, acc: best accuracy %}
if(typeof stats!=='object'||!stats)stats={};

let mode='cpu', skill=localStorage.getItem('ridge.level')||'normal', levelNo=progress.level;
if(!LEVELS[skill])skill='normal';
let selected=[0,1];
let turn=0, round=1, health=[100,100], phase='ready', aim, projectiles=[], timer, drag=null;
let arrowSel=['normal','normal'], specialUsed=[false,false], pinned=[false,false];
// Skills: one per archer per match, used on your own turn without spending the shot.
const SKILLS={
  barrier:{name:'Barrier',  key:'b'},
  mend:   {name:'Mend',     key:'m'},
  eagle:  {name:'Eagle Eye',key:'e'}
};
const BARRIER_HITS=2, BARRIER_TURNS=2, MEND_HP=30;
let skillUsed=[false,false], barrier=[null,null], eagle=[false,false];
let matchShots=[0,0], matchHits=[0,0], turnHit=false, record='';
let impacts=[], droplets=[], floaters=[], stuck=[[],[]], ghost=[null,null];
let flinch=[0,0], fall=[0,0], drawAmt=[0,0];
let wind=0, nextWind=null, windParticles=[], shake=0, freeze=0, slow=0, banner=null, overT=0, winner=-1;
let wins=[0,0], cpuShots=0, cpuAnim=null;
let hits=0, shots=0, streak=0, bestStreak=store.get('bestStreak',0)|0, targetX=530;
for(let i=0;i<46;i++)windParticles.push({x:Math.random()*W,y:8+Math.random()*150,len:.5+Math.random(),speed:.6+Math.random()*.8});

// ---------------------------------------------------------------------------
// Sound (all synthesized, no assets)
// ---------------------------------------------------------------------------
const sfx={
  on:localStorage.getItem('ridge.sound')==='on', ac:null, noiseBuf:null, lastDraw:0,
  ensure(){
    if(!this.on)return false;
    if(!this.ac){
      this.ac=new AudioContext();
      const len=this.ac.sampleRate, buf=this.ac.createBuffer(1,len,this.ac.sampleRate), d=buf.getChannelData(0);
      for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
      this.noiseBuf=buf;
    }
    if(this.ac.state==='suspended')this.ac.resume();
    return true;
  },
  tone(freq,dur,{type='triangle',vol=.1,slide=.5,delay=0}={}){
    if(!this.ensure())return;
    const ac=this.ac,t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();
    o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,freq*slide),t+dur);
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
    o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+dur+.02);
  },
  noise(dur,{vol=.2,freq=1000,to=freq,q=1,type='bandpass',delay=0}={}){
    if(!this.ensure())return;
    const ac=this.ac,t=ac.currentTime+delay,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
    s.buffer=this.noiseBuf;f.type=type;f.Q.value=q;
    f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(to,t+dur);
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
    s.connect(f);f.connect(g);g.connect(ac.destination);s.start(t,Math.random()*.5);s.stop(t+dur+.02);
  },
  draw(power){
    const now=performance.now();if(now-this.lastDraw<70)return;this.lastDraw=now;
    this.tone(60+power*1.4,.07,{type:'sawtooth',vol:.018,slide:1.08});
  },
  release(power){this.tone(150+power,.16,{vol:.12,slide:.6});this.noise(.32,{vol:.09+power*.001,freq:2600,to:500,q:2});},
  thunk(){this.noise(.12,{vol:.35,freq:420,to:120,type:'lowpass'});this.tone(95,.1,{vol:.12,slide:.6});},
  hit(){this.noise(.16,{vol:.4,freq:700,to:180,q:1.2});this.tone(130,.18,{type:'square',vol:.05,slide:.5});},
  headshot(){this.hit();this.tone(1320,.35,{vol:.07,slide:1,delay:.03});this.tone(1980,.3,{vol:.04,slide:1,delay:.06});},
  turn(){this.tone(660,.06,{vol:.05,slide:1});},
  barrier(){[330,440,587].forEach((f,i)=>this.tone(f,.3,{type:'sine',vol:.05,slide:1.02,delay:i*.05}));this.noise(.4,{vol:.05,freq:5000,to:2500,q:4});},
  barrierHit(){this.tone(880,.22,{type:'sine',vol:.07,slide:.7});this.noise(.15,{vol:.12,freq:3000,to:900,q:2});},
  mend(){[523,659,784].forEach((f,i)=>this.tone(f,.2,{type:'sine',vol:.05,slide:1,delay:i*.08}));},
  eagle(){this.tone(1568,.25,{type:'sine',vol:.05,slide:1});this.tone(2093,.3,{type:'sine',vol:.03,slide:1,delay:.08});},
  ignite(){this.noise(.45,{vol:.09,freq:700,to:250,type:'lowpass'});this.noise(.25,{vol:.05,freq:2400,to:1200,q:1.5,delay:.05});},
  split(){this.noise(.18,{vol:.12,freq:3200,to:1400,q:3});this.tone(990,.12,{vol:.04,slide:1.3});},
  target(){[880,1175].forEach((f,i)=>this.tone(f,.14,{vol:.06,slide:1,delay:i*.07}));},
  win(){[523,659,784,1047].forEach((f,i)=>this.tone(f,.26,{vol:.07,slide:1,delay:i*.11}));},
  lose(){[392,330,262,196].forEach((f,i)=>this.tone(f,.3,{vol:.07,slide:.98,delay:i*.14}));}
};

// ---------------------------------------------------------------------------
// HUD
// ---------------------------------------------------------------------------
function heading(p=turn){return p===0?'Player 1':mode==='cpu'?'Computer':'Player 2';}
function setStatus(text){byId('turn').textContent=text;}
function updateHud(){
  const practice=mode==='practice';
  byId('round').textContent=practice?'HITS '+hits+' / '+shots:'LEVEL '+(levelNo+1)+'  ·  TURN '+round;
  byId('levelName').textContent=level.name;byId('levelTag').textContent='LEVEL '+(levelNo+1)+(mode==='practice'?' · PRACTICE':' · TURN-BASED ARCHERY');
  byId('levelPick').value=String(Math.min(levelNo,LEVEL_DEFS.length));
  byId('score').textContent=practice?'STREAK '+streak+'  ·  BEST '+bestStreak:wins[0]+'  –  '+wins[1];
  const a=aim[turn];
  const type=practice?'normal':arrowSel[turn];
  byId('readout').textContent=Math.round(a.angle)+'°  /  '+Math.round(a.power)+'% POWER'+(type==='normal'?'':'  ·  '+ARROWS[type].name.toUpperCase());
  byId('rightName').textContent=practice?'TARGET':heading(1).toUpperCase();
  ['l','r'].forEach((s,p)=>{
    const box=byId(s+'h'),hidden=p===1&&practice;
    box.hidden=hidden;byId(s+'hp').hidden=hidden;
    box.querySelector('.fill').style.width=health[p]+'%';
    box.querySelector('.lag').style.width=health[p]+'%';
    box.setAttribute('aria-label',health[p]+' of 100 health');
    byId(s+'hp').textContent=health[p];
  });
  syncQuiver();
}
function syncQuiver(){
  const q=byId('quiver');
  q.hidden=mode==='practice';
  if(q.hidden)return;
  byId('quiverLabel').textContent=heading().toUpperCase()+'  ·  ARROW '+(specialUsed[turn]?'USED':'READY')+'  ·  SKILL '+(skillUsed[turn]?'USED':'READY');
  q.querySelectorAll('[data-arrow]').forEach(b=>{
    const t=b.dataset.arrow;
    b.setAttribute('aria-pressed',arrowSel[turn]===t);
    b.disabled=!canAim()||(t!=='normal'&&specialUsed[turn]);
  });
  q.querySelectorAll('[data-skill]').forEach(b=>{
    const t=b.dataset.skill;
    b.setAttribute('aria-pressed',(t==='eagle'&&eagle[turn])||(t==='barrier'&&!!barrier[turn]));
    b.disabled=!canAim()||skillUsed[turn]||(t==='mend'&&health[turn]>=100);
  });
}
// Applies a skill for player p. Returns false if it can't be used right now.
function applySkill(p,type){
  if(mode==='practice'||skillUsed[p]||!SKILLS[type])return false;
  if(type==='mend'&&health[p]>=100)return false;
  skillUsed[p]=true;
  const {x,y}=archers[p];
  if(type==='barrier'){
    barrier[p]={hits:BARRIER_HITS,turns:BARRIER_TURNS,flash:1,rise:0};
    addFloater(x+dirOf(p)*23,y-50,'BARRIER','#9fd8ff');sfx.barrier();
    setStatus(heading(p)+' raises a barrier');
  }else if(type==='mend'){
    const gain=Math.min(MEND_HP,100-health[p]);health[p]+=gain;
    addFloater(x,y-40,'+'+gain,'#9fe8a8',true);sfx.mend();
    setStatus(heading(p)+' mends '+gain+' health');
  }else{
    eagle[p]=true;
    addFloater(x,y-44,'EAGLE EYE','#ffe07a');sfx.eagle();
    setStatus('Eagle Eye: the full flight path is shown for this shot');
  }
  updateHud();return true;
}
function useSkill(type){
  if(!canAim())return;
  if(type==='mend'&&health[turn]>=100&&!skillUsed[turn]){setStatus('Already at full health');return;}
  applySkill(turn,type);
}
// Barrier geometry: a wall just in front of the archer, facing the opponent.
function barrierBox(p){
  const {x,y}=archers[p],d=dirOf(p),near=x+d*21,far=x+d*26;
  return {x0:Math.min(near,far),x1:Math.max(near,far),y0:y-46,y1:y+2};
}
// Which archer's barrier (if any) is at (x,y) for an arrow shot by owner. Your own barrier lets your arrows through.
function barrierAt(x,y,owner){
  for(const p of [0,1]){
    if(p===owner||!barrier[p])continue;
    const b=barrierBox(p);
    if(x>=b.x0&&x<=b.x1&&y>=b.y0&&y<=b.y1)return p;
  }
  return -1;
}
function selectArrow(type){
  if(mode==='practice'||!canAim()||!ARROWS[type])return;
  if(type!=='normal'&&specialUsed[turn])return;
  arrowSel[turn]=type;updateHud();
}
function statText(n){const s=stats[n];return s?'BEST '+s.shots+' SHOTS · '+s.acc+'%':'';}
function fillLevelPick(){
  levelPick.length=0;
  LEVEL_DEFS.forEach((d,i)=>{
    const s=stats[i];
    levelPick.add(new Option((i+1)+'. '+d.name+(s?'  ·  best '+s.shots+' shots, '+s.acc+'%':''),i));
  });
  const far=progress.max>=LEVEL_DEFS.length?'  ·  reached level '+(progress.max+1):'';
  levelPick.add(new Option('Endless (random levels)'+far,LEVEL_DEFS.length));
  levelPick.value=String(Math.min(levelNo,LEVEL_DEFS.length));
}
// Records the winner's shots and accuracy for this level. Against the computer only your wins count.
function recordWin(w){
  record='';
  if(mode==='cpu'&&w!==0)return;
  const s=matchShots[w];if(!s)return;
  const acc=Math.round(matchHits[w]/s*100),old=stats[levelNo];
  if(!old){record='LEVEL RECORD SET';}
  else{
    const parts=[];
    if(s<old.shots)parts.push('FEWEST SHOTS '+s);
    if(acc>old.acc)parts.push('ACCURACY '+acc+'%');
    if(parts.length)record='NEW BEST · '+parts.join(' · ');
  }
  stats[levelNo]={shots:old?Math.min(old.shots,s):s,acc:old?Math.max(old.acc,acc):acc};
  store.set('stats',stats);fillLevelPick();
}
function hurtFlash(p){
  const el=byId(p?'rightFighter':'leftFighter');
  el.classList.remove('hurt');void el.offsetWidth;el.classList.add('hurt');
}

// ---------------------------------------------------------------------------
// Match flow
// ---------------------------------------------------------------------------
// Long or uphill levels get gentler wind so every shot stays reachable.
function windCap(){
  const reach=Math.abs(archers[1].x-archers[0].x)+Math.abs(archers[1].y-archers[0].y)*.6;
  return clamp(MAX_WIND-(reach-420)*.11,11,MAX_WIND);
}
function rollWind(){
  // Mostly moderate, sometimes calm, occasionally a gale.
  const r=Math.random();
  const strength=r<.15?Math.random()*3:r<.85?4+Math.random()*14:16+Math.random()*(MAX_WIND-16);
  return Math.round(Math.min(strength,windCap()))*(Math.random()<.5?-1:1);
}
// The next turn's wind is rolled a turn early so two-player mode can show it.
function newWind(){wind=nextWind??rollWind();nextWind=rollWind();}
function newMatch(){
  clearTimeout(timer);
  archers=buildLevel(levelNo).map(x=>({x,y:Math.round(surfaceY(x))}));
  turn=0;round=1;health=[100,100];phase='ready';projectiles=[];drag=null;cpuAnim=null;
  impacts=[];droplets=[];floaters=[];stuck=[[],[]];ghost=[null,null];embers=[];
  flinch=[0,0];fall=[0,0];drawAmt=[0,0];overT=0;winner=-1;cpuShots=0;slow=0;freeze=0;
  arrowSel=['normal','normal'];specialUsed=[false,false];pinned=[false,false];
  skillUsed=[false,false];barrier=[null,null];eagle=[false,false];
  matchShots=[0,0];matchHits=[0,0];turnHit=false;record='';
  aim=[{angle:45,power:70},{angle:45,power:70}];
  if(mode==='practice')placeTarget();
  progress={level:levelNo,max:Math.max(progress.max|0,levelNo)};store.set('progress',progress);
  if(levelPick.options.length)fillLevelPick();
  nextWind=null;newWind();updateHud();
  const best=mode==='practice'?'':statText(levelNo);
  showBanner(level.name.toUpperCase(),'LEVEL '+(levelNo+1)+(mode==='practice'?' · PRACTICE':'')+(best?'  ·  '+best:''));
  setStatus(mode==='practice'?'Aim for the target':heading()+'’s turn');
}
// Switching mode or skill keeps your level; the best streak is all-time.
function resetAll(){wins=[0,0];hits=shots=streak=0;newMatch();}
function placeTarget(){
  const lo=level.R[0]+16,hi=W-14;
  for(let i=0;i<30;i++){
    targetX=Math.round(lo+Math.random()*(hi-lo));
    if(!(level.obs||[]).some(o=>(o.type==='wall'||o.type==='tree')&&Math.abs(o.x-targetX)<16))break;
  }
}
function targetY(){return surfaceY(targetX)-23;}
function showBanner(text,sub=''){banner={text,sub,t:0};}
function nextTurn(){
  if(mode==='practice'){
    phase='ready';newWind();updateHud();setStatus('Aim for the target');return;
  }
  // The shooter's opponent's barrier has now stood through one more shot.
  const guarded=1-turn,b=barrier[guarded];
  if(b&&--b.turns<=0){
    barrier[guarded]=null;
    addFloater(archers[guarded].x+dirOf(guarded)*23,archers[guarded].y-50,'BARRIER FADES','#9fd8ff');
  }
  turn=1-turn;if(turn===0)round++;
  let skipped='';
  if(pinned[turn]){
    // A rope arrow pinned this archer: they lose this turn and the shooter goes again.
    pinned[turn]=false;skipped=heading();
    turn=1-turn;if(turn===0)round++;
  }
  newWind();phase='ready';updateHud();sfx.turn();
  showBanner(heading().toUpperCase(),skipped?skipped.toUpperCase()+' IS PINNED · TURN SKIPPED':turn===0?'TURN '+round:'');
  setStatus(skipped?skipped+' is pinned. '+heading()+' shoots again':heading()+'’s turn');
  if(mode==='cpu'&&turn===1){phase='cpu';timer=setTimeout(startCpuAim,550);}
}

// ---------------------------------------------------------------------------
// Physics
// ---------------------------------------------------------------------------
function origin(p){const a=archers[p];return {x:a.x+10*dirOf(p),y:a.y-21};}
function launch(p,angle,power,type='normal'){
  const a=angle*Math.PI/180,speed=70+power*2,o=origin(p),k=ARROWS[type];
  return {x:o.x,y:o.y,vx:Math.cos(a)*speed*dirOf(p),vy:-Math.sin(a)*speed,owner:p,t:0,lastPath:0,path:[[o.x,o.y]],trail:[],
    type,g:GRAVITY*k.g,wf:k.wind,main:true};
}
function step(a,dt,w){
  a.vx+=w*a.wf*dt;a.vy+=a.g*dt;a.x+=a.vx*dt;a.y+=a.vy*dt;a.t+=dt;
}
// A split arrow breaks into three at the top of its arc: one short, one straight on, one long.
function splitArrow(a){
  for(const m of [.88,1.12])projectiles.push({...a,vx:a.vx*m,path:a.path.slice(),trail:a.trail.slice(),main:false,split:true});
  a.split=true;
  puff(a.x,a.y,6,['#8fd3e8','#e6f6fb']);sfx.split();
}
function hitZone(a,p){
  const {x,y}=archers[p];
  if(Math.hypot(a.x-x,a.y-(y-27))<=4.6)return 'head';
  if(Math.abs(a.x-x)<=5.2&&a.y>=y-23&&a.y<y-11)return 'body';
  if(Math.abs(a.x-x)<=5.2&&a.y>=y-11&&a.y<=y)return 'legs';
  return null;
}
function check(a){
  if(mode==='practice'){
    const d=Math.hypot(a.x-targetX,a.y-targetY());
    if(d<=11)return {kind:'target',ring:d<=3?3:d<=6?2:1};
  }else{
    for(const p of [0,1]){
      if(phase==='over'||health[p]<=0||(p===a.owner&&a.t<.35))continue;
      const zone=hitZone(a,p);
      if(zone)return {kind:'archer',p,zone};
    }
  }
  const bp=barrierAt(a.x,a.y,a.owner);
  if(bp>=0)return {kind:'barrier',p:bp};
  const s=solidAt(a.x,a.y);
  if(s)return {kind:'ground',solid:s};
  if(a.x<-60||a.x>W+60||a.y>H+20)return {kind:'out'};
  return null;
}

// ---------------------------------------------------------------------------
// Shooting & results
// ---------------------------------------------------------------------------
function canAim(){return phase==='ready'&&(mode!=='cpu'||turn===0);}
function fire(){
  if(phase!=='ready'&&phase!=='cpu')return;
  const a=aim[turn],type=mode==='practice'?'normal':arrowSel[turn];
  if(type!=='normal')specialUsed[turn]=true;
  arrowSel[turn]='normal';eagle[turn]=false;
  phase='flight';drag=null;drawAmt[turn]=0;turnHit=false;
  projectiles=[launch(turn,a.angle,a.power,type)];
  if(mode==='practice')shots++;else matchShots[turn]++;
  sfx.release(a.power);if(isNight())sfx.ignite();updateHud();setStatus(ARROWS[type].name+' in flight');
}
function addFloater(x,y,text,color,big=false){floaters.push({x,y,text,color,big,life:1.3});}
function puff(x,y,count,colors,power=1){
  for(let i=0;i<count;i++){
    const th=-Math.PI*(.15+Math.random()*.7);
    const sp=(15+Math.random()*35)*power;
    droplets.push({x,y,vx:Math.cos(th)*sp,vy:Math.sin(th)*sp,radius:.5+Math.random()*1.1,color:colors[i%colors.length],life:.35+Math.random()*.35,dust:true});
  }
}
function spurt(arrow,scale){
  const count=Math.round(16*scale);
  for(let i=0;i<count;i++){
    const theta=-2.2+Math.random()*2.9;
    const speed=(22+Math.random()*40)*Math.sqrt(scale);
    droplets.push({x:arrow.x,y:arrow.y,vx:Math.sign(arrow.vx)*Math.cos(theta)*speed,
      vy:Math.sin(theta)*speed-12,radius:(.55+Math.random()*1.1)*Math.min(1.4,.8+scale*.15),
      color:i%3?'#a5253a':'#db3848',life:.55+Math.random()*.45+(scale>2?.4:0)});
  }
}
// Resolves one arrow. The turn ends when the last arrow in the air has landed (see frame()).
function resolve(a,r){
  projectiles=projectiles.filter(x=>x!==a);
  if(a.main)ghost[a.owner]=a.path;
  if(r.kind==='archer'){
    const p=r.p,[lo,hi]=DAMAGE[r.zone],dmg=Math.max(1,Math.round((lo+Math.random()*(hi-lo))*ARROWS[a.type].dmg));
    const before=health[p];
    health[p]=Math.max(0,health[p]-dmg);
    const ko=health[p]===0,self=p===a.owner;
    if(!self&&!turnHit){turnHit=true;matchHits[a.owner]++;}
    // Embed the arrow in the archer (stored in that archer's facing-local space).
    const d=dirOf(p);
    stuck[p].push({x:(a.x-archers[p].x)*d,y:a.y-archers[p].y,ang:Math.atan2(a.vy,a.vx*d),type:a.type,burn:isNight()?3:0});
    flinch[p]=1;hurtFlash(p);
    shake=r.zone==='head'?6:4;freeze=r.zone==='head'?.16:.09;
    spurt(a,ko?3.6:r.zone==='head'?2:1);
    addFloater(a.x,a.y-10,(r.zone==='head'?'HEADSHOT ':'')+'-'+(before-health[p]),r.zone==='head'?'#ffe07a':'#ffd2c4',r.zone==='head');
    r.zone==='head'?sfx.headshot():sfx.hit();
    updateHud();
    if(ko){
      slow=1.1;phase='over';winner=self?1-p:a.owner;wins[winner]++;
      recordWin(winner);
      setStatus(self?heading(p)+' shot themselves. '+heading(winner)+' wins!':heading(winner)+' wins!');
      updateHud();
      timer=setTimeout(()=>{(mode==='cpu'&&winner===1)?sfx.lose():sfx.win();},700);
      return;
    }
    if(a.type==='rope'&&!self){
      pinned[p]=true;
      addFloater(archers[p].x,archers[p].y-44,'PINNED','#d9b36c');
      setStatus('Pinned! '+heading(p)+' loses their next turn');
    }else setStatus(self?'Ouch! '+heading(p)+' hit themselves':r.zone==='head'?'Headshot!':r.zone==='body'?'Solid hit!':'Clipped the legs');
  }else if(r.kind==='barrier'){
    const p=r.p,b=barrier[p],bx=barrierBox(p);
    b.hits--;b.flash=1;
    puff(a.x,a.y,12,['#9fd8ff','#e6f6ff','#6fb6e8'],1.2);
    sfx.barrierHit();shake=1.6;
    if(b.hits<=0){
      barrier[p]=null;puff((bx.x0+bx.x1)/2,bx.y0+20,22,['#9fd8ff','#e6f6ff','#6fb6e8'],1.6);
      addFloater((bx.x0+bx.x1)/2,bx.y0-6,'BARRIER BROKEN','#9fd8ff');
    }
    if(!turnHit&&phase!=='over')setStatus('Blocked by '+heading(p)+'’s barrier'+(barrier[p]?'':'. It shatters!'));
  }else if(r.kind==='target'){
    hits++;streak++;
    if(streak>bestStreak){bestStreak=streak;store.set('bestStreak',bestStreak);}
    phase='pause';
    impacts.push({x:a.x,y:a.y,vx:a.vx,vy:a.vy,onTarget:true,burn:isNight()?5:0});
    const label=r.ring===3?'BULLSEYE!':r.ring===2?'GREAT':'HIT';
    addFloater(a.x,a.y-12,label,r.ring===3?'#ffe07a':'#fff2dc',r.ring===3);
    shake=r.ring===3?4:2;freeze=.08;sfx.thunk();sfx.target();
    setStatus(label==='HIT'?'Hit!':label==='GREAT'?'Great shot!':'Bullseye!');
    updateHud();
    timer=setTimeout(()=>{
      if(hits%3===0){levelNo++;newMatch();return;}
      impacts=impacts.filter(i=>!i.onTarget);placeTarget();ghost=[null,null];nextTurn();
    },1100);
    return;
  }else if(r.kind==='ground'){
    const m=r.solid.mover, dy=m?moverOffset(m):0;
    if(a.y<H){impacts.push({x:a.x,y:a.y-dy,vx:a.vx,vy:a.vy,mover:m,type:a.type,burn:isNight()?5:0});if(impacts.length>24)impacts.shift();}
    puff(a.x,a.y,10,r.solid.label==='barricade'||r.solid.label==='pine tree'?['#a87a58','#6b4a3c','#d2a070']:['#b78b68','#8c6a58','#d2a070']);
    sfx.thunk();shake=a.type==='heavy'?2.4:1.2;
    if(mode==='practice')streak=0;
    if(!turnHit&&phase!=='over')setStatus(r.solid.label==='cliff'?missText(a):'Blocked by the '+r.solid.label);
  }else{
    if(mode==='practice')streak=0;
    if(!turnHit&&phase!=='over')setStatus('The arrow sailed off the ridge');
  }
  updateHud();
}
function missText(a){
  const tx=mode==='practice'?targetX:archers[1-a.owner].x;
  const gap=Math.round(Math.abs(a.x-tx)/4);
  if(gap<1)return 'So close!';
  const short=(a.x-tx)*dirOf(a.owner)<0;
  return 'Missed: '+gap+' m '+(short?'short':'long');
}

// ---------------------------------------------------------------------------
// Computer opponent: solves the real physics with a misread of the wind,
// then adds aiming error that shrinks as it "finds its range" each match.
// ---------------------------------------------------------------------------
function simMiss(p,angle,power,w,tx,ty,t0=worldT,type='normal'){
  const a=launch(p,angle,power,type);let best=Infinity;
  for(let i=0;i<240*7;i++){
    step(a,SUB*2,w);
    const d=Math.hypot(a.x-tx,a.y-ty);if(d<best)best=d;
    if(d<3||a.x<-60||a.x>W+60||a.y>H+20||barrierAt(a.x,a.y,p)>=0||solidAt(a.x,a.y,t0+a.t))break;
  }
  return best;
}
// The computer spends its special arrow when it helps: a heavy arrow when one body hit
// could finish you but a normal one couldn't, otherwise sometimes a split or rope arrow.
function chooseCpuArrow(){
  if(specialUsed[1])return 'normal';
  const hp=health[0];
  if(hp>DAMAGE.body[1]&&hp<=Math.round(DAMAGE.body[1]*ARROWS.heavy.dmg))return 'heavy';
  if(round>=2&&Math.random()<(skill==='easy'?.2:.35))return Math.random()<.5?'split':'rope';
  return 'normal';
}
function solveCpu(type,windGuess,tx,ty,t0){
  let best={miss:Infinity,angle:45,power:70};
  const angles=[];for(let a=22;a<=78;a+=4)angles.push(a+Math.random()*3);
  angles.sort(()=>Math.random()-.5);
  for(const angle of angles){
    let bp=70,bm=Infinity;
    for(let pw=8;pw<=100;pw+=2){const m=simMiss(1,angle,pw,windGuess,tx,ty,t0,type);if(m<bm){bm=m;bp=pw;}}
    for(let pw=bp-2;pw<=bp+2;pw+=.2){const m=simMiss(1,angle,pw,windGuess,tx,ty,t0,type);if(m<bm){bm=m;bp=pw;}}
    if(bm<best.miss)best={miss:bm,angle,power:clamp(bp,1,100)};
    if(bm<2.5)break;
  }
  return best;
}
function planCpuShot(){
  const L=LEVELS[skill];
  const learn=L.decay**cpuShots;
  const sigma=Math.max(L.min,L.sigma*learn);
  const windGuess=wind+gauss()*L.windErr*Math.max(.35,learn);
  cpuShots++;
  const tx=archers[0].x,ty=archers[0].y-18;
  // It fires after its draw animation, so moving rocks are judged at that moment.
  const t0=worldT+L.think+.3;
  let type=chooseCpuArrow();
  let best=solveCpu(type,windGuess,tx,ty,t0);
  // A heavy arrow may not reach on long levels; fall back to a normal one.
  if(type==='heavy'&&best.miss>6){type='normal';best=solveCpu(type,windGuess,tx,ty,t0);}
  return {angle:best.angle,power:clamp(best.power+gauss()*sigma,5,100),type};
}
// The computer mends when it's badly hurt, and sometimes raises a barrier when it's losing.
// It already reads the flight path, so it never takes Eagle Eye.
function chooseCpuSkill(){
  if(skillUsed[1])return null;
  if(health[1]<=40)return 'mend';
  if(health[1]<=70&&health[1]<health[0]&&Math.random()<(skill==='easy'?.3:.5))return 'barrier';
  return null;
}
function startCpuAim(){
  if(phase!=='cpu')return;
  const s=chooseCpuSkill();
  if(s){applySkill(1,s);phase='cpu';timer=setTimeout(aimCpu,700);return;}
  aimCpu();
}
function aimCpu(){
  if(phase!=='cpu')return;
  const plan=planCpuShot();
  arrowSel[1]=plan.type;updateHud();
  cpuAnim={from:{...aim[1]},to:plan,t:0,dur:LEVELS[skill].think};
  setStatus('Computer is drawing…');
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------
function stroke(points,color,width){
  ctx.beginPath();ctx.moveTo(...points[0]);
  for(const pt of points.slice(1))ctx.lineTo(...pt);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
}
function oval(x,y,rx,ry,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI);ctx.fill();
}
function arrowShape(c,x,y,ang,len=12,type='normal',fire=0){
  const dx=Math.cos(ang),dy=Math.sin(ang);
  line(c,x-(len-2)*dx,y-(len-2)*dy,x,y,'#332e3a');
  line(c,x-len*dx,y-len*dy,x-(len-3)*dx,y-(len-3)*dy,(ARROWS[type]||ARROWS.normal).fletch,2);
  if(type==='heavy')rect(c,x-1-dx,y-1-dy,2,2,'#1b1822'); // iron head
  if(fire>0)flame(c,x-3*dx,y-3*dy,fire);
}
// A flickering flame wrapped around the shaft just behind the head. size 0..1 shrinks as it burns out.
function flame(c,x,y,size=1){
  const f=Math.random(),s=Math.max(.35,Math.min(1,size));
  rect(c,x-1,y-1,2,2,'#e8572a');
  rect(c,x-.5,y-1.5-f*2*s,1.5,1+f*2*s,'#ff9a3c');
  if(f>.35)rect(c,x-.5+(f-.5)*2,y-3-f*3*s,1,1,'#ffe08a');
}
const burnLeft=b=>b>0?Math.min(1,b/2):0;
const easeOut=t=>1-(1-t)**3;
function archer(p){
  const {x,y}=archers[p], avatar=roster[selected[p]], ink='#292634';
  const accent=p?'#c0b1e8':'#f5b478';
  const lean=flinch[p]*.32+easeOut(fall[p])*1.45;
  ctx.save();ctx.translate(x,y);ctx.scale(p?-1:1,1);ctx.rotate(-lean);
  stroke([[-2,-12],[-4,-7],[-6,-1],[-4,-1]],ink,2.9);
  stroke([[1,-12],[3,-7],[5,-1],[7,-1]],ink,2.9);
  poly(ctx,[[-3,-23],[2,-23],[4,-11],[-4.8,-11]],avatar.coat);
  stroke([[-3.2,-13],[3,-13]],accent,1.2);
  oval(0,-26.7,3.4,4.3,avatar.skin);
  oval(3,-26.4,1.2,1,avatar.skin);
  if(avatar.style==='hat'){
    oval(-.4,-30,5.4,1,ink);oval(-.8,-31.2,3.6,2.8,ink);
    poly(ctx,[[-2,-23],[2,-23],[1,-18]],'#e7dccc');
  }else if(avatar.style==='beard'){
    oval(-1,-29.5,3.5,1.8,'#dbd4c8');
    poly(ctx,[[-3,-27],[-1,-25],[3.4,-25],[2,-21],[-1,-20],[-3.5,-23]],'#eee6da');
  }else if(avatar.style==='ranger'){
    poly(ctx,[[-4,-25],[-4,-30],[0,-32],[4,-28],[-1,-28]],avatar.coat);
    poly(ctx,[[-2,-23],[-10,-25],[-12,-22],[-7,-23]],accent);
  }else{
    oval(-1,-29,3.5,2.3,ink);oval(-4,-29,2.3,2.6,ink);
    stroke([[-3,-28],[2,-29]],accent,1);
  }
  if(health[p]<=0)oval(1.5,-27.5,.7,.7,ink); // dazed eye
  const angle=aim[p].angle*Math.PI/180;
  const pull=1-drawAmt[p]*(2+aim[p].power*.07);
  const nocked=turn===p&&(phase==='ready'||phase==='cpu')&&health[p]>0;
  ctx.save();ctx.translate(9,-21);ctx.rotate(-angle);
  const flex=drawAmt[p]*1.2;
  stroke([[5-flex,-9],[8,-6],[10,-2],[10,2],[8,7],[5-flex,10]],'#915b35',1.4);
  stroke([[5-flex,-9],[pull,0],[5-flex,10]],'#f9ddba',.65);
  if(nocked)arrowShape(ctx,pull+13,0,0,13,mode==='practice'?'normal':arrowSel[p],isNight()?1:0);
  ctx.restore();
  stroke([[0,-22],[4,-19],[9+10*Math.cos(angle),-21-10*Math.sin(angle)]],avatar.coat,2.3);
  stroke([[-2,-22],[-5,-19],[9+pull*Math.cos(angle),-21-pull*Math.sin(angle)]],avatar.skin,1.7);
  for(const s of stuck[p])arrowShape(ctx,s.x+Math.cos(s.ang)*2.5,s.y+Math.sin(s.ang)*2.5,s.ang,11,s.type,burnLeft(s.burn));
  ctx.restore();
  if(pinned[p]){
    // rope from the waist to a stake behind the archer
    const d=dirOf(p);
    stroke([[x,y-14],[x-6*d,y-6],[x-11*d,y]],'#d9b36c',1);
    rect(ctx,x-12*d-1,y-4,2,5,'#6b4a3c');
  }
}
function drawTarget(){
  const ty=targetY();
  rect(ctx,targetX-2,ty+2,4,surfaceY(targetX)-ty-1,'#594152');
  for(const [r,color] of [[11,'#463543'],[9,'#f2d1a0'],[6,'#b96259'],[3,'#f3cf97']]){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(targetX,ty,r,0,Math.PI*2);ctx.fill();
  }
}
function drawWindStreaks(){
  // drifting streaks in the sky
  ctx.save();
  const strength=Math.abs(wind)/MAX_WIND;
  ctx.globalAlpha=.12+strength*.35;ctx.fillStyle='#fff4e6';
  for(const w of windParticles){
    const len=2+w.len*(4+strength*22);
    ctx.fillRect(Math.round(wind<0?w.x:w.x-len),Math.round(w.y),Math.max(1,len),1);
  }
  ctx.restore();
}
function drawWindGauge(){
  const strength=Math.abs(wind)/MAX_WIND;
  const cx=W/2,y=8;
  ctx.save();
  ctx.fillStyle='rgba(32,28,44,.82)';ctx.fillRect(cx-42,y,84,18);
  ctx.font='bold 7px monospace';ctx.textAlign='center';ctx.fillStyle='#c9bccf';
  ctx.fillText('WIND',cx,y+7);
  const len=Math.round(4+30*strength),sign=Math.sign(wind)||0;
  ctx.fillStyle=strength>.66?'#ff9a7a':strength>.3?'#ffd28f':'#e9f1d9';
  if(sign){
    ctx.fillRect(cx-len/2,y+11,len,2);
    const tip=cx+sign*len/2;
    poly(ctx,[[tip+sign*4,y+12],[tip,y+9],[tip,y+15]],ctx.fillStyle);
  }else{ctx.fillText('CALM',cx,y+15);}
  ctx.textAlign='left';ctx.fillStyle='#c9bccf';
  if(sign)ctx.fillText(String(Math.abs(wind)),cx+(sign>0?-40:28),y+15);
  // Two players: show the wind the other player will get.
  if(mode==='local'&&nextWind!==null&&phase!=='over'){
    const nx=cx+46,ns=Math.abs(nextWind)/MAX_WIND,nsign=Math.sign(nextWind);
    ctx.fillStyle='rgba(32,28,44,.82)';ctx.fillRect(nx,y,40,18);
    ctx.textAlign='center';ctx.fillStyle='#9d91a5';ctx.fillText('NEXT',nx+20,y+7);
    ctx.fillStyle=ns>.66?'#ff9a7a':ns>.3?'#ffd28f':'#e9f1d9';
    if(nsign){
      const nl=Math.round(3+14*ns),c=nx+13;
      ctx.fillRect(c-nl/2,y+11,nl,2);
      const tip=c+nsign*nl/2;
      poly(ctx,[[tip+nsign*3,y+12],[tip,y+10],[tip,y+14]],ctx.fillStyle);
      ctx.fillStyle='#c9bccf';ctx.fillText(String(Math.abs(nextWind)),nx+31,y+15);
    }else ctx.fillText('CALM',nx+20,y+15);
  }
  ctx.restore();
}
function drawAimAids(){
  const p=turn,a=aim[p],o=origin(p);
  // ghost of your previous arrow
  const g=ghost[p];
  if(g){
    ctx.fillStyle='rgba(255,240,220,.28)';
    for(let i=0;i<g.length;i+=2)ctx.fillRect(Math.round(g[i][0]),Math.round(g[i][1]),1,1);
  }
  // short launch preview (no wind: reading the wind is your job)
  const s=launch(p,a.angle,a.power,mode==='practice'?'normal':arrowSel[p]);
  for(let i=1;i<=12;i++){
    const t=i*.035;
    ctx.globalAlpha=1-i/13;
    rect(ctx,s.x+s.vx*t-1,s.y+s.vy*t+.5*s.g*t*t-1,2,2,'#ffe2ab');
  }
  ctx.globalAlpha=1;
  // Eagle Eye: the whole flight, wind included, up to whatever it would hit first.
  if(eagle[p]&&mode!=='practice'){
    const e=launch(p,a.angle,a.power,arrowSel[p]);
    ctx.fillStyle='rgba(255,224,122,.75)';
    for(let i=0;i<240*7;i++){
      step(e,SUB*2,wind);
      if(e.x<-10||e.x>W+10||e.y>H+10)break;
      if(e.t>.35&&hitZone(e,1-p))break;
      if(barrierAt(e.x,e.y,p)>=0||solidAt(e.x,e.y,worldT+e.t))break;
      if(i%6===0&&e.y>0)ctx.fillRect(Math.round(e.x),Math.round(e.y),2,1);
    }
    oval(e.x,e.y,2.5,2.5,'rgba(255,224,122,.9)');
  }
  // angle tag
  const lx=archers[p].x,ly=archers[p].y-46;
  ctx.font='bold 8px monospace';ctx.textAlign='center';
  ctx.fillStyle='rgba(48,43,59,.9)';ctx.fillRect(lx-13,ly-8,26,12);
  ctx.fillStyle='#ffe2ab';ctx.fillText(Math.round(a.angle)+'°',lx,ly+1);
  // power meter beside the archer
  const bx=archers[p].x-dirOf(p)*13-2,by=archers[p].y-34,h=28;
  rect(ctx,bx-1,by-1,5,h+2,'rgba(30,26,40,.85)');
  const f=Math.round(h*a.power/100);
  const col=a.power>85?'#ff8a6a':a.power>55?'#ffc07a':'#f6e2a8';
  rect(ctx,bx,by+h-f,3,f,col);
  // drag pull line
  if(drag&&drag.moved){
    ctx.save();ctx.setLineDash([3,3]);ctx.lineWidth=1;ctx.strokeStyle='rgba(255,226,171,.55)';
    ctx.beginPath();ctx.moveTo(drag.cx,drag.cy);ctx.lineTo(drag.px,drag.py);ctx.stroke();
    ctx.setLineDash([]);oval(drag.cx,drag.cy,2,2,'rgba(255,226,171,.7)');ctx.restore();
  }
}
function drawBarrier(p){
  const b=barrier[p],bx=barrierBox(p),h=(bx.y1-bx.y0)*easeOut(Math.min(1,b.rise));
  const top=bx.y1-h,w=bx.x1-bx.x0;
  ctx.save();
  ctx.globalAlpha=.32+.4*b.flash+.06*Math.sin(worldT*5);
  ctx.fillStyle='#8fcbff';ctx.fillRect(bx.x0,top,w,h);
  ctx.globalAlpha=.75+.25*b.flash;
  ctx.fillStyle='#dff2ff';ctx.fillRect(p?bx.x0:bx.x1-1,top,1,h); // bright face toward the opponent
  // shimmer lines drifting up
  ctx.fillStyle='rgba(230,246,255,.55)';
  for(let i=0;i<3;i++){const yy=bx.y1-((worldT*18+i*15)%Math.max(1,h));ctx.fillRect(bx.x0,yy,w,1);}
  // one pip per hit it can still take
  for(let i=0;i<b.hits;i++)rect(ctx,bx.x0+w/2-1,top-5-i*4,2,2,'#bfe6ff');
  ctx.restore();
}
function drawFlight(a){
  // a rope arrow pays out its rope behind it
  if(a.type==='rope'&&a.path.length>1){
    ctx.globalAlpha=.7;stroke([...a.path,[a.x,a.y]],'#d9b36c',.8);ctx.globalAlpha=1;
  }
  // fading trail
  for(let i=1;i<a.trail.length;i++){
    ctx.globalAlpha=i/a.trail.length*.5;
    const [x0,y0]=a.trail[i-1],[x1,y1]=a.trail[i];
    ctx.strokeStyle='#fff1dc';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
  }
  ctx.globalAlpha=1;
  if(a.y<-2){
    // off the top: show a marker with height
    const x=clamp(a.x,6,W-6);
    poly(ctx,[[x,3],[x-4,9],[x+4,9]],'#ffe2ab');
    ctx.font='bold 7px monospace';ctx.textAlign='center';ctx.fillStyle='#ffe2ab';
    ctx.fillText(Math.round(-a.y/4)+'m',x,18);
  }else arrowShape(ctx,a.x,a.y,Math.atan2(a.vy,a.vx),12,a.type,isNight()?1:0);
}
function textOutlined(text,x,y,color,size){
  ctx.font='bold '+size+'px monospace';ctx.textAlign='center';
  ctx.lineWidth=3;ctx.lineJoin='round';ctx.strokeStyle='rgba(30,24,38,.9)';ctx.strokeText(text,x,y);
  ctx.fillStyle=color;ctx.fillText(text,x,y);
}
const impactY=i=>i.y+(i.mover?moverOffset(i.mover):0);
// Everything that gives off light at night: {x,y,r,a (how much darkness it clears), warm (fire glow)}.
function nightLights(){
  const L=[],flick=()=>.9+Math.random()*.2;
  const S=SCENES[scene];
  if(S.moon)L.push({x:S.moon[0],y:S.moon[1],r:60,a:.55});
  for(const p of [0,1]){
    if(mode==='practice'&&p===1)continue;
    const o=origin(p);
    L.push({x:archers[p].x,y:archers[p].y-16,r:30,a:.35}); // faint ambient so both archers stay visible
    const nocked=turn===p&&(phase==='ready'||phase==='cpu')&&health[p]>0;
    if(nocked)L.push({x:o.x+dirOf(p)*8,y:o.y-4,r:42*flick(),a:.95,warm:.8});
    for(const s of stuck[p])if(s.burn>0){
      const b=burnLeft(s.burn);
      L.push({x:archers[p].x+s.x*dirOf(p),y:archers[p].y+s.y,r:28*b*flick(),a:.85*b,warm:.7*b});
    }
    if(barrier[p]){const bx=barrierBox(p);L.push({x:(bx.x0+bx.x1)/2,y:bx.y0+24,r:34,a:.55});}
  }
  if(mode==='practice')L.push({x:targetX,y:targetY(),r:26,a:.4});
  for(const a of projectiles)L.push({x:a.x,y:a.y,r:48*flick(),a:1,warm:1});
  for(const i of impacts)if(i.burn>0){
    const b=burnLeft(i.burn);
    L.push({x:i.x,y:impactY(i),r:32*b*flick(),a:.9*b,warm:.8*b});
  }
  return L;
}
function drawNight(){
  const lights=nightLights();
  sh.globalCompositeOperation='source-over';
  sh.clearRect(0,0,W,H);
  sh.fillStyle='rgba(4,6,20,.58)';sh.fillRect(0,0,W,H);
  sh.globalCompositeOperation='destination-out';
  for(const l of lights){
    if(l.r<=1)continue;
    const g=sh.createRadialGradient(l.x,l.y,0,l.x,l.y,l.r);
    g.addColorStop(0,'rgba(0,0,0,'+l.a+')');g.addColorStop(.5,'rgba(0,0,0,'+l.a*.6+')');g.addColorStop(1,'rgba(0,0,0,0)');
    sh.fillStyle=g;sh.fillRect(l.x-l.r,l.y-l.r,l.r*2,l.r*2);
  }
  ctx.save();
  ctx.imageSmoothingEnabled=true;ctx.drawImage(shade,0,0);
  // warm firelight on top
  ctx.globalCompositeOperation='lighter';
  for(const l of lights){
    if(!l.warm||l.r<=1)continue;
    const r=l.r*.7,g=ctx.createRadialGradient(l.x,l.y,0,l.x,l.y,r);
    g.addColorStop(0,'rgba(255,150,60,'+(.32*l.warm)+')');g.addColorStop(1,'rgba(255,120,40,0)');
    ctx.fillStyle=g;ctx.fillRect(l.x-r,l.y-r,r*2,r*2);
  }
  for(const e of embers){
    const k=clamp(e.life/e.max,0,1);
    ctx.fillStyle=k>.6?'#ffe08a':k>.3?'#ff9a3c':'#c8452a';
    ctx.globalAlpha=Math.min(1,k*1.6);
    ctx.fillRect(Math.round(e.x),Math.round(e.y),1,1);
  }
  ctx.restore();
}
function spawnEmber(x,y,spread=1){
  embers.push({x:x+(Math.random()-.5)*2*spread,y,vx:(Math.random()-.5)*12,vy:-8-Math.random()*18,life:.5+Math.random()*.5,max:1});
  if(embers.length>220)embers.shift();
}
// Burn timers and embers; only run at night.
function updateFire(dt){
  for(const i of impacts)if(i.burn>0){i.burn-=dt;if(Math.random()<dt*14*burnLeft(i.burn))spawnEmber(i.x,impactY(i)-2);}
  for(const p of [0,1])for(const s of stuck[p])if(s.burn>0){
    s.burn-=dt;if(Math.random()<dt*10*burnLeft(s.burn))spawnEmber(archers[p].x+s.x*dirOf(p),archers[p].y+s.y-2);
  }
  for(const a of projectiles)if(Math.random()<dt*45)spawnEmber(a.x,a.y);
  if(canAim()||phase==='cpu'){const o=origin(turn);if(Math.random()<dt*8)spawnEmber(o.x+dirOf(turn)*10,o.y-2);}
  for(const e of embers){e.vx+=wind*.6*dt;e.vy+=6*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.life-=dt;}
  embers=embers.filter(e=>e.life>0);
}
function draw(){
  ctx.save();
  ctx.fillStyle='#20202d';ctx.fillRect(0,0,W,H);
  if(shake>0)ctx.translate((Math.random()-.5)*shake*2,(Math.random()-.5)*shake*2);
  ctx.imageSmoothingEnabled=false;ctx.drawImage(landscape,0,0);
  drawWindStreaks();
  for(const m of movers)ctx.drawImage(m.sprite,Math.round(m.x-m.w/2-6),Math.round(m.y-6+moverOffset(m)));
  for(const i of impacts)if(!i.onTarget)arrowShape(ctx,i.x,impactY(i),Math.atan2(i.vy,i.vx),12,i.type,burnLeft(i.burn));
  archer(0);
  if(mode==='practice'){drawTarget();for(const i of impacts)if(i.onTarget)arrowShape(ctx,i.x,i.y,Math.atan2(i.vy,i.vx),12,'normal',burnLeft(i.burn));}
  else archer(1);
  if(mode!=='practice')for(const p of [0,1])if(barrier[p])drawBarrier(p);
  for(const a of projectiles)drawFlight(a);
  ctx.save();
  for(const d of droplets){ctx.globalAlpha=clamp(d.life*4,0,1);oval(d.x,d.y,d.radius,d.radius*.8,d.color);}
  ctx.restore();
  if(isNight())drawNight();
  drawWindGauge();
  if(canAim())drawAimAids();
  for(const f of floaters){
    ctx.globalAlpha=clamp(f.life*2,0,1);
    const pop=f.big?1+Math.max(0,f.life-1.05)*3:1;
    textOutlined(f.text,f.x,f.y,f.color,Math.round((f.big?11:9)*pop));
  }
  ctx.globalAlpha=1;
  if(banner&&banner.t<1.4){
    const t=banner.t,alpha=t<.2?t/.2:t>1?1-(t-1)/.4:1;
    ctx.globalAlpha=alpha;
    textOutlined(banner.text,W/2,62-(1-Math.min(1,t/.2))*6,'#fff2dc',16);
    if(banner.sub)textOutlined(banner.sub,W/2,76,'#e6a77f',8);
    ctx.globalAlpha=1;
  }
  ctx.restore();
  if(phase==='over'&&overT>1.3){
    const k=Math.min(1,(overT-1.3)/.4);
    ctx.fillStyle='rgba(21,21,34,'+(.55*k)+')';ctx.fillRect(0,0,W,H);
    ctx.globalAlpha=k;
    const youLost=mode==='cpu'&&winner===1;
    textOutlined(youLost?'DEFEATED':heading(winner).toUpperCase()+' WINS',W/2,104,youLost?'#c0b1e8':'#ffd28f',22);
    textOutlined(wins[0]+'  –  '+wins[1],W/2,128,'#fff2dc',12);
    if(record)textOutlined(record,W/2,142,'#ffe07a',8);
    if(Math.floor(overT*2)%2===0||k<1)textOutlined('Click or press Space for the next level',W/2,record?158:152,'#e6dce6',8);
    ctx.globalAlpha=1;
  }
}
function resizeField(){
  const scale=window.devicePixelRatio||1;
  field.width=Math.max(1,Math.round(field.clientWidth*scale));
  field.height=Math.round(field.width*H/W);
  ctx.setTransform(field.width/W,0,0,field.height/H,0,0);draw();
}

// ---------------------------------------------------------------------------
// Main loop
// ---------------------------------------------------------------------------
let last=performance.now();
function frame(now){
  // Clamped at 0: the first animation frame's timestamp can be earlier than the start time.
  let rdt=clamp((now-last)/1000,0,.05);last=now;
  shake=Math.max(0,shake-rdt*14);
  if(banner)banner.t+=rdt;
  if(phase==='over')overT+=rdt;
  for(const w of windParticles){
    w.x+=(wind*3.2*w.speed+(wind?0:4))*rdt;
    if(w.x>W+30)w.x=-30;else if(w.x<-30)w.x=W+30;
  }
  let dt=rdt;
  if(freeze>0){freeze-=rdt;dt=0;}
  if(slow>0){slow-=rdt;dt*=.3;}
  worldT+=dt;
  for(const p of [0,1]){
    const b=barrier[p];if(b){b.rise+=rdt*3;b.flash=Math.max(0,b.flash-rdt*3);}
    flinch[p]=Math.max(0,flinch[p]-dt*4);
    if(health[p]<=0)fall[p]=Math.min(1,fall[p]+dt*1.8);
  }
  if(phase==='cpu'&&cpuAnim){
    const c=cpuAnim;c.t+=rdt;const k=easeOut(Math.min(1,c.t/c.dur));
    aim[1]={angle:lerp(c.from.angle,c.to.angle,k),power:lerp(c.from.power,c.to.power,k)};
    drawAmt[1]=k;
    if(c.t>c.dur+.3){aim[1]={...c.to};cpuAnim=null;fire();}
  }
  if(projectiles.length&&dt>0){
    // Split children added this frame start moving next frame, from the same point.
    for(const a of projectiles.slice()){
      let left=dt,done=false;
      while(left>1e-6){
        const h=Math.min(SUB,left);left-=h;
        const rising=a.vy<0;step(a,h,wind);
        if(a.type==='split'&&!a.split&&rising&&a.vy>=0)splitArrow(a);
        if(a.path.length===0||a.t-a.lastPath>=.02){a.path.push([a.x,a.y]);a.lastPath=a.t;}
        const r=check(a);if(r){resolve(a,r);done=true;break;}
      }
      if(!done){a.trail.push([a.x,a.y]);if(a.trail.length>14)a.trail.shift();}
    }
  }
  if(!projectiles.length&&phase==='flight'){phase='pause';updateHud();timer=setTimeout(nextTurn,1000);}
  if(droplets.length){
    for(const d of droplets){
      d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=(d.dust?90:135)*dt;d.life-=dt;
      if((d.vx||d.vy)&&solidAt(d.x,d.y)){d.vx=d.vy=0;}
    }
    droplets=droplets.filter(d=>d.life>0);
  }
  if(isNight())updateFire(dt);else if(embers.length)embers=[];
  for(const f of floaters){f.y-=14*rdt;f.life-=rdt;}
  floaters=floaters.filter(f=>f.life>0);
  draw();
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------
function toCanvas(e){
  const r=field.getBoundingClientRect();
  return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};
}
function changeAim(e){
  if(!drag||e.pointerId!==drag.id)return;
  const pt=toCanvas(e);drag.px=pt.x;drag.py=pt.y;
  // Measured in screen pixels so the pull feels the same on a phone and a monitor.
  const dx=(drag.sx-e.clientX)*dirOf(turn),dy=e.clientY-drag.sy;
  if(!drag.moved&&Math.hypot(dx,dy)<5)return;
  drag.moved=true;
  aim[turn]={angle:clamp(Math.atan2(dy,Math.max(1,dx))*180/Math.PI,2,88),power:clamp(Math.hypot(dx,dy)*.7,1,100)};
  drawAmt[turn]=aim[turn].power/100;
  sfx.draw(aim[turn].power);
  updateHud();setStatus(aim[turn].power<8?'Pull farther back, or let go to cancel':'Release to fire');
}
function rematchIfOver(){
  if(phase==='over'&&overT>1.3){levelNo++;newMatch();return true;}
  return false;
}
field.onpointerdown=e=>{
  sfx.ensure();
  if(e.button!==0)return;
  if(rematchIfOver())return;
  if(!canAim()||drag)return;
  field.focus({preventScroll:true,focusVisible:false});field.setPointerCapture(e.pointerId);
  const pt=toCanvas(e);
  drag={cx:pt.x,cy:pt.y,px:pt.x,py:pt.y,sx:e.clientX,sy:e.clientY,id:e.pointerId,moved:false};
};
field.onpointermove=changeAim;
field.onpointerup=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  changeAim(e);
  const shoot=drag.moved&&aim[turn].power>=8;
  drag=null;drawAmt[turn]=0;
  if(shoot)fire();else setStatus(heading()+'’s turn');
};
field.onpointercancel=()=>{drag=null;drawAmt[turn]=0;setStatus(heading()+'’s turn');};
document.addEventListener('keydown',e=>{
  if(e.target.closest('button, select'))return;
  if(e.key===' '&&phase==='over'){e.preventDefault();sfx.ensure();rematchIfOver();return;}
  if(e.key==='Escape'&&drag){drag=null;drawAmt[turn]=0;setStatus('Shot cancelled');return;}
  if(!canAim()||drag)return;
  const pick=Object.keys(ARROWS).find(t=>ARROWS[t].key===e.key);
  if(pick){e.preventDefault();selectArrow(pick);return;}
  const sk=!e.ctrlKey&&!e.metaKey&&!e.altKey&&Object.keys(SKILLS).find(t=>SKILLS[t].key===e.key.toLowerCase());
  if(sk){e.preventDefault();useSkill(sk);return;}
  const a=aim[turn],stepSize=e.shiftKey?5:1;
  switch(e.key){
    case 'ArrowUp':a.angle=clamp(a.angle+stepSize,2,88);break;
    case 'ArrowDown':a.angle=clamp(a.angle-stepSize,2,88);break;
    case 'ArrowRight':a.power=clamp(a.power+stepSize,1,100);break;
    case 'ArrowLeft':a.power=clamp(a.power-stepSize,1,100);break;
    case ' ':e.preventDefault();sfx.ensure();if(!e.repeat)fire();return;
    default:return;
  }
  e.preventDefault();sfx.draw(a.power);updateHud();
});
function syncButtons(){
  document.querySelectorAll('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.mode===mode));
  document.querySelectorAll('[data-level]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.level===skill));
  byId('levelBox').hidden=mode!=='cpu';
  byId('opponentPicker').hidden=mode==='practice';
  byId('opponentLabel').textContent=mode==='cpu'?'Computer':'Player 2';
}
document.querySelectorAll('[data-mode]').forEach(button=>button.onclick=()=>{
  mode=button.dataset.mode;syncButtons();resetAll();field.focus({preventScroll:true,focusVisible:false});
});
document.querySelectorAll('[data-level]').forEach(button=>button.onclick=()=>{
  skill=button.dataset.level;localStorage.setItem('ridge.level',skill);syncButtons();resetAll();field.focus({preventScroll:true,focusVisible:false});
});
byId('restart').onclick=()=>{newMatch();field.focus({preventScroll:true,focusVisible:false});};
function syncSound(){
  byId('sound').textContent='♫   Sound '+(sfx.on?'on':'off');
  byId('sound').setAttribute('aria-label',sfx.on?'Mute sound':'Enable sound');
}
byId('sound').onclick=()=>{
  sfx.on=!sfx.on;localStorage.setItem('ridge.sound',sfx.on?'on':'off');
  if(sfx.on)sfx.tone(420,.1);
  syncSound();
};
selected.forEach((choice,p)=>{
  const picker=byId('picker'+p);
  roster.forEach((avatar,i)=>picker.add(new Option(avatar.name,i)));
  picker.value=choice;
  picker.onchange=()=>{selected[p]=Number(picker.value);field.focus({preventScroll:true,focusVisible:false});};
});
document.querySelectorAll('[data-arrow]').forEach(button=>button.onclick=()=>{
  selectArrow(button.dataset.arrow);field.focus({preventScroll:true,focusVisible:false});
});
document.querySelectorAll('[data-skill]').forEach(button=>button.onclick=()=>{
  useSkill(button.dataset.skill);field.focus({preventScroll:true,focusVisible:false});
});
const scenePick=byId('scenePick');
for(const [k,v] of Object.entries(SCENES))scenePick.add(new Option(v.name,k));
scenePick.value=scene;
function applyScene(){
  drawSky();
  if(level)buildLevel(levelNo); // repaint the cliffs over the new sky; same shapes, so the match carries on
  field.setAttribute('aria-label',SCENES[scene].name+' mountain arena. Drag backward to draw and release to shoot. Arrow keys adjust aim and power, Space fires.');
  draw();
}
scenePick.onchange=()=>{
  scene=scenePick.value;store.set('scene',scene);applyScene();
  for(const i of impacts)i.burn=0;for(const p of [0,1])for(const s of stuck[p])s.burn=0;
  field.focus({preventScroll:true,focusVisible:false});
};
fillLevelPick();
levelPick.onchange=()=>{levelNo=Number(levelPick.value);wins=[0,0];newMatch();field.focus({preventScroll:true,focusVisible:false});};
syncButtons();syncSound();resetAll();applyScene();resizeField();
window.addEventListener('resize',resizeField);requestAnimationFrame(frame);
