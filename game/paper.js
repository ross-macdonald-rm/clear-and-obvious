// The back page. Drawn on a canvas so it can be kept as one picture. The paper, its writers and its adverts are invented.
const PW=1080,PH=1440;
const SPLASH={ // what the paper shouts when one bad call decides the story
 goal:['GOAL? WHAT GOAL?','LINE OF SHAME'],no:['GHOST GOAL!','OVER THE TOP'],on:['RED FLAG!','ON YOUR HEAD'],off:['OFF THE SCALE','WELL OFF!'],
 in:['IN A SPIN','IN DENIAL'],out:['OUT OF ORDER','OUT TO LUNCH'],arm:['ARMAGEDDON','UP IN ARMS'],stand:['BURDEN OF PROOF','PROVE IT!'],clean:['COLD SHOULDER','SHOULDER THE BLAME'],pen:['SHIN-DIG!','LEG IT!'],fair:['DIVE TALKING','FALL GUY'],free:['BOXING CLEVER','OUT OF THE BOX'],dive:['SWAN FAKE','FALL GUY'],beach:['HAVING A BALL','LIFE’S A BEACH']};
const FEEL={goal:'A goal was waved away',no:'A goal was given for a ball that never crossed',on:'An onside runner was flagged',off:'An offside runner was let go',in:'A ball that stayed in was called out',out:'A ball that went out was waved through',arm:'A handball was missed',stand:'A goal was struck off without clear proof',clean:'A shoulder was punished as an arm',pen:'A clear penalty was waved away',fair:'A fair tackle was punished',free:'A free-kick was given as a penalty',dive:'A dive was rewarded',beach:'A goal was given off a beach ball'};
const cap=s=>s[0].toUpperCase()+s.slice(1);
const tm=k=>`${k}${k%10===1&&k!==11?'st':k%10===2&&k!==12?'nd':k%10===3&&k!==13?'rd':'th'}`;
// words first: everything printed is true of the calls just made
function story(){
  const n=tour.log.length,y=tour.you,bad=tour.log.filter(l=>!l[1]).map(l=>l[0]),ansOf=k=>real>=0?REAL[k].build==='beach'?'beach':REAL[k].ans:matchCall(match,k).ans,r=rngOf(n*7+y*13+(match?match.seed:tour.hand.reduce((a,b)=>a*3+b,1))+bad.join('').length*3+(bad[0]||0));
  const pickBad=bad.length?bad[bad.length-1]:-1,shot=pickBad>=0?pickBad:tour.log[n-1][0],ans=ansOf(shot);
  const head=!bad.length?pickOf(r,['VAR-VELLOUS!','EYE EYE!']):y*2<n?pickOf(r,['VAR-CICAL!','ABSOLUTE SCREENS']):pickOf(r,SPLASH[ans]);
  let strap,body;
  if(match){const s=match.sc,h=match.home.name,a=match.away.name;strap=`${h} ${s[0]} ${a} ${s[1]}`;
    body=[`${y===n?`All ${num(n)} calls right`:`${cap(num(y))} of ${num(n)} calls right`} at ${h}, and ${bad.length?'nobody has gone home happy':'not one pie was thrown'}.`,
     bad.length?`${FEEL[ans]} in the ${tm(match.min[shot])} minute.`:'The official is said to be “fine, thanks” and has gone for a lie down.',
     bad.length?`“I have watched it back eleven times,” said the ${(matchCall(match,shot).A).name} manager. “It has not helped.”`:'“I had a speech ready,” said one manager. “I have had to put it back in my coat.”'];
  }else{const them=tour.them;strap=`You ${y}, real officials ${them}`;
    body=[`${cap(num(y))} of ${num(n)} real calls right. The officials on the day got ${num(them)}, with more cameras.`,
     bad.length?`${FEEL[ans]}, and the letters page is full until March.`:'Sources say the chair has been offered a chair of its own.',
     y>them?'“We would like to know who this is,” said a man in a blazer.':y===them?'“Exactly as good as us,” said a man in a blazer. It was not clear if that was praise.':'“It is harder than it looks,” said a man in a blazer, looking delighted.'];
  }
  return{head,strap,body,shot,mark:y+'/'+n,good:!bad.length,ans}}
const num=n=>['none','one','two','three','four','five','six','seven','eight','nine'][n]||String(n);

// a photographer on the touchline: find a spot with a clear sight of the man who matters
function pressPhoto(w,h){
  const[m,at]=inc.star;setT(at);sharpen(m);const lo=new V(99,99,99),hi=new V(-99,-99,-99);m.each(at,(x,y,z)=>{lo.min(vv.set(x,y,z));hi.max(vv)});const b=inc.ball(at);if(b.distanceTo(lo.clone().add(hi).multiplyScalar(.5))<1.9){lo.min(b);hi.max(b)}
  const mid=lo.clone().add(hi).multiplyScalar(.5);let best,bs=-1e9;
  const nose=new V(0,0,1).applyQuaternion(m.q[BI.chest]);
  for(let k=0;k<24;k++){const a=k*Math.PI/12,d=9,p=new V(mid.x+Math.sin(a)*d,1.15,mid.z+Math.cos(a)*d);let s=1.6*(Math.sin(a)*nose.x+Math.cos(a)*nose.z);
    s-=Math.abs(Math.sin(a)*nose.x+Math.cos(a)*nose.z)>.97?.25:0;
    for(const o of inc.men)if(o!==m){o.pose(at);const q=o.p[0],u=clamp(((q.x-p.x)*(mid.x-p.x)+(q.z-p.z)*(mid.z-p.z))/(d*d),0,1.6),g=Math.hypot(p.x+(mid.x-p.x)*u-q.x,p.z+(mid.z-p.z)*u-q.z);if(u>0&&u<1)s-=g<.9?4:g<1.4?.8:0}
    if(p.x>G&&mid.x<G-.4&&Math.abs(p.z)<4.5)s-=1.2; // through the net
    const gx=(G-p.x)/(mid.x-p.x);if(gx>0&&gx<1){const gz=p.z+(mid.z-p.z)*gx;if(Math.abs(Math.abs(gz)-3.72)<.5)s-=3}
    if(s>bs){bs=s;best=p}}
  const d=best.distanceTo(mid),tall=Math.max(1.7,(hi.y-lo.y)*1.12,Math.hypot(hi.x-lo.x,hi.z-lo.z)*h/w*1.1),c=cam('',best.toArray(),[mid.x,mid.y-tall*.16,mid.z],2*Math.atan(tall*.68/d)/D);c.raw=1;
  const px=ren.getPixelRatio(),ow=W,oh=H,e=ren.toneMappingExposure,cv=document.createElement('canvas');cv.width=w;cv.height=h;sheet.visible=ring.visible=false;
  ren.setPixelRatio(1);ren.setSize(w,h,false);W=w;H=h;ren.toneMappingExposure=e*.85;ren.setRenderTarget(null);ren.setClearColor(0,1);ren.clear();ren.shadowMap.needsUpdate=true;blit(shoot(0,w,h,c),{left:0,top:0,bottom:h,width:w,height:h},1);cv.getContext('2d').drawImage(ren.domElement,0,0,w,h);
  ren.toneMappingExposure=e;W=ow;H=oh;ren.setPixelRatio(px);size();return cv}

function printPage(s,photo){
  const cv=document.createElement('canvas');cv.width=PW;cv.height=PH;const g=cv.getContext('2d'),HF='"Sofia Sans Extra Condensed","Arial Narrow",Impact,sans-serif',SF='Georgia,"Times New Roman",serif',RED='#d3111d',INK='#141210',PAPER='#eee9dc';
  const font=(w,z,f=HF)=>g.font=`${w} ${z}px ${f}`,fit=(t,w,max,wt=900)=>{font(wt,100);const z=Math.min(max,100*w/g.measureText(t).width);font(wt,z);return z};
  const wrap=(t,x,y,w,lh)=>{let l='';for(const q of t.split(' ')){if(l&&g.measureText(l+' '+q).width>w){g.fillText(l,x,y);y+=lh;l=q}else l=l?l+' '+q:q}g.fillText(l,x,y);return y+lh};
  g.textBaseline='alphabetic';g.fillStyle=PAPER;g.fillRect(0,0,PW,PH);
  // masthead
  g.fillStyle=RED;g.fillRect(24,24,PW-48,126);g.fillStyle='#fff';font(900,138);g.fillText('DAILY GROAN',46,133);const mw=g.measureText('DAILY GROAN').width;
  g.fillStyle='#ffe11a';font(900,82);g.textAlign='right';g.fillText('SPORT',PW-46,104);g.fillStyle='#fff';font(700,25);const dt=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});g.fillText(dt+'   95p',PW-46,137);g.textAlign='left';
  g.fillStyle=INK;g.fillRect(24,150,PW-48,46);g.fillStyle='#ffe11a';font(800,32);g.fillText('TRANSFER LATEST:',42,184);g.fillStyle='#fff';const tw=(font(800,32),g.measureText('TRANSFER LATEST: ').width);g.fillText('MAN SEEN NEAR AIRPORT, PAGES 2 TO 17',46+tw,184);
  // picture, with the contrast a press would give it
  const py=196,ph=photo.height;g.save();g.beginPath();g.rect(24,py,PW-48,ph);g.clip();if('filter'in g)g.filter='contrast(1.12) saturate(1.12)';g.drawImage(photo,24,py);g.filter='none';
  const lines=split(s.head),zs=lines.map(l=>fit(l,PW-100,lines.length>1?285:330)),hh=zs.reduce((a,z)=>a+z*.74,0)+(lines.length-1)*22,base=py+ph-34;
  const f=g.createLinearGradient(0,base-hh-150,0,py+ph);f.addColorStop(0,'#0000');f.addColorStop(.45,'#000b');f.addColorStop(1,'#000');g.fillStyle=f;g.fillRect(24,py,PW-48,ph);g.restore();
  let y=base-hh;lines.forEach((l,i)=>{const z=fit(l,PW-100,lines.length>1?285:330);y+=z*.74;g.lineJoin='round';g.lineWidth=16;g.strokeStyle='#000';g.strokeText(l,50,y);g.fillStyle=i===lines.length-1&&lines.length>1?'#ffe11a':'#fff';g.fillText(l,50,y);y+=22});
  // roundel
  g.save();g.translate(PW-150,py+128);g.rotate(.16);g.fillStyle=s.good?'#ffe11a':RED;g.beginPath();for(let i=0;i<48;i++){const a=i*Math.PI/24,q=i%2?98:108;g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.fill();g.fillStyle=s.good?INK:'#fff';g.textAlign='center';font(800,34);g.fillText('YOU GOT',0,-34);font(900,104);g.fillText(s.mark,0,48);g.restore();
  // strapline
  const sy=py+ph;g.fillStyle=RED;g.fillRect(24,sy,PW-48,84);g.fillStyle='#fff';const z=fit(s.strap.toUpperCase(),PW-100,82);g.fillText(s.strap.toUpperCase(),50,sy+42+z*.35);
  // copy
  const cy=sy+84,cw=672;g.fillStyle=INK;font(900,31);g.fillText('By STAN GRUMBLE, Chief Moaner',42,cy+44);g.fillRect(42,cy+56,cw-20,3);let ty=cy+98;s.body.forEach((p,i)=>{font(i?400:700,33,SF);ty=wrap(p,42,ty,cw-20,39)+7});
  // the advert that pays for it: the front man's own shirt sponsor
  const ax=732,ay=cy+18,aw=PW-24-ax,ah=PH-24-ay;g.strokeStyle='#8b857a';g.lineWidth=2;g.beginPath();g.moveTo(ax-16,ay);g.lineTo(ax-16,PH-24);g.stroke();
  const sp=s.club.sponsor&&SPONSORS[s.club.sponsor]||SPONSORS.slowmo;g.fillStyle=sp.bg;g.fillRect(ax,ay,aw,ah);g.fillStyle=sp.fg;g.textAlign='center';const line=(t,z,y)=>{font(700,z,'"Sofia Sans",sans-serif');const w=g.measureText(t).width;if(w>aw-24)font(700,z*(aw-24)/w,'"Sofia Sans",sans-serif');g.fillText(t,ax+aw/2,y)};
  sponsorStack(g,sp===SPONSORS.slowmo?{...sp,lines:['slow','motion'],size:[1,1]}:sp,ax+aw/2,ay+ah*.4,aw-44,ah*.4,sp.fg,sp.bg,true);
  g.fillStyle=sp.fg;g.textAlign='center';line('proud sponsors of',31,ay+ah*.5+ah*.22);line(s.club.name,31,ay+ah*.5+ah*.22+36);font(700,22);g.fillText('ADVERTISEMENT',ax+aw/2,ay+30);g.textAlign='left';
  // ink on newsprint: dots, grain, show-through, a fold and tired edges
  g.globalCompositeOperation='multiply';const dot=document.createElement('canvas');dot.width=dot.height=6;const q=dot.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,6,6);q.fillStyle='#b9b4aa';for(const[a,b]of[[1.5,1.5],[4.5,4.5]]){q.beginPath();q.arc(a,b,1.15,0,7);q.fill()}g.globalAlpha=.55;g.fillStyle=g.createPattern(dot,'repeat');g.fillRect(24,py,PW-48,ph);g.globalAlpha=1;
  const r=rngOf(77);for(let i=0;i<5200;i++){g.fillStyle=r()<.5?'#d8d0be22':'#8d857522';g.fillRect(r()*PW,r()*PH,1+r()*26,1+r()*1.6)}
  const edge=g.createRadialGradient(PW/2,PH/2,PH*.4,PW/2,PH/2,PH*.72);edge.addColorStop(0,'#fff');edge.addColorStop(1,'#d9cfb6');g.fillStyle=edge;g.fillRect(0,0,PW,PH);
  const fo=g.createLinearGradient(0,PH/2-22,0,PH/2+16);fo.addColorStop(0,'#fff');fo.addColorStop(.52,'#c9c4b8');fo.addColorStop(.56,'#f4f1ea');fo.addColorStop(1,'#fff');g.fillStyle=fo;g.fillRect(0,PH/2-22,PW,38);
  g.globalCompositeOperation='screen';const wear=g.createLinearGradient(0,PH/2+1,0,PH/2+6);wear.addColorStop(0,'#fff0');wear.addColorStop(.5,'#fff3');wear.addColorStop(1,'#fff0');g.fillStyle=wear;g.fillRect(0,PH/2+1,PW,5);g.globalCompositeOperation='source-over';return cv}
// break a headline where the two halves are most even
function split(t){const w=t.split(' ');if(w.length<2||t.length<10)return[t];let b=1,d=1e9;for(let i=1;i<w.length;i++){const q=Math.abs(w.slice(0,i).join(' ').length-w.slice(i).join(' ').length);if(q<d){d=q;b=i}}return[w.slice(0,b).join(' '),w.slice(b).join(' ')]}

// one table for both kinds of game: what it was, when, and a tick or a cross
const SORT={line:'Goal line',bar:'Goal line',hook:'Goal line',carry:'Goal line',cutback:'In or out',offside:'Offside',block:'Handball',shoulder:'Handball',control:'Handball',tackle:'Tackle',edge:'Edge of the box',beach:'Beach ball'};
function results(y,n,t){const T=$('end'),mk=(p,k,x,c)=>{const e=document.createElement(k);if(x!==undefined)e.textContent=x;if(c)e.className=c;p.append(e);return e},row=(p,k,a,...b)=>{const r=mk(p,'tr');const h=mk(r,'th',a);h.scope=k;for(const x of b){const e=mk(r,k==='col'?'th':'td',x);if(k==='col')e.scope='col'}return r};T.innerHTML='';T.classList.toggle('solo',!!match);
  const mark=(r,ok)=>{const c=mk(r,'td',undefined,ok?'yes':'nay');c.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ok?'M5 12.5l4.6 4.6L19 7.5':'M7 7l10 10M17 7L7 17'}"/></svg><span class="sr">${ok?'Right':'Wrong'}</span>`};
  row(mk(T,'thead'),'col',match?'Call':'Match','You',...(match?[]:['Officials']));const b=mk(T,'tbody');
  for(const[k,ok]of tour.log){const q=match?null:REAL[k],r=row(b,'row',q?q.match:SORT[match.kinds[k]]);mk(r.firstChild,'small',q?`${q.ans==='dive'?'Dive':SORT[q.build]}, ${q.when.match(/\d{4}$/)[0]}`:`${tm(match.min[k])} minute`);mark(r,ok);if(q)mark(r,q.right)}
  row(mk(T,'tfoot'),'row','Total right',`${y}/${n}`,...(match?[]:[`${t}/${n}`]))}

// the end of a set or a match
async function finish(){phase='end';const s=story();await Promise.all(['700 30px "Sofia Sans"','700 30px "Sofia Sans Extra Condensed"','800 30px "Sofia Sans Extra Condensed"','30px Bedstead'].map(f=>document.fonts?.load(f))).catch(()=>{});load(real>=0?rebuild(s.shot):matchCall(match,s.shot));const page=printPage((s.club=inc.star[0].kit.club,s),pressPhoto(PW-48,830)),img=$('page');
  const n=tour.log.length,y=tour.you,t=tour.them;await Promise.all([setPicture(img,page,'image/jpeg',`Daily Groan back page. ${s.head} ${s.strap}. ${s.body.join(' ')}`),setPicture($('tele'),teletext(s),'image/png',`Teletext page. ${s.head} ${s.strap}. ${s.body[s.body.length-1]}`)]);showView('paper');
  $('ph').textContent=match?y===n?'A perfect match':`${y} of ${n} right`:y>t?'You beat the officials':y===t?'Level with the officials':'The officials win';$('pt').textContent=match?`Final score: ${match.home.name} ${match.sc[0]}, ${match.away.name} ${match.sc[1]}. Your calls decided it.`:'';
  $('pt').hidden=!match;results(y,n,t);shareWords=`I got ${y} of ${n} ${match?'':'real '}calls right in ${GAME}.${match?'':` The real officials got ${t}.`} Can you do better?`;readyShare();
  $('desk').hidden=true;$('paper').hidden=false;$('paper').scrollTop=0;save()}
