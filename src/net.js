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
  const web={
    async tv({code,key,onMsg,onErr}){
      await call({op:'open',code,key});
      let pend={},busy=false,beat=Date.now(),fast=()=>1000,t;
      const flush=async()=>{if(busy||(!Object.keys(pend).length&&Date.now()-beat<8000))return;busy=true;const pads=pend;pend={};
        try{await call({op:'push',code,key,pads});beat=Date.now();onErr(null)}catch(e){pend={...pads,...pend};onErr(e);await new Promise(r=>setTimeout(r,800))}busy=false;if(Object.keys(pend).length)flush()};
      const pull=async()=>{clearTimeout(t);try{(await call({op:'pull',code,key})).msgs.forEach(m=>{try{onMsg(m.from,m.m)}catch(e){setTimeout(()=>{throw e})}})}catch(e){onErr(e)}flush();t=setTimeout(pull,fast())};
      pull();wake(pull);
      return {pad(id,n,pad){pend[id]={n,pad};queueMicrotask(flush)},pace(f){fast=f}};
    },
    async phone({code,key,onPad,onTv}){
      let n=-1,t,seq=0,last=Date.now();
      const poll=async()=>{clearTimeout(t);const my=++seq;let ms=Date.now()-last>9e5?6000:1000;
        try{const j=await call({op:'poll',code,key,n});if(my!==seq)return;onTv(j.tv);if(j.n!==n){n=j.n;last=Date.now();onPad(j.pad||null)}else if(n===0)onPad(null)}
        catch(e){if(my!==seq)return;onTv(false,e);ms=2500}
        t=setTimeout(poll,ms)};
      await call({op:'poll',code,key,n:0});poll();wake(poll);
      return {async send(m){await call({op:'send',code,key,m});last=Date.now();clearTimeout(t);t=setTimeout(poll,350)}};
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
    async tv({onMsg}){toTV=onMsg;return {pad(id,n,pad){pads[id]=pad;if(mine?.key===id)mine.onPad(pad)},pace(){}}},
    async phone({key,onPad,onTv}){mine={key,onPad};onTv(true);onPad(pads[key]||null);
      return {async send(m){await null;try{toTV(key,m)}catch(e){setTimeout(()=>{throw e})}}}}
  };
  return {...(SOLO?solo:CLAUDE_COPY?inClaude:web),now,hex};
})();
