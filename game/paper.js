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
  const d=best.distanceTo(mid),tall=Math.max(1.7,(hi.y-lo.y)*1.12,Math.hypot(hi.x-lo.x,hi.z-lo.z)*h/w*1.1),c=cam('',best.toArray(),[mid.x,mid.y+tall*.03,mid.z],2*Math.atan(tall*.58/d)/D);c.raw=1;
  const px=ren.getPixelRatio(),ow=W,oh=H,e=ren.toneMappingExposure,cv=document.createElement('canvas');cv.width=w;cv.height=h;sheet.visible=ring.visible=false;
  ren.setPixelRatio(1);ren.setSize(w,h,false);W=w;H=h;ren.toneMappingExposure=e*.85;ren.setRenderTarget(null);ren.setClearColor(0,1);ren.clear();ren.shadowMap.needsUpdate=true;blit(shoot(0,w,h,c),{left:0,top:0,bottom:h,width:w,height:h},1);cv.getContext('2d').drawImage(ren.domElement,0,0,w,h);
  ren.toneMappingExposure=e;W=ow;H=oh;ren.setPixelRatio(px);size();return cv}

// the rest of the story: true of any set of calls. It always runs on past the space, as they do
const COPY=['The verdict came from a small room with three screens, one wheel and a chair that slowly goes down.','Replays were shown from three angles. None was the one the crowd wanted.','Supporters were told to wait. They waited loudly.','A spokesman said the process had worked, and asked what the process was.','One fan drew so many rectangles in the air that a window fitter has been in touch.','Experts agreed it was a game of inches, then argued about centimetres.','The ball was unavailable for comment.','There will now be a review of the review, followed by tea.','A second review will check that the first review was the first one.','The minutes of that meeting will be measured in seconds.'];
function printPage(s,shootPhoto){
  const cv=document.createElement('canvas');cv.width=PW;cv.height=PH;const g=cv.getContext('2d'),HF='"Sofia Sans Extra Condensed","Arial Narrow",Impact,sans-serif',SF='Georgia,"Times New Roman",serif',RED='#cf1420',INK='#1a1817',PAPER='#ece7da',L=36,R=PW-36,CW=R-L;
  const font=(w,z,f=HF)=>g.font=`${w} ${z}px ${f}`,wide=t=>g.measureText(t).width,fit=(t,w,max,wt=900)=>{font(wt,100);const z=Math.min(max,100*w/wide(t));font(wt,z);return z};
  const text=(t,x,y,al='left')=>{g.textAlign=al;g.fillText(t,x,y);g.textAlign='left'};
  g.textBaseline='alphabetic';g.fillStyle=PAPER;g.fillRect(0,0,PW,PH);
  // the other side of the sheet, showing through
  g.save();g.translate(PW,0);g.scale(-1,1);g.globalAlpha=.024;g.fillStyle='#000';font(900,250);g.fillText('WEATHER',70,330);for(let c=0;c<4;c++)for(let i=0;i<44;i++)g.fillRect(L+c*257,430+i*22,i%9===8?120:235,9);g.restore();
  // date line, masthead, bar code
  const now=new Date(),P=(o)=>now.toLocaleDateString('en-GB',o);g.fillStyle=INK;font(700,23);text(`${P({weekday:'long'})}, ${P({month:'long'})} ${now.getDate()}, ${now.getFullYear()}`,L,46);text('Britain’s most disappointed newspaper',PW/2,46,'center');text('95p',R,46,'right');g.fillRect(L,55,CW,2);
  const mh=112,my=64,mw=CW-188;g.fillStyle=RED;g.fillRect(L,my,mw,mh);g.fillStyle='#fff';font(900,128);text('DAILY GROAN',L+18,my+mh/2+45);const nw=wide('DAILY GROAN');fit('SPORT',mw-nw-62,128);g.fillStyle='#ffe11a';text('SPORT',L+mw-18,my+mh/2+45,'right');
  g.fillStyle='#fff';g.fillRect(R-176,my,176,mh);g.fillStyle=INK;{const r=rngOf(338);let x=R-164;while(x<R-14){const w=1+(r()*3|0);g.fillRect(x,my+8,Math.min(w,R-12-x),mh-34);x+=w+1+(r()*3|0)}font(600,19,'"Sofia Sans",sans-serif');text('0 000338 000095',R-88,my+mh-8,'center')}
  // teaser
  g.fillStyle='#ffe11a';g.fillRect(L,184,CW,42);g.fillStyle=RED;font(900,32);text('TRANSFER LATEST',L+14,216);const tw=wide('TRANSFER LATEST ');g.fillStyle=INK;font(800,32);text('Man seen near airport',L+18+tw,216);font(700,27);text('Pages 2 to 17',R-14,215,'right');
  // work up from the foot of the page: columns, strapline, headline. the picture takes what is left
  const top=234,foot=PH-44,colH=330,sy=foot-colH-70,lines=(z=>z<165&&s.head.includes(' ')?split(s.head):[s.head])(fit(s.head,CW,400)),zs=lines.map(l=>fit(l,CW,lines.length>1?205:300)),hy=sy-16-zs.reduce((a,z)=>a+z*.7+14,-14),ph=Math.round(hy-18-top);
  halftone(g,shootPhoto(CW,ph),L,top);g.fillStyle=INK;
  {const[m]=inc.star,c=`${m.kit.club.men[m.num]?.full||'The man in the middle'}, ${m.kit.club.name}`;font(800,24);const k='THE MOMENT ',kw=wide(k);font(600,24);const w=kw+wide(c)+26;g.fillStyle=PAPER;g.fillRect(L,top+ph-38,w,38);g.fillStyle=RED;font(800,24);text(k,L+4,top+ph-10);g.fillStyle=INK;font(600,24);text(c,L+4+kw,top+ph-10);
   g.save();g.translate(R-8,top+ph-12);g.rotate(-Math.PI/2);g.fillStyle='#fff';font(600,17);g.fillText('Picture: A. TRIPOD',0,0);g.restore()}
  let y=hy;g.fillStyle=INK;lines.forEach((l,i)=>{font(900,zs[i]);y+=zs[i]*.7;text(l,PW/2,y,'center');y+=14});
  // the score, in a flash
  g.save();g.translate(R-104,top+110);g.rotate(.14);g.fillStyle=s.good?'#ffe11a':RED;g.beginPath();for(let i=0;i<40;i++){const a=i*Math.PI/20,q=i%2?84:94;g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.fill();g.fillStyle=s.good?INK:'#fff';font(800,30);text('YOU GOT',0,-28,'center');font(900,90);text(s.mark,0,42,'center');g.restore();
  g.fillStyle=RED;g.fillRect(L,sy,CW,58);g.fillStyle='#fff';const st=s.strap.toUpperCase(),z=fit(st,CW-32,54);text(st,PW/2,sy+29+z*.35,'center');
  // four narrow columns, three of them the story
  const gap=24,cw=(CW-3*gap)/4,cy=sy+70,X=i=>L+i*(cw+gap),rule=x=>{g.fillStyle='#8b857a';g.fillRect(x-gap/2-.5,cy+4,1.5,colH-4);g.fillStyle=INK};
  const flow=(t,w)=>{const out=[];let l=[];for(const q of t.split(' ')){if(l.length&&wide([...l,q].join(' '))>w){out.push(l);l=[q]}else l.push(q)}out.push(l);return out};
  // set a line to the full measure, unless it ends a paragraph or would gape
  const setLine=(l,x,yy,w,end)=>{const spare=w-wide(l.join(' ')),n=l.length-1,sp=wide(' ');if(end||n<2)return g.fillText(l.join(' '),x,yy);let q=x;for(const t of l){g.fillText(t,q,yy);q+=wide(t)+sp+spare/n}};
  g.fillStyle=INK;font(800,35);let ty=cy+34;for(const l of flow(s.body[0],cw*2+gap)){g.fillText(l.join(' '),L,ty);ty+=36}
  const by=ty-20;g.fillRect(L,by,cw*2+gap,2);font(900,25);g.fillStyle=RED;g.fillText('By STAN GRUMBLE',L,by+27);const bw=wide('By STAN GRUMBLE ');g.fillStyle=INK;font(600,25);g.fillText('Chief Moaner',L+bw,by+27);g.fillRect(L,by+36,cw*2+gap,2);
  const lh=27,slots=[];for(let c=0;c<3;c++)for(let yy=c<2?by+64:cy+22;yy<=cy+colH-4;yy+=lh)slots.push([X(c),yy]);
  font(400,23,SF);const r=rngOf(s.mark.charCodeAt(0)*31+s.head.length*7+s.shot),rest=COPY.map(t=>[r(),t]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]);let k=0;
  story:for(const p of[...s.body.slice(1),...rest]){const ls=flow('\u2003'+p,cw);for(let i=0;i<ls.length;i++){if(k>=slots.length-1)break story;setLine(ls[i],...slots[k++],cw,i===ls.length-1)}}
  font(900,24);const[ex,ey]=slots[slots.length-1];g.fillStyle=RED;g.fillText('■ TURN TO PAGE 62',ex,ey);rule(X(2));rule(X(3));
  // the advert that pays for it: the front man's own shirt sponsor
  const ax=X(3),ay=cy+24,aw=cw,ah=cy+colH-ay,sp=s.club.sponsor&&SPONSORS[s.club.sponsor]||SPONSORS.slowmo;font(600,17);g.fillStyle='#5d574d';text('ADVERTISEMENT',ax+aw/2,cy+17,'center');g.fillStyle=sp.bg;g.fillRect(ax,ay,aw,ah);const line=(t,z,yy)=>{font(700,z,'"Sofia Sans",sans-serif');const w=wide(t);if(w>aw-24)font(700,z*(aw-24)/w,'"Sofia Sans",sans-serif');text(t,ax+aw/2,yy,'center')};
  g.textAlign='center';sponsorStack(g,sp===SPONSORS.slowmo?{...sp,lines:['slow','motion'],size:[1,1]}:sp,ax+aw/2,ay+ah*.4,aw-36,ah*.42,sp.fg,sp.bg,true);g.fillStyle=sp.fg;line('proud sponsors of',24,ay+ah-54);line(s.club.name,24,ay+ah-26);
  // printer's colour marks, in the margin
  g.textAlign='left';['#1b9dd0','#d23b84','#f2d31c','#1a1817'].forEach((c,i)=>{g.fillStyle=c;g.beginPath();g.arc(PW/2-36+i*24,PH-20,7,0,7);g.fill()});
  newsprint(g);return cv}
// the picture as four inks, each a screen of dots at its own angle, the blue a shade out of register
function halftone(g,photo,x,y){const w=photo.width,h=photo.height,c=photo.getContext('2d'),I=c.getImageData(0,0,w,h),d=I.data,o=new Uint8ClampedArray(d.length),K=Math.PI*2/5.2,SC=[[15,.45],[75,.45],[0,.3],[45,.5]].map(([a,k])=>[Math.cos(a*D)*K,Math.sin(a*D)*K,k]);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const p=(j*w+i)*4,q=(j*w+Math.min(w-1,i+1))*4,lift=v=>Math.min(1,Math.pow(v/255,.9)*1.12-.02);const R=lift(d[q]),G0=lift(d[p+1]),B0=lift(d[p+2]),k=Math.min(1-R,1-G0,1-B0)*.8,ink=[1-R-k,1-G0-k,1-B0-k,k];
    for(let n=0;n<4;n++){const[a,b,m]=SC[n],v=ink[n],dot=Math.cos(i*a+j*b)*Math.cos(j*a-i*b);ink[n]=Math.max(0,Math.min(1,v+dot*m*Math.min(v,1-v)*1.15))}
    const kk=1-ink[3]*.94;o[p]=255*(1-ink[0]*.93)*kk;o[p+1]=255*(1-ink[1]*.9)*(1-ink[0]*.12)*kk;o[p+2]=255*(1-ink[2]*.88)*(1-ink[1]*.15)*kk;o[p+3]=255}
  I.data.set(o);c.putImageData(I,0,0);g.save();g.fillStyle='#ece7da';g.fillRect(x,y,w,h);g.globalCompositeOperation='multiply';g.drawImage(photo,x,y);g.restore()}
// what newsprint does to all of it: speckle, uneven ink, no true black, a fold, tired edges
function newsprint(g){const t=document.createElement('canvas');t.width=t.height=256;const q=t.getContext('2d'),I=q.createImageData(256,256),r=rngOf(77);for(let i=0;i<I.data.length;i+=4){const v=r()<.012?205:236+r()*19;I.data[i]=v;I.data[i+1]=v-1;I.data[i+2]=v-4;I.data[i+3]=255}q.putImageData(I,0,0);
  g.globalCompositeOperation='multiply';g.fillStyle=g.createPattern(t,'repeat');g.fillRect(0,0,PW,PH);
  const edge=g.createRadialGradient(PW/2,PH/2,PH*.42,PW/2,PH/2,PH*.72);edge.addColorStop(0,'#fff');edge.addColorStop(1,'#dcd3bd');g.fillStyle=edge;g.fillRect(0,0,PW,PH);
  const f=PH/2,fo=g.createLinearGradient(0,f-26,0,f+18);fo.addColorStop(0,'#fff');fo.addColorStop(.56,'#d3cec2');fo.addColorStop(.6,'#f6f3ec');fo.addColorStop(1,'#fff');g.fillStyle=fo;g.fillRect(0,f-26,PW,44);
  g.globalCompositeOperation='lighten';g.fillStyle='#242120';g.fillRect(0,0,PW,PH);
  g.globalCompositeOperation='screen';const n=rngOf(9);g.fillStyle='#ffffff16';for(let i=0;i<900;i++)g.fillRect(n()*PW,n()*PH,1+n()*2,1+n()*2);g.fillStyle='#ffffff30';for(let x=0;x<PW;x+=7)if(n()<.6)g.fillRect(x,f+n()*2,2+n()*6,1);g.globalCompositeOperation='source-over'}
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
async function finish(){phase='end';const s=story();await Promise.all(['700 30px "Sofia Sans"','700 30px "Sofia Sans Extra Condensed"','800 30px "Sofia Sans Extra Condensed"','30px Bedstead'].map(f=>document.fonts?.load(f))).catch(()=>{});load(real>=0?rebuild(s.shot):matchCall(match,s.shot));const page=printPage((s.club=inc.star[0].kit.club,s),pressPhoto),img=$('page');
  const n=tour.log.length,y=tour.you,t=tour.them;await Promise.all([setPicture(img,page,'image/jpeg',`Daily Groan back page. ${s.head} ${s.strap}. ${s.body.join(' ')}`),setPicture($('tele'),teletext(s),'image/png',`Teletext page. ${s.head} ${s.strap}. ${s.body[s.body.length-1]}`)]);showView('paper');
  $('ph').textContent=match?y===n?'A perfect match':`${y} of ${n} right`:y>t?'You beat the officials':y===t?'Level with the officials':'The officials win';$('pt').textContent=match?`Final score: ${match.home.name} ${match.sc[0]}, ${match.away.name} ${match.sc[1]}. Your calls decided it.`:'';
  $('pt').hidden=!match;results(y,n,t);shareWords=`I got ${y} of ${n} ${match?'':'real '}calls right in ${GAME}.${match?'':` The real officials got ${t}.`} Can you do better?`;readyShare();
  $('desk').hidden=true;$('paper').hidden=false;$('paper').scrollTop=0;save()}
