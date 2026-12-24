// Local server: the built site plus /api/room, with rooms kept in memory.
process.env.ROOM_MEMORY='1';
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const {default:room}=await import('../api/room.js');
const pub=new URL('../public/',import.meta.url).pathname,types={'.html':'text/html','.js':'text/javascript','.png':'image/png'};
http.createServer(async(q,s)=>{
  const u=new URL(q.url,'http://x');
  if(u.pathname==='/api/room'){let b='';for await(const c of q)b+=c;
    s.status=n=>{s.statusCode=n;return s};s.json=o=>{s.setHeader('content-type','application/json');s.end(JSON.stringify(o))};q.body=b;return room(q,s)}
  const f=path.join(pub,path.normalize(['/','/tv'].includes(u.pathname)?'/index.html':u.pathname));
  if(!f.startsWith(pub)||!fs.existsSync(f)){s.statusCode=404;return s.end()}
  s.setHeader('content-type',types[path.extname(f)]||'text/plain');fs.createReadStream(f).pipe(s);
}).listen(process.env.PORT||3000,()=>console.log('http://localhost:'+(process.env.PORT||3000)));
