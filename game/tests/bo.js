// close studio view of the feet: node bo.js name [seed]
const L=require('./lib');(async()=>{const[,,n,dir='../new']=process.argv;const p=await L.open(dir,{w:1400,h:900,dpr:1,ls:{'varroom.mute':'1'}});
const u=await p.evaluate(()=>{const out=[];const s=new THREE.Scene();s.background=new THREE.Color(0x5b6b58);s.add(new THREE.HemisphereLight(0xffffff,0x667755,.75));const d=new THREE.DirectionalLight(0xffffff,1.5);d.position.set(2,4,3);s.add(d);
 const fl=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.MeshStandardMaterial({color:0x2c5a22}));fl.rotation.x=-Math.PI/2;s.add(fl);
 const ks=Object.values(CLUBS).map(c=>({...c.home,plain:1}));const stand=PM({lh:4,lk:6,rh:4,rk:6}),kick=PM({lh:-20,lk:70,rh:4,rk:6,lf:40});
 for(let i=0;i<7;i++){const m=new Man(ks[i%ks.length],7,()=>({x:i*.75-2.25,y:0,z:0,yaw:[1.57,.8,0,-.8,-1.57,2.4,3.14][i],p:i%2?kick:stand}),i);m.pose(0);s.add(m.root)}
 const r=ren,W=1400,Hh=900;r.setPixelRatio(1);r.setSize(W,Hh,false);r.setRenderTarget(null);
 const V=(c,shots)=>{const cv=document.createElement('canvas');cv.width=W;cv.height=Hh;const g=cv.getContext('2d');shots.forEach(([p,t,f],i)=>{const cam=new THREE.PerspectiveCamera(f,W/(Hh/shots.length),.02,50);cam.position.set(...p);cam.lookAt(...t);r.setSize(W,Hh/shots.length,false);r.render(s,cam);g.drawImage(r.domElement,0,i*Hh/shots.length)});out.push(cv.toDataURL('image/png'))};
 V(0,[[[-1.2,.35,3],[-1.2,.13,0],14],[[1.2,.35,3],[1.2,.13,0],14]]);V(1,[[[0,.5,-3],[0,.2,0],30],[[-1.5,.5,1.4],[-1.5,.1,0],25]]);return out});
u.forEach((d,i)=>require('fs').writeFileSync(`bo_${n}_${i}.png`,Buffer.from(d.split(',')[1],'base64')));console.log(p.errs);await p.done()})()
