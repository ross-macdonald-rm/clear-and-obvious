const L=require('./lib');(async()=>{const p=await L.open('../new',{w:390,h:763,dpr:1});
await p.click('#start');await p.waitForFunction(()=>['crowd','cheer','groan'].every(k=>clips[k]),null,{timeout:20000});
console.log(await p.evaluate(async()=>{const o={};for(const k in clips)o[k]=[clips[k].duration,clips[k].sampleRate];
 // render across the join and compare the biggest sample step there with everywhere else
 const c=new OfflineAudioContext(1,48000*40,48000),s=c.createBufferSource();s.buffer=clips.crowd;s.loop=true;[s.loopStart,s.loopEnd]=LOOP;s.connect(c.destination);s.start(0,LOOP[0]);const d=(await c.startRendering()).getChannelData(0),J=36*48000;let a=0,b=0;for(let i=1;i<d.length;i++){const v=Math.abs(d[i]-d[i-1]);if(Math.abs(i-J)<480)a=Math.max(a,v);else b=Math.max(b,v)}
 const rms=(f,t)=>{let q=0;for(let i=f;i<t;i++)q+=d[i]*d[i];return Math.sqrt(q/(t-f))};o.join=[a,b,rms(J-9600,J),rms(J,J+9600)];return JSON.stringify(o)}));
const lvl=async(name,ms=1500)=>console.log(name,await p.evaluate(async ms=>{const an=window.__an||(window.__an=ac.createAnalyser(),stand.connect(__an),__an);an.fftSize=32768;const f=new Float32Array(32768);let m=0;const e=performance.now()+ms;while(performance.now()<e){an.getFloatTimeDomainData(f);let q=0,pk=0;for(const v of f){q+=v*v;pk=Math.max(pk,Math.abs(v))}m=Math.max(m,Math.sqrt(q/f.length));window.__pk=Math.max(window.__pk||0,pk);await new Promise(r=>setTimeout(r,200))}return[ac.state,(20*Math.log10(m+1e-9)).toFixed(1)+' dB','peak '+__pk.toFixed(2)]},ms));
for(const k of[0,1,2,3]){await p.evaluate(k=>murmur(k),k);await p.waitForTimeout(3000);await lvl('mood '+k)}
await p.evaluate(()=>react(true));await lvl('cheer',3000);await p.waitForTimeout(9000);await p.evaluate(()=>react(false));await lvl('groan',3000);
await p.evaluate(()=>$('mute').click());await p.waitForTimeout(1200);await lvl('muted',600);await p.evaluate(()=>{$('mute').click()});await p.waitForTimeout(1500);await lvl('unmuted');console.log(p.errs);await p.done()})()
