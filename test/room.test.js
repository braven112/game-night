process.env.ROOM_MEMORY='1';
import test from 'node:test';import assert from 'node:assert';
const {handle}=await import('../api/room.js');
const tv='a'.repeat(32),tv2='b'.repeat(32),p1='c'.repeat(32),p2='d'.repeat(32),code='WXYZ',go=(b,t=1e12)=>handle({code,...b},t);
test('phones and the TV can only reach their own notes',async()=>{
  assert.equal((await go({op:'poll',key:p1}))[0],404);
  assert.equal((await go({op:'send',key:p1,m:{a:'join'}}))[0],404);
  assert.equal((await go({op:'open',key:tv}))[0],200);
  assert.equal((await go({op:'open',key:tv2}))[0],409);
  assert.equal((await go({op:'open',key:tv}))[0],200);           // the same TV may come back
  assert.equal((await go({op:'send',key:p1,m:{a:'join'}}))[0],200);
  assert.deepEqual((await go({op:'pull',key:tv2}))[1].msgs,[]);   // a stranger's TV gets nothing
  assert.deepEqual((await go({op:'pull',key:tv}))[1].msgs.map(m=>[m.from,m.m.a]),[[p1,'join']]);
  assert.deepEqual((await go({op:'pull',key:tv}))[1].msgs,[]);
  assert.equal((await go({op:'push',key:tv2,pads:{}}))[0],409);
  assert.equal((await go({op:'push',key:tv,pads:{[p1]:{n:5,pad:{x:'a|b'}}}}))[0],200);
  const [,r]=await go({op:'poll',key:p1,n:0});assert.deepEqual([r.n,r.pad,r.tv],[5,{x:'a|b'},true]);
  assert.equal((await go({op:'poll',key:p1,n:5}))[1].pad,undefined);
  assert.equal((await go({op:'poll',key:p2,n:0}))[1].pad,undefined);
  assert.equal((await go({op:'poll',key:p1,n:5},1e12+60000))[1].tv,false);
  assert.equal((await go({op:'send',key:p1,m:{x:'y'.repeat(700)}}))[0],400);
});
