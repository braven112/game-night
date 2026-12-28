/* ---- one-phone mode: the TV on top, your controller below, and computer players in the other seats ---- */
const BOTS=['Chip (robot)','Dot (robot)','Gus (robot)'];
function addBot(upTo=BOTS.length){
  const have=G.players.filter(p=>p.bot);if(have.length>=upTo||G.players.length>=12)return false;
  const id=NET.hex();addPlayer(id,BOTS.find(n=>!have.some(p=>p.name===n)),3,true);by(id).bot=true;return true;
}
const any=a=>a[Math.floor(Math.random()*a.length)];
/* what a robot types, by game. Only needed where a game has a text box and no buttons to press instead */
const TYPED={
  top(){const s=G.s,own=s.qs[s.i][1],a=Math.random()<.7?own:any(TOP)[1];return any(a)[0]},
  clue(){const q=G.s.last;return Math.random()<.5?q[3]:any(Q.filter(x=>x[0]===q[0]))[3]}
};
/* Robots play from the same buttons a phone gets, so a new game works here without extra code. */
const flat=bs=>bs.flatMap(b=>b.b?b.b:[]);
function botMove(pad){
  if(pad.blocks.some(b=>b.buzz))return{a:'buzz',at:Math.round(NET.now())};
  const all=flat(pad.blocks).filter(b=>b.a[0]!=='!'&&b.a!=='next'),pick=a=>all.find(b=>b.a===a);
  if(pick('ok'))return pick(Math.random()<.6?'ok':'no');
  const b=any(all.filter(b=>b.k!=='ghost'))||pick('auto');if(b)return b;
  const box=pad.blocks.find(b=>b.i&&b.i.a[0]!=='!');
  return box?{a:box.i.a,v:TYPED[G.game]?.()||'No idea'}:null;
}
const minds={};
function botsThink(){
  if(!G||G.screen!=='game')return;
  for(const p of G.players.filter(p=>p.bot&&p.in&&!p.gone)){
    const pad=padFor(p),sig=pad.k+JSON.stringify(pad.blocks);let m=minds[p.id];
    if(m?.sig!==sig){
      const z=pad.blocks.find(b=>b.buzz); // leave a fair chance to buzz first, and sometimes don't buzz at all
      m=minds[p.id]={sig,at:z?(Math.random()<.4?Infinity:z.buzz+3000+Math.random()*4500):NET.now()+2000+Math.random()*2500};
    }
    if(NET.now()<m.at)continue;
    m.at=Infinity;const mv=botMove(pad);if(mv)onMsg(p.id,{a:mv.a,v:mv.v,at:mv.at,k:G.k});
  }
}
const soloLobby=()=>`<div class="sololobby"><h1>${G.pick?esc(GAMES[G.pick].name):'Game Night'}</h1><p>${G.players.length?'This half is the TV. Your controller is below.':'One phone, both screens. This half is the TV, and your controller is below.'}</p><div class="crew">${G.players.map(p=>`<span style="--c:${p.color}">${esc(p.name)}${p.wins?` <b>${p.wins} win${p.wins>1?'s':''}</b>`:''}</span>`).join('')}</div></div>`;
/* a live game doesn't split the phone: it fills the screen, and swaps between the action and the buttons as needed.
   Other games keep the TV above and the controller below */
function soloView(){const g=GAMES[G.screen==='game'?G.game:G.pick||G.game];return !g?.live?'':G.screen==='game'&&g.action()?'tv':'pad'}
let soloStep;
function fitSolo(){
  const pane=$('#stage'),w=$('#tv'),tall=innerWidth<innerHeight;
  let z=tall?.95:.6;for(let i=0;i<14;i++){w.style.zoom=z;if(pane.scrollHeight<=pane.clientHeight+1||z<=(tall?.62:.4))break;z*=.95}
  if(soloStep!==G.k){soloStep=G.k;pane.scrollTop=0;$('#phone').scrollTop=0}
}
async function runSolo(){
  document.body.className='solo';
  const stage=document.createElement('div');stage.id='stage';$('#tv').replaceWith(stage);stage.innerHTML='<div id="tv"></div>';
  stage.insertAdjacentHTML('afterend','<div id="split"><span>Your controller</span><a href="#">Exit one-phone mode</a></div>');
  stage.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)onMsg(G.host,{a:b.dataset.a,k:G.k})});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&G&&soloView()==='tv')onMsg(G.host,{a:'pause',k:G.k})});
  await runTV();
  setInterval(botsThink,250);
  runPhone('SOLO');
}
