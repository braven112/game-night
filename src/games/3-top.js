/* Top Answers: guess what most people would say. */
const TOPPTS=[40,30,20,15,10,5];
game('top',{name:'Top Answers',tag:'Think like everybody else.',box:'#d98a12',min:1,
  how:"Everyone types an answer at the same time. The more obvious it is, the more it's worth. You get three guesses at each board. The rankings are our best guess, not a real survey.",
  art:'<svg viewBox="0 0 80 60" fill="#fff6dc"><rect x="8" y="8" width="64" height="11" rx="3"/><rect x="8" y="24" width="48" height="11" rx="3"/><rect x="8" y="40" width="30" height="11" rx="3"/></svg>',
  opts:[{id:'n',l:'Boards',v:[[2,'2'],[3,'3'],[5,'5']],d:3}],
  start(o){G.s={qs:draw('top',TOP,o.n,x=>x[0]),i:-1};this.board()},
  board(){const s=G.s;s.i++;if(s.i>=s.qs.length)return over();s.open=[];s.goes=0;this.go()},
  go(){const s=G.s;s.goes++;s.g={};s.ph='write';bump();wait(35000,'show',true);sfx('show')},
  act(p,m){const s=G.s;
    if(s.ph==='write'&&m.a==='g'&&!(p.id in s.g)){s.g[p.id]=String(m.v).slice(0,40);if(waitingOn().every(x=>x.id in s.g))this.show()}
    else if(m.a==='next'&&p.id===G.host){if(s.ph==='res')this.after();else if(s.ph==='end')this.board()}
    else if(s.ph==='end'&&m.a==='give'&&p.id===G.host){const[id,i]=m.v,x=by(id);if(x&&TOPPTS[i]&&!s.given.includes(id)){x.score+=TOPPTS[i];s.given.push(id);sfx('ok')}}},
  show(){const s=G.s,ans=s.qs[s.i][1];s.r=phones().filter(p=>p.id in s.g).map(p=>{const i=ans.findIndex(a=>a.some(w=>near(s.g[p.id],w))),old=s.open.includes(i),v=i<0||old?0:TOPPTS[i];p.score+=v;return{id:p.id,g:s.g[p.id],i,v,old}});
    s.last=s.r.filter(x=>x.i<0);s.missed=(s.goes>1?s.missed:[]).concat(s.last);s.r.forEach(x=>{if(x.i>=0&&!s.open.includes(x.i))s.open.push(x.i)});
    s.ph='res';bump();sfx(s.r.some(x=>x.v)?'ok':'miss');wait(9000,'after',true)},
  after(){const s=G.s;if(s.goes<3&&s.open.length<s.qs[s.i][1].length)return this.go();s.ph='end';s.given=[];bump();wait(20000,'board',true)},
  left(){const s=G.s;if(s.ph==='write'&&waitingOn().every(x=>x.id in s.g))this.show()},
  tv(){const s=G.s,[q,a]=s.qs[s.i],end=s.ph==='end';return T.scores(s.ph==='write'?Object.keys(s.g):[])+T.head(`Board ${s.i+1} of ${s.qs.length}`,end?"That's the board":`Guess ${s.goes} of 3`)+`<h1 class="ask">${esc(q)}</h1><div class="top">${a.map((x,i)=>{const o=s.open.includes(i);return`<div class="${o?'on':end?'late':''}"><i>${i+1}</i><b>${o||end?esc(x[0]):''}</b><em>${o||end?TOPPTS[i]:''}</em></div>`}).join('')}</div>`+(s.ph==='res'?`<div class="guesses">${s.r.map(x=>`<span class="${x.v?'ok':'miss'}" style="--c:${by(x.id)?.color}"><b>${esc(nm(x.id))}</b> ${esc(x.g)} <em>${x.v?'+'+x.v:x.old?'already up':'0'}</em></span>`).join('')}</div>`:'')+T.bar()},
  pad(p){const s=G.s,q=s.qs[s.i],host=p.id===G.host;
    if(s.ph==='write')return p.id in s.g?[txt('Locked in','big'),txt(s.g[p.id],'q')]:[txt(q[0],'q'),{i:{a:'g',ph:'Your answer',max:40,btn:'Lock it in'}}];
    if(s.ph==='res'){const r=s.r.find(x=>x.id===p.id);return[txt(!r?'No guess':r.v?`+${r.v}`:r.old?'Already on the board':'Not up there','big'),...(host?[btns([B('next','Next','good')])]:[])]}
    return host?[btns([B('next','Next board','good')]),...(s.missed.length?[txt('Think a miss should have counted? Pick the answer it matches.','mut')]:[]),...s.missed.filter(x=>!s.given.includes(x.id)).map(x=>({more:`${nm(x.id)}: ${x.g}`,blocks:[btns(q[1].map((a,i)=>B('give',`${a[0]} (+${TOPPTS[i]})`,'ghost',[x.id,i])))]}))]:[txt("That's the board",'big')]}
});
