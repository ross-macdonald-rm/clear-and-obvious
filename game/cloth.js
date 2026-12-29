// Cloth: shirts that move like cloth. Folds were simulated beforehand on the players' own movements; here a small
// network turns "how the body is posed now and a moment ago" into folds, so any movement works, old or new, and the
// same moment always looks the same however the replay is wound. Only the drawing changes: the measured shirt
// (BODY[..].raw) is never touched, so no call can change, and the kit artwork is not involved at all.
//   await Cloth.load('cloth.json',{ren,BODY,BI})  false means "not on this phone", and everything stays as it was
//   Cloth.pose(men,t)                              after man.pose(t), for the men about to be drawn
//   Cloth.protect(inc,ballRadius)                 once per incident, before the first Cloth.pose
//   Cloth.guard(man,{ball,r,limX})                 optional: keep the cloth off the ball and behind the measured line
const Cloth=(()=>{
  const SLOTS=16,COLS=6,B0=76;let ren,on=false,D=null,TW,dRT,nRT,scn,cam,quad,dM,nM,bones,HP,used=0,fmu,fsd,depth;const U={clD:{value:null},clN:{value:null}},ready=new WeakSet(),info=new WeakMap();
  const un=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
  const tex=(a,w,h,type,fmt=THREE.RGBAFormat)=>{const t=new THREE.DataTexture(a,w,h,fmt,type);t.minFilter=t.magFilter=THREE.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t};
  // per body: the folds carried over to its own shirt, its resting shape, and who sits next to whom
  function build(B,b,idx){const f=B.raw.shirt.f,w=un(b.w,Uint16Array),id=un(b.i,Uint16Array),k=un(b.k,Uint8Array),h=un(b.h,Uint8Array),n=b.n,NT=D.tiles.length,src=D.src,AW=COLS*TW,AH=Math.ceil(NT/COLS)*TW,at=new Uint8Array(AW*AH*4),rest=new Float32Array(TW*TW*4);
    for(let t=0;t<NT;t++){const ox=t%COLS*TW,oy=(t/COLS|0)*TW,s=t*D.n*4;for(let v=0;v<n;v++){const o=((oy+(v/TW|0))*AW+ox+v%TW)*4,a=s+id[v*3]*4,c=s+id[v*3+1]*4,d=s+id[v*3+2]*4;for(let q=0;q<4;q++)at[o+q]=((src[a+q]-128)*k[v*3]+(src[c+q]-128)*k[v*3+1]+(src[d+q]-128)*k[v*3+2])/255*(q<3?h[v]/255:1)+128.5}}
    for(let i=0;i<w.length;i++)for(let q=0;q<3;q++)rest[w[i]*4+q]=f[i*3+q];
    const nx=Array.from({length:n},()=>new Map()),pv=Array.from({length:n},()=>new Set());for(let i=0;i<idx.length;i+=3){const a=w[idx[i]],c=w[idx[i+1]],d=w[idx[i+2]];if(a===c||c===d||a===d)continue;for(const[x,y,z]of[[a,c,d],[c,d,a],[d,a,c]]){nx[x].set(y,z);pv[x].add(z)}}
    const ring=new Float32Array(TW*3*TW*4);for(let v=0;v<n;v++){const m=nx[v];let s=-1;for(const a of m.keys())if(!pv[v].has(a)){s=a;break}const closed=s<0;if(closed)s=m.keys().next().value;const r=[s];for(let c=m.get(s);c!==undefined&&r.length<12;c=m.get(c)){r.push(c);if(c===s)break}while(r.length<12)r.push(r[r.length-1]);for(let q=0;q<12;q++)ring[((v/TW|0)*TW*3+v%TW*3)*4+q]=r[q]??v}
    const uv=new Float32Array(w.length);for(let i=0;i<w.length;i++)uv[i]=w[i];return{basis:tex(at,AW,AH,THREE.UnsignedByteType),rest:tex(rest,TW,TW,THREE.FloatType),ring:tex(ring,TW*3,TW,THREE.FloatType),id:uv}}
  // arms a touch slimmer where the sleeve hides them, so skin never comes through the cloth. Drawing only: the measured skin is left as it is
  function slim(B){const raw=B.raw,sh=raw.shirt.f,col=B.geo.shirt.attributes.color.array,H=B.H;const ax=['L','R'].map(s=>{const o=H[bones['uarm'+s]],v=H[bones['farm'+s]].clone().sub(o),L=v.lengthSq();let cuff=0;const al=(f,i)=>((f[i]-o.x)*v.x+(f[i+1]-o.y)*v.y+(f[i+2]-o.z)*v.z)/L;for(let i=0,k=1;i<sh.length;i+=3,k+=4)if(col[k]>127&&sh[i]*o.x>0)cuff=Math.max(cuff,al(sh,i));return{s:Math.sign(o.x),o,v,al,cuff}});
    const f=raw.skin.f,{si,sw}=raw.skin;for(const g of new Set([B.geo.skin,B.palm].filter(Boolean))){const a=g.attributes.position.array.slice();for(let i=0,j=0;i<f.length;i+=3,j+=4){let w=0;for(let q=0;q<4;q++)if(si[j+q]===bones.uarmL||si[j+q]===bones.uarmR)w+=sw[j+q]/255;if(w<.05)continue;const x=f[i]>0?ax[0].s>0?ax[0]:ax[1]:ax[0].s>0?ax[1]:ax[0],k=x.al(f,i),d=Math.min(1,Math.max(0,(x.cuff-.06-k)/.14));if(d<=0)continue;const m=.2*d*d*(3-2*d)*w,c=[x.o.x+x.v.x*k,x.o.y+x.v.y*k,x.o.z+x.v.z*k];for(let q=0;q<3;q++)a[i+q]+=(c[q]-a[i+q])*m}
      // thighs and hips well up inside the shorts are never seen, and would show in front of them
      let top=9;for(let i=1;i<sh.length;i+=3)top=Math.min(top,sh[i]);const leg=new Set(['hips','thighL','thighR'].map(b=>bones[b])),out=v=>{if(f[v*3+1]<top-.115)return false;let w=0;for(let q=0;q<4;q++)if(leg.has(si[v*4+q]))w+=sw[v*4+q]/255;return w>.5},ix=g.index.array,keep=[];for(let i=0;i<ix.length;i+=3)if(!(out(ix[i])&&out(ix[i+1])&&out(ix[i+2])))keep.push(ix[i],ix[i+1],ix[i+2]);
      g.setIndex(new THREE.BufferAttribute(new ix.constructor(keep),1));g.setAttribute('position',new THREE.BufferAttribute(a,3))}}
  const FETCH='uniform highp sampler2D clD,clN;attribute float clothId;vec4 clA=vec4(-1.),clBall=vec4(0.),clDel=vec4(0.);float clLim=1e5;\n'
   // each player's own numbers travel in the spare part of the bone texture, so kits can go on sharing materials
   +'void clothRead(){clA=texelFetch(boneTexture,ivec2('+B0%16+','+(B0>>4)+'),0);if(clA.x>.5){int s=int(clA.x)-1,v=int(clothId+.5);ivec2 p=ivec2(s%4,s/4)*TW_+ivec2(v%TW_,v/TW_);clDel=texelFetch(clD,p,0);clBall=texelFetch(boneTexture,ivec2('+(B0+1)%16+','+((B0+1)>>4)+'),0);}}\n';
  // next to the ball, and wherever it is between the ball and the camera, the cloth goes back to the measured shirt
  const POS=`#include <begin_vertex>
if(clA.x>.5){vec3 d=clDel.xyz*clA.z;if(clBall.w>0.){vec4 o=vec4(position,1.);vec3 w=((boneMatX*o)*skinWeight.x+(boneMatY*o)*skinWeight.y+(boneMatZ*o)*skinWeight.z+(boneMatW*o)*skinWeight.w).xyz;
vec3 e=clBall.xyz;
#ifdef CL_VIEW
vec3 g=cameraPosition-e;e+=g*clamp(dot(w-e,g)/dot(g,g),0.,1.);
#endif
d*=smoothstep(0.,.2,distance(w,e)-clBall.w);}transformed+=d;}`;
  // nothing hangs past the line that was measured
  const END='#include <skinning_vertex>\nif(clA.x>.5&&color.g<.5)transformed.x=min(transformed.x,clA.y);';
  function patch(m){if(ready.has(m))return;ready.add(m);const f=m.onBeforeCompile,key=m.customProgramCacheKey?m.customProgramCacheKey():'';m.onBeforeCompile=(s,r)=>{f.call(m,s,r);s.uniforms.clD=U.clD;s.uniforms.clN=U.clN;
      s.vertexShader=s.vertexShader.replace('#include <skinning_pars_vertex>','#include <skinning_pars_vertex>\n#define CL_VIEW\n#define TW_ '+TW+'\n'+FETCH).replace('#include <color_vertex>','#include <color_vertex>\nclothRead();if(clA.x>.5)vColor.r=mix(vColor.r,.2+.8*pow(clamp(clDel.w,0.,1.),1.25),clA.z);')
       .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nif(clA.x>.5){int s=int(clA.x)-1,v=int(clothId+.5);objectNormal=normalize(mix(objectNormal,texelFetch(clN,ivec2(s%4,s/4)*TW_+ivec2(v%TW_,v/TW_),0).xyz,clA.z));}').replace('#include <begin_vertex>',POS).replace('#include <skinning_vertex>',END);
      // the folds are real now, so the painted creases step back
      s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\ndiffuseColor.rgb*='+Cloth.tone.toFixed(3)+';').replace('/max(mN.z,.3)*2.6','/max(mN.z,.3)*'+(Cloth.crease).toFixed(2))};m.customProgramCacheKey=()=>key+'|cloth'+Cloth.crease+Cloth.tone;m.needsUpdate=true}
  // the shorts tuck behind the shirt from a little higher up, clear of the thigh skin below
  function tuck(m){if(!m||ready.has(m))return;ready.add(m);const f=m.onBeforeCompile,key=m.customProgramCacheKey?m.customProgramCacheKey():'';m.onBeforeCompile=(s,r)=>{f.call(m,s,r);s.vertexShader=s.vertexShader.replace(/smoothstep\(([\d.]+),([\d.]+),position\.y\)/,(_,a,b)=>`smoothstep(${(+a+.045).toFixed(3)},${(+b+.02).toFixed(3)},position.y)`)};m.customProgramCacheKey=()=>key+'|shorts'+m.clothBody;m.needsUpdate=true}
  const VS='void main(){gl_Position=vec4(position.xy,0.,1.);}';
  async function load(src,o){try{ren=o.ren;bones=o.BI;HP=bones.hips;const gl=ren.getContext();if(!ren.capabilities.isWebGL2||!ren.capabilities.floatVertexTextures||!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')))return false;
      D=typeof src==='string'?await(await fetch(src)).json():src;D.src=un(D.basis,Uint8Array);TW=Math.ceil(Math.sqrt(Math.max(D.n,...D.bodies.map(b=>b.n))));
      for(let i=0;i<4;i++){const f=o.BODY[i].raw.shirt.f,b=D.bodies[i];let s=0;for(let k=0;k<f.length;k++)s+=Math.round(f[k]*8000);if(f.length/3!==b.count||s!==b.sum){console.warn('Cloth: made for a different shirt cut, so not used');return false}}
      o.BODY.forEach((B,i)=>{const g=B.geo.shirt,q=build(B,D.bodies[i],g.index.array);B.cloth=q;g.setAttribute('clothId',new THREE.BufferAttribute(q.id,1));slim(B)});D.src=D.basis=null;
      fmu=un(D.fm,Float32Array);fsd=un(D.fs,Float32Array);D.L=D.net.map(l=>{const q=un(l.w,Int16Array),w=new Float32Array(q.length);for(let i=0;i<q.length;i++)w[i]=q[i]*l.s;return{i:l.i,o:l.o,w,b:un(l.b,Float32Array),y:new Float32Array(l.o)}});D.B=D.bones.map(b=>bones[b]);
      const rt=()=>{const r=new THREE.WebGLRenderTarget(TW*4,TW*4,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false,stencilBuffer:false,generateMipmaps:false});r.scissorTest=true;return r};dRT=rt();nRT=rt();
      const NT=D.tiles.length,mk=(u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:'precision highp float;precision highp sampler2D;\n'+f,depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false});
      dM=mk({b:{value:null},o:{value:new THREE.Vector2()},c:{value:new Float32Array(NT*2)}},`uniform sampler2D b;uniform vec2 o;uniform vec2 c[${NT}];void main(){ivec2 p=ivec2(gl_FragCoord.xy-o);vec4 s=vec4(0.);for(int i=0;i<${NT};i++)s+=(texelFetch(b,p+ivec2(i%${COLS},i/${COLS})*${TW},0)*255.-128.)*c[i].xxxy;gl_FragColor=s;}`);
      nM=mk({d:{value:dRT.texture},r:{value:null},g:{value:null},o:{value:new THREE.Vector2()}},`uniform sampler2D d,r,g;uniform vec2 o;vec3 at(float f){int v=int(f+.5);ivec2 p=ivec2(v%${TW},v/${TW});return texelFetch(r,p,0).xyz+texelFetch(d,p+ivec2(o),0).xyz;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy-o);vec3 c=texelFetch(r,p,0).xyz+texelFetch(d,p+ivec2(o),0).xyz,n=vec3(0.),a=at(texelFetch(g,ivec2(p.x*3,p.y),0).x)-c;for(int i=1;i<12;i++){vec3 e=at(texelFetch(g,ivec2(p.x*3+i/4,p.y),0)[i%4])-c;n+=cross(a,e);a=e;}gl_FragColor=vec4(normalize(n+1e-9),1.);}`);
      quad=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),dM);quad.frustumCulled=false;scn=new THREE.Scene();scn.add(quad);cam=new THREE.Camera();U.clD.value=dRT.texture;U.clN.value=nRT.texture;
      const old=ren.getRenderTarget();ren.setRenderTarget(dRT);const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;ren.setRenderTarget(old);if(!ok)return false;
      // the shadow has to fold with the shirt
      depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,skinning:true});depth.onBeforeCompile=s=>{s.uniforms.clD=U.clD;s.uniforms.clN=U.clN;s.vertexShader=s.vertexShader.replace('#include <skinning_pars_vertex>','#include <skinning_pars_vertex>\nattribute vec4 color;\n#define TW_ '+TW+'\n'+FETCH).replace('#include <begin_vertex>','clothRead();\n'+POS).replace('#include <skinning_vertex>',END)};
      return on=true}catch(e){console.warn('Cloth: not used',e);return on=false}}
  // rotations as 3x3, column by column, with the turn of the whole body included
  const NL=()=>D.lag.length,R=new Float32Array(11*9),H0=new Float32Array(9);let X;
  const mat=(o,i,q,k,s,c)=>{const x=q[k],y=q[k+1],z=q[k+2],w=q[k+3],l=1/(x*x+y*y+z*z+w*w)*2,a=[1-l*(y*y+z*z),l*(x*y+z*w),l*(x*z-y*w),l*(x*y-z*w),1-l*(x*x+z*z),l*(y*z+x*w),l*(x*z+y*w),l*(y*z-x*w),1-l*(x*x+y*y)];for(let j=0;j<9;j+=3){const u=a[j],v=a[j+2];o[i+j]=u*c+v*s;o[i+j+1]=a[j+1];o[i+j+2]=v*c-u*s}};
  const dot=(a,i,b,j)=>a[i]*b[j]+a[i+1]*b[j+1]+a[i+2]*b[j+2];
  function features(fn,t){X=X||new Float32Array(fmu.length);let n=0,px=0,pz=0,pl=0;D.lag.forEach((l,li)=>{const s=fn(t-l),sn=Math.sin(s.yaw),c=Math.cos(s.yaw),q=s.p.q;mat(R,0,q,HP*4,sn,c);D.B.forEach((b,i)=>mat(R,9+i*9,q,b*4,sn,c));
      for(let b=0;b<D.B.length;b++)for(let i=0;i<3;i++)for(let j=0;j<2;j++)X[n++]=dot(R,i*3,R,9+b*9+j*3);X[n++]=R[1];X[n++]=R[4];X[n++]=R[7];
      if(!li)H0.set(R.subarray(0,9));else{for(let i=0;i<3;i++)for(let j=0;j<2;j++)X[n++]=dot(H0,i*3,R,j*3);const k=1/(l-pl)/8,vx=(px-s.x)*k,vz=(pz-s.z)*k;for(let i=0;i<3;i++)X[n++]=H0[i*3]*vx+H0[i*3+2]*vz}px=s.x;pz=s.z;pl=l});return X}
  function infer(x){let a=new Float32Array(x.length);for(let i=0;i<a.length;i++)a[i]=(x[i]-fmu[i])/fsd[i];D.L.forEach((l,k)=>{const y=l.y;for(let o=0,p=0;o<l.o;o++){let s=l.b[o];for(let i=0;i<l.i;i++)s+=l.w[p++]*a[i];y[o]=k<D.L.length-1?s/(1+Math.exp(-s)):s}a=y});return a}
  // a man's bones get a texture with room for a few numbers of his own
  function attach(m){let q=info.get(m);if(q)return q;const sk=m.sk;if(sk.boneMatrices.length<1024){const a=new Float32Array(1024);a.set(sk.boneMatrices);sk.boneMatrices=a}if(sk.boneTexture)sk.boneTexture.dispose();sk.boneTexture=new THREE.DataTexture(sk.boneMatrices,16,16,THREE.RGBAFormat,THREE.FloatType);sk.boneTextureSize=16;patch(m.M.shirt);if(m.M.shorts){m.M.shorts.clothBody=m.B.id;tuck(m.M.shorts)}for(const c of m.root.children)if(c.geometry===m.B.geo.shirt)c.customDepthMaterial=depth;info.set(m,q={lim:null,ball:null});return q}
  function pose(men,t){if(!on)return;const old=ren.getRenderTarget(),st=ren.shadowMap.autoUpdate,nu=ren.shadowMap.needsUpdate;ren.shadowMap.autoUpdate=false;ren.shadowMap.needsUpdate=false;const c=dM.uniforms.c.value;
    men.slice(0,SLOTS).forEach((m,i)=>{const q=attach(m),y=infer(features(m.fn,t)),a=m.sk.boneMatrices,o=B0*4,ox=i%4*TW,oy=(i>>2)*TW,bd=m.B.cloth;D.tiles.forEach(([k,s,r],j)=>{const v=k<0?1:y[k];c[j*2]=v*s;c[j*2+1]=v*r});
      a[o]=i+1;a[o+2]=Cloth.amount;a[o+1]=q.lim?q.lim(t):1e5;const b=q.ball&&q.ball(t);a[o+4]=b?b.x:0;a[o+5]=b?b.y:0;a[o+6]=b?b.z:0;a[o+7]=b?q.r:0;m.sk.boneTexture.needsUpdate=true;
      for(const[r,M]of[[dRT,dM],[nRT,nM]]){r.viewport.set(ox,oy,TW,TW);r.scissor.set(ox,oy,TW,TW);M.uniforms.o.value.set(ox,oy);quad.material=M;if(M===dM)M.uniforms.b.value=bd.basis;else{M.uniforms.r.value=bd.rest;M.uniforms.g.value=bd.ring}M.uniformsNeedUpdate=true;ren.setRenderTarget(r);ren.render(scn,cam)}});
    ren.setRenderTarget(old);ren.shadowMap.autoUpdate=st;ren.shadowMap.needsUpdate=nu}
  function guard(m,g){if(!on)return;const q=attach(m);q.ball=g.ball||null;q.r=g.r||0;q.lim=g.limX||null}
  // the usual guards for one incident: the ball always shows where it touches, and at an offside nothing hangs past the line that was measured
  function protect(inc,r){if(!on)return;for(const m of inc.men){const g={ball:inc.ball,r};if(inc.type==='offside'&&inc.key&&!inc.cover){const k=inc.key,d=m.reach(k)-m.fn(k).x;g.limX=t=>m.fn(t).x+d+Math.abs(t-k)*1.5}guard(m,g)}}
  return{load,pose,guard,protect,features,infer,amount:1,crease:.9,tone:.74,get on(){return on},get data(){return D},get targets(){return[dRT,nRT]}}})();
