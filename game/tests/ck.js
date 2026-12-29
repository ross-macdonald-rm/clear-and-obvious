// contact sheet of kits: node kits.js CODES out zoomview
const L=require('./lib');(async()=>{const[,,codes,out,side]=process.argv;const p=await L.open('../new',{w:1560,h:900,dpr:1.3});
 await p.evaluate(()=>{window.requestAnimationFrame=()=>0;document.querySelectorAll('#cover,#desk').forEach(e=>e.hidden=true)});
 await p.evaluate(({codes,side})=>{phase='end';inc.men.forEach(m=>scene.remove(m.root));const men=[];const NN={0:9,1:4,2:6,3:14};
  codes.split(',').forEach((s,i)=>{const[c,k]=s.split('.');for(const b of side==='both'?[0,1]:side==='back'?[1]:[0]){const n=CLUBS[c],m=new Man(k==='gk'?GK(n.home,n.away,KEEPERS[0]):n[k||'home'],k==='gk'?1:[9,4,6,14,10,2][i%6],()=>({x:0,z:0,yaw:b?Math.PI:0,p:PM({la:4,ra:4,lab:14,rab:14,le:10,re:10})}),i*3+b);men.push([m,b])}});
  const n=men.length;men.forEach(([m,b],i)=>{const x=(i-(n-1)/2)*.8;const f=m.fn;m.fn=t=>({...f(t),x:20+x});scene.add(m.root);m.pose(0);const h=kitTex(m.kit,m.num,m.B,true);m.M.shirt.map=h});inc.men=men.map(m=>m[0]);Cloth.pose(inc.men,0);focus.set(20,0,0);setLight('day');ballM.visible=false;blades.visible=false;
  window.__c=cam('',[20,1.0,9],[20,.93,0],Math.atan(n*.86/2/9*innerHeight/innerWidth*1.03)*2/D);__c.raw=1;quality=0;inc.key=0;inc.ballKey=new V(99,0,99);
  ren.setRenderTarget(null);ren.setScissorTest(false);ren.setClearColor(0,1);ren.clear();ren.shadowMap.needsUpdate=true;sheet.visible=ring.visible=false;blit(shoot(0,W,H,__c),{left:0,right:W,top:0,bottom:H,width:W,height:H},1)},{codes,side});
 await p.screenshot({path:out});console.log(p.errs);await p.done()})()
