// Builds public/index.html from src/ and content/.
// `node scripts/build.mjs --claude URL OUT.html` builds the copy that runs inside Claude.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),at=p=>path.join(root,p),read=p=>fs.readFileSync(at(p),'utf8');
const claude=process.argv.includes('--claude'),args=process.argv.slice(2);
const bad=[],Q=[],CATS={},seen=new Set();
const files=fs.readdirSync(at('content/bank')).filter(f=>f.endsWith('.js')).sort((a,b)=>(b==='general.js')-(a==='general.js')||a.localeCompare(b));
const txt=(x,n,w)=>{if(typeof x!=='string'||!x.trim()||x.length>n)bad.push(`${w}: missing or longer than ${n}: ${x}`)};
const once=(x,w)=>{const k=w.split(' ')[0]+String(x).toLowerCase();if(seen.has(k))bad.push(`${w}: repeated: ${x}`);seen.add(k)};
for(const f of files){const p=new Function(read('content/bank/'+f)+';return {Q,CATS}')();
  for(const[k,v]of Object.entries(p.CATS)){if(CATS[k])bad.push(`${f}: category "${k}" is already used`);CATS[k]=v}
  p.Q.forEach((r,i)=>{const w=`bank ${f} #${i+1}`;if(!p.CATS[r[0]]||!Number.isInteger(r[1])||r[1]<0||r[1]>13)bad.push(w+': bad category or grade');txt(r[2],200,w);txt(r[3],120,w);once(r[2],w);Q.push(r)})}
const load=(f,n)=>new Function(read('content/'+f)+`;return ${n}`)();
const TOP=load('top-answers.js','TOP'),FAST=load('fastest-finger.js','FAST'),BLUFF=load('big-bluff.js','BLUFF'),PROMPTS=load('worst-answer.js','PROMPTS'),ANSWERS=load('worst-answer.js','ANSWERS'),PAIRS=load('worst-rounds.js','PAIRS'),STORIES=load('worst-rounds.js','STORIES'),FINALES=load('worst-rounds.js','FINALES');
TOP.forEach((t,i)=>{const w=`top #${i+1}`;once(t[0],w);if(t[1].length!==6)bad.push(w+': needs 6 answers')});
FAST.forEach((t,i)=>{const w=`fast #${i+1}`;once(t[0],w);if(t.length!==5||new Set(t.slice(1)).size!==4)bad.push(w+': needs 4 different answers')});
BLUFF.forEach((t,i)=>{const w=`bluff #${i+1}`;once(t[0],w);txt(t[1],45,w);if(!t[0].includes('____')||t[2].length!==3)bad.push(w+': needs ____ and 3 bluffs')});
PROMPTS.forEach((t,i)=>{once(t,`prompt #${i+1}`);if(!t.includes('____'))bad.push(`prompt #${i+1}: needs ____`)});
ANSWERS.forEach((t,i)=>{once(t,`answer #${i+1}`);txt(t,90,`answer #${i+1}`)});
// cards pair up at random with sex jokes, so nothing in the adult deck may mention kids
const blanks=(t,n,w)=>{once(t,w);txt(t,190,w);if(t.split('____').length-1!==n)bad.push(`${w}: needs ${n} blank${n>1?'s':''}`)};
PAIRS.forEach((t,i)=>blanks(t,2,`pair #${i+1}`));FINALES.forEach((t,i)=>blanks(t,3,`finale #${i+1}`));
STORIES.forEach((t,i)=>{once(t[0],`story #${i+1}`);if(t[1].length!==6)bad.push(`story #${i+1}: needs 6 lines`);t[1].forEach(l=>blanks(l,1,`story #${i+1}`))});
[...PROMPTS,...ANSWERS,...PAIRS,...FINALES,...STORIES.flatMap(x=>[x[0],...x[1]])].forEach(t=>{if(/\b(kids?|child(ren)?|toddler|bab(y|ies)|teen\w*|daughter|school\w*|nursery|playground)\b/i.test(t))bad.push('adult deck mentions kids: '+t)});
if(bad.length){console.error(bad.join('\n'));process.exit(1)}
const data=Object.entries({CATS,Q,TOP,FAST,BLUFF,PROMPTS,ANSWERS,PAIRS,STORIES,FINALES}).map(([k,v])=>`const ${k}=${Array.isArray(v)?'[\n'+v.map(r=>JSON.stringify(r)).join(',\n')+'\n]':JSON.stringify(v)};`).join('\n').replace(/</g,'\\u003c');
const join=claude?JSON.stringify(args.find(a=>/^https?:/.test(a))||'https://claude.ai'):"location.origin+'/'";
const games=fs.readdirSync(at('src/games')).filter(f=>f.endsWith('.js')).sort().map(f=>read('src/games/'+f));
const app=[`const CLAUDE_COPY=${claude},JOIN=${join};`,data,read('src/net.js'),read('src/engine.js'),read('src/hedge-world.js'),...games,read('src/swipe.js'),read('src/phone.js'),read('src/solo.js')].join('\n');
let h=read('src/index.html').replace(/<!--(claude|web):([\s\S]*?)-->/g,(_,k,t)=>(k==='claude')===claude?t:'').replace('/*CSS*/',()=>read('src/app.css')).replace('/*APP*/',()=>app);
const out=claude?args.find(a=>a.endsWith('.html')):at('public/index.html');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,h);
console.log(`${Q.length} questions in ${Object.keys(CATS).length} categories, ${TOP.length} boards, ${FAST.length} quick questions, ${BLUFF.length} bluffs, ${PROMPTS.length}+${ANSWERS.length} cards, ${PAIRS.length} pairs, ${STORIES.length} stories, ${FINALES.length} finales -> ${out}`);
