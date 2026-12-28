/* ---- the phone: draws whatever buttons the TV sends ---- */
async function runPhone(code){
  if(!SOLO){document.body.className='phonemode';$('#tv').remove()}
  const box=$('#phone'),key=store.get('gn-me',null)||NET.hex();store.set('gn-me',key);
  const me=store.get('gn-name',{name:'',lv:3});
  let net=null,pad=undefined,shown='',moreOpen={},off=false;
  const say=t=>{const n=$('#neterr');n.textContent=t||'';n.hidden=!t};
  function door(msg){
    box.innerHTML=`<form id="door"><h1>Game Night</h1><p>${msg||'Enter the code on the TV.'}</p><input id="code" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD" aria-label="Code on the TV"><button class="b good">Join</button><p class="mut">No TV yet?</p><button type="button" class="b ghost" id="beSolo">Play on just this phone<small>TV and controller together, with computer players</small></button><button type="button" class="b ghost" id="beTV">Use this screen as the TV</button></form>`;
    $('#code').value=code||'';$('#door').onsubmit=e=>{e.preventDefault();code=$('#code').value.toUpperCase().replace(/[^A-Z]/g,'');if(code.length===4)connect()};
    $('#beTV').onclick=()=>{location.hash='tv'};$('#beSolo').onclick=()=>{location.hash='solo'};
  }
  function nameForm(){
    box.innerHTML=`<form id="who"><h1>Who's playing?</h1><input id="nm" maxlength="16" placeholder="Your name or team" aria-label="Your name or team" autocomplete="off"><p class="h">Your question level</p><div class="wrapb">${[1,2,3].map(l=>`<button type="button" class="b ${me.lv===l?'on':'tog'}" data-l="${l}">${LV[l]}</button>`).join('')}</div><button class="b good">Join the game</button></form>`;
    $('#nm').value=me.name;box.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{me.lv=+b.dataset.l;me.name=$('#nm').value;nameForm()});
    $('#who').onsubmit=async e=>{e.preventDefault();me.name=$('#nm').value.trim();if(!me.name){$('#nm').focus();return}store.set('gn-name',me);box.querySelector('.good').textContent='Joining…';await send({a:'join',name:me.name,lv:me.lv})};
  }
  const send=async m=>{for(let i=0;i<3;i++){try{await net.send(m);say('');return true}catch(e){say('Trying again…');await new Promise(r=>setTimeout(r,500))}}say("That didn't go through. Check your connection.");return false};
  const tap=(a,v,el)=>{navigator.vibrate?.(15);if(el&&!el.dataset.keep){box.querySelectorAll('button.b').forEach(b=>{if(!b.closest('details'))b.disabled=true});el.classList.add('sent')}
    send({a,v,k:pad.k}).then(ok=>{if(!ok||el)setTimeout(()=>{box.querySelectorAll('button.b.sent,button.b:disabled').forEach(b=>{if(b.dataset.off===undefined){b.disabled=false;b.classList.remove('sent')}})},ok?2500:0)})};
  let acts=[];
  const btn=(b,x='')=>{acts.push(b);return`<button class="b ${b.k||''}" data-i="${acts.length-1}" ${b.a[0]==='!'&&b.a!=='!start'?'data-keep="1"':''} ${b.off?'disabled data-off':''} ${x}>${esc(b.l)}${b.s?`<small>${esc(b.s)}</small>`:''}</button>`};
  const block=(b,i)=>b.t!==undefined?`<p class="${b.c||''}">${esc(b.t)}</p>`:b.b?`<div class="${b.cls||'col'}">${b.b.map(x=>btn(x)).join('')}</div>`
    :b.games?`<div class="games">${b.games.map(g=>btn({a:'!pick',v:g.v,l:g.l,s:g.off||g.s,k:'game',off:0},`style="--b:${g.c}"`)).join('')}</div>`
    :b.i?(acts.push(b.i),`<form class="inp" data-i="${acts.length-1}"><input ${b.i.num?'inputmode="numeric" pattern="[0-9]*"':''} maxlength="${b.i.max||60}" placeholder="${esc(b.i.ph||'')}" aria-label="${esc(b.i.ph||'Answer')}" autocomplete="off" enterkeyhint="send"><button class="b good">${esc(b.i.btn||'Send')}</button></form>`)
    :b.buzz?`<button id="buzz" class="buzz" disabled>Get ready…</button>`
    :b.steer?`<div id="steer" class="steer" role="application" aria-label="Steer: swipe, tap an arrow, or use the arrow keys">${['M12 5l8 11H4z','M19 12L8 20V4z','M12 19L4 8h16z','M5 12L16 4v16z'].map((d,i)=>`<svg viewBox="0 0 24 24" class="d${i}"><path d="${d}"/></svg>`).join('')}<span>Swipe to turn</span></div>`
    :b.more?`<details data-m="${esc(b.more)}" ${moreOpen[b.more]?'open':''}><summary>${esc(b.more)}</summary>${b.blocks.map(block).join('')}</details>`:'';
  /* steering: swipe anywhere on the pad without lifting, or tap an arrow. The TV remembers the last way asked for */
  let turns=Date.now();
  const turn=(d,again)=>{const el=$('#steer');if(!el)return;(net.steer||net.send)({a:'steer',v:d,q:++turns});if(!again)navigator.vibrate?.(8);el.dataset.d=d};
  addEventListener('keydown',e=>{const d=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.key);if(d>=0&&$('#steer')&&!e.target.closest('input')){e.preventDefault();if(!e.repeat)turn(d)}});
  function steering(el,taps=true){
    const read=swipeReader();let id=null,way=null,held; // one finger steers: a new one takes over, and a resting one is ignored
    el.onpointerdown=e=>{if(e.target.closest('button'))return;id=e.pointerId;way=null;read.start(e.clientX,e.clientY);
      clearInterval(held);held=setInterval(()=>id===null?clearInterval(held):way!==null&&turn(way,true),500); // a thumb left down keeps asking
      try{el.setPointerCapture(id)}catch(x){}};
    el.onpointermove=e=>{if(e.pointerId!==id)return;for(const m of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const d=read.move(m.clientX,m.clientY);if(d!==null)turn(way=d)}};
    el.onpointerup=e=>{if(e.pointerId!==id)return;id=null;if(read.end()&&taps){const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;turn(Math.abs(x)>Math.abs(y)?(x>0?1:3):(y>0?2:0))}};
    el.onpointercancel=e=>{if(e.pointerId===id){id=null;read.end()}};
  }
  if(SOLO)steering($('#stage'),false); // swipe right on the maze when it fills the phone
  let bz;
  function draw(){
    const{rtc,...look}=pad,sig=JSON.stringify(look);if(sig===shown)return;
    // keep what's being typed when only something else on the screen changed
    const typed=[...box.querySelectorAll('.inp input')].map(i=>[i.placeholder,i.value,i===document.activeElement]),sameStep=draw.k===pad.k;shown=sig;draw.k=pad.k;
    acts=[];clearInterval(bz);
    box.innerHTML=`<header style="--c:${pad.color}"><b>${esc(pad.name)}</b>${pad.score!=null?`<span>${pad.score}</span>`:''}</header><main>${pad.blocks.map(block).join('')}</main><footer><button class="lnk" id="edit">Change name or level</button></footer>`;
    if(sameStep)box.querySelectorAll('.inp input').forEach(i=>{const t=typed.find(x=>x[0]===i.placeholder);if(t){i.value=t[1];if(t[2])i.focus()}});
    box.querySelectorAll('button[data-i]').forEach(el=>el.onclick=()=>{const b=acts[+el.dataset.i];tap(b.a,b.v,el)});
    box.querySelectorAll('.inp').forEach(f=>f.onsubmit=e=>{e.preventDefault();const i=f.querySelector('input'),v=i.value.trim();if(!v)return;const b=acts[+f.dataset.i];tap(b.a,v,f.querySelector('button'));if(b.a[0]==='!')i.value=''});
    box.querySelectorAll('details').forEach(d=>d.ontoggle=()=>moreOpen[d.dataset.m]=d.open);
    $('#edit').onclick=()=>{shown='';nameForm();editing=true};
    if($('#steer'))steering($('#steer'));
    const z=pad.blocks.find(b=>b.buzz);
    if(z){const el=$('#buzz');const chk=()=>{const on=NET.now()>=z.buzz;if(on&&el.disabled&&!el.dataset.hit){el.disabled=false;el.textContent='BUZZ!'}};bz=setInterval(chk,30);chk();
      el.onpointerdown=()=>{if(el.disabled)return;el.disabled=true;el.dataset.hit=1;el.textContent='Buzzed!';navigator.vibrate?.(60);send({a:'buzz',at:Math.round(NET.now()),k:pad.k})}}
  }
  let editing=false;
  async function connect(){
    say('');box.innerHTML='<p class="big">Connecting…</p>';
    try{
      net=await NET.phone({code,key,
        onPad(p){const first=pad===undefined;pad=p;if(p){if(!editing)draw();else if(p.name===me.name&&p.lv===me.lv){editing=false;draw()}}else if(first||!$('#who')){shown='';nameForm()}},
        onTv(on,e){if(e?.code==='no_room'){pad=undefined;door('That TV has gone. Enter the new code.');return}if(!on!==off){off=!on;say(off?(e?'Reconnecting…':"The TV isn't responding. Is Game Night still open on it?"):'')}}});
      if(!CLAUDE_COPY&&!SOLO)try{history.replaceState(null,'','#'+code)}catch(e){}
      setInterval(()=>{if(pad&&!document.hidden)net.send({a:'hi'}).catch(()=>{})},20000);
      const lock=()=>navigator.wakeLock?.request('screen').catch(()=>{});lock();document.addEventListener('visibilitychange',()=>document.hidden||lock());
    }catch(e){door(e.code==='no_room'?'No TV is showing that code. Check it and try again.':e.code==='not_set_up'?"This site isn't finished yet: it still needs its Redis database.":e.code==='no_claude'?'Sign in to Claude, then try again.':"Couldn't connect. Try again.")}
  }
  code?connect():door();
}
