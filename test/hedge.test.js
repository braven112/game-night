import test from 'node:test';import assert from 'node:assert';import fs from 'node:fs';
const H=new Function(fs.readFileSync(new URL('../src/hedge-world.js',import.meta.url),'utf8')+';return HEDGE')();
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const ways=(w,i)=>[0,1,2,3].filter(d=>H.can(w,i,d));
test('every garden is joined up, mirrored and has no dead ends, and its sides open only in matching pairs',()=>{
  for(let s=0;s<300;s++)for(const[n,m]of[[7,6],[11,6],[13,7]]){const w=H.maze(n,m,rng(s));
    assert.ok(H.far(w,[0]).every(d=>d<99));
    for(let i=0;i<n*m;i++){const x=i%n,y=Math.floor(i/n);assert.ok(ways(w,i).length>=2);
      for(const d of ways(w,i)){const j=H.go(w,i,d);assert.ok(H.can(w,j,(d+2)%4));if(d===3&&!x||d===1&&x===n-1)assert.ok(w.sides.includes(y)&&Math.floor(j/n)===y);else assert.equal(Math.abs(j%n-x)+Math.abs(Math.floor(j/n)-y),1);assert.ok(j>=0&&j<n*m);
        assert.ok(H.can(w,y*n+n-1-x,d%2?(d+2)%4:d))}}}
});
test('nobody can be cornered: several separate routes across, two side openings, and no part with a single way in',()=>{
  for(let s=0;s<100;s++)for(const[n,m]of[[7,6],[7,11],[9,8],[11,6],[13,7]]){const w=H.maze(n,m,rng(s));
    assert.ok(H.across(w)>=Math.min(4,Math.floor(m/2)));assert.equal(new Set(w.sides).size,2);
    w.sides.forEach(y=>{w.open[y*n]&=~8;w.open[y*n+n-1]&=~2}); // true even without the side openings
    for(let v=0;v<n*m;v++)assert.equal(H.pocket(w,v),null)}
});
test('going out one side comes back in at the other, and a catch works across the gap',()=>{
  const{w,a,b}=lane();w.open[14]|=8;w.open[20]|=2;b.at=20;H.steer(w,a,3);const ev=[];let x=H.pos(w,a)[0];
  for(let i=0;i<30&&!ev.length;i++){ev.push(...H.step(w,1/60));if(!a.out){const nx=H.pos(w,a)[0];assert.ok(nx<x||nx>5);x=nx}}
  assert.equal(ev[0]?.e,'caught');
});
test('everyone is a raccoon exactly once a lap, and chasers slow down when they outnumber them',()=>{
  for(let n=1;n<=12;n++){const ids=Array.from({length:n},(_,i)=>i),p=H.plan(ids);
    assert.deepEqual(p.flat().sort((a,b)=>a-b),ids);
    assert.ok(p.length<=5);for(const g of p){const c=n-g.length;assert.ok(g.length>=1);assert.ok(n<3||c/g.length<=4);
      if(c/g.length>2)assert.ok(H.chaserSpeed(c,g.length)<H.chaserSpeed(c,c/2))}
    assert.equal(H.plan(ids,2).length,p.length*2)}
});
const lane=()=>{const w=H.make(7,6,[{id:'a',role:'r'},{id:'b',role:'g'}],1,rng(1));w.fruit=[{at:41}];w.lamps=[41];
  w.open=w.open.map((_,i)=>{const x=i%7,y=Math.floor(i/7);return(y>0?1:0)|(x<6?2:0)|(y<5?4:0)|(x>0?8:0)});
  const[a,b]=w.who;Object.assign(a,{at:14,safe:0});Object.assign(b,{at:41,safe:0});return{w,a,b}};
test('a turn asked for early waits for the corner, and one a little late still counts',()=>{
  let{w,a}=lane();H.steer(w,a,1);H.step(w,.2);H.steer(w,a,2);          // early: the next corner also opens down
  for(let i=0;i<25;i++)H.step(w,1/60);assert.equal(a.d,2);assert.equal(a.at%7,1);
  ({w,a}=lane());w.open[15]&=~4;w.open[22]&=~1;H.steer(w,a,1);H.step(w,.09);H.steer(w,a,2);assert.equal(a.d,2);assert.equal(a.at,14); // late: the next corner has no way down
  ({w,a}=lane());H.steer(w,a,1);H.step(w,.1);H.steer(w,a,2);assert.equal(a.at,14);assert.equal(a.d,2);                             // late, though the next corner has one too
  ({w,a}=lane());H.steer(w,a,1);H.step(w,.2);const x=H.pos(w,a)[0];H.steer(w,a,3);H.step(w,.05);assert.ok(H.pos(w,a)[0]<x);         // turning back is instant
});
test('bends are followed, choices are not, and an old swipe is forgotten',()=>{
  let{w,a}=lane();const only=(i,...ds)=>w.open[i]=ds.reduce((o,d)=>o|1<<d,0);
  only(15,3,2);H.steer(w,a,1);for(let i=0;i<35;i++)H.step(w,1/60);assert.equal(a.d,2);assert.equal(a.at%7,1); // a bend
  ({w,a}=lane());w.open[15]=1|4|8;H.steer(w,a,1);for(let i=0;i<60;i++)H.step(w,1/60);assert.equal(a.d,null);assert.equal(a.at,15); // up or down: wait
  ({w,a}=lane());[14,15,16,17,18].forEach(i=>w.open[i]&=~4);H.steer(w,a,1);H.step(w,1/60);H.steer(w,a,2);for(let i=0;i<130;i++)H.step(w,1/60);assert.equal(a.d,1);
});
test('a gnome catches a raccoon, but the porch light turns the tables',()=>{
  let{w,a,b}=lane();b.at=15;H.steer(w,b,3);let ev=[];for(let i=0;i<30;i++)ev.push(...H.step(w,1/60));
  assert.equal(ev.filter(e=>e.e==='caught').length,1);assert.equal(b.pts,H.PTS.CATCH);assert.ok(a.out>0);
  for(let i=0;i<200;i++)H.step(w,1/60);assert.equal(a.out,0);
  ({w,a,b}=lane());b.at=16;w.lamps=[15,41];H.steer(w,a,1);ev=[];for(let i=0;i<50;i++)ev.push(...H.step(w,1/60));
  assert.deepEqual(ev.map(e=>e.e),['light','topple']);assert.equal(a.pts,H.PTS.TOPPLE);assert.ok(b.out>0);
});
test('eating every berry clears the garden, and the pear is optional',()=>{
  const{w,a}=lane();w.fruit=[{at:15},{at:40,pear:true}];H.steer(w,a,1);const ev=[];for(let i=0;i<30;i++)ev.push(...H.step(w,1/60));
  assert.deepEqual(ev.map(e=>e.e),['nom','clear']);assert.equal(a.pts,H.PTS.BERRY+H.PTS.CLEAR);
});
test('every garden has porch lights, and one comes back after the last is used',()=>{
  for(let l=1;l<12;l++)assert.ok(H.make(11,6,[{id:'a',role:'r'},{id:'b',role:'g'}],l,rng(l)).lamps.length>=2);
  const{w,a}=lane();a.at=0;w.lamps=[0];H.step(w,1/60);assert.equal(w.lamps.length,0);for(let i=0;i<800;i++){a.safe=9;H.step(w,1/60)}assert.equal(w.lamps.length,1);
});
test('gardens get harder, and whole runs end cleanly for 1 to 12 players, even after a save and reload',()=>{
  for(let l=1;l<7;l++)assert.ok(H.chaserSpeed(4,2,l+1)>H.chaserSpeed(4,2,l));
  for(let n=2;n<=12;n++){const r=rng(n),run=H.plan([...Array(n).keys()])[0];let who=[...Array(n).keys()].map(id=>({id,role:run.includes(id)?'r':'g',ai:true,lives:3})),over=false;
    for(let l=1;l<40&&!over;l++){let w=H.make(13,7,who,l,r),on=true;
      for(let i=0;i<60*400&&on;i++){for(const v of H.step(w,1/60,r)){if(v.e==='end')over=true;if(v.e==='end'||v.e==='clear')on=false}if(i===600)w=JSON.parse(JSON.stringify(w));
        for(const e of w.who){assert.ok(e.at>=0&&e.at<91);if(e.d!==null)assert.ok(H.can(w,e.at,e.d));assert.ok(e.p>=0&&e.p<=1)}}
      assert.ok(!on,`${n} players: garden ${l} never ended`);who=w.who}
    assert.ok(over)}
});
test('a knocked-over gnome stays out, then needs a moment before it can catch anyone',()=>{
  const{w,a,b}=lane();b.at=15;w.stone=2;H.steer(w,a,1);let t=0;const ev=[];while(!b.out)H.step(w,1/60);
  while(b.out){H.step(w,1/60);t+=1/60}assert.ok(Math.abs(t-H.GNOME_BACK)<.1);assert.equal(b.at,w.home);
  Object.assign(a,{at:w.home,d:null,p:0,want:null,safe:0});for(let i=0;i<H.GRACE*60-3;i++)ev.push(...H.step(w,1/60));assert.deepEqual(ev,[]);
  for(let i=0;i<6;i++)ev.push(...H.step(w,1/60));assert.equal(ev[0]?.e,'caught');
});
const swipeReader=new Function(fs.readFileSync(new URL('../src/swipe.js',import.meta.url),'utf8')+';return swipeReader')();
const swipe=pts=>{const r=swipeReader(),out=[];r.start(...pts[0]);pts.slice(1).forEach(p=>{const d=r.move(...p);if(d!==null)out.push(d)});return out};
test('swipes are read the way they were meant',()=>{
  assert.deepEqual(swipe([[0,0],[15,2],[40,8],[62,18],[74,32],[78,46]]),[1]);      // right, curling down at the end
  assert.deepEqual(swipe([[0,0],[6,-5],[14,-9],[34,-14]]),[1]);                    // starts off diagonal
  assert.deepEqual(swipe([[0,0],[20,0],[40,2],[43,14],[44,34],[44,60]]),[1,2]);    // a real corner
  assert.deepEqual(swipe([[0,0],[30,0],[60,0],[40,0],[20,0]]),[1,3]);              // straight back
  assert.deepEqual(swipe([[0,0],[4,3],[7,2]]),[]);                                 // a tap
});
