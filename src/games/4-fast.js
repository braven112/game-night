/* Fastest Finger: multiple choice on every phone, and speed counts. */
const FC=['#c8452f','#2a6fb0','#d98a12','#2f6b4f'],FS=['▲','◆','●','■'];
game('fast',{name:'Fastest Finger',tag:'Right is good. Right first is better.',box:'#2a6fb0',min:1,
  how:'Everyone answers on their own phone. A right answer is worth 500 to 1,000 points, depending on how quick you are.',
  art:'<svg viewBox="0 0 80 60"><circle cx="40" cy="33" r="21" fill="#fff"/><rect x="36" y="4" width="8" height="9" rx="2" fill="#fff"/><path d="M40 33V19M40 33l9 6" stroke="#2a6fb0" stroke-width="4" stroke-linecap="round"/></svg>',
  opts:[{id:'n',l:'Questions',v:[[8,'8'],[12,'12'],[20,'20']],d:12}],
  start(o){G.s={qs:draw('fast',FAST,o.n,x=>x[0]).map(x=>({q:x[0],a:x[1],o:shuffle(x.slice(1))})),i:-1};this.next()},
  next(){const s=G.s;s.i++;if(s.i>=s.qs.length)return over();s.g={};s.ph='ask';bump();s.at=Math.round(NET.now()+2500);wait(17500,'show',true);sfx('show')},
  act(p,m){const s=G.s;
    if(s.ph==='ask'&&m.a==='c'&&!(p.id in s.g)&&s.qs[s.i].o[m.v]!==undefined){s.g[p.id]={v:m.v,t:Math.max(0,NET.now()-s.at)};if(waitingOn().every(x=>x.id in s.g))this.show()}
    else if(s.ph==='res'&&m.a==='next'&&p.id===G.host)this.next()},
  show(){const s=G.s,q=s.qs[s.i];Object.entries(s.g).forEach(([id,g])=>{g.ok=q.o[g.v]===q.a;g.p=g.ok?Math.round((1000-Math.min(1,g.t/15000)*500)/10)*10:0;by(id).score+=g.p});s.ph='res';bump();sfx(Object.values(s.g).some(g=>g.ok)?'ok':'miss');wait(7000,'next',true)},
  left(){const s=G.s;if(s.ph==='ask'&&waitingOn().every(x=>x.id in s.g))this.show()},
  tv(){const s=G.s,q=s.qs[s.i],r=s.ph==='res';return T.scores(r?Object.keys(s.g).filter(i=>s.g[i].ok):Object.keys(s.g))+T.head(`Question ${s.i+1} of ${s.qs.length}`,r?'':'Answer on your phone')+`<h1 class="ask">${esc(q.q)}</h1><div class="four">${q.o.map((o,i)=>`<div class="${r?(o===q.a?'yes':'nope'):''}" style="--b:${FC[i]}"><i>${FS[i]}</i><b>${esc(o)}</b>${r?`<span>${Object.keys(s.g).filter(id=>s.g[id].v===i).map(id=>`<u style="--c:${by(id).color}">${esc(nm(id))}</u>`).join('')}</span>`:''}</div>`).join('')}</div>`+T.bar()},
  pad(p){const s=G.s,q=s.qs[s.i],g=s.g[p.id];
    if(s.ph==='ask')return g?[txt('Locked in','big'),txt(q.o[g.v],'q')]:[txt(q.q,'q'),btns(q.o.map((o,i)=>B('c',FS[i]+'  '+o,'c'+i,i)),'col tall')];
    return[txt(!g?'Too slow!':g.ok?`+${g.p}`:'Nope','big'),txt(q.a,'ans'),...(p.id===G.host?[btns([B('next','Next','good')])]:[])]}
});
