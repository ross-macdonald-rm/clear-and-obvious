// one boot, very close: node bz.js name seed
const L=require('./lib');(async()=>{const[,,n,sd='1']=process.argv;const p=await L.open('../new',{w:1400,h:900,ls:{'varroom.mute':'1'}});
const u=await p.evaluate(sd=>{const s=new THREE.Scene();s.background=new THREE.Color(0x7d8b88);s.add(new THREE.HemisphereLight(0xffffff,0x99a099,.8));const d=new THREE.DirectionalLight(0xffffff,1.1);d.position.set(2,4,3);s.add(d);const e=new THREE.DirectionalLight(0xffffff,.5);e.position.set(-2,-2,-1);s.add(e);
 const ks=Object.values(CLUBS).map(c=>({...c.home,plain:1}));const m=new Man(ks[2],7,()=>({x:0,y:0,z:0,yaw:0,p:PM({lh:4,lk:6,rh:-30,rk:70})}),sd);m.pose(0);s.add(m.root);const g=m.B.geo.boots;
 const r=ren,W=700,H=450,cv=document.createElement('canvas');cv.width=1400;cv.height=900;const c=cv.getContext('2d');r.setPixelRatio(1);r.setSize(W,H,false);r.setRenderTarget(null);
 const x=m.leg[0].ank().x,z=m.leg[0].ank().z+.06;[[[1,.18,.05]],[[-.2,.12,.95]],[[.25,.12,-.9]],[[.3,-.75,.3]]].forEach(([o],i)=>{const cam=new THREE.PerspectiveCamera(21,W/H,.02,9);cam.position.set(x+o[0],.06+o[1],z+o[2]);cam.lookAt(x,.055,z);r.render(s,cam);c.drawImage(r.domElement,W*(i%2),H*(i>>1))});return[cv.toDataURL('image/png'),g.index.count/3,g.attributes.position.count]},+sd);
require('fs').writeFileSync(`bz_${n}.png`,Buffer.from(u[0].split(',')[1],'base64'));console.log(u[1],u[2],p.errs);await p.done()})()
