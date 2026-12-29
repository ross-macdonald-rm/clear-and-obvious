const L=require('./lib');(async()=>{const[,,w,h,n]=process.argv;const p=await L.open('../new',{w:+w,h:+h,dpr:1,ls:{'varroom.mute':'1'}});
await p.evaluate(()=>{startReal(0);tour.log=tour.hand.map((k,i)=>[k,i!==1]);tour.you=5;tour.them=4;clearTimeout(introT);$('intro').hidden=true;intro.id=-1;finish()});await p.waitForFunction(()=>!$('paper').hidden,null,{timeout:40000});
for(const[i,f]of[0,.15,.35,.6,.85,1].entries()){await p.evaluate(f=>{for(const a of document.getAnimations()){a.pause();a.currentTime=f*a.effect.getComputedTiming().duration}},f);await p.waitForTimeout(80);await p.screenshot({path:`sw_${n}_${i}.png`})}
console.log(n,await p.evaluate(()=>[$('paper').scrollWidth-$('paper').clientWidth,document.getAnimations().length]),p.errs);await p.done()})()
