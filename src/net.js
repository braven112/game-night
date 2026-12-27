/* ---- network: the TV and phones pass notes through /api/room (or Claude's room, in the Claude copy) ---- */
const SOLO=/^#solo$/i.test(location.hash); // one phone is both the TV and a controller. No room code has an O, so it can't clash
const NET=(()=>{
  let skew=0;
  const now=()=>Date.now()+skew;
  const hex=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');
  const call=async b=>{
    const c=new AbortController(),t=setTimeout(()=>c.abort(),8000),t0=Date.now();
    try{
      const r=await fetch('/api/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b),signal:c.signal}),j=await r.json().catch(()=>({}));
      if(!r.ok)throw Object.assign(new Error(j.error||r.status),{code:j.error,status:r.status});
      // the quickest round trips give the truest clock
      const rt=Date.now()-t0;if(j.now&&rt<=(call.best=Math.min((call.best||1e9)*1.05,rt))*1.2)skew=j.now-(t0+rt/2);
      return j;
    }finally{clearTimeout(t)}
  };
  const wake=fn=>document.addEventListener('visibilitychange',()=>document.hidden||fn());
  /* ---- a direct phone-to-TV link, for games where a third of a second matters. The first hellos go through the room
     (in pieces, because a phone's note is small), then steering skips the server. If the two can't reach each other,
     the same presses go through the room instead, only slower. ---- */
  const ICE={iceServers:[{urls:'stun:stun.l.google.com:19302'}]},RTC=window.RTCPeerConnection;
  const gathered=pc=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();setTimeout(r,1500);pc.onicegatheringstatechange=()=>pc.iceGatheringState==='complete'&&r()});
  function tvLinks(onMsg,known,onLink){
    const L={};
    return {
      open:id=>L[id]?.dc?.readyState==='open',
      hello:id=>L[id]?.hello&&L[id].dc?.readyState!=='open'?L[id].hello:undefined,
      say(id,o){try{if(this.open(id))L[id].dc.send(JSON.stringify(o))}catch(e){}},
      async part(from,{id,i,of,s}){
        if(!RTC||!known(from)||typeof s!=='string'||!(of>0&&of<=16)||!(i>=0&&i<of))return;
        let l=L[from];if(l?.id!==id){l?.pc?.close();l=L[from]={id,s:[]}}
        l.s[i]=s;if(l.pc||l.s.filter(x=>x!==undefined).length<of)return;
        const pc=l.pc=new RTC(ICE);
        pc.ondatachannel=e=>{l.dc=e.channel;l.dc.onopen=l.dc.onclose=onLink;l.dc.onmessage=e=>{if(typeof e.data!=='string'||e.data.length>600)return;let m;try{m=JSON.parse(e.data)}catch(x){return}onMsg(from,m)}};
        try{await pc.setRemoteDescription({type:'offer',sdp:l.s.join('')});await pc.setLocalDescription();await gathered(pc);l.hello={id,sdp:pc.localDescription.sdp};onLink()}catch(e){pc.close()}
      }
    };
  }
  function phoneLink(send){
    let pc,dc,id,tries=0,late=null,busy=false,answered=false;
    const end=()=>{pc?.close();pc=dc=null};
    async function begin(){
      if(!RTC||pc||tries>=3)return;tries++;answered=false;
      const my=pc=new RTC(ICE),mine=id=hex().slice(0,8);dc=pc.createDataChannel('steer',{ordered:false,maxRetransmits:0});
      const lost=()=>{if(pc===my)end()};
      dc.onopen=()=>{tries=0};dc.onclose=lost;dc.onmessage=e=>{try{const m=JSON.parse(e.data);if(m.buzz)navigator.vibrate?.(m.buzz)}catch(x){}};
      pc.onconnectionstatechange=()=>my.connectionState==='failed'&&lost();
      setTimeout(()=>{if(pc===my&&dc?.readyState!=='open')end()},15000);
      try{await my.setLocalDescription();await gathered(my);const s=my.localDescription.sdp,of=Math.ceil(s.length/400);
        for(let i=0;i<of;i++)await send({a:'rtc',id:mine,i,of,s:s.slice(i*400,i*400+400)})}catch(e){lost()}
    }
    return {
      tend(pad){if(!pad?.live){if(pc)end();tries=0;return}
        if(pad.rtc&&pad.rtc.id===id&&pc&&!answered){answered=true;pc.setRemoteDescription({type:'answer',sdp:pad.rtc.sdp}).catch(end)}
        else begin()},
      // presses can be lost or arrive out of order on either path, so each has a number and the link says it three times
      steer(m){
        if(dc?.readyState==='open'){const j=JSON.stringify(m),c=dc,say=()=>{try{c.send(j)}catch(e){}};say();setTimeout(say,35);setTimeout(say,90);return}
        late=m;if(busy)return;busy=true;
        (async()=>{while(late){const x=late;late=null;try{await send(x)}catch(e){}}busy=false})();
      }
    };
  }
  const web={
    async tv({code,key,onMsg,onErr,known,onLink}){
      await call({op:'open',code,key});
      const links=tvLinks(onMsg,known,onLink);
      let pend={},busy=false,beat=Date.now(),fast=()=>1000,t;
      const flush=async()=>{if(busy||(!Object.keys(pend).length&&Date.now()-beat<8000))return;busy=true;const pads=pend;pend={};
        try{await call({op:'push',code,key,pads});beat=Date.now();onErr(null)}catch(e){pend={...pads,...pend};onErr(e);await new Promise(r=>setTimeout(r,800))}busy=false;if(Object.keys(pend).length)flush()};
      const pull=async()=>{clearTimeout(t);try{(await call({op:'pull',code,key})).msgs.forEach(m=>{try{m.m?.a==='rtc'?links.part(m.from,m.m):onMsg(m.from,m.m)}catch(e){setTimeout(()=>{throw e})}})}catch(e){onErr(e)}flush();t=setTimeout(pull,fast())};
      pull();wake(pull);
      return {pad(id,n,pad){pend[id]={n,pad};queueMicrotask(flush)},pace(f){fast=f},linked:links.open,hello:links.hello,buzz:(id,ms)=>links.say(id,{buzz:ms})};
    },
    async phone({code,key,onPad,onTv}){
      let n=-1,t,seq=0,last=Date.now(),now_=null;
      const link=phoneLink(m=>call({op:'send',code,key,m}));
      const poll=async()=>{clearTimeout(t);const my=++seq;let ms=Date.now()-last>9e5?6000:1000;
        try{const j=await call({op:'poll',code,key,n});if(my!==seq)return;onTv(j.tv);if(j.n!==n){n=j.n;last=Date.now();now_=j.pad||null;onPad(now_)}else if(n===0)onPad(null);link.tend(now_)}
        catch(e){if(my!==seq)return;onTv(false,e);ms=2500}
        t=setTimeout(poll,ms)};
      await call({op:'poll',code,key,n:0});poll();wake(poll);
      return {async send(m){await call({op:'send',code,key,m});last=Date.now();clearTimeout(t);t=setTimeout(poll,350)},steer:link.steer};
    }
  };
  const inClaude={
    async room(code){const r=await Promise.race([window.claude?.use?window.claude.use('room'):null,new Promise(r=>setTimeout(()=>r(null),20000))]);if(!r)throw Object.assign(new Error('room'),{code:'no_claude'});return r.join('gamenight-'+code.toLowerCase())},
    async tv({code,onMsg}){
      const r=await this.room(code),all={};
      r.on('msg',e=>e.data&&onMsg(e.data.from,e.data.m));
      setInterval(()=>Object.entries(all).forEach(([to,p])=>r.emit('pad',{to,...p}).catch(()=>{})),3000);
      setInterval(()=>r.emit('tv',{on:1}).catch(()=>{}),2000);
      return {pad(to,n,pad){all[to]={n,pad};r.emit('pad',{to,n,pad}).catch(()=>{})},pace(){}};
    },
    async phone({code,key,onPad,onTv}){
      const r=await this.room(code);let n=-1,seen=0;
      r.on('pad',e=>{const d=e.data||{};if(d.to===key&&d.n!==n){n=d.n;onPad(d.pad)}});
      r.on('tv',()=>{seen=Date.now();onTv(true);if(n<0)onPad(null)});
      setInterval(()=>onTv(Date.now()-seen<8000),3000);
      return {send:m=>r.emit('msg',{from:key,m})};
    }
  };
  // one-phone mode: the TV and the controller are the same page, so nothing leaves it
  const pads={};let toTV,mine;
  const solo={
    async tv({onMsg}){toTV=onMsg;return {pad(id,n,pad){pads[id]=pad;if(mine?.key===id)mine.onPad(pad)},pace(){},buzz(id,ms){if(mine?.key===id)navigator.vibrate?.(ms)}}},
    async phone({key,onPad,onTv}){mine={key,onPad};onTv(true);onPad(pads[key]||null);
      return {async send(m){await null;try{toTV(key,m)}catch(e){setTimeout(()=>{throw e})}}}}
  };
  return {...(SOLO?solo:CLAUDE_COPY?inClaude:web),now,hex};
})();
