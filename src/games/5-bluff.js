/* Big Bluff: write a fake answer, then spot the truth. */
game('bluff',{name:'Big Bluff',tag:'Make it up. Make them believe it.',box:'#8e3570',min:2,
  how:'A strange but true fact shows up with a piece missing. Everyone writes a believable fake, then everyone votes for the truth. Finding the truth is worth 1,000 points, and each person you fool is worth 500.',
  art:'<svg viewBox="0 0 80 60"><path d="M12 16q28-14 56 0 0 32-28 38-28-6-28-38z" fill="#ffd9ee"/><path d="M22 27q7-7 14 0-7 5-14 0zM44 27q7-7 14 0-7 5-14 0z" fill="#8e3570"/><path d="M30 41q10 7 20-2" fill="none" stroke="#8e3570" stroke-width="3" stroke-linecap="round"/></svg>',
  opts:[{id:'n',l:'Rounds',v:[[4,'4'],[6,'6'],[8,'8']],d:6}],
  start(o){G.s={qs:draw('bluff',BLUFF,o.n,x=>x[0]),i:-1};this.next()},
  next(){const s=G.s;s.i++;if(s.i>=s.qs.length)return over();s.lie={};s.no={};s.ph='write';bump();wait(75000,'vote',true);sfx('show')},
  act(p,m){const s=G.s,q=s.qs[s.i],id=p.id;
    if(s.ph==='write'&&!(id in s.lie)){let v=null;
      if(m.a==='lie'){v=String(m.v).replace(/\s+/g,' ').trim().slice(0,45);if([q[1],...(q[3]||[])].some(t=>near(v,t))){s.no[id]=(s.no[id]||0)+1;return}}
      else if(m.a==='auto')v=q[2].find(x=>!Object.values(s.lie).includes(x))||q[2][0];
      if(!v)return;s.lie[id]=v;if(waitingOn().every(x=>x.id in s.lie))this.vote()}
    else if(s.ph==='vote'&&m.a==='v'&&!(id in s.v)){const o=s.o[m.v];if(!o||o.by.includes(id))return;s.v[id]=m.v;if(waitingOn().every(x=>x.id in s.v))this.show()}
    else if(s.ph==='res'&&m.a==='next'&&id===G.host)this.next()},
  vote(){const s=G.s,q=s.qs[s.i],o=[{t:q[1],by:[],real:true}];
    Object.entries(s.lie).forEach(([id,t])=>{const x=o.find(y=>!y.real&&near(y.t,t));x?x.by.push(id):o.push({t,by:[id]})});
    q[2].forEach(t=>{if(o.length<Math.max(4,Object.keys(s.lie).length+1)&&!o.some(x=>near(x.t,t)))o.push({t,by:[],house:true})});
    s.o=shuffle(o);s.v={};s.ph='vote';bump();wait(45000,'show',true);sfx('go')},
  show(){const s=G.s;Object.entries(s.v).forEach(([id,i])=>{const o=s.o[i];if(o.real)by(id).score+=1000;else o.by.forEach(a=>{const x=by(a);if(x)x.score+=500})});s.ph='res';bump();sfx('win');wait(18000,'next',true)},
  left(){const s=G.s;if(s.ph==='write'&&waitingOn().every(x=>x.id in s.lie))this.vote();else if(s.ph==='vote'&&waitingOn().every(x=>x.id in s.v))this.show()},
  line:(t,x)=>esc(t).replace('____',`<u>${x?esc(x):'&emsp;&emsp;&emsp;&emsp;'}</u>`),
  tv(){const s=G.s,q=s.qs[s.i],r=s.ph==='res';return T.scores(Object.keys(s.ph==='write'?s.lie:s.ph==='vote'?s.v:{}))+T.head(`Round ${s.i+1} of ${s.qs.length}`,s.ph==='write'?'Write a fake answer':s.ph==='vote'?'Which one is true?':'The truth')+`<h1 class="ask">${this.line(q[0],r&&q[1])}</h1>`+(s.ph==='write'?'':`<div class="lies">${s.o.map((o,i)=>{const f=r?Object.keys(s.v).filter(id=>s.v[id]===i):[];return`<div class="${r?(o.real?'yes':'nope'):''}"><b>${esc(o.t)}</b>${r?`<em>${o.real?'True!':o.house?'Our bluff':'By '+o.by.map(x=>esc(nm(x))).join(' and ')}</em>`:''}${f.length?T.who(f,o.real?'found it':'fell for it'):''}</div>`}).join('')}</div>`)+T.bar()},
  pad(p){const s=G.s,q=s.qs[s.i],id=p.id;
    if(s.ph==='write')return id in s.lie?[txt('Bluff locked in','big'),txt(s.lie[id],'q')]:[txt(q[0],'q'),...(s.no[id]?[txt("That's too close to the truth! Write something else.",'warn')]:[]),{i:{a:'lie',ph:'Your fake answer',max:45,btn:'Lock it in'}},btns([B('auto','Make one up for me','ghost')])];
    if(s.ph==='vote')return id in s.v?[txt('Vote is in','big'),txt(s.o[s.v[id]].t,'q')]:[txt('Which one is true?','big'),btns(s.o.map((o,i)=>o.by.includes(id)?null:B('v',o.t,'val',i)).filter(Boolean))];
    const got=s.o[s.v[id]]?.real,fool=Object.values(s.v).filter(i=>s.o[i].by.includes(id)).length;
    return[txt(got?'You found it! +1,000':'The truth: '+q[1],'big'),...(fool?[txt(`You fooled ${fool}: +${(fool*500).toLocaleString('en-US')}`,'ans')]:[]),...(id===G.host?[btns([B('next','Next','good')])]:[])]}
});
