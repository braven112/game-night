/* Know It or Lose It: teams take turns, easy questions cost more. From Shawn Huber's game. */
const pen=g=>g<=1?8:g<=3?7:g<=5?6:g<=7?5:g<=9?4:g<=12?3:2;
const gradeName=g=>g<=0?'Kindergarten':g>=13?'Beyond school':'Grade '+g;
const card=(q,ans,extra)=>`<div class="icard"><div class="meta"><span>${esc(CATS[q[0]])} · ${gradeName(q[1])}</span><span class="cost">${extra||''}</span></div><p class="q">${esc(q[2])}</p>${ans?`<div class="ans"><b>${esc(q[3])}</b>${q[4]?`<p>${esc(q[4])}</p>`:''}</div>`:''}</div>`;
const judgePad=(s,q,self,lbl,more=[])=>self&&!s.shown?[txt(q[2],'q'),txt('Say your answer, then check it.','mut'),btns([B('show','Show the answer','good'),...more])]
  :[txt(q[2],'q'),txt(q[3],'ans'),...(q[4]?[txt(q[4],'mut')]:[]),txt(lbl,'mut'),btns([B('ok','✓ Got it','good'),B('no','✗ Missed it','bad')],'two'),...(more.length?[btns(more)]:[])];
game('know',{name:'Know It or Lose It',tag:'You should have known that.',box:'#2f6b4f',min:1,noPhone:true,cats:true,
  how:"Take turns. Miss a question and you lose its points, and easy ones cost the most. When someone hits zero, the round finishes and the most points left wins.",
  art:'<svg viewBox="0 0 80 60"><rect x="12" y="10" width="56" height="40" rx="4" fill="#fffaf0" transform="rotate(-5 40 30)"/><path d="M13 23l55-5" stroke="#d9485f" stroke-width="2.5"/><text x="40" y="45" text-anchor="middle" font-family="Titan One" font-size="24" fill="#1d2a33">?</text></svg>',
  opts:[{id:'pts',l:'Starting points',v:[[20,'Quick · 20'],[30,'Standard · 30'],[50,'Long · 50']],d:30}],
  start(o){P().forEach(p=>p.score=o.pts);G.s={start:o.pts,up:P()[0].id,round:1,out:[],sd:null,got:0};this.deal()},
  deal(){const s=G.s,p=by(s.up);let l=bank().filter(q=>q[1]<=MAXG[p.lv]);if(!l.length)l=Q.filter(q=>q[1]<=MAXG[p.lv]);
    s.q=draw('bank',l,1,q=>q[2])[0];s.ph='ask';s.shown=false;s.res=null;s.judge=pickJudge(s.up);bump();sfx('show')},
  act(p,m){const s=G.s,host=p.id===G.host,j=p.id===s.judge;
    if(s.ph==='ask'&&j){if(m.a==='show')s.shown=true;else if(m.a==='ok')this.mark(true);else if(m.a==='no')this.mark(false);
      else if(m.a==='swap')this.deal();else if(m.a==='kill'){store.set('gn-hidden',[...hiddenQ(),s.q[2]]);this.deal()}}
    else if(s.ph==='res'&&m.a==='next'&&(host||j))this.next()},
  mark(ok){snap();const s=G.s,p=by(s.up),v=pen(s.q[1]);
    if(ok)s.got++;
    if(s.sd){s.sd.res[s.up]=ok;s.res={ok,t:ok?`${p.name} got it!`:`${p.name} missed it.`}}
    else if(ok)s.res={ok,t:`${p.name} got it! Points safe.`};
    else{p.score=Math.max(0,p.score-v);if(!p.score)s.out.push(p.id);s.res={ok,t:p.score?`Missed: −${v}. ${p.name} has ${p.score} left.`:`${p.name} is out of points!`}}
    s.ph='res';bump();sfx(ok?'ok':'miss')},
  next(){const s=G.s,all=P().filter(p=>!p.gone);
    if(s.sd){const d=s.sd;d.i++;if(d.i<d.alive.length){s.up=d.alive[d.i];return this.deal()}
      const got=d.alive.filter(i=>d.res[i]);if(got.length&&got.length<d.alive.length)d.alive=got;
      if(d.alive.length===1){const w=by(d.alive[0]);return over(`${w.name} wins!`,'Won in sudden death.',[w,...P().filter(p=>p!==w).sort((a,b)=>b.score-a.score)])}
      d.i=0;d.res={};s.up=d.alive[0];return this.deal()}
    const o=P(),i=o.findIndex(p=>p.id===s.up);let j=i+1;while(j<o.length&&(s.out.includes(o[j].id)||o[j].gone))j++;
    if(j<o.length){s.up=o[j].id;return this.deal()}
    if(s.out.length||!all.length){if(o.length===1)return over(`${s.got} right!`,`You lasted ${s.round} questions.`);
      const top=Math.max(...o.map(p=>p.score)),t=all.filter(p=>p.score===top);
      if(t.length>1){s.sd={alive:t.map(p=>p.id),i:0,res:{}};s.up=t[0].id;return this.deal()}return over()}
    s.round++;s.up=o.find(p=>!p.gone).id;this.deal()},
  left(id){const s=G.s;if(s.sd){s.sd.alive=s.sd.alive.filter(x=>x!==id||x===s.up)}if(s.judge===id)s.judge=pickJudge(s.up);if(s.up===id)this.next()},
  tv(){const s=G.s,solo=P().length===1;return T.scores(s.up,{out:s.sd?P().filter(p=>!s.sd.alive.includes(p.id)).map(p=>p.id):s.out,tag:p=>LV[p.lv]})+T.head(s.sd?'Sudden death':solo?`${s.got} right so far`:'Round '+s.round,`${esc(nm(s.up))} is up${s.out.length&&!s.sd?' · last turns':''}`)+card(s.q,s.ph==='res',s.sd?'':`Miss it: −${pen(s.q[1])}`)+(s.res?`<div class="res ${s.res.ok?'ok':'miss'}">${esc(s.res.t)}</div>`:'')},
  pad(p){const s=G.s,j=p.id===s.judge,up=p.id===s.up;
    if(s.ph==='res')return[txt(s.res.t,'big'),...(j||p.id===G.host?[btns([B('next','Next','good')])]:[])];
    if(j)return[...(up?[]:[txt(`${nm(s.up)} is answering. You're the judge.`,'h')]),...judgePad(s,s.q,up,'Did they get it? A pass counts as a miss.',[B('swap','Different question','ghost'),B('kill','Never show this one again','ghost')])];
    return up?[txt("You're up!",'big'),txt(s.q[2],'q'),txt(`Say it out loud. ${nm(s.judge)} is judging.`,'mut')]:[txt(`${nm(s.up)} is up`,'big'),txt('No helping.','mut')]}
});
