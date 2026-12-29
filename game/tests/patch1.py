import re
p='/home/user/new/world.js';s=open(p).read()
a=s.index("const NAMES=[");b=s.index("const matC={};");s=s[:a]+s[b:]
a=s.index("function kitTex(");b=s.index("// shorts: front and back");
new=r'''// shapes woven or printed across the whole shirt, centred on x. Most are one shade either side of the shirt colour, as they are on real ones
const soft=(kit,k)=>mixc(kit.shirt,contrast(kit.shirt,'#ffffff')<.25?'#7d8894':'#ffffff',k),deep=(kit,k)=>mixc(kit.shirt,'#000000',k);
const PATTERN={
 sky(g,kit,w,h,R){const p=kit.trim;for(let i=-6;i<6;i++){const x=i*10.8+5.4;R(x-2.6,0,5.2,h,'#f8fafb');R(x-3.05,0,.38,h,p);R(x+2.67,0,.38,h,p)}},
 stripes(g,kit,w,h,R){for(let i=-9;i<10;i+=2)R(i*3.9-1.95,0,3.9,h,kit.trim)},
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
  if(kit.pat==='stripes'||kit.pat==='sky'){g.lineWidth=cap>10?16:20;g.lineJoin='round';g.strokeStyle=kit.pat==='sky'?kit.shirt:kit.trim;if(kit.pat!=='sky')g.strokeText(s,0,0)}
  g.fillStyle=kit.ink;g.fillText(s,0,0);if(cap>10){// a fine line set in from the edge, and the league's mark at the foot
    g.save();g.lineWidth=2.2;g.strokeStyle=mixc(kit.ink,kit.pat==='stripes'?kit.trim:kit.shirt,.34);g.globalAlpha=.7;g.beginPath();g.setLineDash([]);g.strokeText(s,0,0);g.restore()}g.restore()}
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
    if(kit.pat==='stripes'&&back){R(-15.6,0,31.2,46,kit.trim)}
    stitch(c.hem-2.1,-32,32);stitch(c.hem-1.75,-32,32);if(kit.plain)return;
    neckline(g,kit,c,back,p);
    if(back){const who=kit.club&&kit.club.men[num];press(g,kit,String(num),0,32,23.5,27,.01);if(who)press(g,kit,who.back,0,14.6,5.3,29,.035);g.save();g.translate(0,8.4);g.scale(.62,.62);if(kit.maker!==0&&kit.club)MAKER[kit.club.maker](g,kit.ink);g.restore()}
    else{const y=26.2;if(kit.chest){g.fillStyle=kit.chest;g.fillRect(-14.4,y-5.6,28.8,11.2)}
      if(sp)sponsorStack(g,sp,0,y,sp.lines.length>1?24:28,sp===SPONSORS.chip?5.6:sp.lines.length>2?8.4:7.6,kit.sp||kit.ink,kit.chest||(kit.pat==='sky'?'#f8fafb':kit.shirt));
      if(kit.club){g.save();g.translate(-8.2,12.4);MAKER[kit.club.maker](g,kit.pat==='stripes'?'#17181a':kit.ink);if(kit.pat==='stripes'){at(cx,0)}g.restore();
       g.save();g.shadowColor='rgba(0,0,0,.4)';g.shadowBlur=.25*k;g.shadowOffsetY=.12*k;crest(g,kit.c,8.2,13.4,7.6);g.restore();
       g.save();g.globalAlpha=.1;for(let i=0;i<26;i++){g.fillStyle=i&1?'#000':'#fff';g.fillRect(5.4,9.9+i*.27,5.6,.1)}g.restore()}}});
  // sleeve: pattern down its length, the league patch, and a cuff with a fine line above it
  panel(122,0,50,CUFF_END,()=>{const arm=kit.arm||kit.shirt,cf=kit.cuff||p;at(SHEET.sleeve,0);R(-26,0,52,CUFF_END,arm);if(!kit.arm)cloth_(26,CUFF_END);weave(SHEET.sleeve,26,CUFF_END);at(SHEET.sleeve,0);const y=c.cuff-1.7;if(!kit.plain||kit.trim){R(-26,y,52,20,cf);R(-26,y-.6,52,.28,cf)}stitch(y+.22,-26,26);if(kit.club&&!kit.gloves)patch(g,0,c.cuff-11,3.1)});
  // collar: ribbed, with a line round it that depends on the style
  panel(122,SHEET.collar-1,50,SHEET.h-SHEET.collar+1,()=>{at(122,SHEET.collar);const st=kit.col,base=st==='button'?kit.shirt:st==='polo'?p:p;R(0,-1,50,30,base);const l=kit.pat==='sky'?'#f8fafb':kit.arm||kit.shirt;if(st==='crew2'){R(0,.2,50,.5,l);R(0,1.35,50,.5,l)}else if(st==='button'){R(0,1.5,50,.42,kit.cuff||kit.ink)}else if(l!==base)R(0,.95,50,.34,l);for(let x=0;x<50;x+=.3)R(x,-1,.11,9,'rgba(0,0,0,.2)')})}))}
const CUFF_END=46;
// what sits just under the collar at the front: a V, a buttoned placket, or a plain round band
function neckline(g,kit,c,back,p){const n=c.neck,w=c.nw;if(back)return;const st=kit.col;
  if(st==='vee'){poly(g,[[-w*.62,n-3.6],[-w*.62,n-6],[w*.62,n-6],[w*.62,n-3.6],[0,n+4.6]],p);poly(g,[[-w*.62,n-5],[w*.62,n-5],[0,n+2.7]],deep(kit,.3));}
  if(st==='polo'||st==='button'){const f=st==='polo'?p:kit.shirt,e=st==='polo'?kit.shirt:kit.cuff||kit.ink;g.fillStyle=e;g.fillRect(-1.55,n-3,3.1,9.3);g.fillStyle=f;g.fillRect(-1.3,n-3,2.6,9.05);for(const y of[1.6,4.4]){disc(g,0,n+y,.46,'rgba(0,0,0,.35)');disc(g,0,n+y-.05,.42,st==='polo'?kit.shirt:kit.cuff||kit.ink);disc(g,-.1,n+y-.05,.07,'#0008');disc(g,.1,n+y-.05,.07,'#0008')}}
  if(st==='crew2'){stroke(g,p,.5,()=>{g.moveTo(-w*.9,n-4.6);g.quadraticCurveTo(-w*.55,n+1.3,0,n+1.3);g.quadraticCurveTo(w*.55,n+1.3,w*.9,n-4.6)})}}
'''
s=s[:a]+new+s[b:]
# old badge gone with it; shorts
s=s.replace("const key='k_'+[kit.shorts,kit.trim,kit.shirt,num,B.id].join('_')","const key='k_'+[kit.id||kit.shorts,num,B.id].join('_')")
s=s.replace("g.fillStyle=ink;g.font=`900 6.4px ${HEAD}`;g.textAlign='center';g.textBaseline='middle';g.fillText(num,29.5-12.5,c.hem-7.6);badge(g,29.5+12.5,c.hem-10.8,{...kit,ink},kit.shorts)","press(g,{ink},String(num),29.5-12.5,c.hem-7.4,5.4,9);if(kit.club)crest(g,kit.c,29.5+12.5,c.hem-7.6,6.6)")
s=s.replace("const K='m'+[kit.shirt,kit.shorts,kit.ad,num,seed,kit.hi].join('_')","const K='m'+[kit.id||kit.shirt+kit.shorts,num,seed].join('_')")
s=s.replace("const k=9,c=B.cut.shorts;","const k=12,c=B.cut.shorts;")
s=s.replace("const SHEET={w:172,h:76,front:30,back:92,sleeve:146,sy:3,collar:52},HEAD='\"Sofia Sans Extra Condensed\",\"Arial Narrow\",sans-serif';","const SHEET={w:172,h:76,front:30,back:92,sleeve:146,sy:3,collar:52};")
# boards
a=s.index("  const ADS=[");b=s.index("  let ai=0;const stand=");s=s[:a]+s[b:]
s=s.replace("const m=adT[ai++%8],o=new THREE.Mesh(new THREE.PlaneGeometry(6.5,.95),new THREE.MeshBasicMaterial({map:m,color:new THREE.Color(.62,.62,.62)}))","const o=new THREE.Mesh(new THREE.PlaneGeometry(6.5,.95),new THREE.MeshBasicMaterial({map:boardTex(BOARD_IDS[ai++%BOARD_IDS.length]),color:new THREE.Color(.74,.74,.74)}))")
s=s.replace("o.rotation.y=ry;scene.add(o);bx(6.5,.95,.12,u,.475,1.6,steel)}","o.rotation.y=ry;scene.add(o);boards.push(o);bx(6.5,.95,.12,u,.475,1.6,steel)}")
s=s.replace("/* ---------- the ground, under lights ---------- */",r'''/* ---------- pitch-side screens ---------- */
const boards=[],boardC={},BOARD_IDS=['opticians','emigrates','pies','fine','bet','dave','spreadsheet','beige','cousin','parking','replyall','sheds','van','chip','meal'];
// drawn once each, as lamps: every dot of the screen is a small dark-edged square, which only shows when you zoom right in
function boardTex(id){return boardC[id]||(boardC[id]=texOf(canvas(1024,150,(g,w,h)=>{const s=SPONSORS[id];g.fillStyle=s.bg;g.fillRect(0,0,w,h);const f=g.createLinearGradient(0,0,w,0);f.addColorStop(0,'rgba(255,255,255,.12)');f.addColorStop(.5,'rgba(255,255,255,0)');f.addColorStop(1,'rgba(0,0,0,.18)');g.fillStyle=f;g.fillRect(0,0,w,h);sponsorRow(g,s,w/2,h/2,w-70,s.tail?74:84,s.fg,s.bg,s.hi);
  g.fillStyle='rgba(0,0,0,.2)';for(let x=0;x<w;x+=4)g.fillRect(x,0,1,h);for(let y=0;y<h;y+=4)g.fillRect(0,y,w,1);g.fillStyle='rgba(0,0,0,.5)';g.fillRect(0,0,3,h);g.fillRect(w-3,0,3,h)})))}
// a new running order for every call. Sometimes one advertiser has bought the whole ring
function runBoards(n,own=[]){const r=rngOf(n*13+5),list=BOARD_IDS.slice();for(let i=list.length-1;i>0;i--){const j=r()*(i+1)|0;[list[i],list[j]]=[list[j],list[i]]}const two=[list[0],own.find(x=>x!==list[0])||list[1]],style=n%3;boards.forEach((b,i)=>b.material.map=boardTex(style===2?two[i&1]:style===1?list[(i>>1)%list.length]:list[i%list.length]))}

/* ---------- the ground, under lights ---------- */''',1)
open(p,'w').write(s)
p='/home/user/new/incidents.js';s=open(p).read()
s=re.sub(r"pickOf\(r,KEEPERS\)","GK(B,A,pickOf(r,KEEPERS))",s)
s=re.sub(r"(?<!\w)KEEPERS\[((?:[^\[\]])+)\]",r"GK(B,A,KEEPERS[\1])",s)
s=s.replace("const P=new Man(A,8,","const P=new Man(A,o.num===8?14:8,").replace("F=new Man(A,11,mover(X-3-3.2*tc","F=new Man(A,o.num===11?7:11,mover(X-3-3.2*tc")
s=re.sub(r"// Ross's own shirt:[^\n]*\nconst SKYBLUE=[^\n]*\n","",s)
s=re.sub(r"kits:\[[^\]]*\],","",s)
open(p,'w').write(s)
p='/home/user/new/game.js';s=open(p).read()
a=s.index("const TEAMS=[[");b=s.index("const SHOUT=");s=s[:a]+s[b:]
s=re.sub(r"function replay\(sd,want\)\{[^\n]*\n","",s)
s=s.replace("pair=q.kits?[TEAMS[0][q.kits[1]],TEAMS[1][q.kits[0]]||q.kits[0]]:[TEAMS[0][q.seed%3],TEAMS[1][(q.seed*2+k)%3]],[a,b]=pair,A=k%2?b:a,B=k%2?a:b,i=INCIDENTS","[A,B]=who||castOf(q.id),i=INCIDENTS").replace("function rebuild(n){","function rebuild(n,who){")
s=s.replace("h=pickOf(r,TEAMS[0]),a0=pickOf(r,TEAMS[1]),h1=a0.shirt==='#edc01c'||h.c!=='OXL'?h:TEAMS[0][0],swap=r()<.5,","a=CLUBS[pickOf(r,CODES)],b=pickOf(r,CODES.filter(c=>CLUBS[c]!==a)),swap=r()<.5,[home,away]=swap?dress(CLUBS[b],a):dress(a,CLUBS[b]),").replace("home:swap?a0:h1,away:swap?h1:a0,","home,away,")
s=s.replace("const i=rebuild(0),s=i.runner","const i=rebuild(0,[CLUBS.CHV.home,CLUBS.HIG.home]),s=i.runner")
open(p,'w').write(s)
p='/home/user/new/index.html';s=open(p).read()
s=s.replace('<script src="world.js"></script>','<script src="world.js"></script>\n<script src="clubs.js"></script>')
F='https://fonts.googleapis.com/css2?family=Anton&family=Barlow+Condensed:ital,wght@0,500;0,600;0,700;0,800;1,700;1,800&family=Barlow:wght@400;500;600;700&display=swap'
s=s.replace('<link rel="stylesheet" href="https://fonts','<link rel="stylesheet" href="'+F+'">\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alfa+Slab+One&family=IBM+Plex+Mono:wght@700&family=Josefin+Sans:wght@500;600;700&family=Pacifico&family=Playfair+Display:ital,wght@0,700;1,800&family=Titan+One&display=swap">\n<link rel="stylesheet" href="https://fonts',1)
open(p,'w').write(s)
