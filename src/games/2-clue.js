/* Clue Board: pick a square, first buzz answers. */
game('clue',{name:'Clue Board',tag:'Pick a square. Buzz first.',box:'#c8452f',min:1,cats:true,minCats:5,
  how:"Pick a category and a value. Everyone can buzz once the question is up, so be quick. Get it right and you win the points and pick next; get it wrong and you lose them. One square hides a double, and the last question is all about the bet.",
  art:'<svg viewBox="0 0 80 60"><g fill="#fff1d6">'+[0,1,2].map(r=>[0,1,2,3].map(c=>r===1&&c===2?'':`<rect x="${9+c*16}" y="${8+r*15}" width="13" height="12" rx="2"/>`).join('')).join('')+'</g><rect x="39" y="21" width="17" height="16" rx="3" fill="#ffc93c"/></svg>',
  opts:[{id:'size',l:'Board',v:[['q','Quick · 4 by 3'],['m','Regular · 5 by 4'],['f','Full · 6 by 5']],d:'m'},{id:'lv',l:'Questions',v:[[2,'Family friendly'],[3,'Everything']],d:3}],
  start(o){const[nc,nr]={q:[4,3],m:[5,4],f:[6,5]}[o.size],max=MAXG[o.lv],b=bank().filter(q=>q[1]<=max);
    const good=c=>b.filter(q=>q[0]===c).length>=nr;let cs=shuffle(Object.keys(CATS).filter(good));
    const cats=cs.slice(0,nc).map(c=>{const qs=draw('bank',b.filter(q=>q[0]===c),nr*2,q=>q[2]).sort((x,y)=>x[1]-y[1]);return{c,qs:Array.from({length:nr},(_,i)=>qs[Math.min(qs.length-1,i*2)]).map((q,i)=>qs.length>=nr*2?q:qs[i])}});
    const last=draw('bank',b.filter(q=>q[1]>=Math.min(8,max-2)&&q[3].split(' ').length<=3&&!/,| and /.test(q[3])&&!cats.some(c=>c.qs.includes(q))),1,q=>q[2])[0];
    G.s={cats,nr,used:[],dbl:[Math.floor(Math.random()*cats.length),1+Math.floor(Math.random()*(nr-1))].join(),picker:shuffle(waitingOn())[0].id,ph:'pick',last};bump()},
  act(p,m){const s=G.s,me=p.id;
    if(s.ph==='pick'&&me===s.picker&&m.a==='pick'&&!s.used.includes(m.v)){const[c,r]=String(m.v).split(',').map(Number),q=s.cats[c]?.qs[r];if(q)this.open(m.v,c,r,q)}
    else if(s.ph==='buzz'&&m.a==='buzz'&&!s.cur.lock.includes(me)&&!s.bz.some(b=>b.id===me)){const at=Math.max(s.at,Math.min(+m.at||9e15,NET.now()));s.bz.push({id:me,at});if(s.bz.length===1){G.due={at:NET.now()+650,ms:650,fn:'closeBuzz'};sfx('buzz')}}
    else if(s.ph==='ans'&&me===s.judge){if(m.a==='show')s.cur.shown=true;else if(m.a==='ok')this.mark(true);else if(m.a==='no')this.mark(false)}
    else if(s.ph==='show'&&m.a==='next'&&(me===G.host||me===s.picker))this.board();
    else if(s.ph==='bet'&&m.a==='bet'&&!(me in s.bets)){s.bets[me]=Math.max(0,Math.min(this.max(p),Math.round(+m.v)||0));if(waitingOn().every(x=>x.id in s.bets))this.ask()}
    else if(s.ph==='write'&&m.a==='write'&&!(me in s.wr)){s.wr[me]=String(m.v).slice(0,60);if(waitingOn().every(x=>x.id in s.wr))this.mark2()}
    else if(s.ph==='marks'&&me===G.host){if(m.a==='flip'&&m.v in s.ok)s.ok[m.v]=!s.ok[m.v];else if(m.a==='done'){phones().forEach(x=>{const b=s.bets[x.id]||0;x.score+=s.ok[x.id]?b:-b});over()}}},
  max:p=>Math.max(p.score,500),
  open(v,c,r,q){const s=G.s;s.used.push(v);G.undo=null;s.cur={q,c,val:(r+1)*100*(v===s.dbl?2:1),dbl:v===s.dbl,lock:[],shown:false};s.judge=null;
    if(s.cur.dbl){s.by=s.picker;s.judge=pickJudge(s.by);s.ph='ans';bump();sfx('win')}else this.buzzer(Math.min(6000,1200+q[2].split(' ').length*230))},
  buzzer(ms){const s=G.s;s.ph='buzz';s.bz=[];s.by=null;bump();s.at=Math.round(NET.now()+ms);G.fast=true;wait(ms+10000,'closeBuzz',true);sfx('show')},
  closeBuzz(){const s=G.s;G.fast=false;if(!s.bz.length)return this.reveal('Nobody buzzed.');
    s.by=s.bz.sort((a,b)=>a.at-b.at)[0].id;s.judge=pickJudge(s.by,[s.judge,...s.cur.lock,...shuffle(waitingOn()).map(p=>p.id)]);
    s.ph='ans';bump()},
  mark(ok){snap();const s=G.s,c=s.cur,p=by(s.by);p.score+=ok?c.val:-c.val;sfx(ok?'ok':'miss');
    if(ok){s.picker=s.by;return this.reveal(`${p.name} got it! +${c.val}`,true)}
    c.lock=[...new Set([...c.lock,s.by,s.judge])];c.miss=`${p.name} missed it. −${c.val}`;
    if(c.dbl||waitingOn().every(x=>c.lock.includes(x.id)))return this.reveal(c.miss);this.buzzer(1500)},
  reveal(t,ok){const s=G.s;s.msg={t,ok:!!ok};s.ph='show';bump();G.fast=false;wait(9000,'board',true)},
  board(){const s=G.s;if(s.used.length>=s.cats.length*s.nr){s.ph='bet';s.bets={};s.wr={};bump();G.undo=null;if(!s.last)return over();wait(40000,'ask',true);sfx('go');return}
    if(by(s.picker)?.gone)s.picker=waitingOn()[0].id;s.ph='pick';bump()},
  ask(){G.s.ph='write';bump();wait(45000,'mark2',true);sfx('show')},
  mark2(){const s=G.s;s.ok=Object.fromEntries(phones().map(p=>[p.id,!!s.wr[p.id]&&right(s.wr[p.id],s.last[3])]));s.ph='marks';bump()},
  left(id){const s=G.s;if(s.ph==='pick'&&s.picker===id)this.board();else if(s.ph==='ans'&&(s.by===id||s.judge===id)){if(s.by===id)this.reveal(`${nm(id)} left.`);else s.judge=pickJudge(s.by)}
    else if(s.ph==='bet'&&waitingOn().every(x=>x.id in s.bets))this.ask();else if(s.ph==='write'&&waitingOn().every(x=>x.id in s.wr))this.mark2()},
  host(){return G.s.ph==='pick'?[btns([B('skip','Skip to the final question','ghost')])]:[]},
  tv(){const s=G.s,c=s.cur;
    if(s.ph==='pick')return T.scores(s.picker)+`<div class="board" style="--n:${s.cats.length}">${s.cats.map(x=>`<h3>${esc(CATS[x.c])}</h3>`).join('')}${Array.from({length:s.nr},(_,r)=>s.cats.map((x,i)=>s.used.includes(i+','+r)?'<i></i>':`<b>${(r+1)*100}</b>`).join('')).join('')}</div><p class="foot">${esc(nm(s.picker))} picks</p>`;
    if(['bet','write','marks'].includes(s.ph)){const q=s.last,done=Object.keys(s.ph==='bet'?s.bets:s.wr);
      return T.scores(s.ph==='marks'?[]:done)+T.head('Final question',esc(CATS[q[0]]))+(s.ph==='bet'?`<div class="slab"><p>The category is</p><h1>${esc(CATS[q[0]])}</h1><p>How much will you bet? Lock it in on your phone.</p></div>`:card(q,s.ph==='marks'))+(s.ph==='marks'?`<div class="marks">${phones().map(p=>`<div class="${s.ok[p.id]?'ok':'miss'}"><b>${esc(p.name)}</b><span>${esc(s.wr[p.id]||'No answer')}</span><em>${!s.bets[p.id]?'':s.ok[p.id]?'+':'−'}${s.bets[p.id]||0}</em></div>`).join('')}</div>`:T.bar())}
    return T.scores(s.ph==='ans'?s.by:s.ph==='show'?[]:waitingOn().filter(p=>!c.lock.includes(p.id)).map(p=>p.id))+T.head(c.dbl?'Double!':`For ${c.val}`,s.ph==='buzz'?(c.miss?esc(c.miss)+' Anyone else?':'Buzz in!'):s.ph==='ans'?`${esc(nm(s.by))}, what's your answer?`:'')+card(c.q,s.ph==='show',c.val+' points')+(s.ph==='show'?`<div class="res ${s.msg.ok?'ok':'miss'}">${esc(s.msg.t)}</div>`:'')+T.bar()},
  pad(p){const s=G.s,c=s.cur,me=p.id;
    if(s.ph==='pick')return me===s.picker?[txt('Your pick','big'),...s.cats.flatMap((x,i)=>{const b=x.qs.map((_,r)=>i+','+r).filter(v=>!s.used.includes(v)).map(v=>B('pick',String((+v.split(',')[1]+1)*100),'val',v));return b.length?[txt(CATS[x.c],'h'),btns(b,'wrapb')]:[]})]:[txt(`${nm(s.picker)} is picking`,'big'),txt('Thumbs ready.','mut')];
    if(s.ph==='buzz')return c.lock.includes(me)?[txt('Sit this one out','big'),txt("You've already had a look at the answer or a try.",'mut')]:[{buzz:s.at},txt(c.q[2],'q')];
    if(s.ph==='ans'){if(me===s.judge)return[...(me===s.by?[]:[txt(`${nm(s.by)} is answering. You're the judge.`,'h')]),...judgePad(c,c.q,me===s.by,'Did they get it?')];
      return me===s.by?[txt(c.dbl?'You found the double!':"You're in! Say it out loud.",'big'),txt(c.q[2],'q')]:[txt(`${nm(s.by)} ${c.dbl?'found the double':'buzzed first'}`,'big')]}
    if(s.ph==='show')return[txt(s.msg.t,'big'),txt(c.q[3],'ans'),...(me===G.host||me===s.picker?[btns([B('next','Next','good')])]:[])];
    if(s.ph==='bet')return me in s.bets?[txt(`You bet ${s.bets[me]}`,'big')]:[txt('Final question: '+CATS[s.last[0]],'big'),txt(`You have ${p.score}. Bet up to ${this.max(p)}.`,'mut'),btns([...new Set([0,100,Math.round(this.max(p)/200)*100,this.max(p)])].map(v=>B('bet',v===this.max(p)?`All of it: ${v}`:String(v),'val',v)),'wrapb'),{i:{a:'bet',ph:'Another amount',num:1,max:5,btn:'Bet'}}];
    if(s.ph==='write')return me in s.wr?[txt('Locked in','big'),txt(s.wr[me],'q')]:[txt(s.last[2],'q'),{i:{a:'write',ph:'Your answer',btn:'Lock it in'}}];
    return me===G.host?[txt(s.last[3],'ans'),txt('Fix any that were marked wrong, then show the scores.','mut'),btns(phones().map(x=>({a:'flip',v:x.id,k:s.ok[x.id]?'on':'tog',l:`${s.ok[x.id]?'✓':'✗'} ${x.name}: ${s.wr[x.id]||'no answer'}`}))),btns([B('done','Show the final scores','good')])]:[txt(s.last[3],'ans'),txt(s.ok[me]?'You got it!':'Not this time.','big')]}
});
{const g=GAMES.clue,a=g.act;g.act=function(p,m){if(m.a==='skip'&&p.id===G.host&&G.s.ph==='pick'){G.s.used=Array(99).fill('');return this.board()}return a.call(this,p,m)}}
