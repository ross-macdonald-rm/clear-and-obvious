const L=require('./lib');(async()=>{const p=await L.open('../orig',{w:390,h:844,dpr:2});await p.waitForTimeout(1500);await p.screenshot({path:'o1.png'});await p.click('#start');await p.waitForTimeout(6000);await p.screenshot({path:'o2.png'});
 await p.evaluate(()=>{playing=0;decide(truth.ans)});await p.waitForTimeout(9000);await p.screenshot({path:'o3.png'});console.log(p.errs);await p.done()})()
