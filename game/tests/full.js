// play a whole game by clicking: node full.js real|match w h
const L=require('./lib');(async()=>{const[,,mode,w,h,dpr]=process.argv;const p=await L.open('../new',{w:+w,h:+h,dpr:+(dpr||1),hash:mode==='match'?'#m4711':'',ls:{'varroom.mute':'1','varroom.seen':JSON.stringify(['torp-2024','lampard-2010'])}});
 const mu=await p.evaluate(()=>[muted,seen.length]);const lab=mode==='match'?'rand':'start';await p.click('#start');const log=[];let i=0;
 for(;;){await p.waitForFunction(()=>!turning&&(phase==='intro'||phase==='end'||phase==='check'),null,{timeout:60000,polling:50});if(await p.evaluate(()=>phase)==='end')break;
  if(i===0){await p.evaluate(()=>{clearTimeout(introT);intro.id=-1});await p.waitForTimeout(700);await p.screenshot({path:`f_${mode}_intro.png`})}
  if(i===0)await p.click('#skip');await p.waitForFunction(()=>phase==='check'&&playing,null,{timeout:30000,polling:50});
  const want=await p.evaluate(()=>{const o=inc.opts.find(o=>o[0]!==truth.ans),n=tour.log.length;return n===1||n===4?o[0]:truth.ans});
  await p.click(`.call[data-o="${want}"]`);await p.waitForFunction(()=>phase==='verdict'&&anim,null,{polling:50});await p.evaluate(()=>{anim.b=anim.a});await p.waitForFunction(()=>!anim,null,{polling:50});
  if(i===1){await p.waitForTimeout(700);await p.screenshot({path:`f_${mode}_wrong.png`})}
  log.push(await p.evaluate(()=>[inc.real?.id||match.kinds[match.i],document.getElementById('res').textContent,document.getElementById('vtxt').textContent,document.getElementById('ask').textContent,document.getElementById('tally').textContent,document.getElementById('nums').textContent].join(' | ')));i++;await p.click('#next')}
 await p.waitForFunction(()=>document.getElementById('page').src&&!document.getElementById('paper').hidden,null,{timeout:60000});await p.waitForTimeout(1500);await p.evaluate(()=>document.getElementById('page').decode());
 const b=await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=1080;c.height=1440;c.getContext('2d').drawImage(document.getElementById('page'),0,0);return c.toDataURL('image/jpeg',.85).split(',')[1]});require('fs').writeFileSync(`f_${mode}_page.jpg`,Buffer.from(b,'base64'));
 await p.evaluate(()=>{const e=document.getElementById('paper');e.scrollTop=e.scrollHeight});await p.waitForTimeout(500);await p.screenshot({path:`f_${mode}_end.png`});
 console.log(mode,mu,log.join('\n'),'\n',await p.evaluate(()=>[document.getElementById('ph').textContent,document.getElementById('pt').textContent,localStorage['varroom.seen']]),p.errs);await p.done()})()
