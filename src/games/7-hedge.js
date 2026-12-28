/* Porch Light Panic: raccoons raid a hedge garden for berries while garden gnomes chase them. The rules of the garden are
   in src/hedge-world.js; this file is the rounds, the drawing and the phones. */
const HSPARE={r:'#b7bcc9',g:'#d8d2c4'}; // computer fill-ins, who have no player color
game('hedge',{name:'Porch Light Panic',tag:'Raccoons raid the garden. Gnomes give chase.',box:'#2f7d5b',min:1,live:true,
  how:'A chase through a hedge maze. Raccoons grab berries, gnomes grab raccoons, and the porch light turns every gnome to stone for a moment. Clear a garden and the next one is harder. The run lasts until the raccoons are out of lives, then new raccoons take over. Steer by swiping on your phone.',
  art:'<svg viewBox="0 0 80 60"><path d="M6 56V34a8 8 0 0 1 16 0v22zM58 56V34a8 8 0 0 1 16 0v22z" fill="#174a35"/><path d="M40 6 26 34h28z" fill="#e0523c"/><circle cx="40" cy="36" r="9" fill="#f3c9a0"/><path d="M29 38c0 24 22 24 22 0-4 5-18 5-22 0z" fill="#fff"/><circle cx="37" cy="35" r="1.6" fill="#2a1730"/><circle cx="43" cy="35" r="1.6" fill="#2a1730"/><circle cx="40" cy="38" r="2.4" fill="#e59a76"/></svg>',
  opts:[{id:'lives',l:'Raccoon lives',v:[[1,'1'],[3,'3'],[5,'5']],d:3},{id:'laps',l:'Turns as a raccoon',v:[[1,'1 each'],[2,'2 each']],d:1},...(SOLO?[{id:'side',l:'You play as',v:[['r','A raccoon'],['g','A gnome']],d:'r'}]:[])],
  /* people take turns. Computer players only fill in, so someone playing alone is always the raccoon (or the side they picked) */
  start(o){const me=P().filter(p=>!p.bot),alone=me.length===1&&SOLO;
    G.s={turns:alone&&o.side==='g'?Array(o.laps).fill([]):HEDGE.plan(shuffle(me.map(p=>p.id)),o.laps),i:-1,lives:o.lives,alone:me.length===1?me[0].id:null,best:0};this.next()},
  next(){const s=G.s;s.i++;
    if(s.i>=s.turns.length){const p=by(s.alone);return p?over(`${p.name} scored ${p.score}`,`Reached garden ${s.best}`,[p]):over('',`The best run reached garden ${s.best}`)}
    const run=s.turns[s.i].filter(id=>by(id)&&!by(id).gone),who=P().filter(p=>!p.gone).map(p=>({id:p.id,role:run.includes(p.id)?'r':'g',lives:s.lives}));
    if(!run.length){const b=who.find(x=>by(x.id).bot);b?b.role='r':who.push({id:'cpu-r',role:'r',lives:s.lives})}
    for(let i=1;who.filter(x=>x.role==='g').length<(s.alone?3:2);i++)who.push({id:'cpu-g'+i,role:'g'});
    this.garden(who,1);s.ph='intro';s.q={};bump();if(!SOLO)wait(s.i?7000:9000,'go',true);sfx('show')},
  /* on one phone the garden is as tall as the screen allows, less a strip for a thumb */
  garden(who,level){const s=G.s,tall=innerWidth<innerHeight*(SOLO?1:.9),big=who.length>5,
      rows=Math.max(6,Math.min(11,Math.floor((innerHeight*.86-62)/(innerWidth/7.7)))),[n,m]=tall?(SOLO?[7,rows]:big?[9,8]:[7,6]):big?[13,7]:[11,6];
    s.w=HEDGE.make(n,m,who,level);s.best=Math.max(s.best,level)},
  go(){G.s.ph='play';G.s.hold=2;bump();sfx('go')},
  /* a cleared garden leads straight into the next, with the same phones in hand */
  deeper(){const s=G.s;this.garden(s.w.who,s.w.level+1);s.hold=2.5;s.up=true;sfx('go');draws()},
  done(){const s=G.s;s.ph='res';s.w.who.forEach(e=>{const p=by(e.id);if(p)p.score+=e.pts});
    if(s.alone&&s.i===s.turns.length-1)this.next();else{bump();sfx('win');if(!SOLO)wait(9000,'next',true)}draws()},
  action:()=>G.s.ph==='play'&&!G.s.paused, // when the maze, not the buttons, should fill a lone phone
  act(p,m){const s=G.s;
    if(SOLO&&s.ph==='play'&&(m.a==='pause'||m.a==='resume')){s.paused=m.a==='pause';if(!s.paused)s.hold=Math.max(s.hold||0,1.2);return bump()}
    if(s.ph!=='play'&&m.a==='next'&&p.id===G.host)s.ph==='intro'?this.go():this.next()},
  steer(p,m){const s=G.s;if(s.ph!=='play'||!Number.isFinite(m.q)||m.q<=(s.q[p.id]||0))return;s.q[p.id]=m.q;
    HEDGE.steer(s.w,s.w.who.find(e=>e.id===p.id),m.v,!!net?.linked&&!net.linked(p.id))},
  tv(){const s=G.s;if(s.ph==='play'){if(!s.paused)hedgeRun();return `<div class="mz"><canvas id="mz"></canvas>${SOLO?'<button data-a="pause" aria-label="Pause"></button>':''}</div>`}
    const w=s.w,side=r=>w.who.filter(e=>e.role===r),head=`Round ${s.i+1} of ${s.turns.length}`,cpu=e=>by(e.id)?'':' (computer)';
    const names=(r,pts)=>`<div class="who">${side(r).slice().sort((a,b)=>pts?b.pts-a.pts:0).map(e=>`<span style="--c:${hedgeColor(e)}">${esc(hedgeName(e))}${cpu(e)}${pts?` +${e.pts}`:''}</span>`).join('')}</div>`;
    if(s.ph==='intro')requestAnimationFrame(hedgePortraits);
    const S=HEDGE.PTS;
    if(s.ph==='intro')return T.scores()+T.head(head,'Get your thumb ready')+`<div class="sides"><section><canvas data-hedge="r"></canvas><h1>Raccoons</h1><p>Berries are ${S.BERRY}, the golden pear is ${S.PEAR}. Touch a porch light, then knock over stone gnomes for ${S.TOPPLE}. Clear the garden for ${S.CLEAR} and a harder one.</p>${names('r')}</section><section><canvas data-hedge="g"></canvas><h1>Gnomes</h1><p>Catch a raccoon for ${S.CATCH}. Gnomes close by get ${S.ASSIST} for helping. Stay clear when the light is on!</p>${names('g')}</section></div>`+T.bar();
    return T.scores()+T.head(head+' is over',`Reached garden ${w.level}`)+`<div class="sides"><section><h1>Raccoons</h1>${names('r',1)}</section><section><h1>Gnomes</h1>${names('g',1)}</section></div>`+T.bar()},
  pad(p){const s=G.s,e=s.w.who.find(x=>x.id===p.id),r=e?.role==='r',next=l=>p.id===G.host?[btns([B('next',l,SOLO?'good':'ghost')],'col')]:[];
    if(!e)return[txt("You're in from the next round",'big')];
    if(s.ph==='play'&&s.paused)return[txt('Paused','big'),txt(`Garden ${s.w.level}, ${e.pts} points`,'mut'),btns([B('resume','Keep playing','good')],'col')];
    if(s.ph==='play')return[txt(r?'You are a raccoon. Run!':'You are a gnome. Get them!','big'),{steer:1}];
    if(s.ph==='intro')return[txt(r?"You're a raccoon":"You're a gnome",'big'),txt(r?'Grab every berry and dodge the gnomes. A porch light turns them to stone, so you can knock them over.':'Catch the raccoons. When the porch light comes on you turn to stone, so keep your distance. While you flicker you can\'t catch anyone yet.','q'),txt('Swipe the way you want to go, a little before each turn. The openings on the sides lead to the other side.','mut'),...next(SOLO?'Start':'Start now')];
    return[txt(`+${e.pts}`,'big'),txt(r?`You reached garden ${s.w.level}`:`${e.n} catch${e.n===1?'':'es'}`,'ans'),...next('Next')]}
});
const hedgeName=e=>by(e.id)?.name||(e.role==='r'?'Rascal':'Garden gnome'),hedgeColor=e=>by(e.id)?.color||HSPARE[e.role];

/* ---- the clock: runs only while a round is on ---- */
let hedgeOn=false,hedgeFx=[];
function hedgeRun(){
  if(hedgeOn)return;hedgeOn=true;hedgeFx=[];let last=performance.now(),owed=0;
  const frame=t=>{
    const s=G.game==='hedge'&&G.screen==='game'?G.s:null;if(!s||s.ph!=='play'||s.paused){hedgeOn=false;return}
    const w=s.w;owed=Math.min(.25,owed+Math.max(0,t-last)/1000);last=t;
    // a phone that left is played by the computer
    w.who.forEach(e=>{const p=by(e.id);e.ai=!p||!!p.bot||!!p.gone});
    if(s.hold>0){s.hold-=owed;owed=0;if(s.hold<=0&&w.won)GAMES.hedge.deeper()}
    let end=false;
    while(owed>=1/60&&!end&&!w.won){owed-=1/60;for(const v of HEDGE.step(w,1/60)){
      if(v.e==='end'){end=true;continue}
      if(v.e==='clear'){s.hold=1.6;play('win');continue}
      play(v.e);hedgeFx.push({...v,t:w.t});
      if(v.e==='caught'){net?.buzz?.(v.id,[80,40,160]);net?.buzz?.(v.by,60)}else if(v.e==='topple'){net?.buzz?.(v.by,[80,40,80])}else if(v.e==='light')w.who.forEach(e=>e.role==='g'&&net?.buzz?.(e.id,40))}}
    if(end){hedgeOn=false;return GAMES.hedge.done()}
    const c=$('#mz');if(c)hedgeDraw(c,w,s);
    requestAnimationFrame(frame)};
  requestAnimationFrame(frame);
}

/* ---- drawing ---- */
const TAU=Math.PI*2,hdot=(c,x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
let hedgeBack={};
/* the garden doesn't change during a round, so it's painted once: gravel paths, clipped hedges, the shed's doormat */
function hedgeGarden(w,W,H,S,ox,oy,key){
  if(hedgeBack.key===key)return hedgeBack.c;
  const cv=document.createElement('canvas'),c=cv.getContext('2d');cv.width=W;cv.height=H;
  let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  c.fillStyle='#16261f';c.fillRect(0,0,W,H);
  const gw=w.n*S,gh=w.m*S;c.fillStyle='#8d8a78';c.beginPath();c.roundRect(ox,oy,gw,gh,S*.2);c.fill();
  for(let i=0;i<w.n*w.m*26;i++)hdot(c,ox+rnd()*gw,oy+rnd()*gh,S*(.01+rnd()*.018),rnd()<.5?'#a5a28e':'#757362');
  // side openings: a path out of one side and back in at the other, marked with matching arrows
  (w.sides||[]).forEach((y,k)=>[0,1].forEach(q=>{const Y=oy+(y+.5)*S,X=q?ox+gw:ox,o=q?1:-1;c.fillStyle='#8d8a78';c.fillRect(q?X-S*.05:X-S*.3,Y-S*.5,S*.35,S);
    c.fillStyle=k?'#5ec8f2':'#e59bff';c.beginPath();c.moveTo(X+o*S*.22,Y);c.lineTo(X-o*S*.02,Y-S*.17);c.lineTo(X-o*S*.02,Y+S*.17);c.fill()}));
  // doormat at the shed, where gnomes start and come back
  const hx=ox+(w.home%w.n+.5)*S,hy=oy+(Math.floor(w.home/w.n)+.5)*S;c.fillStyle='#7a4a2c';c.beginPath();c.roundRect(hx-S*.3,hy-S*.2,S*.6,S*.4,S*.05);c.fill();c.strokeStyle='#c98f5a';c.lineWidth=S*.03;c.strokeRect(hx-S*.24,hy-S*.14,S*.48,S*.28);
  const segs=[];
  for(let y=0;y<w.m;y++)for(let x=0;x<w.n;x++){const i=y*w.n+x,X=ox+x*S,Y=oy+y*S;
    if(!HEDGE.can(w,i,0))segs.push([X,Y,X+S,Y]);if(!HEDGE.can(w,i,3))segs.push([X,Y,X,Y+S]);
    if(x===w.n-1&&!HEDGE.can(w,i,1))segs.push([X+S,Y,X+S,Y+S]);if(y===w.m-1)segs.push([X,Y+S,X+S,Y+S])}
  const line=(col,wd,dy)=>{c.strokeStyle=col;c.lineWidth=wd*S;c.lineCap='round';c.beginPath();segs.forEach(([a,b,d,e])=>{c.moveTo(a,b+dy*S);c.lineTo(d,e+dy*S)});c.stroke()};
  line('#00000055',.27,.08);line('#123d2b',.27,.02);line('#1f6243',.22,-.02);
  segs.forEach(([a,b,d,e])=>{for(let k=0;k<9;k++){const t=rnd();hdot(c,a+(d-a)*t+(rnd()-.5)*S*.16,b+(e-b)*t+(rnd()-.5)*S*.16-S*.03,S*(.025+rnd()*.03),rnd()<.5?'#2f8157':'#29714d')}
    if(rnd()<.22){const t=.2+rnd()*.6;hdot(c,a+(d-a)*t,b+(e-b)*t-S*.03,S*.035,'#f4e9ff')}});
  hedgeBack={key,c:cv};return cv;
}
function hedgeRaccoon(c,x,y,r,col,face,t){
  c.save();c.translate(x,y+Math.sin(t*14)*r*.05);if(face===3)c.scale(-1,1);
  // ringed tail
  const sw=Math.sin(t*9)*.15;for(let k=0;k<5;k++)hdot(c,-r*(.72+k*.19),r*(.35-k*.17+sw*k*.3),r*(.27-k*.02),k%2?'#3b3a48':'#8f93a6');
  c.fillStyle='#8f93a6';c.beginPath();c.ellipse(-r*.1,r*.38,r*.68,r*.46,0,0,TAU);c.fill();
  hdot(c,-r*.12,-r*.66,r*.22,'#3b3a48');hdot(c,r*.62,-r*.66,r*.22,'#3b3a48');
  c.fillStyle='#a9adbe';c.beginPath();c.ellipse(r*.25,-r*.16,r*.68,r*.58,0,0,TAU);c.fill();
  c.fillStyle='#2d2b3a';c.beginPath();c.ellipse(r*.28,-r*.2,r*.6,r*.2,0,0,TAU);c.fill();
  c.fillStyle='#f3f1ec';c.beginPath();c.ellipse(r*.4,r*.12,r*.32,r*.22,0,0,TAU);c.fill();
  [.06,.54].forEach(k=>{hdot(c,r*k,-r*.2,r*.13,'#fff');hdot(c,r*(k+.04),-r*.2,r*.07,'#14121c')});hdot(c,r*.46,r*.04,r*.09,'#14121c');
  // a bandana in the player's color
  c.fillStyle=col;c.strokeStyle='#0005';c.lineWidth=r*.05;c.beginPath();c.moveTo(-r*.42,r*.26);c.quadraticCurveTo(r*.2,r*.56,r*.8,r*.24);c.lineTo(r*.22,r*.98);c.closePath();c.fill();c.stroke();c.restore();
}
function hedgeGnome(c,x,y,r,col,face,t,stone){
  const S=stone?{hat:'#9a9d9c',skin:'#b5b8b6',beard:'#c9ccca',coat:'#8b8e8d',eye:'#6f7271',boot:'#6f7271'}:{hat:col,skin:'#f0c39a',beard:'#fbf7ee',coat:'#3d5f8f',eye:'#2a1730',boot:'#4b2a1d'};
  c.save();c.translate(x,y);if(!stone)c.rotate(Math.sin(t*12)*.08);if(face===3)c.scale(-1,1);
  [-.28,.28].forEach(k=>{c.fillStyle=S.boot;c.beginPath();c.ellipse(r*k,r*.9,r*.24,r*.14,0,0,TAU);c.fill()});
  c.fillStyle=S.coat;c.beginPath();c.ellipse(0,r*.45,r*.58,r*.5,0,0,TAU);c.fill();
  c.fillStyle=S.skin;c.beginPath();c.arc(0,-r*.08,r*.46,0,TAU);c.fill();
  c.fillStyle=S.beard;c.beginPath();c.moveTo(-r*.5,-r*.02);c.quadraticCurveTo(-r*.5,r*.7,r*.06,r*.86);c.quadraticCurveTo(r*.56,r*.6,r*.5,-r*.02);c.quadraticCurveTo(0,r*.32,-r*.5,-r*.02);c.fill();
  hdot(c,-r*.12,-r*.14,r*.075,S.eye);hdot(c,r*.24,-r*.14,r*.075,S.eye);hdot(c,r*.08,r*.03,r*.13,stone?S.skin:'#e08f6c');
  c.fillStyle=S.hat;c.strokeStyle='#0005';c.lineWidth=r*.05;c.beginPath();c.moveTo(-r*.62,-r*.26);c.quadraticCurveTo(-r*.2,-r*.9,-r*.22,-r*1.42);c.quadraticCurveTo(r*.42,-r*.9,r*.62,-r*.26);c.quadraticCurveTo(0,-r*.46,-r*.62,-r*.26);c.fill();c.stroke();
  if(stone){c.strokeStyle='#6f7271';c.lineWidth=r*.05;c.beginPath();c.moveTo(-r*.1,r*.3);c.lineTo(r*.08,r*.5);c.lineTo(-r*.02,r*.72);c.stroke()}
  c.restore();
}
function hedgePortraits(){document.querySelectorAll('canvas[data-hedge]').forEach(v=>{if(v.width===240)return;v.width=v.height=240;const c=v.getContext('2d');v.dataset.hedge==='r'?hedgeRaccoon(c,130,125,82,'#ffc93c',1,0):hedgeGnome(c,120,140,80,'#e0523c',1,0,false)})}
function hedgeDraw(cv,w,s){
  const box=cv.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,SOLO?2:1.5),W=Math.round(box.width*dpr),H=Math.round(box.height*dpr);if(!W||!H)return;
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  const c=cv.getContext('2d'),small=W/dpr<700,u=small?13*dpr:H*.026,font=(z,f='Nunito,system-ui,sans-serif',b=900)=>{c.font=`${b} ${z}px ${f}`};
  const list=SOLO?w.who.filter(e=>e.role==='r'||(by(e.id)&&!by(e.id).bot)):w.who,per=list.length<(small?5:7)?list.length:small?3:Math.ceil(list.length/2),rows=Math.ceil(list.length/per),top=u*2.6+rows*u*1.9;
  const S=Math.floor(Math.min((W-u*.5)/(w.n+.6),(H-top-u*.4)/(w.m+.3))),ox=Math.round((W-S*w.n)/2),free=H-top-S*w.m,oy=Math.round(top+(SOLO&&W<H?Math.min(free/2,u*.8):free/2)),t=w.t;
  c.drawImage(hedgeGarden(w,W,H,S,ox,oy,[W,H,w.open.join('')].join()),0,0);
  const at=i=>[ox+(i%w.n+.5)*S,oy+(Math.floor(i/w.n)+.5)*S];

  // what's on the ground
  for(const f of w.fruit){const[x,y]=at(f.at),r=S*(f.pear?.15:.105),b=Math.sin(t*3+f.at)*S*.012;
    if(f.pear){hdot(c,x,y,r*1.9,'#ffd95a33');hdot(c,x,y+r*.4+b,r,'#ffc93c');hdot(c,x,y-r*.45+b,r*.62,'#ffc93c');hdot(c,x-r*.3,y+r*.2+b,r*.25,'#fff3c4')}
    else{c.fillStyle='#e02f4b';c.beginPath();c.moveTo(x,y+r*1.25+b);c.quadraticCurveTo(x-r*1.6,y-r*.3+b,x-r*.6,y-r*.8+b);c.quadraticCurveTo(x,y-r+b,x+r*.6,y-r*.8+b);c.quadraticCurveTo(x+r*1.6,y-r*.3+b,x,y+r*1.25+b);c.fill();[[-.4,-.1],[.35,-.2],[0,.4]].forEach(([a,d])=>hdot(c,x+r*a,y+r*d+b,r*.11,'#ffe0a8'))}
    c.fillStyle='#4fb06d';c.beginPath();c.ellipse(x,y-r*(f.pear?1.15:.95)+b,r*.5,r*.22,-.3,0,TAU);c.fill()}
  for(const l of w.lamps){const[x,y]=at(l),r=S*.17,g=.6+.4*Math.sin(t*6);
    const h=c.createRadialGradient(x,y,0,x,y,S*.6);h.addColorStop(0,`rgba(255,226,120,${.75*g})`);h.addColorStop(1,'rgba(255,226,120,0)');c.fillStyle=h;c.fillRect(x-S*.6,y-S*.6,S*1.2,S*1.2);
    c.fillStyle='#3a2b22';c.fillRect(x-r*.7,y+r*.7,r*1.4,r*.4);c.beginPath();c.moveTo(x-r,y-r*.7);c.lineTo(x,y-r*1.5);c.lineTo(x+r,y-r*.7);c.fill();c.fillStyle='#fff2b0';c.fillRect(x-r*.6,y-r*.7,r*1.2,r*1.4)}

  // when a porch light is on, the whole garden glows
  if(w.stone>0){c.fillStyle=`rgba(255,221,120,${.2*Math.min(1,w.stone)})`;c.fillRect(0,0,W,H)}

  // everyone, with the raccoons on top
  const label=(e,x,y)=>{const n=hedgeName(e);font(Math.max(S*.17,(small?9:11)*dpr));const z=c.measureText(n).width,h=Math.max(S*.24,(small?12:15)*dpr);c.fillStyle=hedgeColor(e);c.beginPath();c.roundRect(x-z/2-h*.3,y-h/2,z+h*.6,h,h*.3);c.fill();c.fillStyle='#221226';c.textAlign='center';c.textBaseline='middle';c.fillText(n,x,y+h*.05)};
  const seen=w.who.filter(e=>!e.out).sort((a,b)=>(a.role==='r')-(b.role==='r')),P_=seen.map(e=>{const[x,y]=HEDGE.pos(w,e);return[ox+(x+.5)*S,oy+(y+.5)*S]});
  // someone going through a side opening shows at both sides, each half cut off at the garden's edge
  c.save();c.beginPath();c.rect(ox-S*.3,0,S*(w.n+.6),H);c.clip();
  const twice=(x,f)=>{f(x);if(x<ox+S*.5)f(x+S*w.n);else if(x>ox+S*(w.n-.5))f(x-S*w.n)};
  seen.forEach((e,i)=>twice(P_[i][0],x=>{const y=P_[i][1],r=S*.3;c.fillStyle='#0004';c.beginPath();c.ellipse(x,y+r*.95,r*.8,r*.22,0,0,TAU);c.fill();
    if(e.role==='r'){if(e.safe>0&&Math.floor(t*10)%2)c.globalAlpha=.45;hedgeRaccoon(c,x,y,r,hedgeColor(e),e.face,e.d===null?0:t+i);c.globalAlpha=1}
    else{const shake=w.stone>0&&w.stone<1?Math.sin(t*50)*S*.02:0;if(e.safe>0)c.globalAlpha=Math.floor(t*8)%2?.35:.6;hedgeGnome(c,x+shake,y+r*.1,r,hedgeColor(e),e.face,e.d===null?0:t+i,w.stone>0);c.globalAlpha=1}}));c.restore();
  seen.forEach((e,i)=>{if(by(e.id)){const[x,y]=P_[i];label(e,x,y+S*.44);
    // an arrow shows the turn that was heard and is waiting for its corner
    if(!e.ai&&e.want!==null&&e.want!==e.d){c.save();c.translate(x,y);c.rotate(e.want*Math.PI/2);c.fillStyle='#fff6ea';c.strokeStyle='#221226';c.lineWidth=S*.05;c.lineJoin='round';c.beginPath();c.moveTo(0,-S*.62);c.lineTo(S*.15,-S*.42);c.lineTo(-S*.15,-S*.42);c.closePath();c.stroke();c.fill();c.restore()}}});

  // a puff wherever someone was just caught
  hedgeFx=hedgeFx.filter(f=>t-f.t<1.1);
  for(const f of hedgeFx){const a=(t-f.t)/1.1;if(f.e==='caught'){const x=ox+(f.x+.5)*S,y=oy+(f.y+.5)*S;c.globalAlpha=1-a;for(let k=0;k<8;k++)hdot(c,x+Math.cos(k*TAU/8)*S*(.2+a*.5),y+Math.sin(k*TAU/8)*S*(.2+a*.5),S*.09*(1-a),'#fff6ea');font(S*.32,'"Titan One",Nunito,sans-serif',400);c.fillStyle='#fff6ea';c.strokeStyle='#221226';c.lineWidth=S*.07;c.textAlign='center';c.strokeText('Gotcha!',x,y-a*S*.6);c.fillText('Gotcha!',x,y-a*S*.6);c.globalAlpha=1}}

  // the top strip: round, clock, live points
  const left=HEDGE.berries(w);c.textBaseline='middle';font(u*1.35,'"Titan One",Nunito,sans-serif',400);
  c.textAlign='left';c.fillStyle='#ffc93c';c.fillText(`Garden ${w.level}`,u,u*1.4);
  c.textAlign='right';c.fillStyle='#fff6ea';c.fillText(`${left} ${left===1?'berry':'berries'} left`,W-u-(SOLO?u*3:0),u*1.4);
  if(w.stone>0){c.textAlign='center';c.fillStyle='#fff2b0';SOLO&&W<H?c.fillText('The porch light is on!',W/2,oy+S*w.m+free*.4):c.fillText(small?'Light on!':'The porch light is on!',W/2,u*1.4)}
  else if(SOLO&&W<H&&w.level===1&&t<6){c.textAlign='center';c.fillStyle='#c9b3cf';font(u*1.2);c.fillText('Swipe anywhere to turn',W/2,oy+S*w.m+free*.4)}
  if(s.hold>0){const big=w.won?'Garden cleared!':w.level>1?`Garden ${w.level}`:'Get ready!';font(Math.min(W*.1,H*.13),'"Titan One",Nunito,sans-serif',400);c.textAlign='center';c.lineWidth=H*.02;c.lineJoin='round';c.strokeStyle='#221226';c.fillStyle='#ffc93c';c.strokeText(big,W/2,oy+S*w.m/2);c.fillText(big,W/2,oy+S*w.m/2)}
  const cw=(W-u*2)/per;list.forEach((e,i)=>{const x=u+(i%per)*cw,y=u*2.5+Math.floor(i/per)*u*1.9,iw=cw-u*.4,h=u*1.6;
    c.globalAlpha=e.out?.5:1;c.fillStyle=hedgeColor(e);c.beginPath();c.roundRect(x,y,iw,h,u*.3);c.fill();
    c.save();c.beginPath();c.rect(x,y,iw,h);c.clip();c.fillStyle='#221226';font(u*.9);c.textAlign='right';const pt=(e.role==='r'?'♥'+Math.max(0,e.lives)+'  ':'')+e.pts,pz=c.measureText(pt).width;c.fillText(pt,x+iw-u*.35,y+h*.54);
    e.role==='r'?hedgeRaccoon(c,x+u*.95,y+h*.52,u*.55,'#0000',1,0):hedgeGnome(c,x+u*.85,y+h*.62,u*.5,'#a8331f',1,0,false);
    c.beginPath();c.rect(x,y,iw-pz-u*.6,h);c.clip();c.textAlign='left';c.fillStyle='#221226';font(u*.85);c.fillText(hedgeName(e),x+u*1.65,y+h*.54);c.restore();c.globalAlpha=1});
}
