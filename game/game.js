// The game: state, drawing, sound and controls.
let ren;try{ren=new THREE.WebGLRenderer({canvas:$('gl'),antialias:false,alpha:true,powerPreference:'high-performance'})}catch(e){}
const oops=m=>{$('oops').hidden=false;$('oops').textContent=m};
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const SAY={goal:{ok:['All of it, over all of it. The keeper will say otherwise for years.','Over. The keeper has asked for a second opinion, then a third.','It was in. Even the away end has gone quiet, which is evidence in itself.','Clearly in, now that you have cleared it up.'],no:['It was over. Eleven people would like a word, in turn.','That was a goal. The scoreboard man had already pressed the button.','It was in. The scorer has sat down and may not get up.']},
 no:{ok:['Not all of it. The rule is dull, but it is the rule.','Still touching the line. The keeper is now unbearable.','Not over. The scorer is lying down until further notice.','Kept out. Someone in row F has demanded a protractor.'],no:['Some of it never crossed. The keeper would like a written apology.','Not over. The home bench is asking what the screens are for.','It never fully crossed. History will be polite about this. The keeper will not.']}};
let real=-1,tour={you:0,them:0,log:[],hand:[]},lineX=0,seed,inc,t=0,phase='load',camI=0,views,playing=0,used=0,last=0,moodK=0,turning=0,hinted={wind:0,line:0},anim=null,loopPause=0,teams,score,truth,mode='night';
Object.assign(SAY,{inbox:{ok:['Inside, or on the line, which is the same thing. Penalty.','In the box. The paint counts, and you knew that.'],no:['It was in the box. The line belongs to the box.','Inside. That is a penalty, and the spot was right there.']},
 free:{ok:['Outside. He just fell a long way.','Free-kick. The paint has the final word.'],no:['Outside the box. Falling into it does not count.','That was a free-kick. The wall was already forming.']},
 pen:{ok:['No ball there. The tackler is still miming a ball.','Foul. The shin guard has been retired with honours.'],no:['He got the man and only the man. The physio has some questions.','No ball there at all. The ball was elsewhere, minding its own business.']},
 fair:{ok:['Ball first. Get up, please.','Clean as a whistle, which is why nobody blew one.'],no:['He got the ball. You have rewarded some very average acting.','Ball first. That was the best tackle he will ever make, and you took it away.']},
 on:{ok:['Onside. The back four can put their arms down now.','Onside. The striker has always believed in you.'],no:['He was on. That is a good goal in the bin.','Onside. The striker has asked for a recount.']},
 off:{ok:['Offside. Harsh, tiny and correct.','Off. The flag was right, and will mention it all week.'],no:['He was off. The back four had their arms up for a reason.','Offside. That one is going to follow you around.']},
 in:{ok:['Still in. The curve of the ball saved it.','In, by the thickness of the paint.'],no:['It never went out. From above, there was still ball over the line.','It stayed in. The winger ran all that way for you.']},
 out:{ok:['Out. All of it, over all of it.','Gone. The full back had his arms up for once with cause.'],no:['It was out. The full back told you with both arms.','That had left the pitch. You let it back in.']},
 arm:{ok:['Arm. No argument, although there will be several.','Arm, and out like a coat hanger.'],no:['It hit the arm. The arm knows it.','Arm. Everyone in the lower tier heard it.']},
 clean:{ok:['Shoulder. As you were.','All shoulder. Play on.'],no:['That was shoulder. You have punished a man for having one.','Shoulder. The arm was nearby, but had an alibi.']}});
const cur=()=>camI<3?inc.cams[camI]:inc.rev;
// a real one always looks the same, whichever game it turns up in
function rebuild(n,who){const q=REAL[n],k=q.k,[A,B]=who||castOf(q.id),i=INCIDENTS[q.build]({r:rngOf(q.seed),A,B,want:q.want,o:q.o||{}});return Object.assign(i,{real:q,A,B,light:q.light,ans:q.ans,min:q.min??[27,63,71][k%3],sec:(q.seed*17)%60,sc:q.sc.slice(),home:true,opts:q.opts})}
// each game deals a fresh hand from the pool: the calls you have gone longest without come first, in a mix of kinds
const HAND=6,KIND={line:'line',bar:'line',hook:'line',carry:'line',offside:'off',block:'hand',shoulder:'hand',control:'hand',cutback:'out',tackle:'tackle',edge:'edge',beach:'odd'};let seen=[];try{seen=JSON.parse(localStorage.getItem('varroom.seen')||'[]')}catch(e){}if(!Array.isArray(seen))seen=[];
const saw=id=>{seen=seen.filter(x=>x!==id);seen.push(id);try{localStorage.setItem('varroom.seen',JSON.stringify(seen))}catch(e){}};
function deal(first=-1){const kind=n=>KIND[REAL[n].build],out=first>=0?[first]:[],pool=REAL.map((q,n)=>({n,at:seen.indexOf(q.id),r:Math.random()})).filter(o=>o.n!==first).sort((a,b)=>(a.at<0?-1:a.at)-(b.at<0?-1:b.at)||a.r-b.r);
  for(const[cap,old]of[[2,0],[3,0],[2,1],[9,1]])for(const o of pool)if(out.length<HAND&&!out.includes(o.n)&&(old||o.at<0)&&out.filter(n=>kind(n)===kind(o.n)).length<cap)out.push(o.n);
  // shuffle, keeping two of a kind apart where possible, and not opening on the last thing seen
  let best=out,bs=9;for(let i=0;i<60&&bs;i++){const a=out.slice(first>=0?1:0);for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}if(first>=0)a.unshift(first);let s=0;for(let i=1;i<a.length;i++)s+=kind(a[i])===kind(a[i-1]);if(s<bs){bs=s;best=a}}return best}
// a made-up match: the same two teams all afternoon, five calls, one of each kind
const KINDS=5;let match=null;
function fixture(sd){const r=rngOf(sd),a=CLUBS[pickOf(r,CODES)],b=pickOf(r,CODES.filter(c=>CLUBS[c]!==a)),swap=r()<.5,[home,away]=swap?dress(CLUBS[b],a):dress(a,CLUBS[b]),k=['line','offside','block',pickOf(r,['bar','hook']),pickOf(r,['cutback','tackle','edge'])];for(let i=4;i>0;i--){const j=r()*(i+1)|0;[k[i],k[j]]=[k[j],k[i]]}
  return{seed:sd,i:0,sc:[0,0],home,away,light:pickOf(r,['night','night','dusk','day']),kinds:k,min:[4,24,49,66,88].map(m=>m+(r()*15|0)-3)}}
function matchCall(m,n=m.i){const r=rngOf(m.seed*37+n*101+9),f=r()<.5,A=f?m.home:m.away,B=f?m.away:m.home;return Object.assign(invent(m.kinds[n],r,A,B),{A,B,home:f,light:m.light,min:m.min[n],sec:r()*60|0,sc:m.sc.slice()})}
// the opening screen: a sliding tackle on the East End striker, slowed right down, then held on the frame that matters while the camera drifts round it
const HOLD={v:.2,lead:.4,at:.02};
function title(){const A=CLUBS.EEA.home,B=CLUBS.HIG.home,i=INCIDENTS.tackle({A,B,o:{fair:1,behind:1,s:1,z:3,x:40,num:9,looks:[1,3]}}),s=i.hit,fn=s.fn;
  // his elbows a little wide and his hands low, clear of the lettering
  const wide=p=>{for(const[s,k]of[['L',1],['R',-1]]){const o=eu(0,0,k*15),l=eu(42,0,0);for(const n of['uarm','farm','hand']){const b=BI[n+s]*4,q=new Qt().fromArray(p.q,b);if(n!=='uarm')q.premultiply(l);q.premultiply(o).toArray(p.q,b)}}return p};
  s.fn=t=>{const q=fn(t);return{...q,p:wide(q.p)}};
  return Object.assign(i,{A,B,runner:s,cover:true,tool:0,light:'dusk',T:i.key+HOLD.at})}
// the striker on the opening screen wears a closer cut: slimmer at the waist and in the sleeves, with a higher hem. Drawing only, and only there
function tailor(m){const B=m.B,o=B.geo.shirt,f=B.raw.shirt.f,col=o.attributes.color.array,g=o.clone(),p=o.attributes.position.array.slice(),up=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k)};
  const arm=['L','R'].map(s=>{const a=B.H[BI['uarm'+s]],v=B.H[BI['farm'+s]].clone().sub(a);return{a,v,L:v.lengthSq()}});let hem=9;for(let i=1;i<f.length;i+=3)hem=Math.min(hem,f[i]);
  for(let i=0,k=0;i<f.length;i+=3,k+=4){let[x,y,z]=[p[i],p[i+1],p[i+2]];
    if(col[k+1]>127){const q=arm.find(q=>q.a.x*x>0),s=((x-q.a.x)*q.v.x+(y-q.a.y)*q.v.y+(z-q.a.z)*q.v.z)/q.L,w=up(.2,.6,s),c=[q.a.x+q.v.x*s,q.a.y+q.v.y*s,q.a.z+q.v.z*s],r=1-FIT.sleeve*w,d=s-(s-.2)*(1-FIT.cuff*w);x=c[0]+(x-c[0])*r-q.v.x*d*w;y=c[1]+(y-c[1])*r-q.v.y*d*w;z=c[2]+(z-c[2])*r-q.v.z*d*w}
    else{const w=up(1.44,1.2,y),d=up(1.32,hem,y);x*=1-FIT.waist*w;z=.02+(z-.02)*(1-FIT.waist*w);y+=FIT.hem*d}
    p[i]=x;p[i+1]=y;p[i+2]=z}
  g.setAttribute('position',new THREE.BufferAttribute(p,3));for(const c of m.root.children)if(c.geometry===o)c.geometry=g}
const FIT={waist:.13,hem:.07,sleeve:.13,cuff:.14};
const SHOT={d:6,y:.55,mid:.98,az:[27,37],wide:{w:2.05,h:2.2,x:.745,y:.52},tall:{w:2.3,h:2.2,x:.5,y:.53}};
function frameCover(){const wide=matchMedia('(min-aspect-ratio:11/10)').matches,q=wide?SHOT.wide:SHOT.tall,free=wide?innerHeight:Math.max(150,$('cover').querySelector('h1').getBoundingClientRect().top-8),px=Math.min(free/q.h,innerWidth*(wide?.5:1)/q.w);coverCam=cam('',[0,0,0],[0,0,0],Math.atan(innerHeight/px/2/SHOT.d)*360/Math.PI);
  // the picture is slid across and up, like a shift lens, so the camera itself can stay down by the grass
  Object.assign(coverCam,{raw:1,shift:[innerWidth*(.5-q.x),innerHeight/2-free*q.y]});followCover()}
function followCover(){if(!inc||!inc.cover)return;const a=inc.hit.p[0],b=inc.who.p[0],x=lerp(a.x,b.x,.42),z=lerp(a.z,b.z,.42),c=lerp(...SHOT.az,.5-.5*Math.cos(drift*.22))*D;coverCam.l.set(x,SHOT.mid,z);coverCam.p.set(x+Math.cos(c)*SHOT.d,SHOT.y,z+Math.sin(c)*SHOT.d)}
function load(i){blunt();if(inc)inc.men.forEach(m=>{scene.remove(m.root);m.sk.dispose()});inc=i;i.men.forEach(m=>scene.add(m.root));Cloth.protect(i,R);tidyKits(i.men);views=[0,1,2,3].map(()=>({z:1,x:.5,y:.5}));camI=0;focus.set(...i.foc);if(mode!==i.light||!scene.environment){mode=i.light}setLight(mode);TP.v=i.cheer||i.key;ZP.v=i.z;lineX=i.line0||0;blades.position.set(i.turf?i.turf[0]:G-.2,0,i.turf?i.turf[1]:i.z);truth=i.cover?{}:measure(i);runBoards(i.real&&!i.cover?i.real.seed:match?match.seed+match.i:0,[i.A.club.sponsor,i.B.club.sponsor]);setT(0)}
function setT(x){t=inc.cover?x:clamp(x,0,inc.T);T.v=t;for(const m of inc.men)m.pose(t);Cloth.pose(inc.men,t);if(beachM.visible=!!inc.beach){beachM.position.copy(inc.beach(t));beachM.rotation.set(t*2.1,1,-t*3)}ballM.position.copy(inc.ball(t));ballM.rotation.set(ballM.position.z/R*.6,t*3,-ballM.position.x/R*.6);dirty=1;thumbs=7}
function next(){if(real>=0){const n=tour.hand[real];if(n===undefined)return finish();seed=REAL[n].seed;load(rebuild(n));saw(REAL[n].id);try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}
  else{if(match.i>=KINDS)return finish();seed=match.seed;load(matchCall(match));try{history.replaceState(null,'','#m'+seed)}catch(e){}}
  const q=inc.real;$('ask').innerHTML='';for(const[k,v]of[['b',question(inc,(q||inc).ask)],['span',(q||inc).said]])if(v){const e=document.createElement(k);e.textContent=v;$('ask').append(e)}$('zi').hidden=$('zo').hidden=false;hint();$('truth').hidden=true;$('desk').classList.remove('done');
  const[h,a]=inc.home?[inc.A,inc.B]:[inc.B,inc.A];teams=[h,a];score=inc.sc.slice();$('na').textContent=h.c;$('nb').textContent=a.c;nums();
  $('cover').hidden=$('paper').hidden=true;$('desk').hidden=false;$('verdict').hidden=true;$('ctrl').hidden=$('zoom').hidden=$('track').hidden=false;
  $('cams').innerHTML=inc.cams.map((c,i)=>`<button data-i="${i}" aria-pressed="${!i}"><span>${c.name}</span></button>`).join('');$('calls').innerHTML=inc.opts.map(o=>`<button class="call${o[1].length>10?' long':''}" data-o="${o[0]}">${o[1]}</button>`).join('');$('wheel').setAttribute('aria-valuemax',Math.round(inc.T*FPS));
  used=0;moodK=-1;anim=null;prevOk=0;playing=0;const go=()=>{if(phase!=='check')return;setT(0);playing=1;whistle()};
  // the teams are introduced once, before the first call
  if(tour.log.length){phase='check';$('intro').hidden=true;go()}else intro(inc,go);ui();arrange();save()}
const nums=()=>$('nums').textContent=score.join(' - ');
function wipe(f){const w=$('wipe');if(still){f();return}w.classList.remove('on');void w.offsetWidth;w.classList.add('on');playing=0;setTimeout(()=>{f();ui()},400);setTimeout(()=>w.classList.remove('on'),950)}
function ui(){const f=Math.round(t*FPS),s=inc.min*60+inc.sec+t;$('min').textContent=`${s/60|0}:${String(s%60|0).padStart(2,'0')}`;$('track').style.setProperty('--at',t/inc.T*100+'%');$('ribs').style.backgroundPositionX=t*FPS*7+'px';$('wheel').setAttribute('aria-valuenow',f);
  $('play').innerHTML=playing?'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 3h5v18H5zM14 3h5v18h-5z"/></svg>':'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 3l15 9-15 9z"/></svg>';
  document.querySelectorAll('#cams button').forEach((b,i)=>b.setAttribute('aria-pressed',i===camI))}
// how to do it, on the picture, until it has been done once
function hint(){const h=$('hint'),l=inc.tool&&!hinted.line;h.hidden=hinted.wind&&!l;h.textContent=[hinted.wind?'':'Drag the wheel to wind the replay.',l?'Drag the picture to move the line.':''].join('\n').trim()}
const learnt=k=>{if(!hinted[k]){hinted[k]=1;hint()}};
function decide(o){if(phase!=='check')return;phase='verdict';playing=0;const ok=o===truth.ans,q=inc.real;
  if(q){if(ok)tour.you++;tour.them+=q.right;tour.log.push([tour.hand[real],ok])}else{if(ok)tour.you++;tour.log.push([match.i,ok])}
  if((inc.opts.find(x=>x[0]===o)||[])[2])score[teams[0]===inc.A?0:1]++;if(match&&!q)match.sc=score.slice();
  const L=q?0:SAY[inc.type==='edge'&&truth.ans==='pen'?'inbox':truth.ans][ok?'ok':'no'];$('res').replaceChildren(el('span','',''));$('res').firstChild.append(el('span','bit',ok?'Right call.':'Wrong call.'),' ',el('span','bit',answer()));$('res').className=ok?'yes':'nay';$('vtxt').textContent=quip(q?ok?q.ok:q.no:L[seed%L.length]);
  if(q){$('tm').textContent=q.match;$('tw').textContent=q.when;$('tf').textContent=q.fact;$('tg').textContent=`On the day: ${q.gave}. `;$('ts').textContent=q.stamp||(q.right?'They got it right.':'They got it wrong.');$('to').textContent=q.ours+' ';$('tl').href=q.src}
  const n=tour.log.length;$('tally').textContent=q?`You ${tour.you}, officials ${tour.them}`:`${tour.you} right out of ${n}`;$('next').textContent=(q?real===tour.hand.length-1:match.i===KINDS-1)?'Read the back page':'Next one';
  wipe(()=>{$('truth').hidden=!q;$('ctrl').hidden=$('zoom').hidden=$('track').hidden=$('hint').hidden=true;$('verdict').hidden=false;$('desk').classList.add('done');camI=3;arrange();$('deck').scrollTop=0;$('next').focus({preventScroll:true});nums();if(inc.tool)lineX=truth.line;anim={a:inc.key-.34,b:inc.key};setT(anim.a);prevOk=0;react(ok)})}
const save=()=>{try{window.claude?.hot?.snapshot(()=>({phase,real,tour,match}))}catch(e){}};

/* ---------- drawing ---------- */
const C=new THREE.PerspectiveCamera(20,1,.1,500);let W=0,H=0,thumbs=7,RT=[],prev,prevOk=0,quality=0,ema=16,slow=0,frameNo=0;
const fsq={scene:new THREE.Scene(),cam:new THREE.OrthographicCamera(-1,1,1,-1,0,1)};
const post=new THREE.ShaderMaterial({uniforms:{a:{value:null},p:{value:null},mixp:{value:0},px:{value:new THREE.Vector2()},n:{value:0},k:{value:1}},depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 u;uniform sampler2D a,p;uniform float mixp,n,k;uniform vec2 px;
// soften stair-steps: where brightness jumps, look a little way across the edge
float lu(vec2 q){return dot(texture2D(a,q).rgb,vec3(.3,.59,.11));}
vec2 edge(vec2 q){float n0=lu(q+vec2(0.,px.y)),s0=lu(q-vec2(0.,px.y)),e0=lu(q+vec2(px.x,0.)),w0=lu(q-vec2(px.x,0.)),m=lu(q),hi=max(m,max(max(n0,s0),max(e0,w0))),lo=min(m,min(min(n0,s0),min(e0,w0)));if(hi-lo<.2)return vec2(0.);
 float gx=abs(e0-w0),gy=abs(n0-s0),av=(n0+s0+e0+w0)*.25,b=clamp(abs(av-m)/(hi-lo)*1.2,0.,.36)*smoothstep(.2,.4,hi-lo);return gx>gy?vec2(abs(e0-m)>abs(w0-m)?px.x:-px.x,0.)*b:vec2(0.,abs(n0-m)>abs(s0-m)?px.y:-px.y)*b;}
float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233))+n)*43758.5453);}
void main(){vec2 c=u-.5;vec2 ca=c*dot(c,c)*.0035*k;vec2 e=edge(u);vec3 s=vec3(texture2D(a,u+ca+e).r,texture2D(a,u+e).g,texture2D(a,u-ca+e).b);
vec3 b=(texture2D(a,u+vec2(px.x,0.)).rgb+texture2D(a,u-vec2(px.x,0.)).rgb+texture2D(a,u+vec2(0.,px.y)).rgb+texture2D(a,u-vec2(0.,px.y)).rgb)*.25;
s+=(s-b)*.38*k*(1.-min(1.,length(e/px)*2.));if(mixp>0.)s=mix(s,texture2D(p,u).rgb,mixp);
vec3 g=texture2D(a,u,4.5).rgb*.6+texture2D(a,u,6.).rgb*.4;s+=max(g-.42,0.)*.42;
s=mix(vec3(dot(s,vec3(.3,.59,.11))),s,1.06);s=s*s*(3.-2.*s)*.22+s*.78;
s*=1.-dot(c,c)*.42*k;s+=(h(floor(gl_FragCoord.xy*.75))-.5)*.02*k;gl_FragColor=vec4(s,1.);}`});
fsq.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),post));fsq.scene.children[0].frustumCulled=false;
function target(i,w,h){w=Math.max(2,Math.round(w));h=Math.max(2,Math.round(h));let r=RT[i];if(r&&r.width===w&&r.height===h)return r;if(r)r.dispose();const o={stencilBuffer:true,format:THREE.RGBAFormat,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter};r=ren.capabilities.isWebGL2?new THREE.WebGLMultisampleRenderTarget(w,h,o):new THREE.WebGLRenderTarget(w,h,o);r.samples=4;r.texture.encoding=THREE.sRGBEncoding;return RT[i]=r}
const mips=r=>{const gl=ren.getContext(),x=ren.properties.get(r.texture).__webglTexture;if(x){ren.state.bindTexture(gl.TEXTURE_2D,x);gl.generateMipmap(gl.TEXTURE_2D);ren.state.unbindTexture()}};
// a slow phone gets a softer picture only while things move: stills are always drawn sharp
let drawnAt=0,odd=0;const sharp=()=>drawnAt=playing||anim?quality:Math.min(quality,1);
function size(){W=innerWidth;H=innerHeight;ren.setPixelRatio(Math.min(devicePixelRatio||1,[2.6,2,1.4,.9][sharp()]));ren.setSize(W,H,false);dirty=1;thumbs=7}
const vv=new V();
function aim(c,w,h,v){C.position.copy(c.p);C.up.set(0,1,0);vv.copy(c.l);
  if(c.track){const b=inc.ball(Math.max(0,t-.09));vv.lerp(b,c.track);if(phase!=='cover'){vv.y+=.02*Math.sin(t*2.3+1);vv.z+=.03*Math.sin(t*1.7)}}
  C.near=clamp(C.position.distanceTo(vv)*.22,.08,9);C.lookAt(vv);const a=w/h;C.aspect=a;const wd=c===inc.rev&&/tackle|dive/.test(inc.type)?1.5:1.2,f=Math.tan(c.fov*D/2)*(a<wd&&!c.raw?wd/a:1);C.fov=2*Math.atan(f)/D;if(v&&v.z>1){const FW=w*v.z,FH=h*v.z;C.setViewOffset(FW,FH,v.x*FW-w/2,v.y*FH-h/2,w,h)}else if(c.shift)C.setViewOffset(w,h,...c.shift,w,h);else C.clearViewOffset();C.updateProjectionMatrix();C.updateMatrixWorld()}
function shoot(i,w,h,c,v){const q=ren.getPixelRatio()*(i===0?1:.8),r=target(i,w*q,h*q);aim(c,w,h,v);blades.visible=quality<2&&(i===0)&&C.position.distanceTo(inc.ballKey||(inc.ballKey=inc.ball(inc.key)))<16;if(ring.visible)ring.quaternion.copy(C.quaternion);ren.setRenderTarget(r);ren.setClearColor(0,1);ren.clear();ren.render(scene,C);mips(r);ren.setRenderTarget(null);return r}
function blit(r,b,k,p,m){post.uniforms.a.value=r.texture;post.uniforms.p.value=p?p.texture:null;post.uniforms.mixp.value=m||0;post.uniforms.px.value.set(1/r.width,1/r.height);post.uniforms.n.value=(frameNo%97)*.37;post.uniforms.k.value=k;ren.setViewport(b.left,H-b.bottom,b.width,b.height);ren.setScissor(b.left,H-b.bottom,b.width,b.height);ren.setScissorTest(true);const e=ren.outputEncoding;ren.render(fsq.scene,fsq.cam)}
const ghosts=[];
function draw(){frameNo++;const rev=phase==='verdict'&&camI===3&&!inc.cover;ring.visible=!!(rev&&!anim&&truth.spot);if(ring.visible)ring.position.copy(truth.spot);sheet.visible=!!inc.tool&&phase!=='cover'&&phase!=='end';if(sheet.visible){sheet.position.set(lineX,0,0);sheet.scale.z=68}
  ren.setRenderTarget(null);ren.setScissorTest(false);ren.setClearColor(0,0);ren.clear();ren.shadowMap.needsUpdate=true;
  if(phase==='cover'){followCover();const b={left:0,right:W,top:0,bottom:H,width:W,height:H},e=ren.toneMappingExposure;ren.toneMappingExposure=e*.8;const r=shoot(0,W,H,coverCam);ren.toneMappingExposure=e;blit(r,b,1);return}
  // two alternating targets for the big picture, so a playing replay smears like a camera would
  const mb=$('main').getBoundingClientRect(),run=playing||anim;[RT[0],RT[4]]=[RT[4],RT[0]];ballSmear(run);const m=shoot(0,mb.width,mb.height,cur(),views[camI]);ballSmear(0);
  const sh=sheet.visible;sheet.visible=false;const bs=[...document.querySelectorAll('#cams button')];const budget=!run?3:frameNo%(quality+1)?0:1;let n=0;for(let i=0;i<3;i++){const j=(i+frameNo)%3;if((thumbs>>j&1)&&n<budget&&bs[j]){const b=bs[j].getBoundingClientRect();if(!b.width){thumbs&=~(1<<j);continue}shoot(1+j,b.width,b.height,inc.cams[j]);thumbs&=~(1<<j);n++}}sheet.visible=sh;
  blit(m,mb,1,RT[4],run&&prevOk&&RT[4]?.34:0);prevOk=1;bs.forEach((b,i)=>RT[1+i]&&b.offsetWidth&&blit(RT[1+i],b.getBoundingClientRect(),.5));ren.setScissorTest(false)}
function ballSmear(on){if(!ghosts.length)for(let i=0;i<5;i++){const g=new THREE.Mesh(ballM.geometry,new THREE.MeshStandardMaterial({map:ballM.material.map,roughness:.4,transparent:true,opacity:.2,depthWrite:false}));g.visible=false;scene.add(g);ghosts.push(g)}
  ghosts.forEach((g,i)=>{g.visible=!!on;if(on){g.position.copy(inc.ball(Math.max(0,t-(i+1)*.0035)));g.rotation.copy(ballM.rotation)}})}
let coverCam,drift=0;
function tick(now){requestAnimationFrame(tick);const raw=now-last,dt=Math.min(.05,raw/1000);last=now;if(document.hidden)return;
  if(phase==='cover'&&!still){drift+=dt;if(t<inc.T)setT(Math.min(t+dt*HOLD.v,inc.T));dirty=1;followCover()}
  if(phase==='check'){used+=dt;const p=clamp(1-(used-6)/54,0,1);// the longer it takes, the louder the ground gets
    const k=p>.72?0:p>.42?1:p>.05?2:3;if(k!==moodK)murmur(moodK=k);
    if(playing){setT(t+dt*(used<inc.T+1?1:.5));if(t>=inc.T){playing=0;setT(inc.T)}ui()}}
  if(anim){const n=t+dt*.2;if(n>=anim.b||still){anim=null;setT(inc.key);lookCloser()}else setT(n);ui()}
  if((playing||anim||phase==='cover')&&raw<400){ema=ema*.93+raw*.07;if(ema>30&&++slow>25&&quality<3){quality++;slow=0;ema=16;if(quality===2){suns[1].castShadow=false}size()}}else slow=0;
  if(phase==='cover'&&quality>1&&(odd^=1))return;
  if(drawnAt!==(playing||anim?quality:Math.min(quality,1)))size();
  if(dirty||thumbs){dirty=0;draw()}}

/* ---------- sound ---------- */
// the crowd is a real one, recorded at football matches (credits in ASSETS.md). crowd.mp3 carries a little of its own start at the end, so it can go round without a join
let ac,crowd,tone,stand,clips={},muted=false;try{muted=localStorage.getItem('varroom.mute')==='1'}catch(e){}
const LOOP=[.25,36.25];
function audio(){if(ac)return;try{ac=new(window.AudioContext||window.webkitAudioContext)();stand=ac.createGain();stand.gain.value=muted?0:1;stand.connect(ac.destination);crowd=ac.createGain();crowd.gain.value=0;tone=ac.createBiquadFilter();tone.type='lowpass';tone.frequency.value=3200;tone.connect(crowd).connect(stand);
  for(const n of['crowd','cheer','groan'])fetch(n+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>ac.decodeAudioData(b,ok,no))).then(b=>{clips[n]=b;if(n!=='crowd')return;const s=ac.createBufferSource();s.buffer=b;s.loop=true;[s.loopStart,s.loopEnd]=LOOP;s.connect(tone);s.start(0,LOOP[0]+Math.random()*35);murmur(Math.max(0,moodK))}).catch(()=>{})}catch(e){ac=null}}
// the longer you take, the nearer and louder they get
function murmur(k){if(!ac)return;const n=ac.currentTime;stand.gain.setTargetAtTime(muted?0:1,n,.08);crowd.gain.setTargetAtTime([.32,.5,.72,.95][Math.max(0,k)],n,.8);tone.frequency.setTargetAtTime([3200,5000,8000,14000][Math.max(0,k)],n,.8)}
function react(ok){const b=clips[ok?'cheer':'groan'];if(!ac||!b)return;const n=ac.currentTime,s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.value=.9;s.connect(g).connect(stand);s.start(n);crowd.gain.cancelScheduledValues(n);crowd.gain.setTargetAtTime(.2,n,.2);crowd.gain.setTargetAtTime(.32,n+b.duration-1.5,.8);tone.frequency.setTargetAtTime(3200,n,.8)}
function whistle(){if(!ac||muted)return;const n=ac.currentTime,o=ac.createOscillator(),l=ac.createOscillator(),lg=ac.createGain(),g=ac.createGain();o.frequency.value=2350;l.frequency.value=38;lg.gain.value=130;l.connect(lg).connect(o.frequency);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(.07,n+.03);g.gain.setValueAtTime(.07,n+.28);g.gain.linearRampToValueAtTime(0,n+.36);o.connect(g).connect(ac.destination);o.start(n);l.start(n);o.stop(n+.4);l.stop(n+.4)}
function click(){if(!ac||muted)return;const n=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.value=190;g.gain.setValueAtTime(.025,n);g.gain.exponentialRampToValueAtTime(.0001,n+.03);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+.04)}
const muteUi=()=>{$('mute').setAttribute('aria-pressed',!muted);$('mute').innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4z" fill="currentColor"/>${muted?'<path d="M16 9l6 6M22 9l-6 6"/>':'<path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13"/>'}</svg>`};


/* ---------- hands on ---------- */
const step=n=>{if(phase!=='check')return;playing=0;learnt('wind');const b=Math.round(t*FPS);setT(clamp(b+n,0,Math.round(inc.T*FPS))/FPS);prevOk=0;if(Math.round(t*FPS)!==b)click();ui();lookCloser()};
const pick=i=>{camI=i;dirty=1;prevOk=0;ui();lookCloser()};
{const w=$('wheel');let x=null,acc=0;w.addEventListener('pointerdown',e=>{x=e.clientX;acc=0;playing=0;w.setPointerCapture(e.pointerId);if(phase==='check'){setT(fr(t));ui()}});
 w.addEventListener('pointermove',e=>{if(x===null)return;acc+=e.clientX-x;x=e.clientX;const n=Math.trunc(acc/7);if(n){acc-=n*7;step(n)}});for(const k of['pointerup','pointercancel'])w.addEventListener(k,()=>x=null);
 w.addEventListener('wheel',e=>{e.preventDefault();step(Math.sign(e.deltaY||e.deltaX))},{passive:false})}
{const k=$('track');let on=0;const f=e=>{if(phase!=='check')return;const r=k.getBoundingClientRect();playing=0;setT(fr(clamp((e.clientX-r.left)/r.width,0,1)*inc.T));ui()};k.addEventListener('pointerdown',e=>{on=1;k.setPointerCapture(e.pointerId);f(e)});k.addEventListener('pointermove',e=>on&&f(e));for(const q of['pointerup','pointercancel'])k.addEventListener(q,()=>on=0)}
const zoomBy=(f,cx=.5,cy=.5)=>{const v=views[camI],z=clamp(v.z*f,1,6);v.x+=(cx-.5)*(1/v.z-1/z);v.y+=(cy-.5)*(1/v.z-1/z);v.z=z;fit(v)};
const fit=v=>{const h=.5/v.z;v.x=clamp(v.x,h,1-h);v.y=clamp(v.y,h,1-h);dirty=1;lookCloser()};
{const m=$('main'),P=new Map();m.addEventListener('pointerdown',e=>{if(e.target.closest('button,#track'))return;P.set(e.pointerId,[e.clientX,e.clientY]);m.setPointerCapture(e.pointerId)});
 m.addEventListener('pointermove',e=>{const a=P.get(e.pointerId);if(!a)return;const r=m.getBoundingClientRect(),v=views[camI],n=[e.clientX,e.clientY];
  if(P.size===2){const o=[...P].find(q=>q[0]!==e.pointerId)[1],d=q=>Math.hypot(q[0]-o[0],q[1]-o[1]);zoomBy(d(n)/Math.max(20,d(a)),((n[0]+o[0])/2-r.left)/r.width,((n[1]+o[1])/2-r.top)/r.height)}
  const k=P.size;if(k===1&&inc.tool&&phase==='check'){aim(cur(),r.width,r.height,v);const g=q=>{vv.set((q[0]-r.left)/r.width*2-1,1-(q[1]-r.top)/r.height*2,.5).unproject(C).sub(C.position);const f=C.position.y/-vv.y;return f>0&&f<200?C.position.x+vv.x*f:null},x0=g(a),x1=g(n);if(x0!==null&&x1!==null)lineX=clamp(lineX+clamp(x1-x0,-2,2),22,50);dirty=1;thumbs=7;P.set(e.pointerId,n);learnt('line');return}v.x-=(n[0]-a[0])/r.width/v.z/k;v.y-=(n[1]-a[1])/r.height/v.z/k;fit(v);P.set(e.pointerId,n)});
 for(const k of['pointerup','pointercancel'])m.addEventListener(k,e=>P.delete(e.pointerId));
 m.addEventListener('wheel',e=>{e.preventDefault();const r=m.getBoundingClientRect();zoomBy(e.deltaY<0?1.15:1/1.15,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)},{passive:false})}
$('zi').onclick=()=>zoomBy(1.6);$('zo').onclick=()=>zoomBy(1/1.6);
$('cams').onclick=e=>{const b=e.target.closest('button');if(b)pick(+b.dataset.i)};$('calls').onclick=e=>{const b=e.target.closest('button');if(b)decide(b.dataset.o)};
const toggle=()=>{if(phase!=='check')return;if(!playing&&t>=inc.T-.01)setT(0);playing=!playing;if(!playing)setT(fr(t));prevOk=0;ui();lookCloser()};
$('play').onclick=toggle;$('back').onclick=()=>step(-1);$('fwd').onclick=()=>step(1);$('next').onclick=()=>{if(anim||turning)return;turning=1;wipe(()=>{turning=0;if(real>=0)real++;else match.i++;next()})};
// the title screen, at the start and again from the back page
function home(){load(title());tailor(inc.runner);sharpen(inc.runner);$('paper').hidden=$('desk').hidden=true;$('cover').hidden=false;playing=0;anim=null;drift=0;setT(still?inc.T:inc.T-HOLD.lead);phase='cover';frameCover();size()}
$('phome').onclick=()=>{try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}$('ltxt').textContent='Play real VAR calls';real=-1;match=null;tour={you:0,them:0,log:[],hand:[]};home();save();$('start').focus({preventScroll:true})};
// LinkedIn takes only the address, so the score is copied for the player to paste
const LINK='https://claude.ai/artifact/9nc7b9jRagVXE1H1Q4QqML';let shareWords='';
// LinkedIn fills in the words of a post only on a computer, and Facebook never does. Those get the link, and the words are copied for pasting
const PHONE=!matchMedia('(hover:hover) and (pointer:fine)').matches,PASTE=PHONE?['linkedin','facebook']:['facebook'];
function showPlaces(on){$('places').hidden=!on;$('pshare').setAttribute('aria-expanded',on);$('shared').textContent=on?`${PHONE?'LinkedIn and Facebook only take':'Facebook only takes'} the link. Your score is copied when you choose ${PHONE?'one':'it'}, so you can paste it in.`:''}
function readyShare(){const q=encodeURIComponent,w=q(shareWords),l=q(LINK),both=q(shareWords+' '+LINK),to={linkedin:PHONE?'https://www.linkedin.com/sharing/share-offsite/?url='+l:'https://www.linkedin.com/feed/?shareActive=true&text='+both,whatsapp:'https://wa.me/?text='+both,x:`https://x.com/intent/tweet?text=${w}&url=${l}`,facebook:'https://www.facebook.com/sharer/sharer.php?u='+l};
  for(const k in to)$('to-'+k).href=to[k];showPlaces(false)}
async function copy(t){let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(e){const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0;user-select:text;-webkit-user-select:text';document.body.append(a);a.select();try{ok=document.execCommand('copy')}catch(e){}a.remove()}return ok}
$('pshare').onclick=()=>{showPlaces($('places').hidden);if(!$('places').hidden)$('places').scrollIntoView({block:'nearest'})};
$('places').onclick=async e=>{const a=e.target.closest('a');if(!a)return;const k=a.id.slice(3),name=a.textContent,t=shareWords+' '+LINK,ok=k==='linkedin'||PASTE.includes(k)?await copy(t):0;
  $('shared').textContent=ok===0?`${name} should open with your score filled in.`:!ok?'This app would not copy. Press and hold to copy it yourself: '+t:PASTE.includes(k)?`Your score is copied. Paste it into your ${name} post.`:'LinkedIn should open with your score filled in. If the post is empty, paste: your score is copied.'};
const startReal=n=>{real=0;match=null;tour={you:0,them:0,log:[],hand:deal(n)};next()},startMatch=sd=>{real=-1;match=fixture(sd||1+(Math.random()*1e6|0));tour={you:0,them:0,log:[],hand:[]};next()};$('rand').onclick=()=>{audio();startMatch()};$('pmatch').onclick=()=>startMatch();$('preal').onclick=()=>startReal();
const hashSeed=()=>+(/^#m(\d+)$/.exec(location.hash)||[])[1]||undefined;
$('start').onclick=()=>{audio();const h=hashSeed(),m=REAL.findIndex(q=>'#'+q.id===location.hash);if(h)startMatch(h);else startReal(m)};
$('mute').onclick=()=>{muted=!muted;try{localStorage.setItem('varroom.mute',muted?'1':'0')}catch(e){}audio();murmur(Math.max(0,moodK));muteUi()};
$('intro').onclick=endIntro;
addEventListener('keydown',e=>{if(phase==='intro'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key!=='Tab'&&e.key!=='Shift'){e.preventDefault();return endIntro()}if(phase!=='check'||e.ctrlKey||e.metaKey)return;const k=e.key;if(k==='ArrowLeft'||k==='ArrowRight'){e.preventDefault();step((k==='ArrowLeft'?-1:1)*(e.shiftKey?5:1))}else if(k===' '&&!e.target.closest('button')){e.preventDefault();toggle()}else if('123'.includes(k))pick(k-1)});
// in a wide window the cameras stack beside the picture when there is room, and sit in a row when there is less
function arrange(){const d=$('desk');if(d.hidden)return;d.dataset.cams=matchMedia('(min-aspect-ratio:11/10)').matches&&$('main').offsetHeight-$('ctrl').offsetHeight>=280?'stack':'row';dirty=1;thumbs=7}
addEventListener('resize',()=>{if(inc){frameCover();size();arrange()}});new ResizeObserver(()=>{dirty=1;thumbs=7}).observe($('main'));
$('gl').addEventListener('webglcontextlost',e=>e.preventDefault());$('gl').addEventListener('webglcontextrestored',()=>{dirty=1;thumbs=7});

/* ---------- start ---------- */
async function get(url,bytes,on){const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);if(!r.body)return r.blob();const rd=r.body.getReader(),out=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;out.push(value);n+=value.length;on(Math.min(1,n/bytes))}return new Blob(out)}
async function boot(d){muteUi();logo();if(!ren)return oops('The replays need 3D graphics, and this browser has them turned off. Try an up-to-date Chrome or Safari.');
  try{const pr=k=>{$('load').style.transform=`scaleX(${k})`;$('ltxt').textContent=`Loading the players, ${Math.round(k*100)}%`},[pb,gb,fb,cb]=await Promise.all([get('people.json',5396933,pr),get('grass.jpg',3e5,()=>{}),get('crowd.webp',9e4,()=>{}),get('cloth.json',2869881,()=>{}).then(b=>b.text()).then(JSON.parse).catch(()=>null),fontsReady()]);
    const[img,fans]=await Promise.all([gb,fb].map(b=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=URL.createObjectURL(b)})));
    ren.debug.checkShaderErrors=false;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.shadowMap.autoUpdate=false;ren.outputEncoding=THREE.LinearEncoding;ren.toneMapping=THREE.ACESFilmicToneMapping;post.toneMapped=false;
    await people(JSON.parse(await pb.text()));stadium(img,fans);props();if(cb)await Cloth.load(cb,{ren,BODY,BI});// shirts that move like cloth; without them the plain ones are worn
    home();$('start').disabled=$('rand').disabled=false;$('load').remove();$('cover').classList.add('ready');$('ltxt').textContent=hashSeed()?'Take the chair':'Play real VAR calls';requestAnimationFrame(tick);setTimeout(()=>{const s=$('still');s.classList.add('done');setTimeout(()=>s.remove(),600)},120);
    if(d&&(d.phase==='check'||d.phase==='intro')){if(d.real>=0&&d.tour?.hand||d.match){real=d.real;match=d.match;tour=d.tour||tour;next()}}}
  catch(e){console.error(e);oops('The replay could not load. Check your connection and reload the page.')}}
const hot=window.claude?.hot;if(hot?.ready)hot.ready(boot);else boot(hot?.data||{});
document.fonts?.ready.then(()=>{dirty=1;arrange()});
