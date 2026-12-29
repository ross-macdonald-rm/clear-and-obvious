// pairings: clash and echo rules
const L=require('./lib');(async()=>{const p=await L.open('../new',{w:200,h:300,dpr:.5});await p.evaluate(()=>{window.requestAnimationFrame=()=>0});
const r=await p.evaluate(()=>{const o=[];const REFK='#17181b';for(const h of CODES)for(const a of CODES)if(h!==a){const[x,y]=dress(CLUBS[h],CLUBS[a]);const d=apart(x,y);if(d<CLASH)o.push(['CLASH',x.id,y.id,d|0])}
 for(const h of CODES)for(const k of['home','away']){const d=apart(CLUBS[h][k],{shirt:REFK});if(d<CLASH)o.push(['REF',h,k,d|0])}
 for(const q of REAL){const[a,b]=castOf(q.id),d=apart(a,b);if(d<CLASH)o.push(['REAL',q.id,d|0])}
 for(const h of CODES)for(const a of CODES)if(h!==a){const[x,y]=dress(CLUBS[h],CLUBS[a]);for(const K of KEEPERS)for(const[A,B]of[[x,y],[y,x]]){const g=GK(B,A,K);const d=Math.min(apart(g,A),apart(g,B));if(d<CLASH)o.push(['GK',A.id,B.id,g.id,d|0])}}
 const use={};REAL.forEach(q=>castOf(q.id).forEach(k=>use[k.c]=(use[k.c]||0)+1));
 const nums=new Set();const miss=[];const names=REAL.map((q,k)=>{const i=rebuild(k);const n=i.men.map(m=>{nums.add(m.num);const w=manOf(m);if(!w)miss.push([q.id,m.num]);return w&&w.full});const ids=i.men.map(m=>m.kit.c+m.num);if(new Set(ids).size!==ids.length)o.push(['DUP',q.id,ids.join()]);return[q.id,q.match,q.fact+q.ok+q.no+q.said,n]});
 for(let s=1;s<60;s++){const m=fixture(s);for(let k=0;k<5;k++){const i=matchCall(m,k),ids=i.men.map(m=>m.kit.c+m.num);if(new Set(ids).size!==ids.length)o.push(['DUP',m.kinds[k],ids.join()]);i.men.forEach(m=>manOf(m)||miss.push([m.num]))}}
 return{o,use,miss,nums:[...nums].sort((a,b)=>a-b),names}});
 console.log(JSON.stringify(r.o));console.log(r.use,r.miss,r.nums.join());require('fs').writeFileSync('names.json',JSON.stringify(r.names));console.log(p.errs);await p.done()})()
