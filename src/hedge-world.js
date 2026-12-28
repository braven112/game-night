/* ---- Porch Light Panic's garden: the maze, who moves where, and the computer players. No drawing, so it can be tested ----
   The garden is a grid of spots. open[i] holds the ways out of spot i, one bit per direction: 0 up, 1 right, 2 down, 3 left.
   A runner (role 'r', a raccoon) or chaser (role 'g', a gnome) is at spot `at`, `p` of the way (0 to 1) toward direction `d`. */
const HEDGE=(()=>{
  const DX=[0,1,0,-1],DY=[-1,0,1,0],opp=d=>(d+2)%4;
  const SPEED=2.4,PEAR=30,BERRY=10,CATCH=150,ASSIST=50,TOPPLE=30,CLEAR=100,LAMP_BACK=12,BACK=3,SAFE=1.6,GNOME_BACK=7,GRACE=2.5,KEEP=1.6; // KEEP: seconds a turn is remembered while looking for a corner
  /* the spot next door. Side openings lead off one edge and back in at the other, so left and right wrap around */
  const go=(w,i,d)=>{const x=i%w.n;return i-x+(x+DX[d]+w.n)%w.n+DY[d]*w.n};
  const can=(w,i,d)=>!!(w.open[i]&1<<d);
  const any=(a,r)=>a[Math.floor(r()*a.length)];

  /* a new garden every time: grow half a maze, mirror it, then cut through until nobody can be cornered:
     no dead ends, no corner with a single way in, several separate routes across, and two side openings that wrap around */
  function maze(n,m,r=Math.random){
    const w={n,m,open:Array(n*m).fill(0)},half=(n+1)/2;
    const join=(i,d)=>{const one=(i,d)=>{w.open[i]|=1<<d;w.open[go(w,i,d)]|=1<<opp(d)};
      one(i,d);const x=i%n,y=(i-x)/n;one(y*n+n-1-x,d%2?opp(d):d)};
    const inside=(i,d)=>{const x=i%n+DX[d],y=Math.floor(i/n)+DY[d];return x>=0&&x<n&&y>=0&&y<m};
    const seen=new Set([(n-1)/2]),path=[(n-1)/2];
    while(path.length){const i=path[path.length-1],ds=[0,1,2,3].filter(d=>inside(i,d)&&i%n+DX[d]<half&&!seen.has(go(w,i,d)));
      if(!ds.length){path.pop();continue}const d=any(ds,r);join(i,d);seen.add(go(w,i,d));path.push(go(w,i,d))}
    const ways=i=>[0,1,2,3].filter(d=>can(w,i,d)).length,shut=i=>[0,1,2,3].filter(d=>inside(i,d)&&!can(w,i,d));
    for(let i=0;i<n*m;i++)while(ways(i)<2)join(i,any(shut(i),r));
    for(let k=Math.round(n*m*.02);k--;){const i=Math.floor(r()*n*m),s=shut(i);if(s.length)join(i,any(s,r))}
    for(let v=0;v<n*m;v++)for(let c;(c=pocket(w,v));){ // a part of the garden hanging off one spot is a trap: give it another way out
      const ways=[...c].flatMap(i=>shut(i).filter(d=>go(w,i,d)!==v&&!c.has(go(w,i,d))).map(d=>[i,d]));if(!ways.length)break;join(...any(ways,r))}
    while(across(w)<Math.min(4,Math.floor(m/2))){const s=[...Array(n*m).keys()].flatMap(i=>shut(i).filter(d=>d%2).map(d=>[i,d]));if(!s.length)break;join(...any(s,r))}
    const mid=Math.floor(m/2);w.sides=[Math.floor(r()*(mid-1)),mid+1+Math.floor(r()*(m-mid-1))];
    w.sides.forEach(y=>{w.open[y*n]|=8;w.open[y*n+n-1]|=2});
    return w;
  }
  /* the smaller part cut off when spot v is blocked, or null if the garden still hangs together */
  function pocket(w,v){const N=w.open.length,s=v?0:1,c=new Set([s]);for(const a of c)for(let d=0;d<4;d++)if(can(w,a,d)&&go(w,a,d)!==v)c.add(go(w,a,d));
    if(c.size===N-1)return null;return c.size<=(N-1)/2?c:new Set(w.open.map((_,i)=>i).filter(i=>i!==v&&!c.has(i)))}
  /* how many routes run from the left edge to the right edge without sharing a spot, side openings aside.
     Each spot is a door in (2i) and a door out (2i+1); every pass finds one more route, rerouting the others if it must */
  function across(w){
    const N=w.open.length,S=2*N,E=S+1,to=Array.from({length:S+2},()=>new Map()),link=(a,b)=>{to[a].set(b,1);if(!to[b].has(a))to[b].set(a,0)};
    for(let i=0;i<N;i++){const x=i%w.n;link(2*i,2*i+1);if(!x)link(S,2*i);if(x===w.n-1)link(2*i+1,E);
      for(let d=0;d<4;d++)if(can(w,i,d)&&!(d===3&&!x)&&!(d===1&&x===w.n-1))link(2*i+1,2*go(w,i,d))}
    for(let f=0;;f++){const from=new Map([[S,S]]);for(const[a]of from)for(const[b,room]of to[a])if(room&&!from.has(b))from.set(b,a);
      if(!from.has(E))return f;for(let b=E;b!==S;b=from.get(b)){const a=from.get(b);to[a].set(b,to[a].get(b)-1);to[b].set(a,to[b].get(a)+1)}}
  }
  /* steps from the nearest of `from` to every spot */
  function far(w,from){const D=Array(w.open.length).fill(99),q=[...new Set(from)];q.forEach(i=>D[i]=0);
    for(let h=0;h<q.length;h++)for(let d=0;d<4;d++)if(can(w,q[h],d)){const j=go(w,q[h],d);if(D[j]===99){D[j]=D[q[h]]+1;q.push(j)}}return D}

  /* chasers slow down a little for each one past two, and more when they outnumber the runners by over two to one.
     Every garden a runner clears makes the next one harder: quicker chasers, a shorter light, sharper computer players */
  const chaserSpeed=(g,r,level=1)=>SPEED*(Math.max(.52,.74-.02*Math.max(0,g-2)-.06*Math.max(0,g/Math.max(1,r)-2))+.03*Math.min(10,level-1));
  const lightFor=level=>Math.max(2,4.5-.4*(level-1)),slips=level=>Math.max(.04,.24-.04*(level-1));
  /* everyone runs once and chases the rest. With up to five people each runs alone. Even at their slowest, six or
     more chasers smother a lone runner, so bigger groups take turns as three teams. One person alone only runs, and the computer does the chasing */
  function plan(ids,laps=1){const out=[];for(let l=0;l<laps;l++){const n=ids.length>5?3:ids.length,g=Array.from({length:n},()=>[]);ids.forEach((id,i)=>g[i%n].push(id));out.push(...g)}return out}

  /* who: [{id,role,ai,lives,pts,n}]. A runner's lives and everyone's points carry on from garden to garden */
  function make(n,m,who,level=1,r=Math.random){
    const w=maze(n,m,r);w.t=0;w.level=level;w.stone=0;w.lampAt=null;w.won=false;
    w.home=Math.floor(m/2)*n+(n-1)/2;
    const D=far(w,[w.home]),near=D.map((v,i)=>[v,i]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),gn=who.filter(x=>x.role==='g').length;
    let g=0;const taken=[];
    w.who=who.map(x=>{let at;if(x.role==='g')at=near[g++%near.length];else{const T=far(w,[w.home,...taken]);at=T.indexOf(Math.max(...T));taken.push(at)}
      const lives=x.role==='r'?x.lives??3:0,gone=x.role==='r'&&lives<1;
      return {id:x.id,role:x.role,ai:!!x.ai,lives,at,d:null,p:0,want:null,v:x.role==='g'?chaserSpeed(gn,who.length-gn,level):SPEED,pts:x.pts||0,n:x.n||0,out:gone?1e9:0,safe:x.role==='r'?SAFE:GRACE,keep:0,face:x.role==='r'?1:3}});
    // porch lights sit far apart. There are always some: when the last is used, another comes on a little later
    w.lamps=[];const start=[w.home,...taken];for(let k=level<4?3:2;k--;){const T=far(w,[...start,...w.lamps]);w.lamps.push(T.indexOf(Math.max(...T)))}
    let free=w.open.map((_,i)=>i).filter(i=>i!==w.home&&!w.lamps.includes(i)&&!taken.includes(i));
    w.fruit=[];for(let k=Math.round(n*m*.5);k--;){const at=any(free,r);free=free.filter(i=>i!==at);w.fruit.push({at})}
    // one golden pear, near the gnomes' shed. It's a dare: the garden can be cleared without it
    const c=free.filter(i=>D[i]<4);w.fruit.push({at:any(c.length?c:free,r),pear:true});
    return w;
  }
  const berries=w=>w.fruit.filter(f=>!f.pear).length;
  const pos=(w,e)=>{const x=e.at%w.n,y=Math.floor(e.at/w.n),p=e.d===null?0:e.p;return[(x+(e.d===null?0:DX[e.d]*p)+.5+w.n)%w.n-.5,y+(e.d===null?0:DY[e.d]*p)]};

  /* how far apart two places are, counting the way around through the sides */
  const apart=(w,a,b)=>{const x=Math.abs(a[0]-b[0]);return Math.hypot(Math.min(x,w.n-x),a[1]-b[1])};

  /* a thumb is always a little late. A turn that lands just after the corner still counts. If the next corner
     has the same way out it might be meant for that one, so the allowance is smaller */
  function steer(w,e,d,slow){
    if(!e||e.ai||![0,1,2,3].includes(d))return;
    e.want=d;e.keep=KEEP;if(e.out)return;
    if(e.d===null||e.p===0||(d-e.d)%2===0||!can(w,e.at,d))return;
    if(e.p<(can(w,go(w,e.at,e.d),d)?(slow?.4:.28):.5)){e.d=d;e.face=d}
  }

  /* ---- computer players. They choose only at a corner, and don't always choose well ---- */
  function think(w,e,r){
    const ways=[0,1,2,3].filter(d=>can(w,e.at,d)),on=ways.filter(d=>d!==opp(e.face));
    if(e.role==='g'){
      if(r()<slips(w.level))return any(on.length?on:ways,r);
      const rs=w.who.filter(x=>x.role==='r'&&!x.out);if(!rs.length)return any(on.length?on:ways,r);
      const D=far(w,[e.at]),mates=w.who.filter(x=>x.role==='g'),k=mates.indexOf(e);
      const t=rs.slice().sort((a,b)=>D[a.at]-D[b.at])[k%2&&rs.length>1?1:0];
      let aim=t.at;if(t.d!==null){aim=go(w,t.at,t.d);if(k%2&&can(w,aim,t.d)&&D[t.at]>2)aim=go(w,aim,t.d)}
      const T=far(w,[aim]);return ways.sort((a,b)=>T[go(w,e.at,a)]-T[go(w,e.at,b)])[0];
    }
    const foes=w.stone>0?[]:w.who.filter(x=>x.role==='g'&&!x.out),bad=foes.flatMap(x=>x.d===null?[x.at]:[x.at,go(w,x.at,x.d)]),G=far(w,bad);
    const goals=w.fruit.map(f=>f.at);if(w.stone<=0)goals.push(...w.lamps);
    const F=far(w,goals.length?goals:[w.home]);
    const val=d=>{const j=go(w,e.at,d),g=bad.length?G[j]:9;return (g<=1?-30+g*8:Math.min(g,4)*1.5)-F[j]-(d===opp(e.face)?1:0)+r()*1.5};
    return ways.map(d=>[val(d),d]).sort((a,b)=>b[0]-a[0])[0][1];
  }

  function move(w,e,dt,r){
    let left=e.v*dt;
    if(!e.ai&&e.want!==null&&e.d!==null&&(e.keep-=dt)<=0)e.want=null; // an old swipe doesn't cause a surprise turn later
    if(e.d!==null&&e.p>0&&e.want===opp(e.d)){e.at=go(w,e.at,e.d);e.p=1-e.p;e.d=e.want}
    for(let i=0;i<4&&left>0;i++){
      if(e.d===null||e.p===0){
        if(e.ai)e.want=think(w,e,r);
        if(e.want!==null&&can(w,e.at,e.want))e.d=e.want;
        if(e.d===null){e.p=0;return}
        e.face=e.d;
      }
      const s=Math.min(left,1-e.p);e.p+=s;left-=s;
      if(e.p>=1-1e-9){e.at=go(w,e.at,e.d);e.p=0;if(!can(w,e.at,e.d))bend(w,e)}
    }
  }
  /* the path ahead is closed. Where it only bends, a person is carried around it; at a real choice they stop and choose */
  function bend(w,e){const on=[0,1,2,3].filter(d=>d!==opp(e.d)&&can(w,e.at,d));if(e.want===e.d)e.want=null;e.d=!e.ai&&on.length===1?on[0]:null}
  const sendOff=(e,s)=>{e.out=s;e.d=null;e.want=null;e.p=0};

  /* move everything on by dt seconds. Returns what happened, for sounds and buzzes */
  function step(w,dt,r=Math.random){
    const ev=[],rs=w.who.filter(e=>e.role==='r'),gs=w.who.filter(e=>e.role==='g');
    if(w.won||rs.every(e=>e.lives<1))return ev;
    w.t+=dt;w.stone=Math.max(0,w.stone-dt);
    for(const e of w.who){
      if(e.out>0){e.out-=dt;if(e.out<=0){e.out=0;
        if(e.role==='g'){e.at=w.home;e.safe=GRACE} // just back: can't catch anyone, or be knocked over again, for a moment
        else{const D=far(w,gs.filter(g=>!g.out).map(g=>g.at).concat(w.home)),top=Math.max(...D);e.at=any(D.map((v,i)=>[v,i]).filter(x=>x[0]>=top-1).map(x=>x[1]),r);e.safe=SAFE}}
        continue}
      e.safe=Math.max(0,e.safe-dt);
      if(e.role==='g'&&w.stone>0)continue;
      move(w,e,dt,r);
    }
    for(const e of rs){if(e.out)continue;const[x,y]=pos(w,e),hit=i=>Math.hypot(i%w.n-x,Math.floor(i/w.n)-y)<.36;
      w.fruit=w.fruit.filter(f=>{if(!hit(f.at))return true;e.pts+=f.pear?PEAR:BERRY;ev.push({e:f.pear?'pear':'nom',id:e.id});return false});
      const l=w.lamps.find(hit);if(l!==undefined){w.lamps=w.lamps.filter(i=>i!==l);if(!w.lamps.length)w.lampAt=w.t+LAMP_BACK;w.stone=lightFor(w.level);ev.push({e:'light',id:e.id})}
    }
    if(w.lampAt!==null&&w.t>=w.lampAt){const D=far(w,rs.map(e=>e.at)),top=Math.max(...D);w.lamps.push(any(D.map((v,i)=>[v,i]).filter(x=>x[0]>=top-1).map(x=>x[1]),r));w.lampAt=null}
    if(!berries(w)){w.won=true;rs.forEach(e=>{if(e.lives>0)e.pts+=CLEAR});ev.push({e:'clear'});return ev}
    for(const e of rs)for(const g of gs){
      if(e.out||g.out||g.safe)continue;const a=pos(w,e),b=pos(w,g);if(apart(w,a,b)>.5)continue;
      if(w.stone>0){e.pts+=TOPPLE;sendOff(g,GNOME_BACK);ev.push({e:'topple',id:e.id,by:g.id})}
      else if(!e.safe){g.pts+=CATCH;g.n++;e.n++;
        gs.forEach(h=>{if(h===g||h.out)return;const c=pos(w,h);if(apart(w,a,c)<2.2)h.pts+=ASSIST});
        ev.push({e:'caught',id:e.id,by:g.id,x:a[0],y:a[1]});sendOff(e,--e.lives>0?BACK:1e9)}
    }
    if(rs.every(e=>e.lives<1))ev.push({e:'end'});
    return ev;
  }
  return {maze,across,pocket,make,step,steer,pos,plan,far,go,can,chaserSpeed,berries,GNOME_BACK,GRACE,PTS:{PEAR,BERRY,CATCH,ASSIST,TOPPLE,CLEAR},SPEED};
})();
