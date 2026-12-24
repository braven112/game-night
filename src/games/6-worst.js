/* Worst Answer Wins: play the card that will make the judge laugh. */
/* the host's own cards live on the TV's browser and are never sent anywhere else */
const house=()=>store.get('gn-house',[]);
game('worst',{name:'Worst Answer Wins',tag:'Adults only. Regret nothing.',adult:true,box:'#22191f',min:3,
  how:'A sentence shows up with a blank. Everyone but the judge plays a card from their hand to fill it, and the judge picks a favorite. You can also write your own answer twice a game. A new judge every round. First to the target wins.',
  art:'<svg viewBox="0 0 80 60"><rect x="16" y="9" width="28" height="40" rx="4" fill="#fff" transform="rotate(-10 30 29)"/><rect x="36" y="10" width="28" height="40" rx="4" fill="#ff5d73" transform="rotate(8 50 30)"/><path d="M42 41l15 2" stroke="#fff" stroke-width="3"/></svg>',
  opts:[{id:'to',l:'First to',v:[[3,'3'],[5,'5'],[7,'7']],d:5}],
  setup(){const n=house();return[txt('Your own cards','h'),txt('Inside jokes, names, anything. They stay on this TV and get shuffled in.','mut'),{i:{a:'!house',ph:'Write an answer card',max:80,btn:'Add card'}},...(n.length?[{more:`Your cards (${n.length})`,blocks:n.map((t,i)=>btns([B('!unhouse','Remove: '+t,'ghost',i)]))}]:[])]},
  start(o){G.s={to:o.to,hands:{},own:{},used:[],j:-1,n:0};this.next()},
  next(){const s=G.s,l=waitingOn();const w=P().find(p=>p.score>=s.to);if(w)return over();if(l.length<3)return over(null,'Not enough players left to go on.');
    s.n++;const all=P();do{s.j=(s.j+1)%all.length}while(!all[s.j].phone||all[s.j].gone);s.judge=all[s.j].id;s.p=draw('prompts',PROMPTS,1)[0];
    const held=()=>new Set(Object.values(s.hands).flat());l.forEach(p=>{const h=s.hands[p.id]||(s.hands[p.id]=[]),no=held();if(h.length<7){const mine=shuffle(house().filter(a=>!no.has(a)&&!s.used.includes(a)));if(mine.length&&Math.random()<.5){h.push(mine[0]);s.used.push(mine[0]);no.add(mine[0])}h.push(...draw('answers',ANSWERS.filter(a=>!no.has(a)),7-h.length))}});
    s.pl={};s.swap={};s.ph='play';bump();wait(90000,'read',true);sfx('show')},
  act(p,m){const s=G.s,id=p.id,h=s.hands[id]||[];
    if(s.ph==='play'&&id!==s.judge&&!(id in s.pl)){
      if(m.a==='card'&&h.includes(m.v)){s.pl[id]=m.v;s.hands[id]=h.filter(x=>x!==m.v);if(this.need().every(x=>x.id in s.pl))this.read()}
      else if(m.a==='own'&&(s.own[id]||0)<2){const t=String(m.v).replace(/\s+/g,' ').trim().slice(0,80);if(!t)return;s.own[id]=(s.own[id]||0)+1;s.pl[id]=t;if(this.need().every(x=>x.id in s.pl))this.read()}
      else if(m.a==='fresh'&&!s.swap[id]){s.swap[id]=1;const no=new Set(Object.values(s.hands).flat());s.hands[id]=draw('answers',ANSWERS.filter(a=>!no.has(a)),h.length)}}
    else if(s.ph==='judge'&&id===s.judge&&m.a==='win'&&s.o[m.v]){snap();s.w=s.o[m.v];const w=by(s.w.id);if(w)w.score++;s.ph='res';bump();sfx('win');wait(12000,'next',true)}
    else if(s.ph==='res'&&m.a==='next'&&(id===G.host||id===s.judge))this.next()},
  need(){return waitingOn().filter(p=>p.id!==G.s.judge)},
  read(){const s=G.s;s.o=shuffle(Object.entries(s.pl).map(([id,t])=>({id,t})));if(!s.o.length)return this.next();s.ph='judge';bump();sfx('go')},
  left(id){const s=G.s;if(id===s.judge&&s.ph!=='res')this.next();else if(s.ph==='play'&&this.need().every(x=>x.id in s.pl))this.read()},
  tv(){const s=G.s,r=s.ph==='res';return T.scores(s.ph==='play'?Object.keys(s.pl):r?s.w.id:[],{tag:p=>p.id===s.judge?'Judge':''})+T.head(`Round ${s.n} · first to ${s.to}`,s.ph==='play'?`${esc(nm(s.judge))} is judging`:s.ph==='judge'?`${esc(nm(s.judge))} is choosing`:`${esc(nm(s.w.id))} takes it`)+`<div class="worst"><div class="pc">${GAMES.bluff.line(s.p,r&&s.w.t.replace(/\.$/,''))}</div>${s.ph==='play'?'':`<div class="cards">${(r?s.o.filter(o=>o.id!==s.w.id):s.o).map(o=>`<div>${esc(o.t)}${r?`<em>${esc(nm(o.id))}</em>`:''}</div>`).join('')}</div>`}</div>`+T.bar()},
  pad(p){const s=G.s,id=p.id,j=id===s.judge;
    if(s.ph==='play')return j?[txt("You're the judge",'big'),txt(s.p,'q'),txt('Read it out loud. Cards are coming.','mut')]:id in s.pl?[txt('Card played','big'),txt(s.pl[id],'q')]:[txt(s.p,'q'),btns((s.hands[id]||[]).map(t=>B('card',t,'val',t))),...((s.own[id]||0)<2?[txt(`Or write your own (${2-(s.own[id]||0)} left)`,'h'),{i:{a:'own',ph:'Your terrible answer',max:80,btn:'Play it'}}]:[]),...(s.swap[id]?[]:[btns([B('fresh','Swap my whole hand','ghost')])])];
    if(s.ph==='judge')return j?[txt(s.p,'q'),txt('Read them all out loud, then pick your favorite.','mut'),btns(s.o.map((o,i)=>B('win',o.t,'val',i)))]:[txt(`${nm(s.judge)} is choosing`,'big'),txt('Look innocent.','mut')];
    return[txt(s.w.id===id?'You win the round!':`${nm(s.w.id)} takes it`,'big'),txt(s.w.t,'q'),...(id===G.host||j?[btns([B('next','Next round','good')])]:[])]}
});
