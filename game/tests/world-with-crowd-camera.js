// The world: people, ground, stadium and light. No game rules in here.
const $=i=>document.getElementById(i), D=Math.PI/180, FPS=50, G=52.5, R=.11;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), ss=(t,a,b)=>{const k=clamp((t-a)/(b-a),0,1);return k*k*(3-2*k)}, lerp=(a,b,k)=>a+(b-a)*k;
const rngOf=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const fr=t=>Math.round(t*FPS)/FPS;
const V=THREE.Vector3,Qt=THREE.Quaternion,lin=c=>new THREE.Color(c).convertSRGBToLinear();
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0,70,210);
const T={v:0},TP={v:1},ZP={v:0},LIVE={v:.3};// shared by the net, crowd and grass shaders: replay time, moment of the save, where, crowd brightness
let dirty=1;
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
const texOf=(c,rep)=>{const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};

/* ---------- people: MakeHuman bodies (CC0) moved by CMU motion capture ---------- */
let BODY_N=0,BODY,CLIP,FOLD,TEX;const NB=19,BI={};let PAR;
const raw64=s=>{const b=atob(s),n=b.length,o=new Uint8Array(n);for(let i=0;i<n;i++)o[i]=b.charCodeAt(i);return o.buffer};
// lists come packed small (see tests/pack.py): "~<mode><bytes><width>|<range or earlier list>|<one letter a byte>"
function unpack(s,ref){if(s[0]!=='~')return raw64(s);const m=s[1],B=+s[2],w=+s[3],a=s.indexOf('|'),b=s.indexOf('|',a+1),x=s.slice(a+1,b),F=(ref&&x)?ref[x]:null;if(m==='=')return F.slice(0);
  const n=(s.length-b-1)/B,o=B===2?new Uint16Array(n):new Uint8Array(n),W=m==='i'?1:w,N=n/W,M=B===2?65535:255,R=m==='p'?new o.constructor(F):null;let q=b+1;
  for(let h=0;h<B;h++)for(let j=0;j<W;j++)for(let i=0,k=j;i<N;i++,k+=W){const c=s.charCodeAt(q++);o[k]|=(c>92?c-36:c-35)<<8*h}
  if(m!=='r')for(let k=0;k<n;k++){const v=o[k],d=v&1?~(v>>1):v>>1;o[k]=(m==='s'||m==='z'?d+(m==='z'?128:0):m==='p'?d+R[k]:k<W?d:d+o[k-W])&M}
  return o.buffer}
const dec=(s,T)=>new T(typeof s==='string'?unpack(s):s);
// close the nicks in the top of each sock: wherever the rim dips sharply between two neighbours, sew a triangle across
function mend(P,I){I=[...I];for(let r=0;r<3;r++){const id={},K=[],from={},to={},e=new Set();for(let i=0;i<P.length/3;i++){const k=[0,1,2].map(c=>Math.round(P[i*3+c]*2e3)).join();K[i]=id[k]??(id[k]=i)}
  for(let i=0;i<I.length;i+=3)for(let j=0;j<3;j++)e.add(K[I[i+j]]+'_'+K[I[i+(j+1)%3]]);for(const q of e){const[a,b]=q.split('_').map(Number);if(a!==b&&!e.has(b+'_'+a)&&P[a*3+1]>.3&&P[b*3+1]>.3){to[b]=a;from[a]=b}}
  let n=0;for(const k in to){const v=+k,a=to[v],b=from[v];if(b===undefined||a===b)continue;const y=P[v*3+1];if(y<Math.min(P[a*3+1],P[b*3+1])-.005){I.push(b,v,a);delete from[a];delete to[b];n++}}if(!n)break}return new Uint16Array(I)}
async function people(D0){
  const got={};D0.men.forEach((m,i)=>m.parts.forEach(p=>{for(const k in p)if(k!=='n'&&typeof p[k]==='string'){const s=p[k];let b=unpack(s,got);
    // texture positions are held as a share of their range
    if(k==='uv'&&s[0]==='~'){const[x,y,w,h]=s.slice(s.indexOf('|')+1,s.indexOf('|',5)).split(',').map(Number),u=new Uint16Array(b),f=new Float32Array(u.length);for(let j=0;j<u.length;j+=2){f[j]=x+u[j]/65535*w;f[j+1]=y+u[j+1]/65535*h}b=f.buffer}
    p[k]=got[i+'.'+p.n+'.'+k]=b}}));
  D0.names.forEach((n,i)=>BI[n]=i);PAR=D0.par;CLIP={};
  for(const k in D0.clips){const c=D0.clips[k],q=dec(c.q,Int16Array),f=new Float32Array(q.length);for(let i=0;i<q.length;i++)f[i]=q[i]/32767;CLIP[k]={...c,q:f}}
  FOLD=new THREE.TextureLoader().load(D0.fold,()=>{dirty=1});FOLD.wrapS=FOLD.wrapT=THREE.RepeatWrapping;
  const pic=async(u,f)=>{const i=new Image();i.src=u;await i.decode();const t=new THREE.Texture(i);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;t.format=f||THREE.RGBFormat;t.needsUpdate=true;return t},all=(o,f)=>Promise.all(o.map(u=>pic(u,f))),hk=Object.keys(D0.tex.hair),[sk,hr,br,[ey]]=await Promise.all([all(D0.tex.skin),all(hk.map(k=>D0.tex.hair[k]),THREE.RGBAFormat),all(D0.tex.brow,THREE.RGBAFormat),all([D0.tex.eye])]);
  TEX={skin:sk,hair:Object.fromEntries(hk.map((k,i)=>[k,hr[i]])),brow:br,eye:ey};
  // the creases have to be there before the crowd is photographed
  const NM=await Promise.all(D0.men.map(async m=>{const o={};for(const k in m.nm){o[k]=await pic(m.nm[k]);o[k].encoding=THREE.LinearEncoding}return o}));
  BODY=D0.men.map(m=>{const H=m.bones.map(b=>new V(...b)),geo={},raw={};
    for(const p of m.parts){const P=dec(p.p,Int16Array),f=new Float32Array(P.length);for(let i=0;i<P.length;i++)f[i]=P[i]/8000;
      const si=dec(p.si,Uint8Array),sw=dec(p.sw,Uint8Array);if(p.n==='boots'){raw.boots={f,si,sw};continue}
      const g=geo[p.n]=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(f,3));g.setAttribute('normal',new THREE.BufferAttribute(dec(p.nr,Int8Array),4,true));g.setAttribute('uv',p.uq?new THREE.BufferAttribute(dec(p.uq,Uint16Array),2,true):new THREE.BufferAttribute(dec(p.uv,Float32Array),2));
      g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4,true));if(p.c){const c=dec(p.c,Uint8Array);for(let i=3;i<c.length;i+=4)c[i]=255;g.setAttribute('color',new THREE.BufferAttribute(c,4,true))}g.setIndex(new THREE.BufferAttribute(p.n==='socks'?mend(f,dec(p.i,Uint16Array)):dec(p.i,Uint16Array),1));raw[p.n]={f,si,sw};
      // clothes: sheet positions run downwards, like the drawing
      if(p.n==='shirt'||p.n==='shorts'){const fl=a=>{for(let i=1;i<a.length;i+=2)a[i]=65535-a[i];return a};fl(g.attributes.uv.array);if(p.u2)g.setAttribute('uv2',new THREE.BufferAttribute(fl(dec(p.u2,Uint16Array)),2,true))}}
    if(m.open){const g=geo.skin.clone(),i=dec(m.open.i,Uint16Array),p=dec(m.open.p,Int16Array),n=dec(m.open.nr,Int8Array),P=g.attributes.position.array,N=g.attributes.normal.array;i.forEach((v,j)=>{for(let q=0;q<3;q++)P[v*3+q]=p[j*3+q]/8000;for(let q=0;q<4;q++)N[v*4+q]=n[j*4+q]});m.palm=g}
    // the drawn boots replace the plain shoe on screen only
    geo.boots=bootGeo(raw.boots);
    // and the sock is tucked in, so it never shows through
    {const a=geo.socks.attributes.position.array.slice(),n=geo.socks.attributes.normal;for(let i=0;i<n.count;i++){const k=.0075*(1-ss(a[i*3+1],.1,.122));if(k)for(let j=0;j<3;j++)a[i*3+j]-=k*n.array[i*n.itemSize+j]/127}geo.socks.setAttribute('position',new THREE.BufferAttribute(a,3))}
    const nm=NM[BODY_N];
    // boot tips and the front of ribs and thighs, read off the mesh
    const b=raw.boots.f,sh=raw.shirt.f,so=raw.shorts.f;let tz=-9;for(let i=0;i<b.length;i+=3)if(b[i]>0&&b[i+2]>tz)tz=b[i+2];
    const fz=(a,x,y,rx=.05,ry=.05)=>{let z=-9;for(let i=0;i<a.length;i+=3)if(Math.abs(a[i]-x)<rx&&Math.abs(a[i+1]-y)<ry&&a[i+2]>z)z=a[i+2];return z};
    const ry=H[BI.chest].y-.04,ty=lerp(H[BI.thighL].y,H[BI.shinL].y,.38),tx=lerp(H[BI.thighL].x,H[BI.shinL].x,.38);
    const sk=raw.skin.f,by=m.top-.075;let bz=-9,cy=-9;for(let i=0;i<sk.length;i+=3)if(Math.abs(sk[i])<.03&&Math.abs(sk[i+1]-by)<.02&&sk[i+2]>bz)bz=sk[i+2];const cx=H[BI.uarmL].x+.035;for(let i=0;i<sh.length;i+=3)if(Math.abs(sh[i]-cx)<.03&&sh[i+1]>cy)cy=sh[i+1];
    return{H,geo,raw,palm:m.palm,brow:new V(0,by,bz),cap:new V(cx,cy,H[BI.uarmL].z),nm,cut:m.cut,id:BODY_N++,toe:tz,rib:new V(0,ry,fz(sh,0,ry)),thf:new V(tx,ty,fz(so,tx,ty)),len:H[BI.thighL].distanceTo(H[BI.shinL])+H[BI.shinL].distanceTo(H[BI.footL])}});
  const H=BODY[0].H,al=(a,b)=>new Qt().setFromUnitVectors(H[BI[b]].clone().sub(H[BI[a]]).normalize(),new V(0,-1,0));
  for(const s of'LR'){AL['uarm'+s]=al('uarm'+s,'farm'+s);AL['farm'+s]=al('farm'+s,'hand'+s);AL['thigh'+s]=al('thigh'+s,'shin'+s);AL['shin'+s]=al('shin'+s,'foot'+s)}
}
const AL={},EU=new THREE.Euler(),eu=(x,y,z,o='XYZ')=>new Qt().setFromEuler(EU.set(x*D,y*D,z*D,o));
// a pose is 19 world rotations plus how high the hips are; g=1 means stand on the ground
// an arm goes up out to the side and over, as a shoulder does. Swinging it straight up through the front would wring the shoulder and sleeve
const raise=(k,f,ab)=>{const q=eu(0,0,k*ab).multiply(eu(-f,0,0)),b=ss(f,85,125);if(!b)return q;const down=new V(0,-1,0),side=new V(k,0,0),d=down.clone().applyQuaternion(q);return q.slerp(new Qt().setFromUnitVectors(side,d).multiply(new Qt().setFromUnitVectors(down,side)),b)};
const DEF={lean:4,g:1,y:.95,pitch:0,roll:0,twist:0,hd:0,neck:0,lh:2,lk:4,rh:2,rk:4,la:4,lab:9,le:18,ra:4,rab:9,re:18,lho:4,rho:4};
function PM(o){const p={...DEF,...o},q=new Float32Array(NB*4),set=(n,a)=>a.toArray(q,BI[n]*4);
  const hip=eu(p.pitch,0,p.roll,'YXZ'),sp=hip.clone().multiply(eu(p.lean*.5,p.twist*.4,0)),ch=hip.clone().multiply(eu(p.lean,p.twist,0));
  set('hips',hip);set('spine',sp);set('chest',ch);set('neck',ch.clone().multiply(eu(-p.lean*.3-p.neck*.4,p.hd*.4,0)));set('head',ch.clone().multiply(eu(-p.lean*.7-p.neck,p.hd,0)));
  for(const[s,k]of[['L',1],['R',-1]]){const l=s.toLowerCase(),f=p[l+'a'],ab=p[l+'ab'],e=p[l+'e'];set('clav'+s,ch.clone().multiply(eu(0,0,k*Math.max(0,Math.max(ab,f)-70)*.33)));
    const u=ch.clone().multiply(raise(k,f,ab)),fa=u.clone().multiply(eu(-e,0,0));set('uarm'+s,u.clone().multiply(AL['uarm'+s]));set('farm'+s,fa.clone().multiply(AL['farm'+s]));set('hand'+s,fa.multiply(AL['farm'+s]));
    const h=p[l+'h'],kn=p[l+'k'],t=hip.clone().multiply(eu(0,0,k*p[l+'ho'])).multiply(eu(-h,0,0)),sn=t.clone().multiply(eu(kn,0,0));set('thigh'+s,t.clone().multiply(AL['thigh'+s]));set('shin'+s,sn.clone().multiply(AL['shin'+s]));
    set('foot'+s,sn.multiply(eu(p.g>.5?(h-kn)*.75:p[l+'f']??32,0,0)))}
  return{q,g:p.g,y:p.y}}
const qa=new Qt(),qb=new Qt();
function CL(n,f){const c=CLIP[n];if(c.loop)f=((f%1)+1)%1*c.n;else f=clamp(f,0,c.n-1.001);const i=Math.floor(f),j=c.loop?(i+1)%c.n:i+1,k=f-i,q=new Float32Array(NB*4);
  for(let b=0;b<NB;b++){qa.fromArray(c.q,(i*NB+b)*4);qb.fromArray(c.q,(j*NB+b)*4);qa.slerp(qb,k).toArray(q,b*4)}return{q,g:1,y:lerp(c.y[i],c.y[j],k)}}
const ARMS=['L','R'].flatMap(s=>['clav'+s,'uarm'+s,'farm'+s,'hand'+s]),ONE=n=>['thigh'+n,'shin'+n,'foot'+n];
function MX(a,b,k,only){if(k<=0)return a;const q=new Float32Array(a.q),L=only?only.map(n=>BI[n]):q.length/4;const f=i=>{qa.fromArray(a.q,i*4);qb.fromArray(b.q,i*4);qa.slerp(qb,k).toArray(q,i*4)};if(only)L.forEach(f);else for(let i=0;i<NB;i++)f(i);return{q,g:only?a.g:lerp(a.g,b.g,k),y:only?a.y:lerp(a.y,b.y,k)}}
const idle=(t,o)=>CL('idle'+'ABCD'[o%4],(t+(o*.13)%.5)*15);
const face=(dx,dz)=>Math.atan2(dx,dz);
// gait at a true speed, so the feet do not skate
const gait=(v,ph)=>v<1.9?CL('walk',ph):v<3.7?CL('jog',ph):CL('run',ph),stride=v=>CLIP[v<1.9?'walk':v<3.7?'jog':'run'].stride;
const mover=(x,z,vx,vz,o=0)=>{const v=Math.hypot(vx,vz);return t=>({x:x+vx*t,z:z+vz*t,yaw:face(vx,vz),p:gait(v,o+t*v/stride(v))})};
function kicker(cl,tk,x,z,yaw,o=0){const c=CLIP[cl],k=c.key/c.fps,cs=Math.cos(yaw),sn=Math.sin(yaw),at=f=>{f=clamp(f,0,c.n-1.001);const i=f|0;return[lerp(c.x[i],c.x[i+1],f-i),lerp(c.z[i],c.z[i+1],f-i)]},s0=at(0),s1=at(4),vx=(s1[0]-s0[0])*c.fps/4,vz=(s1[1]-s0[1])*c.fps/4;
  return t=>{const u=t-tk;let l=at((u+k)*c.fps),p=CL(cl,(u+k)*c.fps);if(u<-k){const d=u+k;l=[s0[0]+vx*d,s0[1]+vz*d]}if(u<-k+.25){const v=Math.hypot(vx,vz);p=MX(gait(v,.2+(u+k)*v/stride(v)),p,ss(u,-k,-k+.25))}if(u>k-.15)p=MX(p,idle(t,o),ss(u,k-.15,k+.45));
    return{x:x+l[0]*cs+l[1]*sn,z:z-l[0]*sn+l[1]*cs,yaw,p}}}
const LUNGE={pitch:30,lean:22,lh:52,lk:58,rh:-22,rk:42,la:75,lab:28,le:35,ra:60,rab:35,re:45,neck:14},
 PRONE={g:0,y:.155,pitch:86,lean:-9,lh:-4,lk:14,rh:12,rk:34,rho:12,la:128,lab:34,le:62,ra:138,rab:22,re:40,neck:24,lf:70,rf:62},
 SLIDE={g:0,y:.17,pitch:-50,lean:26,rh:34,rk:3,rf:-28,lh:42,lk:104,lho:16,lf:30,la:-48,lab:38,le:22,ra:22,rab:58,re:48,rho:0,neck:-6},
 READY={lh:44,lk:62,rh:44,rk:62,lho:13,rho:13,lean:32,la:38,ra:38,lab:26,rab:26,le:52,re:52,neck:16};
const fall=(base,u)=>u<=0?base:MX(MX(base,PM(LUNGE),ss(u,0,.26)),PM(PRONE),ss(u,.16,.56));
const keeper=(x,z,o)=>t=>({x,z:z+.05*Math.sin(t*2+o),yaw:face(-1,0),p:PM({...READY,lean:32+2*Math.sin(t*2.4+o)})});

// eight looks: body, skin map, skin tint, hair mesh (none = cropped, painted on the scalp), hair colour, brow, stubble
const LOOKS=[{b:0,s:0,t:'#f3e2d8',h:'short02',c:'#3a271b',w:0,d:.42},{b:1,s:1,t:'#ffffff',l:1.1,c:'#0d0a09',w:1,d:.3},{b:2,s:2,t:'#f6e6d2',h:'short01',c:'#15110f',w:0,d:.12},{b:3,s:0,t:'#f1ddd2',h:'short01',c:'#4a3320',w:1,d:.6},{b:1,s:1,t:'#fff4ea',l:1.7,h:'afro01',c:'#120d0b',w:1,d:.35},{b:2,s:2,t:'#e3c6a6',h:'short02',c:'#1a1410',w:1,d:.5},{b:0,s:0,t:'#e2c4aa',h:'short01',c:'#6e5230',w:0,d:.3},{b:3,s:1,t:'#ffffff',l:1.15,c:'#0a0807',w:1,d:.45}];
const matC={};
// Shirts are drawn flat in centimetres, like a real pattern sheet: front, back, one sleeve, and a strip for the collar
const SHEET={w:172,h:76,front:30,back:92,sleeve:146,sy:3,collar:52};
const mixc=(a,b,k)=>'#'+new THREE.Color(a).lerp(new THREE.Color(b),k).getHexString();
// shapes woven or printed across the whole shirt, centred on x. Most are one shade either side of the shirt colour, as they are on real ones
const soft=(kit,k)=>mixc(kit.shirt,contrast(kit.shirt,'#ffffff')<.25?'#7d8894':'#ffffff',k),deep=(kit,k)=>mixc(kit.shirt,'#000000',k);
const STRIPED=/^(stripes|damask)$/;
const PATTERN={
 // broad stripes, black down the middle, with a flower woven tone on tone through both colours
 damask(g,kit,w,h,R){const S=5.5;for(let i=-6;i<7;i+=2)R(i*S-S/2,0,S,h,kit.trim);if(w>30)for(const x of[-w,S*3.5])R(x,0,w-S*3.5,h,kit.trim);// the side panels are plain black, because stripes bend where the cloth is gathered
  for(let i=-7;i<8;i++){const dark=!(i&1)||w>30&&Math.abs(i)>3,c=dark?mixc(kit.trim,'#ffffff',.13):mixc(kit.shirt,'#7d8894',.24);for(let y=(i&1?4:0);y<h+5;y+=8){g.save();g.translate(i*S,y);g.fillStyle=c;
   for(let k=0;k<6;k++){g.rotate(Math.PI/3);g.beginPath();g.moveTo(0,-.35);g.bezierCurveTo(1,-1,.75,-2,0,-2.2);g.bezierCurveTo(-.75,-2,-1,-1,0,-.35);g.fill()}
   for(const s of[-1,1]){g.beginPath();g.moveTo(0,s*2.5);g.quadraticCurveTo(1.7,s*2.7,1.5,s*4.1);g.quadraticCurveTo(.3,s*3.9,0,s*2.5);g.quadraticCurveTo(-1.7,s*2.7,-1.5,s*4.1);g.quadraticCurveTo(-.3,s*3.9,0,s*2.5);g.fill()}g.restore()}}},
 sky(g,kit,w,h,R){const p=kit.trim;for(let i=-6;i<6;i++){const x=i*10.8+5.4;if(w>30&&Math.abs(x)>20)continue;R(x-2.6,0,5.2,h,'#f8fafb');R(x-3.05,0,.38,h,p);R(x+2.67,0,.38,h,p)}},
 stripes(g,kit,w,h,R){for(let i=-9;i<10;i+=2)if(w<30||Math.abs(i)<5)R(i*3.9-1.95,0,3.9,h,kit.trim)},
 shards(g,kit,w,h){const q=rngOf(31);for(let y=-4;y<h;y+=6)for(let x=-w-6;x<w;x+=7){const s=q()*4;poly(g,[[x+s,y],[x+s+7,y+2],[x+s+4,y+8]],q()<.5?deep(kit,.1):soft(kit,.07))}},
 wave(g,kit,w,h){for(let y=1;y<h;y+=2.6)stroke(g,y/2.6&1?soft(kit,.26):deep(kit,.07),.42,()=>{for(let x=-w;x<=w;x+=1)g[x===-w?'moveTo':'lineTo'](x,y+1.1*Math.sin(x*.42+y*.35))})},
 pins(g,kit,w,h,R){for(let x=-30;x<=30;x+=3)R(x-.09,0,.18,h,mixc(kit.shirt,kit.trim,.45))},
 gates(g,kit,w,h){for(let y=0;y<h+5;y+=5)for(let x=-w;x<w+5;x+=5)stroke(g,(x+y)/5&1?deep(kit,.16):soft(kit,.09),.2,()=>{g.moveTo(x-2.1,y+2.3);g.lineTo(x-2.1,y);g.arc(x,y,2.1,Math.PI,0);g.lineTo(x+2.1,y+2.3)})},
 chevron(g,kit,w,h){for(let y=-12;y<h;y+=4.4)poly(g,[[-w,y+w*.36],[0,y],[w,y+w*.36],[w,y+w*.36+1.9],[0,y+1.9],[-w,y+w*.36+1.9]],y/4.4&1?deep(kit,.09):soft(kit,.07))},
 scales(g,kit,w,h){for(let y=0,i=0;y<h+3;y+=2.4,i++)for(let x=-w-(i&1)*2;x<w+4;x+=4)stroke(g,soft(kit,.14),.17,()=>g.arc(x,y,2,0,Math.PI))},
 trees(g,kit,w,h){for(let y=0,i=0;y<h+4;y+=5.4,i++)for(let x=-w-(i&1)*2.6;x<w+4;x+=5.2)poly(g,[[x,y],[x+1.3,y+3.2],[x+.25,y+3.2],[x+.25,y+4.1],[x-.25,y+4.1],[x-.25,y+3.2],[x-1.3,y+3.2]],soft(kit,.13))},
 hoopsoft(g,kit,w,h,R){for(let y=0,i=0;y<h;y+=3.6,i++){R(-w,y,2*w,1.8,deep(kit,.16));R(-w,y+1.8,2*w,.12,soft(kit,.12))}},
 tartan(g,kit,w,h,R){g.globalAlpha=.5;for(let x=-36;x<=36;x+=9){R(x-1.6,0,3.2,h,deep(kit,.24));R(x+4.3,0,.24,h,soft(kit,.3))}for(let y=2;y<h;y+=9){R(-w,y-1.6,2*w,3.2,deep(kit,.24));R(-w,y+4.3,2*w,.24,soft(kit,.3))}g.globalAlpha=1},
 harp(g,kit,w,h){for(let y=0;y<h+8;y+=6)for(let x=-w;x<w+6;x+=6)for(const[a,b]of[[1,1],[-1,1]])stroke(g,deep(kit,.15),.24,()=>{g.moveTo(x,y);g.quadraticCurveTo(x+a*3,y,x+a*3,y+b*3);g.moveTo(x+a*.8,y);g.lineTo(x+a*3,y+2.2)})}};
// invented makers. Three small marks shared round the league
const MAKER={slant(g,c){for(const x of[-1.25,-.1])poly(g,[[x,.7],[x+.75,-.7],[x+1.4,-.7],[x+.65,.7]],c)},dots(g,c){for(const[x,y,r]of[[-.95,.3,.42],[0,-.25,.42],[.95,.3,.42]])disc(g,x,y,r,c)},loop(g,c){stroke(g,c,.36,()=>{g.moveTo(-1.3,.5);g.bezierCurveTo(-.6,-1.6,.6,1.6,1.3,-.5)})}};
// the league's own sleeve patch: a goal frame and a ball. Same either way round, because one drawing does both arms
function patch(g,x,y,r){g.save();g.translate(x,y);disc(g,0,0,r,'#ffffff');disc(g,0,0,r*.93,'#0b1f4d');stroke(g,'#ffffff',r*.13,()=>{g.moveTo(-r*.62,r*.42);g.lineTo(-r*.62,-r*.3);g.lineTo(r*.62,-r*.3);g.lineTo(r*.62,r*.42)});disc(g,0,r*.2,r*.3,'#e3122f');starAt(g,0,-r*.58,r*.2,'#ffffff');g.restore()}
// lettering set by its real height in centimetres, squeezed only when a name is too long for the shoulders
function press(g,kit,s,x,y,cap,wide,ls=0){if(s==='')return;g.save();g.font='400 100px '+ANTON;g.textAlign='center';g.textBaseline='alphabetic';if('letterSpacing'in g)g.letterSpacing=ls*100+'px';const m=g.measureText(s),z=cap/(g.measureText('H').actualBoundingBoxAscent||86),w=m.width*z,q=w>wide?wide/w:1,ky=Math.max(q,Math.min(1,q*1.35));g.translate(x,y+cap*ky/2);g.scale(z*q,z*ky);
  if(STRIPED.test(kit.pat)||kit.pat==='sky'){g.lineWidth=cap>10?16:20;g.lineJoin='round';g.strokeStyle=kit.pat==='sky'?kit.shirt:kit.trim;if(kit.pat!=='sky')g.strokeText(s,0,0)}
  g.fillStyle=kit.ink;g.fillText(s,0,0);if(cap>10){// a fine line set in from the edge, and the league's mark at the foot
    g.save();g.lineWidth=2.2;g.strokeStyle=mixc(kit.ink,STRIPED.test(kit.pat)?kit.trim:kit.shirt,.34);g.globalAlpha=.7;g.beginPath();g.setLineDash([]);g.strokeText(s,0,0);g.restore()}g.restore()}
const CM=[9,18];// drawing scale, dots to the centimetre: normal, and for whoever is under the magnifier
function kitTex(kit,num,B,hi){const key='k'+[kit.id||kit.shirt,num,B.id,hi?1:0].join('_');if(matC[key])return matC[key];const TW=SHEET.w*CM[hi?1:0],k=TW/SHEET.w,TH=Math.round(SHEET.h*k),c=B.cut.shirt,p=kit.trim||kit.shirt,H=SHEET.h;return matC[key]=texOf(canvas(TW,TH,g=>{
  const at=(x,y)=>g.setTransform(k,0,0,k,x*k,y*k),R=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h)},stitch=(y,x0,x1)=>{g.lineCap='butt';g.lineWidth=.07;g.setLineDash([.32,.16]);g.strokeStyle='rgba(0,0,0,.34)';g.beginPath();g.moveTo(x0,y);g.lineTo(x1,y);g.stroke();g.strokeStyle='rgba(255,255,255,.22)';g.beginPath();g.moveTo(x0,y+.09);g.lineTo(x1,y+.09);g.stroke();g.setLineDash([])};
  const panel=(x,y,w,h,f)=>{g.save();at(0,0);g.beginPath();g.rect(x,y,w,h);g.clip();f();g.restore()};
  at(0,0);R(0,0,SHEET.w,H,kit.shirt);
  // the pattern woven into the cloth: small slanted shards, one shade either side of the shirt colour
  const weave=(x0,w,h)=>{const q=rngOf(5);at(x0,0);for(let y=0;y<h;y+=1.5)for(let x=-w;x<w;x+=2.6){const s=(y/1.5&1)*1.3;g.fillStyle=q()<.5?'#fff':'#000';g.globalAlpha=q()*.035;g.beginPath();g.moveTo(x+s,y);g.lineTo(x+s+2.6,y);g.lineTo(x+s+1.3,y+1.5);g.lineTo(x+s-1.3,y+1.5);g.fill()}g.globalAlpha=1};
  const cloth_=(w,h)=>{if(kit.pat&&!kit.plain)PATTERN[kit.pat](g,kit,w,h,R)},sp=kit.sponsor;
  for(const back of[0,1])panel(back?62:0,0,back?60:62,H,()=>{const cx=back?SHEET.back:SHEET.front;at(cx,0);cloth_(32,H);weave(cx,32,H);
    if(kit.pat==='sky'&&back){const f=g.createLinearGradient(0,4,0,60);f.addColorStop(0,kit.shirt);f.addColorStop(.74,kit.shirt);f.addColorStop(1,kit.shirt+'00');R(-15.95,0,31.9,60,f)}
    if(STRIPED.test(kit.pat)&&back){R(-15.6,0,31.2,46,kit.trim)}
    stitch(c.hem-2.1,-32,32);stitch(c.hem-1.75,-32,32);if(kit.plain)return;
    neckline(g,kit,c,back,p);
    if(back){const who=kit.club&&kit.club.men[num];press(g,kit,String(num),0,32,23.5,27,.01);if(who)press(g,kit,who.back,0,14.6,5.3,29,.035);g.save();g.translate(0,8.4);g.scale(.62,.62);if(kit.maker!==0&&kit.club)MAKER[kit.club.maker](g,kit.ink);g.restore()}
    else{const y=26.2;if(kit.chest){g.fillStyle=kit.chest;g.fillRect(-14.4,y-5.6,28.8,11.2)}
      if(sp)sponsorStack(g,sp,0,y,sp.lines.length>1?27.5:28,sp===SPONSORS.slowmo?5.6:sp.lines.length>2?9.6:9,kit.sp||kit.ink,kit.chest||(kit.pat==='sky'?'#f8fafb':kit.shirt));
      if(kit.club){g.save();g.translate(-8.2,12.4);MAKER[kit.club.maker](g,STRIPED.test(kit.pat)?'#17181a':kit.ink);if(STRIPED.test(kit.pat)){at(cx,0)}g.restore();
       g.save();g.shadowColor='rgba(0,0,0,.4)';g.shadowBlur=.25*k;g.shadowOffsetY=.12*k;crest(g,kit.c,8.2,13.4,8.6);g.restore();
       g.save();g.globalAlpha=.1;for(let i=0;i<26;i++){g.fillStyle=i&1?'#000':'#fff';g.fillRect(5.4,9.9+i*.27,5.6,.1)}g.restore()}}});
  // sleeve: pattern down its length, the league patch, and a cuff with a fine line above it
  panel(122,0,50,CUFF_END,()=>{const arm=kit.arm||kit.shirt,cf=kit.cuff||p;at(SHEET.sleeve,0);R(-26,0,52,CUFF_END,arm);if(!kit.arm)cloth_(26,CUFF_END);weave(SHEET.sleeve,26,CUFF_END);at(SHEET.sleeve,0);const y=c.cuff-1.7;if(!kit.plain||kit.trim){R(-26,y,52,20,cf);R(-26,y-.6,52,.28,cf)}stitch(y+.22,-26,26);if(kit.club&&!kit.gloves)patch(g,0,c.cuff-11,3.1)});
  // collar: ribbed, with a line round it that depends on the style
  panel(122,SHEET.collar-1,50,SHEET.h-SHEET.collar+1,()=>{at(122,SHEET.collar);const st=kit.col,base=st==='button'?kit.shirt:st==='polo'?p:p;R(0,-1,50,30,base);const l=kit.line||(kit.pat==='sky'?'#f8fafb':kit.arm||kit.shirt);if(st==='crew2'){R(0,.2,50,.5,l);R(0,1.35,50,.5,l)}else if(st==='button'){R(0,1.5,50,.42,kit.cuff||kit.ink)}else if(l!==base)R(0,.95,50,.34,l);for(let x=0;x<50;x+=.3)R(x,-1,.11,9,'rgba(0,0,0,.2)')})}))}
const CUFF_END=46;
// what sits just under the collar at the front: a V, a buttoned placket, or a plain round band
function neckline(g,kit,c,back,p){const n=c.neck,w=c.nw;if(back)return;const st=kit.col;
  if(st==='vee'){poly(g,[[-w*.62,n-3.6],[-w*.62,n-6],[w*.62,n-6],[w*.62,n-3.6],[0,n+4.6]],p);poly(g,[[-w*.62,n-5],[w*.62,n-5],[0,n+2.7]],deep(kit,.3));if(kit.line)stroke(g,kit.line,.6,()=>{g.moveTo(-w*.62,n-3.9);g.lineTo(0,n+4);g.lineTo(w*.62,n-3.9)})}
  if(st==='polo'||st==='button'){const f=st==='polo'?p:kit.shirt,e=st==='polo'?kit.shirt:kit.cuff||kit.ink;g.fillStyle=e;g.fillRect(-1.55,n-3,3.1,9.3);g.fillStyle=f;g.fillRect(-1.3,n-3,2.6,9.05);for(const y of[1.6,4.4]){disc(g,0,n+y,.46,'rgba(0,0,0,.35)');disc(g,0,n+y-.05,.42,st==='polo'?kit.shirt:kit.cuff||kit.ink);disc(g,-.1,n+y-.05,.07,'#0008');disc(g,.1,n+y-.05,.07,'#0008')}}
  if(st==='crew2'){stroke(g,p,.5,()=>{g.moveTo(-w*.9,n-4.6);g.quadraticCurveTo(-w*.55,n+1.3,0,n+1.3);g.quadraticCurveTo(w*.55,n+1.3,w*.9,n-4.6)})}}
// shorts: front and back, with the squad number and a small badge
function shortsTex(kit,num,B){const key='k_'+[kit.id||kit.shorts,num,B.id].join('_');if(matC[key])return matC[key];const k=12,c=B.cut.shorts;return matC[key]=texOf(canvas(118*k,46*k,g=>{g.scale(k,k);g.fillStyle=kit.shorts;g.fillRect(0,0,118,46);if(kit.side){g.fillStyle=kit.side;for(const x of[-2.6,56.4,115.4])g.fillRect(x,0,5.2,46)}
  const ink=[kit.trim,kit.ink,kit.shirt,'#f4f5f3'].find(x=>x&&contrast(x,kit.shorts)>.25)||'#17191c';g.setLineDash([.32,.16]);g.lineWidth=.08;for(const d of[1.9,2.3]){g.strokeStyle='rgba(0,0,0,.35)';g.beginPath();g.moveTo(0,c.hem-d);g.lineTo(118,c.hem-d);g.stroke()}g.setLineDash([]);
  if(!kit.plain){press(g,{ink},String(num),11.9,c.hem-7.4,5.4,9);if(kit.club)crest(g,kit.c,47.1,c.hem-7.8,7.4)}}))}
const contrast=(a,b)=>{const l=x=>{const c=new THREE.Color(x);return .3*c.r+.59*c.g+.11*c.b};return Math.abs(l(a)-l(b))};
// baked shade: closes armpits, collars, ears and the gap under the shirt, where the lamps cannot reach
const SHADE=`#include <aomap_fragment>
float ao=clamp(vColor.r*1.12,0.,1.);reflectedLight.indirectDiffuse*=ao*ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(.55,1.,ao);reflectedLight.directSpecular*=ao;`;
const shade=s=>s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>',SHADE);
// woven cloth: two sizes of crease, a fine knit that fades out with distance, and trim where the edges are
const cloth=(o,n,kind,trim)=>{const m=new THREE.MeshStandardMaterial({roughness:.74,metalness:0,side:THREE.DoubleSide,normalMap:FOLD,normalScale:new THREE.Vector2(n,n),vertexColors:true,skinning:true,...o});m.onBeforeCompile=s=>{s.uniforms.trim={value:lin(trim)};s.uniforms.kind={value:kind};shade(s);
  s.fragmentShader='uniform vec3 trim;uniform float kind;\n'+s.fragmentShader.replace('#include <color_fragment>',`float e=fwidth(vColor.g)*.7+.004,k=0.;
if(kind<.5)k=1.-smoothstep(.15-e,.15+e,vColor.g);else if(kind<1.5)k=1.-smoothstep(.12-e,.12+e,vColor.g);else{float g=vColor.g;k=smoothstep(.05-e,.05+e,g)*(1.-smoothstep(.13-e,.13+e,g))+smoothstep(.19-e,.19+e,g)*(1.-smoothstep(.27-e,.27+e,g));}
diffuseColor.rgb=mix(diffuseColor.rgb,trim,k);
if(kind<1.5){float st=kind<.5?vColor.b:vColor.g;diffuseColor.rgb*=1.-.3*(1.-smoothstep(.0,.02+e,abs(st-.22)));}
vec2 q=vUv*(kind<.5?vec2(620.,250.):kind<1.5?vec2(230.):vec2(260.,170.));float fd=clamp(1.2-max(length(dFdx(q)),length(dFdy(q)))*3.2,0.,1.);diffuseColor.rgb*=1.-fd*.2*smoothstep(.1,.9,sin(q.x*6.283)*sin(q.y*6.283+floor(q.x*2.)*3.14159)*.5+.5);`)
   .replace('#include <normal_fragment_maps>',`vec2 nu=kind<.5?vUv*vec2(1.7,.62):kind<1.5?vUv*.7:vUv*vec2(2.,.6);vec3 mapN=texture2D(normalMap,nu).xyz*2.-1.,m2=texture2D(normalMap,nu.yx*2.3+.31).xyz*2.-1.;mapN.xy=(mapN.xy*.8+m2.xy*.16)*normalScale;normal=perturbNormal2Arb(-vViewPosition,normal,normalize(mapN),faceDirection);`)};return m};
// shirts and shorts: creases baked from the draped cloth, sleeves cut and sewn as their own panel, and a mesh knit up close
const garment=(map,nm,cm,trim,shirt,hem)=>{const m=new THREE.MeshStandardMaterial({map,normalMap:nm,roughness:.68,metalness:0,side:THREE.DoubleSide,vertexColors:true,skinning:true});
  // without a name of its own the shorts would borrow the shirt's shader, and lose their number, crest and piping
  m.customProgramCacheKey=()=>shirt?'shirt':'shorts';m.onBeforeCompile=s=>{s.uniforms.trim={value:lin(trim)};s.uniforms.fine={value:FOLD};s.uniforms.hem={value:hem};shade(s);
  // the shirt always hangs outside the shorts, even when a raised thigh would push through it
  if(!shirt)s.vertexShader='uniform float hem;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
{vec4 far=projectionMatrix*vec4(mvPosition.xyz*(1.+.07*smoothstep(hem-.11,hem-.03,position.y)/length(mvPosition.xyz)),1.);gl_Position.z=far.z/far.w*gl_Position.w;}`);
  if(shirt)s.vertexShader='attribute vec2 uv2;varying vec2 vS;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvS=uv2;');
  const pre=shirt?'float edge=(vColor.g-.5)*8.;bool sl=edge>0.;vec2 sq=sl?vS:vUv;':'vec2 sq=vUv;';
  s.fragmentShader=(shirt?'varying vec2 vS;\n':'')+'uniform vec3 trim;uniform sampler2D fine;\n'+s.fragmentShader.replace('#include <map_fragment>',pre+(shirt?`vec4 c0=texture2D(map,vUv),c1=texture2D(map,vS);diffuseColor.rgb*=mapTexelToLinear(sl?c1:c0).rgb;
float aw=fwidth(edge);float seam=1.-smoothstep(.05,.05+max(aw,.06),abs(edge));float st=(1.-smoothstep(.04,.04+aw,abs(abs(edge)-.45)))*clamp(1.4-aw*5.,0.,1.);diffuseColor.rgb*=1.-(seam*.42+st*.16)*step(.5,vColor.b);`:`diffuseColor.rgb*=mapTexelToLinear(texture2D(map,vUv)).rgb;
float e=fwidth(vColor.b)*.7+.002;diffuseColor.rgb=mix(diffuseColor.rgb,trim,1.-smoothstep(.12-e,.12+e,vColor.b));diffuseColor.rgb*=1.-.28*(1.-smoothstep(0.,.008+e,abs(vColor.b-.135)));`)+`
vec2 cq=sq*vec2(${cm[0].toFixed(1)},${cm[1].toFixed(1)}),kq=cq*vec2(3.1,2.6);kq.x+=.5*mod(floor(kq.y),2.);float kd=clamp(1.25-length(fwidth(cq*vec2(3.1,2.6)))*1.5,0.,1.);float hole=1.-smoothstep(.16,.3,length(fract(kq)-.5));diffuseColor.rgb*=1.-kd*.2*hole;`)
   .replace('#include <color_fragment>','')
   .replace('#include <normal_fragment_maps>',`vec2 a0=dFdx(vUv),a1=dFdy(vUv);${shirt?'if(sl){a0=dFdx(vS);a1=dFdy(vS);}':''}a0.y=-a0.y;a1.y=-a1.y;a0*=vec2(${cm[0].toFixed(1)},${cm[1].toFixed(1)});a1*=vec2(${cm[0].toFixed(1)},${cm[1].toFixed(1)});
vec3 p0=dFdx(-vViewPosition),p1=dFdy(-vViewPosition);float dt=a0.x*a1.y-a1.x*a0.y;
if(abs(dt)>1e-12&&${shirt?'vColor.b>.5':'vColor.r>.0'}){float sg=sign(dt);vec3 S=(p0*a1.y-p1*a0.y)*sg,Tn=(p1*a0.x-p0*a1.x)*sg;S=normalize(S-normal*dot(S,normal));Tn=normalize(Tn-normal*dot(Tn,normal));
vec3 mN=${shirt?'(sl?texture2D(normalMap,vS):texture2D(normalMap,vUv))':'texture2D(normalMap,vUv)'}.xyz*2.-1.;vec2 f2=texture2D(fine,cq/26.).xy*2.-1.;mN.xy=mN.xy/max(mN.z,.3)*2.6+f2*.1;normal=normalize(normal+S*mN.x+Tn*mN.y);}`)
   .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse*=1.+.25*pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);')};return m};
const hemOf=B=>(B.geo.shirt.boundingBox||(B.geo.shirt.computeBoundingBox(),B.geo.shirt.boundingBox)).min.y;
function mats(kit,num,seed,L,B){const K='m'+[kit.id||kit.shirt+kit.shorts,num,seed].join('_');if(matC[K])return matC[K];
  const skin=new THREE.MeshStandardMaterial({color:lin(L.t).multiplyScalar(L.l||1),map:TEX.skin[L.s],bumpMap:TEX.skin[L.s],bumpScale:.0035,roughness:.5,vertexColors:true,skinning:true}),sl=kit.gloves||kit.sleeves?1:0,gl=kit.gloves?1:0;
  skin.onBeforeCompile=s=>{Object.assign(s.uniforms,{gc:{value:lin('#c9d0d2')},sc:{value:lin(kit.shirt)},hc:{value:lin(L.c)},wear:{value:new THREE.Vector3(sl,gl,L.d)},crop:{value:L.h?1:0},hem:{value:hemOf(B)}});shade(s);
    // the leg inside the shorts goes back with them, or it would show through
    s.vertexShader='varying vec2 vG;uniform vec3 wear;uniform float hem;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
{float gl=0.;for(int i=0;i<4;i++){float b=skinIndex[i];if(abs(b-${BI.thighL}.)<.5||abs(b-${BI.thighR}.)<.5||abs(b-${BI.hips??0}.)<.5)gl+=skinWeight[i];}
vec4 far=projectionMatrix*vec4(mvPosition.xyz*(1.+.07*step(.5,gl)*smoothstep(hem-.11,hem-.03,position.y)/length(mvPosition.xyz)),1.);gl_Position.z=far.z/far.w*gl_Position.w;}`).replace('#include <begin_vertex>',`#include <begin_vertex>
float gh=0.,gf=0.;for(int i=0;i<4;i++){float b=skinIndex[i],w=skinWeight[i];if(abs(b-${BI.handL}.)<.5||abs(b-${BI.handR}.)<.5)gh+=w;if(abs(b-${BI.farmL}.)<.5||abs(b-${BI.farmR}.)<.5||abs(b-${BI.uarmL}.)<.5||abs(b-${BI.uarmR}.)<.5)gf+=w;}
vG=vec2(gh*wear.y,gf*wear.x);transformed+=normal*(vG.x*.010+vG.y*.007);`);
    s.fragmentShader='varying vec2 vG;uniform vec3 gc,sc,hc,wear;uniform float crop;\n'+s.fragmentShader.replace('#include <color_fragment>',`float cl=step(.35,max(vG.x,vG.y));
float gr=dot(diffuseColor.rgb,vec3(.3,.6,.1));float nz=fract(sin(dot(floor(vUv*1400.),vec2(12.9898,78.233)))*43758.5453);vec2 sf=fwidth(vUv)*1400.;nz=mix(nz,.5,clamp(max(sf.x,sf.y)*1.3-.3,0.,1.));
diffuseColor.rgb=mix(diffuseColor.rgb,hc*1.1,smoothstep(.25,.8,vColor.g)*crop*.9);
diffuseColor.rgb=mix(diffuseColor.rgb,mix(hc,vec3(gr)*.6,.35),smoothstep(.1,.9,vColor.b)*wear.z*(.45+.55*nz));
diffuseColor.rgb=mix(diffuseColor.rgb,sc,step(.4,vG.y));if(vG.x>.35){float a=smoothstep(.35,.4,vG.x)*(1.-smoothstep(.72,.76,vG.x));diffuseColor.rgb=mix(gc,mix(sc,vec3(.02),.55),a);}`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness+.12*(1.-vColor.r),.8,max(cl,smoothstep(.3,.8,vColor.g)));')
     .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse+=(1.-cl)*diffuseColor.rgb*vec3(.055,.014,.008)*(1.-abs(dot(normalize(vViewPosition),normal)));')};
  const card=(map,c,cut,hair)=>{const m=new THREE.MeshStandardMaterial({map,color:c,roughness:hair?.72:.6,side:THREE.DoubleSide,alphaTest:cut,vertexColors:true,skinning:true,...(hair?{bumpMap:map,bumpScale:.006}:{})});m.alphaToCoverage=true;m.onBeforeCompile=s=>{shade(s);s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','').replace('#include <alphatest_fragment>','diffuseColor.a=clamp((diffuseColor.a-ALPHATEST)/max(fwidth(diffuseColor.a),.0001)+.5,0.,1.);if(diffuseColor.a<.02)discard;')};return m};
  const boots=bootM[seed%7]||(bootM[seed%7]=bootMat(seed%7));
  const tr=kit.plain&&!kit.trim?kit.shirt:kit.trim||'#17191c';
  const M={shirt:garment(kitTex(kit,num,B),B.nm.shirt,[SHEET.w,SHEET.h],tr,true,0),shorts:garment(shortsTex(kit,num,B),B.nm.shorts,[118,46],tr===kit.shorts?(contrast(kit.shirt,kit.shorts)>.15?kit.shirt:kit.ink):tr,false,hemOf(B)),socks:cloth({color:lin(kit.socks)},.22,2,kit.sockTop||(tr===kit.socks?kit.shorts:tr)),boots,skin,eyes:new THREE.MeshStandardMaterial({map:TEX.eye,color:0xb4b4b4,roughness:.08,skinning:true}),brow:card(TEX.brow[L.w],lin(L.c),.3)};
  if(L.h)M['hair_'+L.h]=card(TEX.hair[L.h],lin(L.c).multiplyScalar(3.4),.3,1);return matC[K]=M}
// keep the phone's memory in check: let go of kits nobody on the pitch is wearing
// Frees the pictures, not the materials: throwing away the last material of a kind makes the browser rebuild its shader, a visible stall before the next call.
function tidyKits(men){const on=new Set();men.forEach(m=>{const M=m.M;for(const n in M){on.add(M[n]);if(M[n].map)on.add(M[n].map)}});const ks=Object.keys(matC);if(ks.length<26)return;for(const k of ks){const v=matC[k];if(k[0]==='k'?!on.has(v):!on.has(v.shirt)){if(k[0]==='k')v.dispose();delete matC[k]}}}
const NOCAST={eyes:1,brow:1};
class Man{
  constructor(kit,num,fn,seed){const L=LOOKS[seed%8],B=this.B=BODY[L.b];this.fn=fn;this.num=num;this.kit=kit;this.root=new THREE.Group();
    const sk=this.sk=new THREE.Skeleton(Array.from({length:NB},()=>new THREE.Bone()),Array.from({length:NB},()=>new THREE.Matrix4()));sk.update=function(){if(this.boneTexture)this.boneTexture.needsUpdate=true};
    const M=this.M=mats(kit,num,seed,L,B),I=new THREE.Matrix4();for(const n in M){const m=new THREE.SkinnedMesh(B.geo[n],M[n]);m.bind(sk,I);m.frustumCulled=false;m.castShadow=!NOCAST[n];m.receiveShadow=true;this.root.add(m)}
    this.p=Array.from({length:NB},()=>new V());this.q=Array.from({length:NB},()=>new Qt());
    const pt=(b,v)=>()=>v.clone().sub(B.H[BI[b]]).applyQuaternion(this.q[BI[b]]).add(this.p[BI[b]]),bn=b=>()=>this.p[BI[b]].clone();
    this.leg=['L','R'].map((s,i)=>{const k=i?-1:1,f=B.H[BI['foot'+s]];return{k:bn('shin'+s),ank:pt('foot'+s,new V(f.x,f.y-.01,f.z+.03)),toe:pt('foot'+s,new V(f.x+k*.02,.045,B.toe)),thf:pt('thigh'+s,new V(k*B.thf.x,B.thf.y,B.thf.z))}});
    this.arm=['L','R'].map(s=>{const a=B.H[BI['farm'+s]],b=B.H[BI['hand'+s]];return{mid:pt('farm'+s,a.clone().lerp(b,.62)),hd:pt('hand'+s,b.clone().add(b.clone().sub(a).multiplyScalar(.36)))}});this.elb=['L','R'].map(s=>pt('farm'+s,B.H[BI['farm'+s]]));this.rib=pt('chest',B.rib);this.brow=pt('head',B.brow);this.cap=['L','R'].map((s,i)=>pt('uarm'+s,B.cap.clone().setX((i?-1:1)*B.cap.x)))}
  pose(t){const s=this.fn(t),{p,q,B}=this,Y=qb.setFromAxisAngle(new V(0,1,0),s.yaw),H=B.H;
    for(let b=0;b<NB;b++)q[b].fromArray(s.p.q,b*4).normalize().premultiply(Y);
    p[0].set(0,0,0);for(let b=1;b<NB;b++)p[b].copy(H[b]).sub(H[PAR[b]]).applyQuaternion(q[PAR[b]]).add(p[PAR[b]]);
    let lo=9;const v=new V();for(const f of['footL','footR'])for(const z of[-.055,.06,B.toe-H[BI[f]].z-.02]){v.set(0,-H[BI[f]].y,z).applyQuaternion(q[BI[f]]).add(p[BI[f]]);lo=Math.min(lo,v.y)}
    const y=s.p.g*-lo+(1-s.p.g)*s.p.y;for(let b=0;b<NB;b++){p[b].x+=s.x;p[b].y+=y;p[b].z+=s.z}
    if(s.p.g<1)for(const S of'LR')this.plant(BI['thigh'+S],BI['shin'+S],BI['foot'+S]);
    const m=new THREE.Matrix4(),o=new V(),one=new V(1,1,1);for(let b=0;b<NB;b++){o.copy(H[b]).applyQuaternion(q[b]).negate().add(p[b]);m.compose(o,q[b],one).toArray(this.sk.boneMatrices,b*16)}}
  // keep a boot out of the turf: lift the ankle and bend the leg to suit
  plant(h,k,f){const{p,q,B}=this,H=B.H,v=new V();let lo=0;for(const z of[-.055,.06,B.toe-H[f].z-.02])for(const x of[-.04,.04]){v.set(x,-H[f].y,z).applyQuaternion(q[f]).add(p[f]);lo=Math.min(lo,v.y)}if(lo>-.002)return;
    const a=p[h].distanceTo(p[k]),b=p[k].distanceTo(p[f]),T=p[f].clone();T.y-=lo;const n=T.clone().sub(p[h]),d=clamp(n.length(),Math.abs(a-b)+.02,a+b-.002);n.normalize();
    const kn=p[k].clone().sub(p[h]),pole=kn.clone().addScaledVector(n,-kn.dot(n));if(pole.length()<.01)pole.set(0,0,1).applyQuaternion(q[h]).addScaledVector(n,-n.dot(pole));pole.normalize();
    const c=(a*a+d*d-b*b)/(2*d),K=p[h].clone().addScaledVector(n,c).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-c*c))),A=p[h].clone().addScaledVector(n,d),r=(x,y)=>new Qt().setFromUnitVectors(x.normalize(),y.normalize());
    q[h].premultiply(r(kn,K.clone().sub(p[h])));q[k].premultiply(r(p[f].clone().sub(p[k]),A.clone().sub(K)));p[k].copy(K);p[f].copy(A)}
  // fingers straight, for a raised arm
  open(){for(const o of this.root.children)if(o.geometry===this.B.geo.skin&&this.B.palm)o.geometry=this.B.palm;return this}
  at(t,f){this.pose(t);return f()}
  // every skinned vertex, for measuring the truth
  each(t,f,parts=['shirt','shorts','socks','boots','skin']){this.pose(t);const M=this.sk.boneMatrices;for(const n of parts){const{f:P,si,sw}=this.B.raw[n];for(let i=0,k=0;i<P.length;i+=3,k+=4){let x=0,y=0,z=0,arm=0;for(let j=0;j<4;j++){const w=sw[k+j]/255;if(!w)continue;const b=si[k+j],m=b*16;if(ARMB.has(b))arm+=w;x+=w*(M[m]*P[i]+M[m+4]*P[i+1]+M[m+8]*P[i+2]+M[m+12]);y+=w*(M[m+1]*P[i]+M[m+5]*P[i+1]+M[m+9]*P[i+2]+M[m+13]);z+=w*(M[m+2]*P[i]+M[m+6]*P[i+1]+M[m+10]*P[i+2]+M[m+14])}f(x,y,z,arm,n,i)}}}
  // the point of the body nearest to a spot, and whether it counts as arm: anything below the armpit does
  near(t,c,lim=9){let b={d:lim};this.each(t,(x,y,z,a,n,i)=>{const d=Math.hypot(x-c.x,y-c.y,z-c.z);if(d<b.d)b={d,n,i,a,p:new V(x,y,z)}});if(b.n){const P=this.B.raw[b.n].f,H=this.B.H,S=P[b.i]>0?'L':'R',o=H[BI['uarm'+S]],v=H[BI['farm'+S]].clone().sub(o);b.along=new V(P[b.i],P[b.i+1],P[b.i+2]).sub(o).dot(v)/v.lengthSq();b.arm=b.a>.35&&b.along>.38}return b}
  // roll a ball in towards c along u and stop it where it first touches this body
  touch(t,c,u){const q=[];this.each(t,(x,y,z)=>{if(Math.hypot(x-c.x,y-c.y,z-c.z)<.85)q.push(x,y,z)});const o=new V();for(let k=.6;k>-.3;k-=.003){o.copy(c).addScaledVector(u,-k);for(let i=0;i<q.length;i+=3)if((q[i]-o.x)**2+(q[i+1]-o.y)**2+(q[i+2]-o.z)**2<R*R)return o.addScaledVector(u,-.003)}return o}
  reach(t){let m=-1e9;this.each(t,(x,y,z,a)=>{if(a<.35&&x>m)m=x});return m}
}
let ARMB;

/* ---------- football boots ---------- */
// Our own design, built by the page: a knitted upper wrapped round the foot from the toe to a snug collar, a thin plate, and eleven studs that taper.
// It fills the space of the plain shoe it replaces. Calls are still measured on that shoe (raw.boots), so no answer can change.
// each row is one hoop round the foot, toe first: where it meets the sole (along, up), where it crosses the top (along, up), half width, and how square it is below
const LAST=[[1,.024,1,.0285,.003,.6],[.988,.0212,.992,.034,.019,.55],[.958,.0188,.965,.0405,.0315,.5],[.9,.0158,.915,.0465,.0435,.45],[.81,.0142,.835,.0535,.0535,.42],[.69,.013,.755,.063,.0565,.42],[.56,.0145,.675,.0765,.0525,.45],[.43,.0165,.6,.0895,.0475,.48],[.3,.016,.545,.1,.0445,.5],[.17,.0145,.51,.1075,.0435,.55],[.055,.0165,.49,.112,.0425,.7],[.004,.034,.478,.1155,.042,.9],[-.006,.06,.47,.119,.0415,1],[.012,.088,.462,.1225,.0405,1],[.034,.112,.456,.126,.0395,1]];
const STUDS=[[.075,-.56],[.075,.56],[.215,-.62],[.215,.62],[.55,-.7],[.54,.72],[.675,-.8],[.665,.8],[.8,-.7],[.79,.72],[.735,0],[.895,-.36],[.89,.4]];
function bootGeo(raw){const f=raw.f,n=f.length/3;let zb=9,tz=-9,yt=0;const old=[];for(let i=0;i<n;i++)if(f[i*3]>0){old.push(i);const z=f[i*3+2];if(z<zb)zb=z;if(z>tz)tz=z;yt=Math.max(yt,f[i*3+1])}
  const Lz=tz-zb,sc=Lz/.283,span=s=>{let a=9,b=-9;for(const i of old)if(Math.abs((f[i*3+2]-zb)/Lz-s)<.06){a=Math.min(a,f[i*3]);b=Math.max(b,f[i*3])}return[(a+b)/2,(b-a)/2]},CX=[.1,.62,.95].map(s=>span(s)[0]),mid=s=>s<.62?lerp(CX[0],CX[1],ss(s,.1,.62)):lerp(CX[1],CX[2],ss(s,.62,.95)),wide=span(.62)[1]/.0583;
  const pos=[],uv=[],col=[],idx=[],foot=[],add=(x,y,z,u,v,a,k=0)=>{pos.push(x,Math.max(0,y),z);uv.push(u,v);col.push(a,255,255,255);foot.push(k);return pos.length/3-1},quad=(a,b,c,d)=>idx.push(a,b,c,a,c,d);
  // a smooth line through the hoops
  const hoop=k=>{const K=LAST.length-1,i=Math.min(K-1,k|0),t=k-i,q=j=>LAST[clamp(j,0,K)],a=q(i-1),b=q(i),c=q(i+1),d=q(i+2);return b.map((v,j)=>.5*(2*v+(c[j]-a[j])*t+(2*a[j]-5*v+4*c[j]-d[j])*t*t+(3*v-a[j]-3*c[j]+d[j])*t*t*t))};
  const K=LAST.length-1,skin=(k,a)=>{const[qs,qy,ts,ty,w,e]=hoop(k),c=Math.cos(a),s=Math.sin(a),up=ss(k,3,11),b=lerp(.34,.5,up),h=c>0?b+(1-b)*Math.pow(c,lerp(1.12,1,up)):b-b*Math.pow(-c,e<.8?.85:1),x=Math.sign(s)*Math.pow(Math.abs(s),c>0?lerp(.96,.9,up):e)*w*wide;
    let sa=lerp(qs,ts,h),y=lerp(qy,ty,h);y-=.007*ss(k,10,K)*Math.pow(Math.abs(s),2);const p=[mid(sa)+x-.004*ss(h,.4,1)*ss(k,3,7),y*sc,zb+sa*Lz];return p};
  const NK=34,NA=32,ring=[];
  for(let i=0;i<=NK;i++){const k=.02+(K-.02)*Math.pow(i/NK,.94),r=[];for(let j=0;j<=NA;j++){const a=-Math.PI+2*Math.PI*j/NA,p=skin(k,a),d=Math.cos(a);r.push(add(...p,k/K,.2+.8*j/NA,Math.round(255*(d<-.6?.55:1))))}ring.push(r)}
  for(let i=0;i<NK;i++)for(let j=0;j<NA;j++)quad(ring[i][j],ring[i][j+1],ring[i+1][j+1],ring[i+1][j]);
  {const p=skin(.0,0),q=skin(.0,Math.PI),c=add((p[0]+q[0])/2,(p[1]+q[1])/2,p[2],0,.6,255);for(let j=0;j<NA;j++)idx.push(ring[0][j+1],ring[0][j],c)}
  // the collar turns in, so it has a thickness
  {const o=skin(K,0),q=skin(K,Math.PI),cx=(o[0]+q[0])/2,cz=(o[2]+q[2])/2;let last=ring[NK];for(const[s,dy,a]of[[.965,.0014,255],[.92,-.001,170],[.9,-.012,60]]){const r=[];for(let j=0;j<=NA;j++){const p=skin(K,-Math.PI+2*Math.PI*j/NA);r.push(add(cx+(p[0]-cx)*s,p[1]+dy,cz+(p[2]-cz)*s,.93,.15,a))}for(let j=0;j<NA;j++)quad(last[j],last[j+1],r[j+1],r[j]);last=r}}
  // the plate: wide at the ball and heel, waisted between, with an edge that shows round the side
  const HW=[[0,.013],[.02,.0235],[.07,.0325],[.16,.036],[.28,.034],[.4,.0335],[.52,.0435],[.63,.0525],[.73,.0545],[.83,.0505],[.91,.041],[.96,.029],[.99,.014],[1,.004]],at=(T,s)=>{let i=0;while(i<T.length-2&&s>T[i+1][0])i++;const a=T[i],b=T[i+1];return lerp(a[1],b[1],clamp((s-a[0])/(b[0]-a[0]),0,1))};
  const SY=[[0,.0165],[.05,.0128],[.12,.0108],[.25,.0112],[.42,.0125],[.56,.0108],[.8,.0103],[.9,.0112],[.96,.0135],[1,.0195]],NS=30,X=[[-.7,.0085],[-.955,.0078],[-.985,.0032],[-.88,0],[-.42,0],[0,.0011],[.42,0],[.88,0],[.985,.0032],[.955,.0078],[.7,.0085]];let was;
  for(let i=0;i<=NS;i++){const s=.5-.5*Math.cos(Math.PI*i/NS),w=at(HW,s)*wide,y=at(SY,s)*sc,r=X.map(([x,u],j)=>add(mid(s)+x*w,y+u*sc,zb+(.012+s*.97)*Lz,.05,.06,j<3||j>7?255:205,1));if(was)for(let j=0;j<10;j++)quad(was[j],was[j+1],r[j+1],r[j]);
    // close the two ends
    if(!i||i===NS)for(let j=1;j<10;j++)i?idx.push(r[0],r[j],r[j+1]):idx.push(r[0],r[j+1],r[j]);was=r}
  // studs: a round foot flaring into the plate, blunt at the tip
  for(const[s,o]of STUDS){const w=at(HW,s)*wide,y=at(SY,s)*sc+.0012,cx=mid(s)+o*w,cz=zb+s*Lz,N=9,rs=[[.0088,y,.16],[.0062,y*.72,.16],[.0047,y*.12,.2],[.0036,0,.2]].map(([r,h,u],q)=>Array.from({length:N},(_,j)=>{const a=2*Math.PI*j/N;return add(cx+Math.cos(a)*r*.86,h,cz+Math.sin(a)*r*1.12,u,.06,q?255:190,1)}));
    for(let q=0;q<3;q++)for(let j=0;j<N;j++)quad(rs[q][j],rs[q][(j+1)%N],rs[q+1][(j+1)%N],rs[q+1][j]);const c=add(cx,0,cz,.2,.06,255,1);for(let j=0;j<N;j++)idx.push(rs[3][j],rs[3][(j+1)%N],c)}
  // laces: flat cords crossing the tongue, sitting just proud of it
  const cord=(k0,a0,k1,a1)=>{const M=7;let l;for(let i=0;i<=M;i++){const t=i/M,k=lerp(k0,k1,t),a=lerp(a0,a1,t),p=new V(...skin(k,a)),u=new V(...skin(k+.05,a)).sub(p).normalize(),v=new V(...skin(k,a+.03)).sub(p).normalize(),nn=u.clone().cross(v).normalize();if(nn.y<0)nn.negate();const lift=.0004+.0022*Math.sin(Math.PI*clamp(t*1.04-.02,0,1))**.4,m=p.addScaledVector(nn,lift),sd=nn.clone().cross(new V(...skin(k1,a1)).sub(new V(...skin(k0,a0))).normalize());
      const r=[[-.0021,-.0004],[-.0011,.0012],[.0011,.0012],[.0021,-.0004]].map(([x,h])=>add(m.x+sd.x*x+nn.x*h,m.y+sd.y*x+nn.y*h,m.z+sd.z*x+nn.z*h,.27,.06,255));if(l)for(let j=0;j<3;j++)quad(l[j],r[j],r[j+1],l[j+1]);l=r}};
  for(let i=0;i<6;i++){const k=5.35+i*.82,w=.62+i*.045;cord(k,-w,k+(i<5?.42:0),w);if(i<5)cord(k,w,k+.42,-w)}
  // weights come from the shoe underneath, so it bends at the ankle with the leg
  const N=pos.length/3,P=new Float32Array(N*6),si=new Uint8Array(N*8),sw=new Uint8Array(N*8),F=[BI.footL,BI.footR],S=[BI.shinL,BI.shinR],fw=old.map(i=>{let w=0;for(let j=0;j<4;j++)if(raw.si[i*4+j]===F[0])w+=raw.sw[i*4+j]/255;return w});
  for(let i=0;i<N;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];let w=1;if(!foot[i]&&y>.035){let a=0,b=0;old.forEach((o,j)=>{const d=(f[o*3]-x)**2+(f[o*3+1]-y)**2+(f[o*3+2]-z)**2,q=1/(d+4e-5)**2;a+=q*fw[j];b+=q});w=a/b}
    for(const m of[0,1]){const q=i+m*N;P[q*3]=m?-x:x;P[q*3+1]=y;P[q*3+2]=z;si[q*4]=F[m];si[q*4+1]=S[m];sw[q*4]=Math.round(w*255);sw[q*4+1]=255-sw[q*4]}}
  const I=new Uint16Array(idx.length*2);idx.forEach((v,i)=>{I[i]=v});for(let i=0;i<idx.length;i+=3){I[idx.length+i]=idx[i]+N;I[idx.length+i+1]=idx[i+2]+N;I[idx.length+i+2]=idx[i+1]+N}
  const g=new THREE.BufferGeometry(),A=(n,a,k,z)=>g.setAttribute(n,new THREE.BufferAttribute(a,k,z));A('position',P,3);A('uv',new Float32Array([...uv,...uv]),2);A('color',new Uint8Array([...col,...col]),4,true);A('skinIndex',si,4);A('skinWeight',sw,4,true);g.setIndex(new THREE.BufferAttribute(I,1));g.computeVertexNormals();
  // the upper is closed under the foot: share the normals along that join
  const Q=g.attributes.normal.array;for(const m of[0,N])for(const r of ring){const a=(r[0]+m)*3,b=(r[NA]+m)*3;for(let j=0;j<3;j++)Q[a+j]=Q[b+j]=(Q[a+j]+Q[b+j])/2}return g}
// seven colourways: upper, fade at the heel, plate, stud tips, laces, collar
const BOOTS=[['#f4f5f3','#22c7b8','#17191c','#22c7b8','#f4f5f3','#dfe3e2'],['#17181b','#d6322b','#d6322b','#f2f2ef','#d9dadb','#232529'],['#e8f23a','#17191c','#17191c','#e8f23a','#17191c','#cfd92c'],['#1f55d8','#0d1c4d','#f2f3f3','#ff6a2b','#f2f3f3','#173fa6'],['#ff5a36','#a3124b','#f2f3f3','#17191c','#f2f3f3','#e04623'],['#dfe2e6','#8d97a3','#17191c','#c9a24a','#17191c','#c6cbd1'],['#ff4fa0','#5b2bd0','#f2f3f3','#5b2bd0','#f2f3f3','#e23c8c']];
const bootM=[];let bootBump;
function bootMat(n){const[up,fade,plate,tip,lace,rib]=BOOTS[n],W=1024,H=640,x=k=>k/14*W,y=a=>(1-(.2+.8*(a+Math.PI)/(2*Math.PI)))*H;
  // drawn flat: toe on the left, collar on the right, top of the foot along the middle row
  const eye=(g,s)=>{g.beginPath();g.moveTo(x(4.7),y(0));g.quadraticCurveTo(x(4.75),y(s*.55),x(5.6),y(s*.62));g.lineTo(x(10.6),y(s*.86));g.lineTo(x(11),y(0));g.closePath()};
  const t=texOf(canvas(W,H,g=>{g.fillStyle=up;g.fillRect(0,0,W,H);
    // colour comes in from the heel as a fade of small dots
    for(let k=6.2;k<14;k+=.17)for(let a=-3.1,q=0;a<3.1;a+=.085,q++){const h=Math.abs(a)/Math.PI,d=ss(k+h*3.4,9.3,14.2);if(d<.02)continue;g.fillStyle=fade;g.beginPath();g.ellipse(x(k+(q%2)*.085),y(a),d*8.6,d*8.6*1.15,0,0,7);g.fill()}
    for(const s of[1,-1]){eye(g,s);g.fillStyle=rib;g.fill();g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=2;g.stroke();
      for(let i=0;i<6;i++){const k=5.35+i*.82,a=s*(.62+i*.045);disc(g,x(k),y(a),5.5,'rgba(0,0,0,.35)');disc(g,x(k),y(a),3.4,'#0b0c0d')}}
    // ribbed collar, a pull tab, a dark line where the upper meets the plate, and light wear on the toe
    g.fillStyle=rib;g.fillRect(x(12.3),0,W,H*.8);g.fillStyle='rgba(0,0,0,.16)';for(let a=-3.1;a<3.1;a+=.075)g.fillRect(x(12.3),y(a),W,2.2);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(x(12.3)-2,0,3,H*.8);
    g.fillStyle=plate;for(const s of[1,-1])g.fillRect(x(11.2),y(s*Math.PI)-(s<0?16:0),W,16);
    const lo=g.createLinearGradient(0,y(-1.75),0,y(-2.6));lo.addColorStop(0,'rgba(0,0,0,0)');lo.addColorStop(1,'rgba(0,0,0,.3)');g.fillStyle=lo;g.fillRect(0,y(-1.75),x(10),200);const l2=g.createLinearGradient(0,y(1.75),0,y(2.6));l2.addColorStop(0,'rgba(0,0,0,0)');l2.addColorStop(1,'rgba(0,0,0,.3)');g.fillStyle=l2;g.fillRect(0,0,x(10),y(1.75));
    // swatches for the plate, stud, stud tip, lace and lining, along the bottom
    const sw=(u,w,c)=>{g.fillStyle=c;g.fillRect(u*W,H*.81,w*W,H*.19)};sw(0,.13,plate);sw(.13,.05,plate);sw(.18,.05,tip);sw(.23,.09,lace);sw(.32,.68,rib)}));
  if(!bootBump){bootBump=new THREE.CanvasTexture(canvas(W,H,g=>{g.fillStyle='#808080';g.fillRect(0,0,W,H);
    for(let j=0;j<H*.8;j+=4)for(let i=(j/4%2)*3;i<W;i+=6){g.fillStyle=(i+j)%5?'#8c8c8c':'#747474';g.fillRect(i,j,3,2)}
    // grip ridges where the ball is struck
    g.lineWidth=4;g.strokeStyle='#c4c4c4';for(let i=0;i<9;i++)for(const s of[1,-1]){g.beginPath();for(let a=.25;a<1.5;a+=.1){const k=1.7+i*.34+a*a*.35;g.lineTo(x(k),y(s*a))}g.stroke()}
    for(const s of[1,-1]){eye(g,s);g.fillStyle='#6a6a6a';g.fill();g.strokeStyle='#d8d8d8';g.lineWidth=5;g.stroke()}
    g.fillStyle='#808080';g.fillRect(x(12.3),0,W,H*.8);for(let a=-3.1;a<3.1;a+=.075){g.fillStyle='#b8b8b8';g.fillRect(x(12.3),y(a),W,4)}g.fillStyle='#808080';g.fillRect(0,H*.8,W,H)}));bootBump.anisotropy=8}
  const m=new THREE.MeshStandardMaterial({map:t,bumpMap:bootBump,bumpScale:.0012,roughness:.42,vertexColors:true,skinning:true});
  m.onBeforeCompile=s=>{shade(s);s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','')};return m}

/* ---------- pitch-side screens ---------- */
const boards=[],boardC={},BOARD_IDS=['opticians','windows','pies','fine','bet','dave','spreadsheet','beige','cousin','parking','replyall','sheds','van','slowmo','meal'];
// drawn once each, as lamps: every dot of the screen is a small dark-edged square, which only shows when you zoom right in
function boardTex(id){return boardC[id]||(boardC[id]=texOf(canvas(1024,150,(g,w,h)=>{const s=SPONSORS[id];g.fillStyle=s.bg;g.fillRect(0,0,w,h);const f=g.createLinearGradient(0,0,w,0);f.addColorStop(0,'rgba(255,255,255,.12)');f.addColorStop(.5,'rgba(255,255,255,0)');f.addColorStop(1,'rgba(0,0,0,.18)');g.fillStyle=f;g.fillRect(0,0,w,h);sponsorRow(g,s,w/2,h/2,w-70,s.tail?74:84,s.fg,s.bg,s.hi);
  g.fillStyle='rgba(0,0,0,.2)';for(let x=0;x<w;x+=4)g.fillRect(x,0,1,h);for(let y=0;y<h;y+=4)g.fillRect(0,y,w,1);g.fillStyle='rgba(0,0,0,.5)';g.fillRect(0,0,3,h);g.fillRect(w-3,0,3,h)})))}
// a new running order for every call. Sometimes one advertiser has bought the whole ring
function runBoards(n,own=[]){const r=rngOf(n*13+5),list=BOARD_IDS.slice();for(let i=list.length-1;i>0;i--){const j=r()*(i+1)|0;[list[i],list[j]]=[list[j],list[i]]}const two=[list[0],own.find(x=>x!==list[0])||list[1]],style=n%3;boards.forEach((b,i)=>b.material.map=boardTex(style===2?two[i&1]:style===1?list[(i>>1)%list.length]:list[i%list.length]))}

/* ---------- the ground, under lights ---------- */
let suns=[],blades,crowdMat,hemi,dome,lamps=[];const focus=new V(42,0,0);
function stadium(grassImg){
  ARMB=new Set(ARMS.filter(n=>n[0]!=='c').map(n=>BI[n]));
  const rr=rngOf(7),std=(c,r=.85,o={})=>new THREE.MeshStandardMaterial({color:lin(c),roughness:r,...o});
  hemi=new THREE.HemisphereLight(0xffffff,0,1);scene.add(hemi);
  for(const sh of[1,1,0,0]){const l=new THREE.DirectionalLight(0xffffff,1);if(sh){l.castShadow=true;const c=l.shadow.camera;c.left=c.bottom=-10.5;c.right=c.top=10.5;c.near=5;c.far=90;l.shadow.mapSize.set(2048,2048);l.shadow.bias=-.0004;l.shadow.normalBias=.018;l.shadow.radius=2.2}scene.add(l,l.target);suns.push(l)}
  dome=new THREE.Mesh(new THREE.SphereGeometry(230,24,16),new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,depthWrite:false}));dome.renderOrder=-9;scene.add(dome);
  const gt=new THREE.Texture(grassImg);gt.wrapS=gt.wrapT=THREE.RepeatWrapping;gt.encoding=THREE.sRGBEncoding;gt.anisotropy=ren.capabilities.getMaxAnisotropy();gt.needsUpdate=true;
  const worn=new THREE.CanvasTexture(canvas(1024,512,(g)=>{g.fillStyle='#808080';g.fillRect(0,0,1024,512);for(let i=0;i<700;i++){const x=rr()*1024,y=rr()*512,r=8+rr()*50,k=rr()>.5?255:0,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${k},${k},${k},.07)`);q.addColorStop(1,`rgba(${k},${k},${k},0)`);g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}}));
  const pm=std('#ffffff',.93,{map:gt,envMapIntensity:.35});pm.onBeforeCompile=s=>{s.uniforms.wn={value:worn};s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader='varying vec3 vW;uniform sampler2D wn;\n'+s.fragmentShader.replace('#include <map_fragment>',`vec2 w=vW.xz;vec3 a=mapTexelToLinear(texture2D(map,w/1.4)).rgb,b=mapTexelToLinear(texture2D(map,vec2(w.y,-w.x)/3.7+.37)).rgb,c2=mapTexelToLinear(texture2D(map,w/11.3)).rgb;
vec3 g=mix(a,b,.42);g*=.62+c2.g*1.9;float st=smoothstep(-.06,.06,sin(w.x*3.14159/5.25));g*=mix(.78,1.13,st);float n=texture2D(wn,w/vec2(110.,72.)+.5).r;g*=.72+n*.56;
float d=length((w-vec2(51.2,0.))/vec2(3.1,2.9));float mud=smoothstep(1.15,.2,d+(n-.5)*2.2+(a.g-.12)*1.4);g=mix(g,vec3(.115,.082,.045)*(.6+a.g*5.),mud*.62);
if(abs(w.x)>56.||abs(w.y)>37.5)g*=.7;diffuseColor.rgb*=g*vec3(1.05,.98,1.1);`)};
  const pitch=new THREE.Mesh(new THREE.PlaneGeometry(170,110),pm);pitch.rotation.x=-Math.PI/2;pitch.receiveShadow=true;scene.add(pitch);
  const lm=std('#e9ece6',.9,{transparent:true,opacity:.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,alphaMap:(()=>{const t=new THREE.CanvasTexture(canvas(256,256,g=>{g.fillStyle='#fff';g.fillRect(0,0,256,256);for(let i=0;i<5200;i++){g.fillStyle=`rgba(0,0,0,${rr()*.6})`;g.fillRect(rr()*256,rr()*256,1,2+rr()*5)}}));t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})()});
  const uvw=(g,x,z)=>{const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)+x)*1.6,(p.getY(i)+z)*1.6)};
  const L=(x,z,a,b)=>{const g=new THREE.PlaneGeometry(a,b);uvw(g,x,z);const p=new THREE.Mesh(g,lm);p.rotation.x=-Math.PI/2;p.position.set(x,.004,z);p.receiveShadow=true;scene.add(p)},l=.12;
  L(G-l/2,0,l,68);L(0,34,105,l);L(0,-34,105,l);L(0,0,l,68);L(36,0,l,40.3);L(44.2,20.15,16.5,l);L(44.2,-20.15,16.5,l);L(47,0,l,18.3);L(49.7,9.15,5.5,l);L(49.7,-9.15,5.5,l);
  for(const[g,x]of[[new THREE.CircleGeometry(.12,20),41.5],[new THREE.RingGeometry(9.03,9.15,64,1,Math.PI-.925,1.85),41.5]]){uvw(g,x,0);const m=new THREE.Mesh(g,lm);m.rotation.x=-Math.PI/2;m.position.set(x,.005,0);m.receiveShadow=true;scene.add(m)}
  // goal
  const wm=std('#cdd0d1',.4),cyl=(r,h,x,y,z,ax)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,18),wm);if(ax==='z')o.rotation.x=Math.PI/2;o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;scene.add(o);return o};
  cyl(.06,2.5,G-.06,1.25,3.72);cyl(.06,2.5,G-.06,1.25,-3.72);cyl(.06,7.56,G-.06,2.5,0,'z');
  for(const z of[3.72,-3.72]){const o=cyl(.025,1.95,G+.95,2.28,z);o.rotation.z=Math.PI/2+.23;cyl(.02,2,G+1.9,1,z)}
  const n=[],bx=G+1.9,sag=(u,v)=>.16*Math.sin(u*Math.PI)*Math.sin(v*Math.PI),N=62,M2=17;
  const quad=(P,nu,nv)=>{for(let i=0;i<=nu;i++)for(let j=0;j<nv;j++)n.push(...P(i/nu,j/nv),...P(i/nu,(j+1)/nv));for(let j=0;j<=nv;j++)for(let i=0;i<nu;i++)n.push(...P(i/nu,j/nv),...P((i+1)/nu,j/nv))};
  quad((u,v)=>[bx-sag(u,v)*.5,v*2.02,-3.72+u*7.44],N,M2);quad((u,v)=>[G+1.9*v,2.48-.46*v-sag(u,v)*.6,-3.72+u*7.44],N,15);for(const s of[-1,1])quad((u,v)=>[G+1.9*u,v*(2.48-.46*u),s*(3.72-sag(u,v)*.4)],15,M2);
  const ng=new THREE.BufferGeometry();ng.setAttribute('position',new THREE.Float32BufferAttribute(n,3));{const nm=new THREE.LineBasicMaterial({color:0xdfe6ea,transparent:true,opacity:.36});nm.onBeforeCompile=q=>{Object.assign(q.uniforms,{T:{get value(){return T.v}},TP:{get value(){return TP.v}},ZP:{get value(){return ZP.v}}});
   q.vertexShader='uniform float T,TP,ZP;\n'+q.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
float free=smoothstep(0.,.5,position.x-52.5)*smoothstep(0.,.35,position.y);float u=T-TP;float hit=u>0.?exp(-u*2.6)*sin(u*17.-length(vec2(position.z-ZP,position.y-1.))*2.4):0.;
transformed.x+=free*(.035*sin(T*2.1+position.z*1.3+position.y)+hit*.13*exp(-abs(position.z-ZP)*.45));transformed.y+=free*(.02*sin(T*2.7+position.z*2.)+hit*.05);transformed.z+=free*.03*sin(T*1.7+position.y*2.);`)};
   scene.add(new THREE.LineSegments(ng,nm))}
  // real blades near the incident, for the low cameras
  {const g=new THREE.BufferGeometry(),w=.0032;g.setAttribute('position',new THREE.Float32BufferAttribute([-w,0,0,w,0,0,-w*.7,.55,.12,w*.7,.55,.12,0,1,.42],3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Array(5).fill([0,1,.15]).flat(),3));g.setIndex([0,1,2,2,1,3,2,3,4]);
   const C=46000;blades=new THREE.InstancedMesh(g,std('#ffffff',.7,{side:THREE.DoubleSide,envMapIntensity:.4}),C);const m=new THREE.Matrix4(),q=new Qt(),p=new V(),s=new V(),c=new THREE.Color();
   for(let i=0;i<C;i++){const a=rr()*7,r=4.6*Math.pow(rr(),.62);p.set(Math.cos(a)*r,0,Math.sin(a)*r);q.setFromEuler(new THREE.Euler((rr()-.5)*.7,rr()*7,(rr()-.5)*.7));const h=.016+rr()*.017;s.set(1+rr(),h,h);blades.setMatrixAt(i,m.compose(p,q,s));const b=.5+rr()*.75;blades.setColorAt(i,c.setRGB(.082*b*(1+rr()*.5),.128*b,.03*b))}
   blades.receiveShadow=true;blades.frustumCulled=false;
   blades.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;');s.vertexShader=s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
vec3 wp=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float ln=0.;
#define SEG(cx,cz,hx,hz) ln=max(ln,step(abs(wp.x-(cx)),hx)*step(abs(wp.z-(cz)),hz));
SEG(${(G-.06).toFixed(2)},0.,.06,34.) SEG(36.,0.,.06,20.15) SEG(47.,0.,.06,9.15) SEG(44.25,20.15,8.25,.06) SEG(44.25,-20.15,8.25,.06) SEG(49.7,9.15,2.75,.06) SEG(49.7,-9.15,2.75,.06)
vColor.xyz*=mix(.8,1.15,step(0.,sin(wp.x*3.14159/5.25)));vColor.xyz=mix(vColor.xyz,vec3(.62),ln*.85);`)};scene.add(blades)}
  // stands
  const conc=std('#34383d',.95),steel=std('#2a2f35',.6,{metalness:.4}),roofM=std('#23282e',.8),seats=[];
  let ai=0;const stand=(x,z,len,ry)=>{const c=Math.cos(ry),s=Math.sin(ry),at=(u,v)=>[x+u*c+v*s,z-u*s+v*c],bx=(a,b,e,u,y,v,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(a,b,e),m),[p,q]=at(u,v);o.position.set(p,y,q);o.rotation.y=ry;scene.add(o);return o};
    const rows=13,rise=.42,run=.8;for(let r=0;r<rows;r++){bx(len,1+rise*r,run,0,(1+rise*r)/2,-r*run-1.2,conc);for(let u=-len/2+.4;u<len/2;u+=.52){if(Math.abs((u+len/2)%11-5.5)>5)continue;if(rr()<.86){const[p,q]=at(u+(rr()-.5)*.12,-r*run-1.15);seats.push([p,1+rise*r,q,ry])}}}
    bx(len+3,.35,rows*run+3,0,9.6,-rows*run/2-1.4,roofM);bx(len+3,.9,.3,0,9.5,.1,steel);bx(len,10,.3,0,5,-rows*run-1.8,steel);for(let u=-len/2;u<=len/2;u+=14)bx(.22,9.5,.22,u,4.7,-rows*run*.55,steel);
    for(let u=-len/2+6;u<len/2;u+=9){const o=bx(3.4,.08,.25,u,9.36,-3.6,new THREE.MeshBasicMaterial({color:lin('#cfdcf2'),fog:false}));o.position.y=9.36}
    for(let u=-len/2+3.3;u<len/2-2;u+=6.6){const o=new THREE.Mesh(new THREE.PlaneGeometry(6.5,.95),new THREE.MeshBasicMaterial({map:boardTex(BOARD_IDS[ai++%BOARD_IDS.length]),color:new THREE.Color(.74,.74,.74)})),[p,q]=at(u,1.7);o.position.set(p,.5,q);o.rotation.y=ry;scene.add(o);boards.push(o);bx(6.5,.95,.12,u,.475,1.6,steel)}};
  stand(12,-39.2,96,0);stand(12,39.2,96,Math.PI);stand(61,0,66,-Math.PI/2);stand(-62,0,66,Math.PI/2);
  // floodlight towers and corner flags
  const lampM=new THREE.MeshBasicMaterial({color:0xffffff,fog:false});lamps.push(lampM);for(const z of[-34,34]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,1.5,8),wm);p.position.set(G,.75,z);p.castShadow=true;scene.add(p);const f=new THREE.Mesh(new THREE.PlaneGeometry(.42,.3),new THREE.MeshStandardMaterial({color:lin('#d3202c'),side:THREE.DoubleSide,roughness:.8}));f.position.set(G-.22,1.34,z);f.rotation.y=.3;scene.add(f)}
  for(const[x,z]of[[64,-46],[64,46],[-64,-46],[-64,46]]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.35,.6,30,8),steel);p.position.set(x,15,z);scene.add(p);const b=new THREE.Group();b.position.set(x,31,z);for(let i=0;i<20;i++){const q=new THREE.Mesh(new THREE.CircleGeometry(.42,12),lampM);q.position.set((i%5-2)*1.05,((i/5|0)-1.5)*1.05,.1);b.add(q)}b.lookAt(0,0,0);scene.add(b)}
  // the crowd is photographed from the same people, then seated
  const CO=12,CW=160,CH=214,rt=new THREE.WebGLRenderTarget(CO*CW,CH*2);rt.texture.encoding=THREE.sRGBEncoding;rt.texture.generateMipmaps=true;rt.texture.minFilter=THREE.LinearMipmapLinearFilter;
  const coats=['#1b2430','#5c1420','#2c3b2a','#c9ccd0','#7b1a24','#1a1c20','#23467e','#8a6a3a','#3d4249','#d8b52a','#46506a','#20242a'],vis=scene.children.filter(o=>o.isMesh||o.isGroup||o.isLine||o.isLineSegments);vis.forEach(o=>o.visible=false);const fg=scene.fog;scene.fog=null;setLight('night',1);
  const cc=new THREE.PerspectiveCamera(9,CW/CH,1,40);ren.setRenderTarget(rt);ren.setClearColor(0,0);ren.clear();ren.shadowMap.enabled=false;
  for(let i=0;i<CO*2;i++){const col=coats[(i*5)%12],up=i>=CO,k={shirt:col,shorts:'#1c222c',socks:'#1c222c',ink:col,plain:1,sleeves:1},m=new Man(k,'',()=>({x:0,z:0,yaw:(rr()-.5)*.7,p:PM(up?{la:140,ra:150,lab:25,rab:30,le:30,re:20}:{la:28+rr()*20,ra:28+rr()*20,le:70,re:75,lab:12,rab:12,hd:(rr()-.5)*40,lean:8})}),i%8);
    m.pose(0);scene.add(m.root);const a=(i%CO)*CW,b=(i/CO|0)*CH;ren.setViewport(a,b,CW,CH);rt.viewport.set(a,b,CW,CH);rt.scissor.set(a,b,CW,CH);rt.scissorTest=true;ren.setRenderTarget(rt);cc.position.set(0,1.75,9);cc.lookAt(0,1.38,0);cc.updateMatrixWorld();ren.render(scene,cc);scene.remove(m.root)}
rt.scissorTest=false;ren.setRenderTarget(null);ren.shadowMap.enabled=true;vis.forEach(o=>o.visible=true);scene.fog=fg;
  const cg=new THREE.PlaneGeometry(1.04,1.39),off=new Float32Array(seats.length*2);cg.translate(0,.69,0);crowdMat=new THREE.MeshBasicMaterial({map:rt.texture,alphaTest:.45,side:THREE.DoubleSide});
  crowdMat.onBeforeCompile=s=>{Object.assign(s.uniforms,{T:{get value(){return T.v}},TP:{get value(){return TP.v}},LV:{get value(){return LIVE.v}}});
    s.vertexShader='attribute vec2 cell;uniform float T,TP;\n'+s.vertexShader.replace('#include <uv_vertex>',`float r1=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.2)))*43758.5),r2=fract(r1*91.7);float up=step(TP-.25+r1*.7,T)*step(r2,.62);vUv=(uv+vec2(cell.x,up))/vec2(${CO}.,2.);`)
     .replace('#include <begin_vertex>',`#include <begin_vertex>
transformed.x+=position.y*.045*sin(T*(1.5+r2*2.)+r1*30.);transformed.y+=up*(.24+.07*abs(sin(T*7.+r1*20.)))+.012*sin(T*3.+r2*20.);`);
    s.fragmentShader='uniform float LV;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','vec4 tx=texture2D(map,vUv,.6);tx=mapTexelToLinear(tx);diffuseColor*=vec4(tx.rgb/max(tx.a,.3)*LV,tx.a);')};
  const im=new THREE.InstancedMesh(cg,crowdMat,seats.length),m=new THREE.Matrix4(),q=new Qt(),c=new THREE.Color();seats.forEach((s,i)=>{q.setFromAxisAngle(new V(0,1,0),s[3]);m.compose(new V(s[0],s[1]-.18+rr()*.1,s[2]),q,new V(1,1,1));im.setMatrixAt(i,m);off[i*2]=rr()*CO|0;off[i*2+1]=rr()*2|0;const b=.75+rr()*.5;im.setColorAt(i,c.setRGB(b,b,b*1.06))});cg.setAttribute('cell',new THREE.InstancedBufferAttribute(off,2));im.frustumCulled=false;scene.add(im);
}
const GKK={shirt:'#e9782a',shorts:'#1d1f22',socks:'#e9782a',ink:'#fff',gloves:1};

const ground=(y,v,dt)=>{let t=dt,h=y,u=v;for(let i=0;i<6;i++){const T=(u+Math.sqrt(Math.max(0,u*u+19.6*(h-R))))/9.8;if(t<T)return h+u*t-4.9*t*t;t-=T;u=Math.abs(u-9.8*T)*.55;h=R;if(u<.4)return R}return R};
let ballM,beachM,sheet,ring;
function props(){
  // a proper panelled ball
  const pts=[];const ph=(1+Math.sqrt(5))/2;for(const a of[-1,1])for(const b of[-ph,ph])pts.push(new V(0,a,b),new V(a,b,0),new V(b,0,a));pts.forEach(p=>p.normalize());
  const g=new THREE.SphereGeometry(R,48,32),v=new V(),bt=texOf(canvas(1024,512,(c,w,h)=>{const im=c.createImageData(w,h);for(let y=0,i=0;y<h;y++){const th=(y+.5)/h*Math.PI,st=Math.sin(th),ct=Math.cos(th);for(let x=0;x<w;x++,i+=4){const f=(x+.5)/w*2*Math.PI;v.set(-Math.cos(f)*st,ct,Math.sin(f)*st);let a=-1,b=-1;for(const q of pts){const d=q.dot(v);if(d>a){b=a;a=d}else if(d>b)b=d}
    const k=clamp((a-.938)/.004,0,1),e=1-.42*clamp((.013-(a-b))/.005,0,1),n=1-.05*Math.random();im.data[i]=lerp(216*e,24,k)*n;im.data[i+1]=lerp(218*e,26,k)*n;im.data[i+2]=lerp(220*e,34,k)*n;im.data[i+3]=255}}c.putImageData(im,0,0)}));
  ballM=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:bt,roughness:.4}));ballM.castShadow=ballM.receiveShadow=true;scene.add(ballM);
  // the other ball: red and inflatable
  beachM=new THREE.Mesh(new THREE.SphereGeometry(.21,36,24),new THREE.MeshStandardMaterial({map:texOf(canvas(512,256,(c,w,h)=>{c.fillStyle='#d3161f';c.fillRect(0,0,w,h);c.fillStyle='#f4f1ea';for(const x of[0,256])c.fillRect(x,0,64,h);c.fillRect(0,0,w,14);c.fillRect(0,h-14,w,14);c.strokeStyle='#0003';c.lineWidth=2;for(let x=0;x<=512;x+=64){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke()}})),roughness:.24}));beachM.castShadow=true;beachM.visible=false;scene.add(beachM);
  sheet=new THREE.Group();const pl=new THREE.Mesh(new THREE.PlaneGeometry(1,2.1),new THREE.MeshBasicMaterial({color:0x35c8ff,transparent:true,opacity:.1,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));pl.rotation.y=Math.PI/2;pl.position.y=1.15;pl.renderOrder=4;const l=new THREE.Mesh(new THREE.BoxGeometry(.045,.012,1),new THREE.MeshBasicMaterial({color:0x35c8ff,toneMapped:false}));l.position.y=.02;sheet.add(pl,l);scene.add(sheet);
  ring=new THREE.Mesh(new THREE.RingGeometry(.21,.235,48),new THREE.MeshBasicMaterial({color:0x35c8ff,depthTest:false,transparent:true,toneMapped:false}));ring.renderOrder=9;scene.add(ring)}


/* ---------- three kinds of evening ---------- */
const LIGHT={
 night:{hemi:['#b9cbe6','#33502a',.3],suns:[[34,30,30,'#f3f6ff',1.75],[-30,28,-34,'#f3f6ff',1.2],[30,28,-36,'#f3f6ff',.62],[-34,28,34,'#f3f6ff',.55]],sky:['#04070d','#0a111c','#182232'],fog:'#111925',env:['#0d141f',1.6,34],exp:.8,crowd:.3,lamp:1},
 dusk:{hemi:['#8fa9d6','#3a4a2c',.5],suns:[[34,30,30,'#fff3e2',1.35],[-60,17,-22,'#ffb27a',1.25],[30,28,-36,'#f3f6ff',.45],[-34,28,34,'#f3f6ff',.4]],sky:['#22355e','#6f7fa6','#e8a27a'],fog:'#77809a',env:['#4a5c84',1.5,20],exp:.82,crowd:.42,lamp:1},
 day:{hemi:['#dbe6f2','#4c6038',.95],suns:[[-26,40,24,'#fff6e8',2.1],[30,34,-30,'#dfe9f5',.35],[30,28,-36,'#dfe9f5',.25],[-34,28,34,'#dfe9f5',.25]],sky:['#7fa3c4','#b9cbd9','#dfe5e8'],fog:'#c3cdd4',env:['#a9bccd',1.7,2],exp:.72,crowd:.6,lamp:.6}};
const envs={};
function setLight(k,bare){const c=LIGHT[k];hemi.color.copy(lin(c.hemi[0]));hemi.groundColor.copy(lin(c.hemi[1]));hemi.intensity=c.hemi[2];
  suns.forEach((l,i)=>{const s=c.suns[i];l.userData.o=new V(s[0],s[1],s[2]);l.color.copy(lin(s[3]));l.intensity=s[4]});aimSuns();
  if(!envs[k]){const e=new THREE.Scene(),b=(col,n,x,y,z,s,t)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(s,t||s*.5,s),new THREE.MeshBasicMaterial({color:lin(col).multiplyScalar(n)}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};
    e.background=lin(c.env[0]).multiplyScalar(c.env[1]);b('#4f7a35',.5,0,-6,0,60,.5);for(const[x,z]of[[1,1],[1,-1],[-1,1],[-1,-1]])b('#f4f7ff',c.env[2],x*22,17,z*22,7,4);b('#5a6675',.6,0,3,-30,50,6);b('#5a6675',.6,0,3,30,50,6);
    const p=new THREE.PMREMGenerator(ren);envs[k]={env:p.fromScene(e,.03).texture,sky:texOf(canvas(4,256,(g)=>{const q=g.createLinearGradient(0,0,0,256);q.addColorStop(0,c.sky[0]);q.addColorStop(.36,c.sky[1]);q.addColorStop(.5,c.sky[2]);q.addColorStop(1,c.sky[2]);g.fillStyle=q;g.fillRect(0,0,4,256)}))};p.dispose()}
  scene.environment=envs[k].env;dome.material.map=envs[k].sky;dome.material.needsUpdate=true;if(scene.fog)scene.fog.color.copy(lin(c.fog));ren.toneMappingExposure=c.exp;LIVE.v=c.crowd;lamps.forEach(m=>m.color.setScalar(c.lamp))}
const aimSuns=()=>suns.forEach(l=>{l.target.position.copy(focus);l.position.copy(focus).add(l.userData.o)});
