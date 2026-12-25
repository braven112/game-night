/* Worst Answer Wins: play the card that will make the judge laugh. */
/* the host's own cards live on the TV's browser and are never sent anywhere else */
const house=()=>store.get('gn-house',[]);
/* put cards into the blanks, with a capital letter where a sentence starts */
const fillIn=(t,cards,mark)=>{let i=0;return esc(t).split('____').map((part,n,all)=>{if(n===all.length-1)return part;const c=cards&&cards[i++],start=/(^|[.!?:] )(&quot;)?$/.test(all.slice(0,n+1).join('x'))&&!/: $/.test(part);
  const w=c?String(c).replace(/[.]$/,''):'';return part+(c?(mark?`<u>${esc(start?w[0].toUpperCase()+w.slice(1):w)}</u>`:esc(start?w[0].toUpperCase()+w.slice(1):w)):mark?'<u>&emsp;&emsp;&emsp;&emsp;</u>':'____')}).join('')};
const unesc=t=>t.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
const said=(t,cards)=>unesc(fillIn(t,cards));
const GHOST='ghost',who=id=>id===GHOST?'The Ghost':nm(id);
game('worst',{name:'Worst Answer Wins',tag:'Adults only. Regret nothing.',adult:true,box:'#22191f',min:3,
  how:'A sentence shows up with a blank. Everyone but the judge plays a card to fill it, and the judge picks a favorite. Mixed games add two-blank sentences, stories told one card at a time, and a three-card finale the whole table votes on. You can write your own answer twice a game.',
  art:'<svg viewBox="0 0 80 60"><rect x="16" y="9" width="28" height="40" rx="4" fill="#fff" transform="rotate(-10 30 29)"/><rect x="36" y="10" width="28" height="40" rx="4" fill="#ff5d73" transform="rotate(8 50 30)"/><path d="M42 41l15 2" stroke="#fff" stroke-width="3"/></svg>',
  opts:[{id:'to',l:'First to',v:[[3,'3'],[5,'5'],[7,'7']],d:5},{id:'mix',l:'Rounds',v:[[1,'Mixed'],[0,'Classic only']],d:1},{id:'ghost',l:'The Ghost (plays a random card every round)',v:[[1,'On'],[0,'Off']],d:1}],
  setup(){const n=house();return[txt('Your own cards','h'),txt('Inside jokes, names, anything. They stay on this TV and get shuffled in.','mut'),{i:{a:'!house',ph:'Write an answer card',max:80,btn:'Add card'}},...(n.length?[{more:`Your cards (${n.length})`,blocks:n.map((t,i)=>btns([B('!unhouse','Remove: '+t,'ghost',i)]))}]:[])]},
  start(o){G.s={to:o.to,mix:o.mix,ghost:o.ghost?0:null,hands:{},own:{},used:[],j:-1,n:0};this.next()},
  deal(){const s=G.s;waitingOn().forEach(p=>{const h=s.hands[p.id]||(s.hands[p.id]=[]),no=new Set(Object.values(s.hands).flat());if(h.length>=7)return;
    const mine=shuffle(house().filter(a=>!no.has(a)&&!s.used.includes(a)));if(mine.length&&Math.random()<.5){h.push(mine[0]);s.used.push(mine[0]);no.add(mine[0])}
    h.push(...draw('answers',ANSWERS.filter(a=>!no.has(a)),7-h.length))})},
  next(){const s=G.s,l=waitingOn();if(l.length<3)return this.end('Not enough players left to go on.');
    const won=P().some(p=>p.score>=s.to)||s.ghost>=s.to;if(s.kind==='finale'||won&&!s.mix)return this.end();
    s.n++;this.deal();s.sel={};s.pl={};s.swap={};s.w=null;
    if(won){s.kind='finale';s.judge=null;s.p=draw('finales',FINALES,1)[0];s.need=3}
    else{const all=P();do{s.j=(s.j+1)%all.length}while(!all[s.j].phone||all[s.j].gone);s.judge=all[s.j].id;
      const m=l.length-1;s.kind=!s.mix?'one':['story','one','two','one'][s.n%4];if(s.kind==='story'&&m>6)s.kind='two';
      s.need=s.kind==='two'||s.kind==='story'&&m<=3?2:1;
      if(s.kind==='story')s.p=draw('stories',STORIES,1,x=>x[0])[0];else s.p=s.kind==='two'?draw('pairs',PAIRS,1)[0]:draw('prompts',PROMPTS,1)[0]}
    s.ph='play';bump();wait(s.need>1?120000:90000,'read',true);sfx(s.kind==='one'?'show':'go')},
  end(note){const s=G.s;if(s.ghost===null)return over(null,note);
    const r=[...P(),{id:GHOST,name:'The Ghost',score:s.ghost}].sort((a,b)=>b.score-a.score);r.ties=true;
    over(r[0].id===GHOST&&r[1].score<r[0].score?'The Ghost wins. Shame on all of you.':null,note,r)},
  add(id,t,own){const s=G.s,sel=s.sel[id]||(s.sel[id]=[]);sel.push({t,own});if(sel.length>=s.need){s.pl[id]=sel.map(x=>x.t);delete s.sel[id];if(this.need().every(x=>x.id in s.pl))this.read()}},
  act(p,m){const s=G.s,id=p.id,h=s.hands[id]||[];
    if(s.ph==='play'&&id!==s.judge&&!(id in s.pl)){
      if(m.a==='card'&&h.includes(m.v)){s.hands[id]=h.filter(x=>x!==m.v);this.add(id,m.v)}
      else if(m.a==='own'&&(s.own[id]||0)<2){const t=String(m.v).replace(/\s+/g,' ').trim().slice(0,80);if(!t)return;s.own[id]=(s.own[id]||0)+1;this.add(id,t,true)}
      else if(m.a==='back'&&s.sel[id]?.length){const x=s.sel[id].pop();if(x.own)s.own[id]--;else h.push(x.t)}
      else if(m.a==='fresh'&&!s.swap[id]&&!s.sel[id]?.length){s.swap[id]=1;const no=new Set(Object.values(s.hands).flat());s.hands[id]=draw('answers',ANSWERS.filter(a=>!no.has(a)),h.length)}}
    else if(s.ph==='judge'&&id===s.judge&&m.a==='win'&&s.o[m.v]){snap();this.point(s.o[m.v].id,1);s.w=[s.o[m.v].id];s.wi=[m.v];this.shown()}
    else if(s.ph==='vote'&&m.a==='win'&&s.o[m.v]&&s.o[m.v].id!==id&&!(id in s.v)){s.v[id]=m.v;if(waitingOn().every(x=>x.id in s.v))this.tally()}
    else if(s.ph==='res'&&m.a==='next'&&(id===G.host||id===s.judge))this.next()},
  point(id,n){const p=by(id);if(id===GHOST)G.s.ghost+=n;else if(p)p.score+=n},
  shown(){G.s.ph='res';bump();sfx('win');wait(G.s.kind==='one'?12000:20000,'next',true)},
  need(){return waitingOn().filter(p=>p.id!==G.s.judge)},
  read(){const s=G.s,no=new Set([...Object.values(s.hands).flat(),...Object.values(s.pl).flat()]);let o=Object.entries(s.pl).map(([id,t])=>({id,t}));if(!o.length)return s.kind==='finale'?this.end():this.next();
    const fits=s.kind!=='story'||o.length*s.need<6;if(s.ghost!==null&&fits)o.push({id:GHOST,t:draw('answers',ANSWERS.filter(a=>!no.has(a)),s.kind==='story'?1:s.need)});
    if(s.kind==='story')o=o.flatMap(x=>x.t.map(t=>({id:x.id,t:[t]})));
    s.o=shuffle(o).slice(0,s.kind==='story'?6:99);s.v={};s.ph=s.kind==='finale'?'vote':'judge';bump();if(s.kind==='finale')wait(75000,'tally',true);sfx('go')},
  tally(){const s=G.s,c=s.o.map((_,i)=>Object.values(s.v).filter(v=>v===i).length),top=Math.max(...c);if(!top)return this.end();
    s.wi=c.flatMap((n,i)=>n===top?[i]:[]);s.w=s.wi.map(i=>s.o[i].id);s.w.forEach(id=>this.point(id,2));this.shown()},
  left(id){const s=G.s;delete s.sel[id];if(id===s.judge&&s.ph!=='res')this.next();else if(s.ph==='play'&&this.need().every(x=>x.id in s.pl))this.read();else if(s.ph==='vote'&&waitingOn().every(x=>x.id in s.v))this.tally()},
  /* what one played entry says once its cards are in the blanks */
  text(o,i){const s=G.s;return s.kind==='story'?said(s.p[1][i],o.t):s.kind==='one'?o.t[0]:said(s.p,o.t)},
  tv(){const s=G.s,r=s.ph==='res',play=s.ph==='play',win=r?s.w.map(who).join(' and '):'',ghost=s.ghost===null?'':`<div class="score ghost${r&&s.w.includes(GHOST)?' up':''}" style="--c:#dfe6f5"><span>The Ghost</span><b>${s.ghost}</b></div>`;
    const label={one:`Round ${s.n}`,two:`Round ${s.n} · Two blanks`,story:`Round ${s.n} · Story time`,finale:'The finale · worth 2'}[s.kind]+(s.kind==='finale'?'':` · first to ${s.to}`);
    const right=play?(s.kind==='finale'?'Everyone plays three cards':`${esc(nm(s.judge))} is judging`):s.ph==='vote'?'Vote on your phone':s.ph==='judge'?`${esc(nm(s.judge))} is choosing`:`${esc(win)} ${s.w.length>1?'share it':'takes it'}`;
    const top=T.scores(play?Object.keys(s.pl):s.ph==='vote'?Object.keys(s.v):r?s.w:[],{tag:p=>p.id===s.judge?'Judge':''}).replace(/<\/div>$/,ghost+'</div>')+T.head(label,right);
    if(s.kind==='story')return top+(play?`<div class="slab"><h1>${esc(s.p[0])}</h1><p>Play ${s.need===2?'two cards':'a card'} without seeing the story. This will go badly.</p></div>`:`<div class="tale"><h1>${esc(s.p[0])}</h1>${s.o.map((o,i)=>`<p class="${r?(s.wi.includes(i)?'yes':'nope'):''}">${fillIn(s.p[1][i],o.t,1)}${r?`<em>${esc(who(o.id))}</em>`:''}</p>`).join('')}</div>`)+T.bar();
    const one=s.kind==='one',fin=s.kind==='finale';
    return top+`<div class="worst${one||play?'':' wide'}">${one||fin||play||r?`<div class="pc">${fillIn(s.p,r&&s.o[s.wi[0]].t,1)}</div>`:''}${play?'':`<div class="cards${one?'':' long'}">${s.o.map((o,i)=>r&&i===s.wi[0]?'':`<div>${one?esc(o.t[0]):fin?o.t.map((t,n)=>`<p>${n+1}. ${esc(t)}</p>`).join(''):fillIn(s.p,o.t,1)}${r?`<em>${esc(who(o.id))}${s.wi.includes(i)?' (tied)':''}</em>`:''}</div>`).join('')}</div>`}</div>`+T.bar()},
  pad(p){const s=G.s,id=p.id,j=id===s.judge,sel=(s.sel[id]||[]).map(x=>x.t),story=s.kind==='story';
    if(s.ph==='play'){
      if(j)return[txt("You're the judge",'big'),txt(story?s.p[0]:s.p,'q'),txt(story?"You'll read the whole story out loud once the cards are in.":'Read it out loud. Cards are coming.','mut')];
      if(id in s.pl)return[txt(s.need>1?'Cards played':'Card played','big'),txt(story?s.pl[id].join(' / '):said(s.p,s.pl[id]),'q')];
      const nth=['first','second','third'][sel.length];
      return[...(s.kind==='finale'?[txt('The finale!','big')]:[]),txt(story?`${s.p[0]}: play ${s.need===2?'two cards':'a card'} blind.`:said(s.p,sel),'q'),...(s.need>1?[txt(story?`Pick your ${nth} card.`:`Pick a card for the ${nth} blank.`,'mut')]:[]),...(sel.length?[btns([B('back','Take back: '+sel[sel.length-1],'ghost')])]:[]),
        btns((s.hands[id]||[]).map(t=>B('card',t,'val',t))),...((s.own[id]||0)<2?[txt(`Or write your own (${2-(s.own[id]||0)} left)`,'h'),{i:{a:'own',ph:'Your terrible answer',max:80,btn:'Play it'}}]:[]),...(s.swap[id]||sel.length?[]:[btns([B('fresh','Swap my whole hand','ghost')])])]}
    if(s.ph==='judge')return j?[txt(story?s.p[0]:s.p,'q'),txt(story?'Read the whole story out loud, then pick the best line.':'Read them all out loud, then pick your favorite.','mut'),btns(s.o.map((o,i)=>B('win',this.text(o,i),'val',i)))]:[txt(`${nm(s.judge)} is choosing`,'big'),txt('Look innocent.','mut')];
    if(s.ph==='vote')return id in s.v?[txt('Vote is in','big'),txt(this.text(s.o[s.v[id]]),'q')]:[txt('Vote for the best one','big'),txt("Take turns performing them out loud first. You can't vote for your own.",'mut'),btns(s.o.map((o,i)=>o.id===id?null:B('win',this.text(o),'val',i)).filter(Boolean))];
    return[txt(s.w.includes(id)?(s.kind==='finale'?'You won the finale! +2':'You win the round!'):`${s.w.map(who).join(' and ')} ${s.w.length>1?'share it':'takes it'}`,'big'),txt(this.text(s.o[s.wi[0]],s.wi[0]),'q'),...(id===G.host||j?[btns([B('next',s.kind==='finale'?'Final scores':'Next round','good')])]:[])]}
});
