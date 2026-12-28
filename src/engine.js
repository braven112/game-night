/* ---- the TV: holds the whole game, draws the big screen, and sends each phone its own buttons ---- */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const COLORS=['#ffc93c','#5ec8f2','#ff7f6b','#8fd96a','#e59bff','#ffa24c','#64e0c4','#ff9ec4','#c9b8ff','#d7e36b','#f2d0a9','#9fc2ff'];
const LV={1:'Kids',2:'Teens',3:'Adults'},MAXG={1:5,2:9,3:13};
const GAMES={},game=(id,def)=>{GAMES[id]={id,o:()=>Object.fromEntries((def.opts||[]).map(o=>[o.id,G.opts[id+'.'+o.id]??o.d])),...def}};
let G=null,net=null;

/* helpers the games use */
const P=()=>G.players.filter(p=>p.in);                       // in this game
const phones=()=>P().filter(p=>p.phone);
const by=id=>G.players.find(p=>p.id===id);
const nm=id=>by(id)?.name||'Someone';
const bump=()=>{G.k++;G.due=null};                          // a new step: old button presses stop counting
const wait=(ms,fn,bar)=>{G.due={at:NET.now()+ms,ms,fn,bar:!!bar}};
const snap=()=>{G.undo=JSON.stringify({s:G.s,sc:G.players.map(p=>[p.id,p.score])})};
const sfx=k=>{G.fx=k};
const plain=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,' and ').replace(/[^a-z0-9 ]/g,' ').replace(/\b(the|a|an|my|your|their|his|her|some|of)\b/g,' ').replace(/\s+/g,' ').trim();
function near(a,b){a=plain(a);b=plain(b);if(!a||!b)return false;if(a===b)return true;const n=Math.max(a.length,b.length),max=/^\d+$/.test(a+b)?0:n>=9?2:n>=5?1:0;if(Math.abs(a.length-b.length)>max)return false;
  let r=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let p=r[0];r[0]=i;for(let j=1;j<=b.length;j++){const t=r[j];r[j]=Math.min(r[j]+1,r[j-1]+1,p+(a[i-1]!==b[j-1]));p=t}}return r[b.length]<=max}
const right=(g,a)=>near(g,a)||(/ /.test(a.trim())&&/^[A-Z]/.test(a)&&plain(a.split(' ').pop()).length>3&&near(g,a.split(' ').pop()));
/* deal from a pile without repeats, across game nights */
function draw(pile,list,n,id=x=>x){const key='gn-seen-'+pile;let seen=new Set(store.get(key,[]));const ids=new Set(list.map(id));
  let fresh=shuffle(list.filter(x=>!seen.has(id(x))));if(fresh.length<n){seen=new Set([...seen].filter(x=>!ids.has(x)));const have=new Set(fresh.map(id));fresh=fresh.concat(shuffle(list.filter(x=>!have.has(id(x)))))}
  const out=fresh.slice(0,n);out.forEach(x=>seen.add(id(x)));store.set(key,[...seen]);return out}
const hiddenQ=()=>new Set(store.get('gn-hidden',[]));
const bank=()=>{const h=hiddenQ(),off=new Set(G.offCats);return Q.filter(q=>!h.has(q[2])&&!off.has(q[0]))};
/* who decides if a spoken answer was right: never the person answering */
function pickJudge(ex,prefer=[]){if(by(ex)?.bot)return ex;const c=phones().filter(p=>p.id!==ex&&!p.bot);for(const id of prefer)if(c.some(p=>p.id===id))return id;
  if(!c.length)return phones().find(p=>!p.bot)?.id;if(c.some(p=>p.id===G.host))return G.host;return c[0].id}
function over(title,sub,rows){const r=(rows||P().slice().sort((a,b)=>b.score-a.score)).map(p=>({id:p.id,n:p.name,s:p.score}));
  const w=rows&&!rows.ties?r.slice(0,1):r.filter(x=>x.s===r[0].s);if(r.length>1)w.forEach(x=>{const p=by(x.id);if(p)p.wins++});
  bump();G.undo=null;G.screen='over';G.end={title:title||(w.length>1?`${w.map(x=>x.n).join(' and ')} tie!`:`${w[0].n} wins!`),sub:sub||'',r};sfx('win')}

/* ---- pieces of the TV screen ---- */
const T={
  scores:(up,opt={})=>`<div class="scores">${P().map(p=>`<div class="score${[].concat(up||[]).includes(p.id)?' up':''}${opt.out?.includes(p.id)?' out':''}" style="--c:${p.color}"><span>${esc(p.name)}</span><b>${p.score}</b>${opt.tag?.(p)?`<i>${opt.tag(p)}</i>`:''}</div>`).join('')}</div>`,
  head:(l,r)=>`<div class="head"><span>${l}</span><span>${r||''}</span></div>`,
  bar:()=>G.due?.bar?`<div class="bar"><i style="animation-duration:${G.due.ms}ms;animation-delay:${Math.min(0,G.due.at-NET.now()-G.due.ms)}ms"></i></div>`:'',
  who:(ids,label)=>`<div class="who">${ids.map(id=>`<span style="--c:${by(id)?.color}">${esc(nm(id))}</span>`).join('')}${label?`<em>${label}</em>`:''}</div>`
};
/* ---- pieces of a phone screen ---- */
const txt=(t,c)=>({t,c}),btns=(b,cls)=>({b,cls}),B=(a,l,k,v)=>({a,l,k,v});

function start(id){const g=GAMES[id];
  G.players.forEach(p=>{p.in=p.phone||!!g.noPhone;p.score=0});
  G.game=id;G.pick='';G.screen='game';G.undo=null;G.s={};bump();sfx('go');g.start(g.o())}
/* adults-only games won't start while anyone is set to Kids or Teens */
const tooYoung=g=>g.adult?G.players.filter(p=>p.phone&&p.lv<3).map(p=>p.name):[];
const canPlay=g=>G.players.filter(p=>p.phone||g.noPhone).length>=g.min&&G.players.some(p=>p.phone);

/* ---- messages from phones ---- */
function onMsg(from,m){
  if(!m||typeof m!=='object')return;
  let p=G.players.find(x=>x.id===from);
  if(m.a==='join'){
    const name=String(m.name||'').replace(/\s+/g,' ').trim().slice(0,16)||'Player',lv=[1,2,3].includes(m.lv)?m.lv:3;
    if(p){p.name=name;p.lv=lv}
    else{if(G.players.length>=12)return;addPlayer(from,name,lv,true);sfx('join');if(SOLO)while(addBot(2));}
    return draws();
  }
  if(!p)return;
  p.seen=Date.now();
  if(m.a==='hi')return;
  if(m.a==='steer'){if(G.screen==='game'&&p.in&&!p.gone)GAMES[G.game].steer?.(p,m);return} // many a second: nothing is redrawn or saved
  if(m.a[0]==='!'){hostAct(p,m);return draws()}
  if(G.screen!=='game'||m.k!==G.k||!p.in)return;
  GAMES[G.game].act(p,m);draws();
}
function addPlayer(id,name,lv,phone){const used=new Set(G.players.map(p=>p.color));G.players.push({id,name,lv,phone,color:COLORS.find(c=>!used.has(c))||COLORS[0],score:0,wins:0,in:false,seen:Date.now()});if(phone&&!G.host)G.host=id}
function hostAct(p,m){
  if(m.a==='!host'){if(p.id!==G.host&&hostGone())G.host=p.id;return}
  if(m.a==='!leave'){drop(p.id);return}
  if(p.id!==G.host)return;
  const g=GAMES[G.pick];
  if(m.a==='!pick'&&(m.v===''||GAMES[m.v]))G.pick=m.v;
  else if(m.a==='!opt'&&g){const[o,v]=m.v,d=(g.opts||[]).find(x=>x.id===o);if(d&&d.v.some(x=>x[0]===v))G.opts[g.id+'.'+o]=v}
  else if(m.a==='!cat'&&CATS[m.v]){G.offCats=G.offCats.includes(m.v)?G.offCats.filter(c=>c!==m.v):[...G.offCats,m.v];store.set('gn-offcats',G.offCats)}
  else if(m.a==='!allcats'){G.offCats=m.v?[]:Object.keys(CATS);store.set('gn-offcats',G.offCats)}
  else if(m.a==='!start'&&g&&G.screen!=='game'&&canPlay(g)&&!tooYoung(g).length&&!(g.cats&&G.offCats.length>Object.keys(CATS).length-(g.minCats||1)))start(G.pick);
  else if(m.a==='!again'&&G.screen==='over'&&canPlay(GAMES[G.game])&&!tooYoung(GAMES[G.game]).length)start(G.game);
  else if(m.a==='!lobby'){G.screen='lobby';G.pick='';G.game=null;G.s=null;G.undo=null;bump()}
  else if(m.a==='!add'&&G.screen!=='game'&&G.players.length<12){const name=String(m.v||'').trim().slice(0,16);if(name)addPlayer(NET.hex(),name,3,false)}
  else if(m.a==='!bot'&&SOLO&&G.screen!=='game')addBot();
  else if(m.a==='!house'){const t=String(m.v||'').replace(/\s+/g,' ').trim().slice(0,80),n=store.get('gn-house',[]);if(t&&n.length<60&&!n.includes(t))store.set('gn-house',[...n,t])}
  else if(m.a==='!unhouse')store.set('gn-house',store.get('gn-house',[]).filter((_,i)=>i!==m.v));
  else if(m.a==='!lv'){const t=by(m.v);if(t&&!t.phone)t.lv=t.lv%3+1}
  else if(m.a==='!kick'&&m.v!==G.host)drop(m.v);
  else if(m.a==='!makehost'&&by(m.v)?.phone)G.host=m.v;
  else if(m.a==='!undo'&&G.undo&&G.screen==='game'){const u=JSON.parse(G.undo);G.s=u.s;u.sc.forEach(([id,s])=>{const x=by(id);if(x)x.score=s});G.undo=null;bump()}
}
const hostGone=()=>{const h=by(G.host);return !h||Date.now()-h.seen>45000};
function drop(id){
  if(G.screen==='game'&&by(id)?.in){ // leaving mid-game: stay on the board, stop being waited for
    const p=by(id);p.gone=true;if(P().filter(x=>!x.gone).length<1){G.screen='lobby';G.game=null;bump()}
    else GAMES[G.game].left?.(id)}
  else{G.players=G.players.filter(p=>p.id!==id);sendPad(id,null)}
  if(G.host===id)G.host=G.players.find(p=>p.phone&&!p.gone&&p.id!==id)?.id||null;
}
const waitingOn=()=>phones().filter(p=>!p.gone); // games wait only for phones still here

/* ---- phone screens ---- */
function padFor(p){
  const host=p.id===G.host,x={k:G.k,name:p.name,color:p.color,lv:p.lv,score:G.screen==='game'&&p.in?p.score:null,host,blocks:[]};
  const b=x.blocks;
  if(G.screen==='game'&&GAMES[G.game].live&&p.in&&!p.gone&&!p.bot){x.live=1;x.rtc=net?.hello?.(p.id)}
  if(G.screen==='game'){
    if(p.in&&!p.gone)b.push(...GAMES[G.game].pad(p));else b.push(txt("You're in for the next game",'big'),txt('Hang tight. This one already started.','mut'));
    if(host)b.push({more:'Host controls',blocks:[...(G.undo?[btns([B('!undo','Undo the last call','ghost')])]:[]),...(GAMES[G.game].host?.()||[]),...G.players.filter(q=>q.id!==p.id&&q.in&&!q.gone&&q.phone).map(q=>btns([B('!kick','Stop waiting for '+q.name,'ghost',q.id)])),btns([B('!lobby','End this game','ghost')])]});
  }else if(!host){
    if(G.screen==='over')b.push(txt(G.end.title,'big'));
    b.push(txt(G.screen==='over'?'Good game.':"You're in!",G.screen==='over'?'mut':'big'),txt(`${nm(G.host)} is picking the ${G.screen==='over'?'next ':''}game.`,'mut'));
  }else if(!G.pick){
    if(G.screen==='over')b.push(txt(G.end.title,'big'),...(SOLO&&G.end.sub?[txt(G.end.sub,'mut')]:[]),btns([B('!again','Play it again','good')]));
    b.push(txt(G.screen==='over'?'Or pick another game':'Pick a game','h'),{games:Object.values(GAMES).map(g=>({v:g.id,l:g.name,s:g.tag,c:g.box,off:canPlay(g)?'':`Needs ${g.min} phones`}))});
  }else{
    const g=GAMES[G.pick],o=g.o(),bad=g.cats&&Object.keys(CATS).length-G.offCats.length<(g.minCats||1);
    b.push(txt(g.name,'big'),txt(g.how,'mut'));
    (g.opts||[]).forEach(d=>b.push(txt(d.l,'h'),btns(d.v.map(([v,l])=>({a:'!opt',l,v:[d.id,v],k:o[d.id]===v?'on':'tog'})),'wrapb')));
    const kids=tooYoung(g);if(kids.length)b.push(txt(`This one is for adults only. ${kids.join(' and ')} ${kids.length>1?'are':'is'} set to Kids or Teens, so it can't start.`,'warn'));
    else if(g.adult)b.push(txt('Sex, swearing, politics and very bad taste. Everyone playing or watching should be 18 or older.','warn'));
    b.push(btns([B('!start',canPlay(g)?g.adult?(kids.length?'Adults only':"We're all 18 or older. Start"):(bad?`Pick ${g.minCats||1}+ categories`:'Start the game'):`Needs ${g.min} players`,'good'),B('!pick','Back','ghost','')],'col'));
    if(g.setup)b.push(...g.setup());
    if(g.cats)b.push(txt('Categories','h'),btns(Object.entries(CATS).map(([v,l])=>({a:'!cat',l,v,k:G.offCats.includes(v)?'tog':'on'})),'wrapb'),btns([B('!allcats','All on','ghost',1),B('!allcats','All off','ghost',0)],'wrapb'));
  }
  if(host&&G.screen!=='game')b.push({more:'Players',blocks:[
    ...G.players.filter(q=>q.id!==p.id).flatMap(q=>[txt(q.name+(q.phone?'':` (no phone, ${LV[q.lv]})`),'h'),btns([...(q.bot?[]:q.phone?[B('!makehost','Make host','ghost',q.id)]:[B('!lv','Change level','ghost',q.id)]),B('!kick','Remove','ghost',q.id)],'wrapb')]),
    ...(SOLO&&G.players.filter(q=>q.bot).length<BOTS.length?[btns([B('!bot','Add a computer player','ghost')])]:[]),
    txt('Add a team without a phone (Know It or Lose It only)','h'),{i:{a:'!add',ph:'Team name',max:16,btn:'Add'}}]});
  if(!host&&hostGone())b.push(btns([B('!host','The host is gone. Take over as host','ghost')]));
  return x;
}
const sent={};
function sendPad(id,pad){const j=JSON.stringify(pad);if(sent[id]===j)return;sent[id]=j;G.n++;net?.pad(id,G.n,pad)}

/* ---- drawing ---- */
function lobbyTV(){
  if(SOLO)return soloLobby();
  const url=JOIN.replace(/^https?:\/\//,'').replace(/\/$/,'');
  return `${CLAUDE_COPY?'':'<a class="onphone" href="/">This is the TV screen. Playing on this phone? <u>Join with the code instead</u></a><a class="onphone" href="/#solo">Only have this phone? <u>Play the TV and controller together</u></a>'}<div class="lobby"><section class="join"><h1>Game Night</h1><div class="qr">${qr(JOIN+'#'+G.code)}</div><p>Scan with your phone${CLAUDE_COPY?'':`, or go to<br><b>${esc(url)}</b>`}</p><p class="code">${G.code}</p></section>
  <section class="shelf"><div class="boxes">${Object.values(GAMES).map(g=>`<div class="gbox${G.pick===g.id?' sel':G.pick?' dim':''}" style="--b:${g.box}">${g.art}<h2>${esc(g.name)}</h2><p>${esc(g.tag)}</p></div>`).join('')}</div>
  <div class="crew">${G.players.length?G.players.map(p=>`<span style="--c:${p.color}">${esc(p.name)}${p.wins?` <b>${p.wins} win${p.wins>1?'s':''}</b>`:''}${p.id===G.host?' <i>host</i>':''}</span>`).join(''):'<em>Waiting for the first phone. Whoever joins first is the host.</em>'}</div></section></div>`;
}
const overTV=()=>`<div class="over"><h1>${esc(G.end.title)}</h1>${G.end.sub?`<p>${esc(G.end.sub)}</p>`:''}<ol>${G.end.r.slice(0,8).map((r,i)=>`<li style="--c:${by(r.id)?.color||'#fff'}"><span>${i+1}</span><b>${esc(r.n)}</b><em>${r.s}</em></li>`).join('')}</ol><p class="small">${esc(nm(G.host))} can start another game. Join code ${G.code}</p></div>`;
let qrc={};
function qr(t){if(qrc[t])return qrc[t];try{const q=qrcode(0,'M');q.addData(t);q.make();return qrc[t]=q.createSvgTag(6,0)}catch(e){return''}}
let lastTV='';const LIVE=SOLO?'gn-solo':'gn-live'; // trying it on one phone never disturbs a real game night
function draws(){
  if(!G)return;
  if(SOLO)document.body.dataset.view=soloView();
  const g=GAMES[G.game],h=G.screen==='game'?g.tv():G.screen==='over'?overTV():lobbyTV();
  document.body.style.setProperty('--box',G.screen==='game'?g.box:'transparent');
  document.body.dataset.game=G.screen==='game'?G.game:'';
  const sig=h.replace(/animation-(delay|duration):-?[\d.]+ms/g,'')+(G.due?.bar?G.due.at:'');
  if(sig!==lastTV){lastTV=sig;$('#tv').innerHTML=h;fit()}
  G.players.filter(p=>p.phone).forEach(p=>sendPad(p.id,padFor(p)));
  if(G.fx){play(G.fx);G.fx=null}
  const{fx,...keep}=G;store.set(LIVE,{at:Date.now(),G:keep});
}
/* a TV can't scroll: make short screens bigger and shrink long ones until they fit */
function fit(){if(SOLO)return fitSolo();const w=$('#tv');if(innerWidth<innerHeight){w.style.zoom='';return}let z=G.screen==='game'?1.4:1;for(let i=0;i<16;i++){w.style.zoom=z;const h=w.scrollHeight*z;if(h<=innerHeight+2)break;z*=Math.min(.97,Math.sqrt(innerHeight/h))}}
let ac=null;
function play(k){try{ac=ac||new AudioContext();ac.resume();const t0=ac.currentTime+.02,n=(f,t,d,ty='triangle',v=.2)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=ty;o.frequency.value=f;g.gain.setValueAtTime(v,t0+t);g.gain.exponentialRampToValueAtTime(.0008,t0+t+d);o.connect(g).connect(ac.destination);o.start(t0+t);o.stop(t0+t+d+.03)};
  ({ok(){n(659,0,.14);n(988,.12,.28)},miss(){n(196,0,.4,'sawtooth',.12);n(185,0,.4,'sawtooth',.1)},buzz(){n(440,0,.12,'square',.09);n(554,.08,.2,'square',.09)},join(){n(523,0,.1);n(784,.09,.16)},go(){[392,523,659].forEach((f,i)=>n(f,i*.1,.2))},show(){n(740,0,.25)},nom(){n(880,0,.05,'sine',.12);n(1175,.04,.07,'sine',.1)},pear(){[784,988,1319].forEach((f,i)=>n(f,i*.06,.16,'sine',.16))},light(){n(330,0,.09,'square',.07);[659,831,988].forEach((f,i)=>n(f,.08+i*.05,.5,'sine',.13))},topple(){n(300,0,.1,'triangle',.25);n(150,.08,.25,'triangle',.3)},caught(){[622,494,370,247].forEach((f,i)=>n(f,i*.09,.14,'triangle',.22))},win(){[523,659,784,1047].forEach((f,i)=>n(f,i*.13,.35))}})[k]?.()}catch(e){}}

async function runTV(){
  if(!SOLO){document.body.className='tvmode';$('#phone').remove()}
  const live=store.get(LIVE,null),fresh=!live||Date.now()-live.at>3*36e5||live.G.v!==1;
  const L='ABCDEFGHJKMNPQRSTUVWXYZ';
  G=fresh?{v:1,code:Array.from({length:4},()=>L[Math.floor(Math.random()*L.length)]).join(''),key:NET.hex(),n:Date.now()%1e9,k:1,players:[],host:null,screen:'lobby',pick:'',game:null,s:null,undo:null,due:null,opts:{},offCats:store.get('gn-offcats',[]).filter(c=>CATS[c])}:live.G;
  if(G.screen==='game'&&!GAMES[G.game]){G.screen='lobby';G.game=null}
  G.players.forEach(p=>p.seen=Date.now());
  const err=e=>{const n=$('#neterr');n.textContent=!e?'':e.code==='not_set_up'?"Phones can't join yet: this site still needs its Redis database.":e.code==='no_claude'?'Sign in to Claude on this screen, then reload.':'Reconnecting to the phones…';n.hidden=!e};
  for(let i=0;;i++){
    try{net=await NET.tv({code:G.code,key:G.key,onMsg,onErr:err,known:id=>!!by(id),onLink:draws});err(null);break}
    catch(e){if(e.code==='taken'&&fresh&&i<5){G.code=Array.from({length:4},()=>L[Math.floor(Math.random()*L.length)]).join('');continue}err(e);draws();await new Promise(r=>setTimeout(r,4000))}
  }
  // a live game listens hardest while someone's steering still comes through the room
  const slowest=()=>GAMES[G.game].live&&phones().some(p=>!p.bot&&!p.gone&&net.linked&&!net.linked(p.id));
  net.pace(()=>G.screen==='game'?(slowest()?200:G.fast?250:700):G.players.length?1200:2000);
  addEventListener('resize',fit);document.fonts?.ready.then(fit);
  G.n+=1000;draws();
  setInterval(()=>{if(G.due&&NET.now()>=G.due.at&&G.screen==='game'){const f=G.due.fn;G.due=null;GAMES[G.game][f]();draws()}},100);
  setInterval(draws,15000); // notices a host who has left
}
