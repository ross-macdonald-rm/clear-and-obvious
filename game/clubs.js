// Who is playing and who is paying: sponsors, clubs, kits, squads, and which clubs restage which real call.
// Everyone in here is made up.

/* ---------- small drawing tools ---------- */
const poly=(g,p,c)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();if(c){g.fillStyle=c;g.fill()}},disc=(g,x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,7);if(c){g.fillStyle=c;g.fill()}},
 stroke=(g,c,w,f)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.beginPath();f();g.stroke()},starAt=(g,x,y,r,c,n=5,k=.42)=>poly(g,Array.from({length:n*2},(_,i)=>{const a=i*Math.PI/n-Math.PI/2,q=i%2?r*k:r;return[x+Math.cos(a)*q,y+Math.sin(a)*q]}),c);
const ANTON='Anton,"Sofia Sans Extra Condensed","Arial Narrow",Impact,sans-serif',COND='"Barlow Condensed","Arial Narrow",sans-serif';

/* ---------- sponsors: each draws its own mark in a box one unit across, and has its own lettering ---------- */
// ink is the mark's colour, gap is whatever is behind it. `lines` is how it stacks on a shirt, `board` how it runs along the pitch.
const SPONSORS={
 windows:{name:'Adequate Windows',lines:['Adequate','WINDOWS'],size:[1.2,.86],font:'700 $px "Josefin Sans",sans-serif',bg:'#1f4a63',fg:'#ffffff',hi:'#a9dcf0',
  mark(g,c,b){g.fillStyle=c;g.fillRect(-.36,-.44,.72,.8);g.fillRect(-.46,.36,.92,.1);g.fillStyle=b;for(const x of[-.27,.04])for(const y of[-.35,.02])g.fillRect(x,y,.23,.27)}},
 spreadsheet:{name:'Spreadsheet Solutions (Regional)',lines:['SPREADSHEET','SOLUTIONS','(REGIONAL)'],size:[1,1,.62],font:'700 $px "IBM Plex Mono",monospace',bg:'#0f6b45',fg:'#ffffff',hi:'#b9f0cf',
  mark(g,c,b){g.fillStyle=c;g.fillRect(-.42,-.42,.84,.84);g.fillStyle=b;for(let y=0;y<3;y++)for(let x=0;x<3;x++)if(x!==1||y!==1)g.fillRect(-.35+x*.25,-.35+y*.25,.2,.2)}},
 dave:{name:'Dave’s Vape & MOT',lines:['Dave’s','VAPE & MOT'],size:[1.25,.72],font:'400 $px Pacifico,cursive',font2:'400 $px '+ANTON,bg:'#17131f',fg:'#ffffff',hi:'#7ef0c4',
  mark(g,c,b){disc(g,-.12,.2,.28,c);disc(g,-.12,.2,.12,b);for(const[x,y,r]of[[.18,-.02,.17],[.33,-.2,.13],[.2,-.34,.1]])disc(g,x,y,r,c)}},
 fine:{name:'Probably Fine Insurance',lines:['Probably Fine','INSURANCE'],size:[1,.55],font:'800 $px "DM Sans",sans-serif',bg:'#0b2e6b',fg:'#ffffff',hi:'#ffc845',
  mark(g,c,b){g.beginPath();g.arc(0,.02,.46,Math.PI,0);g.closePath();g.fillStyle=c;g.fill();for(const x of[-.31,0,.31])disc(g,x,.03,.155,b);stroke(g,c,.075,()=>{g.moveTo(0,-.1);g.lineTo(0,.34);g.arc(-.1,.34,.1,0,Math.PI)});poly(g,[[.14,-.5],[.26,-.2],[.18,-.2],[.3,.06],[.08,-.26],[.17,-.26]],b)}},
 pies:{name:'Lukewarm Pies',lines:['LUKEWARM','PIES'],size:[.8,1.3],font:'400 $px "Titan One","Arial Black",sans-serif',bg:'#f3b61f',fg:'#4a1c0c',hi:'#ffffff',
  mark(g,c,b){poly(g,[[-.48,.02],[.48,.02],[.34,.44],[-.34,.44]],c);g.beginPath();g.ellipse(0,0,.5,.2,0,Math.PI,0);g.fillStyle=c;g.fill();for(const x of[-.22,0,.22])g.fillRect(x-.02,.1,.04,.26);stroke(g,c,.06,()=>{g.moveTo(0,-.27);g.bezierCurveTo(-.12,-.36,.12,-.42,0,-.52)});g.fillStyle=b;for(const x of[-.22,0,.22])g.fillRect(x-.018,.1,.036,.24)}},
 beige:{name:'Beige Carpets Direct',lines:['beige','CARPETS DIRECT'],size:[1.5,.5],font:'600 $px "Josefin Sans",sans-serif',bg:'#d9c7a8',fg:'#3d3226',hi:'#8a6f4d',
  mark(g,c,b){disc(g,-.2,.06,.28,c);disc(g,-.2,.06,.19,b);disc(g,-.2,.06,.1,c);g.fillStyle=c;g.fillRect(-.2,.25,.68,.09)}},
 extra:{name:'Extra Time Watches',lines:['EXTRA TIME','WATCHES'],size:[1.15,.95],font:'italic 800 $px '+COND,bg:'#0a0f14',fg:'#d9ff3f',hi:'#ffffff',
  mark(g,c,b){g.fillStyle=c;g.fillRect(-.15,-.5,.3,1);disc(g,0,0,.34,b);disc(g,0,0,.31,c);disc(g,0,0,.22,b);stroke(g,c,.055,()=>{g.moveTo(0,-.15);g.lineTo(0,0);g.lineTo(.11,.06)});g.fillStyle=c;g.fillRect(.31,-.045,.08,.09)}},
 parking:{name:'Quite Near Airport Parking',lines:['QUITE NEAR','AIRPORT PARKING'],size:[1.25,.78],font:'800 $px '+COND,bg:'#ffd21f',fg:'#101418',hi:'#101418',
  mark(g,c,b){g.beginPath();g.roundRect?g.roundRect(-.4,-.45,.8,.9,.14):g.rect(-.4,-.45,.8,.9);g.fillStyle=c;g.fill();g.fillStyle=b;g.fillRect(-.2,-.3,.13,.6);g.lineWidth=.12;g.strokeStyle=b;g.beginPath();g.arc(-.02,-.12,.15,-Math.PI/2,Math.PI/2);g.moveTo(-.14,-.27);g.lineTo(-.02,-.27);g.moveTo(-.14,.03);g.lineTo(-.02,.03);g.stroke()}},
 sheds:{name:'Ample Sheds',lines:['AMPLE','SHEDS'],size:[1,1],font:'400 $px "Alfa Slab One","Rockwell",serif',bg:'#5b3a1e',fg:'#fff3df',hi:'#f0a33a',
  mark(g,c,b){poly(g,[[-.5,-.08],[0,-.46],[.5,-.08],[.5,.04],[-.5,.04]],c);g.fillStyle=c;g.fillRect(-.38,.04,.76,.4);g.fillStyle=b;g.fillRect(-.1,.12,.2,.32);for(const x of[-.3,.18])g.fillRect(x,.12,.12,.12)}},
 replyall:{name:'Reply All Broadband',lines:['reply all','BROADBAND'],size:[1.35,.6],font:'800 $px "DM Sans",sans-serif',bg:'#5a21b6',fg:'#ffffff',hi:'#ffb3f0',
  mark(g,c){for(const d of[-.2,.1])poly(g,[[d-.3,-.02],[d+.04,-.36],[d+.04,-.17],[d+.04,-.17],[d+.04,.14],[d+.04,.33]],c);g.beginPath();g.moveTo(.12,-.17);g.quadraticCurveTo(.5,-.14,.48,.4);g.quadraticCurveTo(.36,.14,.12,.14);g.fillStyle=c;g.fill()}},
 slowmo:{name:'slow motion',lines:['slow motion'],size:[1],font:'800 $px "DM Sans","Sofia Sans",sans-serif',bg:'#e9541f',fg:'#ffffff',hi:'#ffffff',track:-.036},
 opticians:{name:'Clear & Obvious Opticians',lines:['CLEAR & OBVIOUS','OPTICIANS'],size:[1,1],font:'700 $px "Josefin Sans",sans-serif',tail:'Official eyewear of the officials',bg:'#f4f7fb',fg:'#0b1f4d',hi:'#d4122a',
  mark(g,c,b){for(const x of[-.27,.27]){disc(g,x,0,.23,c);disc(g,x,0,.15,b)}stroke(g,c,.07,()=>{g.moveTo(-.07,-.04);g.quadraticCurveTo(0,-.12,.07,-.04)})}},
 cousin:{name:'Second Cousin Solicitors',font:'700 $px "Playfair Display",Georgia,serif',bg:'#22303f',fg:'#f2e9d5',hi:'#c9a45c',
  mark(g,c){stroke(g,c,.06,()=>{g.moveTo(0,-.42);g.lineTo(0,.4);g.moveTo(-.38,-.26);g.lineTo(.38,-.34);g.moveTo(-.2,.42);g.lineTo(.2,.42)});for(const[x,y]of[[-.36,.1],[.36,.02]]){g.beginPath();g.arc(x,y,.17,0,Math.PI);g.fillStyle=c;g.fill()}}},
 van:{name:'The Other Van Hire',font:'italic 800 $px '+COND,bg:'#e8501e',fg:'#ffffff',hi:'#ffe08a',
  mark(g,c,b){poly(g,[[-.5,-.28],[.16,-.28],[.2,-.1],[.38,-.08],[.5,.1],[.5,.24],[-.5,.24]],c);for(const x of[-.26,.28]){disc(g,x,.25,.13,b);disc(g,x,.25,.09,c)}}},
 meal:{name:'Meal Deal Hotels',lines:['Meal Deal','HOTELS'],size:[1.1,.8],font:'700 $px "Josefin Sans",sans-serif',bg:'#0c7f86',fg:'#ffffff',hi:'#ffe28a',
  mark(g,c){g.fillStyle=c;g.fillRect(-.48,-.2,.08,.56);g.fillRect(-.48,.08,.96,.14);g.fillRect(.4,.08,.08,.28);disc(g,-.24,-.04,.1,c)}}};
const spFont=(s,z,i)=>(i&&s.font2||s.font).replace('$',z.toFixed(2));
// a sponsor in one row, centred on x and no wider than w
function sponsorRow(g,s,x,y,w,h,ink,gap,hi){g.save();g.textBaseline='middle';g.textAlign='left';const spaced=v=>{if('letterSpacing'in g)g.letterSpacing=v};let z=h;const meas=()=>{g.font=spFont(s,z);spaced((s.track||0)*z+'px');const t=g.measureText(s.name).width;let e=0;if(s.tail){g.font=`500 ${(z*.5).toFixed(2)}px "Josefin Sans",sans-serif`;spaced('0px');e=g.measureText(s.tail).width+z*.6}return[t,e,s.mark?z*1.15+z*.34:0]};let m=meas();const all=m[0]+m[1]+m[2];if(all>w){z*=w/all;m=meas()}
  let l=x-(m[0]+m[1]+m[2])/2;if(s.mark){g.save();g.translate(l+z*.58,y);g.scale(z*1.15,z*1.15);s.mark(g,hi||ink,gap);g.restore();l+=m[2]}g.font=spFont(s,z);spaced((s.track||0)*z+'px');g.fillStyle=ink;g.fillText(s.name,l,y+z*.05);if(s.tail){g.font=`500 ${(z*.5).toFixed(2)}px "Josefin Sans",sans-serif`;spaced('0px');g.fillText(s.tail,l+m[0]+z*.6,y+z*.08)}g.restore()}
// a sponsor stacked for a chest or an advert, centred, filling w across at most and h down at most
function sponsorStack(g,s,x,y,w,h,ink,gap,top){g.save();g.textBaseline='alphabetic';g.textAlign='center';const L=s.lines||[s.name],Z=s.size||[1],box=L.map((t,i)=>{g.font=spFont(s,100,i);if('letterSpacing'in g)g.letterSpacing=(s.track||0)*100+'px';const m=g.measureText(t);return{w:m.width*Z[i],a:m.actualBoundingBoxAscent*Z[i],d:m.actualBoundingBoxDescent*Z[i]}}),lead=16,mk=s.mark&&top?78:0,th=box.reduce((a,b)=>a+b.a+b.d,0)+lead*(L.length-1)+(mk?mk+18:0),sz=Math.min(190,th*.92),side=s.mark&&!top?sz+34:0,tw=Math.max(...box.map(b=>b.w))+side,k=Math.min(w/tw,h/th);
  g.translate(x,y);g.scale(k,k);let v=-th/2;if(s.mark){g.save();if(top)g.translate(0,v+mk/2);else g.translate(-tw/2+sz/2,0);g.scale(top?mk*1.05:sz,top?mk*1.05:sz);s.mark(g,ink,gap);g.restore();if(top)v+=mk+18}
  L.forEach((t,i)=>{g.font=spFont(s,100*Z[i],i);if('letterSpacing'in g)g.letterSpacing=(s.track||0)*100*Z[i]+'px';g.fillStyle=ink;v+=box[i].a;g.fillText(t,side/2,v);v+=box[i].d+lead});g.restore()}

/* ---------- clubs ---------- */
// arm: sleeve colour. pat: what is woven in. col: collar style. sp: sponsor lettering. chest: a panel behind it, where stripes would swallow it.
const CLUBS={
 // black and white stripes, claret cuffs, white shorts, black socks with a claret turnover
 EEA:{name:'East End Athletic',sponsor:'meal',maker:'slant',home:{shirt:'#f4f4f2',shorts:'#f4f4f2',side:'#8f1b30',socks:'#17181a',sockTop:'#8f1b30',ink:'#ffffff',trim:'#17181a',cuff:'#8f1b30',line:'#8f1b30',pat:'damask',chest:'#17181a',mean:'#8a8787',col:'vee'},away:{shirt:'#8f1b30',shorts:'#17181a',socks:'#8f1b30',ink:'#ffffff',trim:'#17181a',pat:'pins',col:'crew'},
  squad:'1 Derek Stilwell|2 Greg Shiels|3 Josh Edmonds|4 Kyle Benedict|5 Andy Skerrow|6 Lee Bullock|7 Barry Nicolls|8 Gary Masson|9 Stevie Crawley|10 Craig Webster|11 Hamish Finch|14 Noel Hunter|15 Scott Thomas|17 Alec Fergus'},
 TRA:{name:'Trafford Rovers',sponsor:'spreadsheet',maker:'slant',home:{shirt:'#c4141f',shorts:'#f3f3f1',socks:'#17181a',ink:'#ffffff',trim:'#17181a',pat:'shards',col:'polo'},away:{shirt:'#f0f1ee',shorts:'#17181a',socks:'#f0f1ee',ink:'#17181a',trim:'#c4141f',pat:'pins',col:'vee'},
  squad:'1 Senna Lambert|2 Diego Dalton|3 Luke Shorland|4 Matt de Light|5 Harry McGuinn|6 Sandro Martins|7 Mason Mountford|8 Bruno Fernando|9 Benny Seskin|10 Matty Cunningham|11 Bryan Bewmore|14 Casey Miro|15 Lenny Yarrow|17 Kobi Manning'},
 EAS:{name:'Eastlands City',sponsor:'parking',maker:'dots',home:{shirt:'#7ab8e0',shorts:'#f5f8fa',socks:'#7ab8e0',ink:'#16305c',trim:'#f5f8fa',pat:'wave',col:'crew'},away:{shirt:'#5a1f4e',shorts:'#3a1233',socks:'#5a1f4e',ink:'#ffffff',trim:'#f2a7c3',pat:'shards',col:'vee'},
  squad:'1 Gigi Donnelly|2 Kyle Wallace|3 Reuben Dacey|4 Vince Company|5 Jon Stoneman|6 Nathan Oakey|7 Omar Marsh|8 TJ Reynolds|9 Earl Harland|10 Jack Grealey|11 Jeremy Dockerty|14 Nick O’Riley|15 Rod Reeves|17 Kevin de Brun'},
 STP:{name:'Stanley Park',sponsor:'fine',maker:'loop',home:{shirt:'#b8111b',shorts:'#b8111b',socks:'#b8111b',ink:'#ffffff',trim:'#8e0d16',cuff:'#ffffff',pat:'gates',col:'button'},away:{shirt:'#efe4cb',shorts:'#24483f',socks:'#efe4cb',ink:'#24483f',trim:'#24483f',pat:'pins',col:'polo'},
  squad:'1 Al Beckett|2 Joe Gomer|3 Walter Endon|4 Virgil van Dale|5 Ibby Connaty|6 Andy Robson|7 Florian Worth|8 Dominic Sobers|9 Robbie Fowling|10 Alexis McAllen|11 Mo Salter|14 Curtis Johns|15 Jordan Hendry|17 Stevie Gerrold'},
 HIG:{name:'Highbury Athletic',sponsor:'windows',maker:'dots',home:{shirt:'#cf1b24',arm:'#f6f6f4',shorts:'#f6f6f4',socks:'#cf1b24',ink:'#ffffff',trim:'#132257',cuff:'#cf1b24',pat:'chevron',col:'crew2'},away:{shirt:'#f2cb2e',shorts:'#132257',socks:'#f2cb2e',ink:'#132257',trim:'#132257',pat:'wave',col:'vee'},
  squad:'1 David Rayner|2 Will Saliby|3 Ben Whyte|4 Gabe Mallory|5 Tony Addams|6 Julian Timms|7 Bailey Sacker|8 Martin Oldgate|9 Terry Henry|10 Eddie Ezra|11 Marty Nelligan|14 Freddie Lumberg|15 Deacon Rice|17 Dennis Burcamp'},
 FUL:{name:'Fulham Road',sponsor:'dave',maker:'slant',home:{shirt:'#1440a8',shorts:'#1440a8',socks:'#f4f5f6',ink:'#ffffff',trim:'#f4f5f6',pat:'scales',col:'polo'},away:{shirt:'#f3e487',shorts:'#1440a8',socks:'#f3e487',ink:'#153a8f',trim:'#153a8f',pat:'pins',col:'crew'},
  squad:'1 Rob Sanchard|2 Reece Jameson|3 Marc Curell|4 Tobin Adair|5 Ben Badger|6 Levi Colwell|7 Pete Netto|8 Frank Lampeter|9 Didi Drogan|10 Cole Parker|11 Jamie Gittings|14 Andy Santon|15 Nick Jaxon|17 Moses Casado'},
 SEV:{name:'Seven Sisters',sponsor:'beige',maker:'loop',home:{shirt:'#f3f4f4',shorts:'#14204a',socks:'#f3f4f4',ink:'#14204a',trim:'#14204a',pat:'trees',col:'vee'},away:{shirt:'#23346e',shorts:'#23346e',socks:'#23346e',ink:'#ffffff',trim:'#8fd0c8',pat:'shards',col:'crew'},
  squad:'1 Gil Vickers|2 Pedro Porter|3 Des Udall|4 Kev Danvers|5 Ledley Kingham|6 Micky van der Venn|7 Sonny Hume|8 Ossie Ardley|9 Richie Arlidge|10 James Maddox|11 Gareth Baylis|14 Luke Modrich|15 Eric Dyer|17 Chris Romney'},
 TYN:{name:'Tyneside United',sponsor:'pies',maker:'dots',home:{shirt:'#f3f4f4',shorts:'#17181a',socks:'#17181a',ink:'#ffffff',trim:'#17181a',pat:'stripes',chest:'#17181a',mean:'#8a8b8c',col:'crew'},away:{shirt:'#51308a',shorts:'#51308a',socks:'#51308a',ink:'#ffffff',trim:'#f0c53a',pat:'wave',col:'polo'},
  squad:'1 Nick Popham|2 Tino Livermore|3 Lewis Hallam|4 Sven Bottomley|5 Dan Byrne|6 Jamal Lassiter|7 Joel Linton|8 Robbie Leeson|9 Alan Shearing|10 Andy Gorton|11 Harvey Barnett|14 Nick Waltham|15 Jake Murray|17 Norbert Solan'},
 WIT:{name:'Witton Park',sponsor:'extra',maker:'slant',home:{shirt:'#6d1432',arm:'#93c9ea',shorts:'#f4f5f6',socks:'#93c9ea',ink:'#ffffff',trim:'#93c9ea',cuff:'#6d1432',pat:'hoopsoft',col:'button'},away:{shirt:'#86c2e8',shorts:'#6d1432',socks:'#86c2e8',ink:'#5b102a',trim:'#6d1432',pat:'pins',col:'crew2'},
  squad:'1 Emil Martine|2 Matty Cashman|3 Luke Dignam|4 Ezra Consett|5 Tyrone Mingus|6 Paul Torrance|7 Johnny McGinty|8 Yuri Tillman|9 Ollie Watson|10 Dwight Yorkley|11 Leon Baynes|14 Morgan Rodgers|15 Gary Barrie|17 Ashley Younger'},
 GOR:{name:'Gorgie Athletic',sponsor:'sheds',maker:'loop',home:{shirt:'#6b1226',shorts:'#f3f2ee',socks:'#6b1226',ink:'#f7efe2',trim:'#f3f2ee',pat:'tartan',col:'vee'},away:{shirt:'#dfe3e6',shorts:'#6b1226',socks:'#dfe3e6',ink:'#6b1226',trim:'#6b1226',pat:'pins',col:'polo'},
  squad:'1 Craig Gorman|2 Cal Patterson|3 Steven Kinsley|4 Craig Hackett|5 Chris Berry|6 Benny Banning|7 Rudi Skelton|8 Cam Devlyn|9 Laurie Shanklin|10 John Roberson|11 Al Forester|14 Claude Bragg|15 Kye Rowley|17 Barry Mackie'},
 LEI:{name:'Leith Albion',sponsor:'replyall',maker:'slant',home:{shirt:'#0d7a3f',arm:'#f4f6f4',shorts:'#f4f6f4',socks:'#0d7a3f',ink:'#ffffff',trim:'#f4f6f4',cuff:'#0d7a3f',pat:'harp',col:'crew2'},away:{shirt:'#4d2f7c',shorts:'#4d2f7c',socks:'#4d2f7c',ink:'#ffffff',trim:'#37c98b',pat:'chevron',col:'vee'},
  squad:'1 Oscar Marchant|2 Lewis Millar|3 Louis Stephenson|4 Paul Hanlin|5 Warren O’Hara|6 Dylan Levett|7 Marty Boyd|8 Scott Browning|9 Kieran Bowen|10 Derek Reardon|11 Gary O’Connell|14 Frank Sauzier|15 Russ Lattimer|17 Josh Campion'},
 // the sky blue and white stripes stay as they were
 CHV:{name:'Chipping Vale',sponsor:'slowmo',maker:'dots',home:{shirt:'#3fa0e2',shorts:'#152a4f',socks:'#3fa0e2',sockTop:'#f7f9fa',ink:'#14274b',trim:'#14274b',pat:'sky',sp:'#e9541f',mean:'#8fc6ec',col:'crew'},away:{shirt:'#e9541f',shorts:'#14274b',socks:'#e9541f',ink:'#ffffff',trim:'#14274b',pat:'pins',col:'vee'},
  squad:'1 Carl Rushmore|2 Milo van Eyck|3 Jay Silver|4 Bobby Tomlin|5 Liam Kitchener|6 Matt Grimley|7 Ben Sheaves|8 Josh Eccleston|9 Ellis Symes|10 Callum O’Hear|11 Dion Dubley|14 Gus Hammer|15 Dom Hyatt|17 Steve Ogden'}};
for(const c in CLUBS){const q=CLUBS[c];q.c=c;q.men=Object.fromEntries(q.squad.split('|').map(s=>{const[,n,f]=/^(\d+) (.+)$/.exec(s),i=f.indexOf(' ');return[n,{full:f,back:f.slice(i+1).toUpperCase()}]}));for(const k of['home','away'])q[k]={...q[k],id:c+'.'+k,c,name:q.name,club:q,sponsor:SPONSORS[q.sponsor]}}
const CODES=Object.keys(CLUBS);
const manOf=m=>m.kit.club&&m.kit.club.men[m.num];

/* ---------- who may share a pitch ---------- */
// how far apart two shirts look, on a scale where 20 is hard to tell from a gantry
const labOf={},lab=h=>labOf[h]||(labOf[h]=(()=>{const[r,g,b]=[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}),f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116,x=f((.4124*r+.3576*g+.1805*b)/.9505),y=f(.2126*r+.7152*g+.0722*b),z=f((.0193*r+.1192*g+.9505*b)/1.089);return[116*y-16,500*(x-y),200*(y-z)]})());
const apart=(a,b)=>{const p=lab(a.mean||a.shirt),q=lab(b.mean||b.shirt);return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])},CLASH=34;
// the visitors change if they have to; if neither of their kits will do, the clearer of the two
const dress=(home,away)=>{const h=home.home;return[h,[away.home,away.away].find(k=>apart(k,h)>=CLASH)||[away.home,away.away].sort((a,b)=>apart(b,h)-apart(a,h))[0]]};
// a goalkeeper in his own club's crest and sponsor. Asks for one colour, takes the next if either side is wearing it
const GK=(B,A,want)=>{const n=KEEPERS.indexOf(want),k=[0,1,2,3].map(i=>KEEPERS[(n+i)%4]).find(k=>apart(k,A)>=CLASH&&apart(k,B)>=CLASH)||want;return B.club?{...k,id:B.c+'.gk'+KEEPERS.indexOf(k),c:B.c,name:B.name,club:B.club,sponsor:B.sponsor,trim:k.shorts,col:'crew',pat:'chevron'}:k};

// who restages what. Never a club that shares a city, a colour scheme or a player with either side on the day: that would give it away.
// First the side with the ball, at home. Add .away to put a side in its change kit.
const CAST={'torp-2024':'TYN LEI','lampard-2010':'EAS HIG.away','mitoma-2022':'EEA LEI','diaz-2023':'LEI FUL','stones-2019':'TYN FUL','ouattara-2024':'SEV LEI','nakayama-2022':'STP EAS','andersen-2024':'FUL GOR','havertz-2026':'EAS LEI','aguero-2019':'TRA EEA','nyland-2020':'FUL SEV','delaney-2024':'EAS WIT','gvardiol-2026':'HIG FUL','kelleher-2025':'CHV GOR','bournemouth-2025':'SEV STP','ferri-2026':'GOR LEI','gyokeres-2026':'WIT SEV','williams-2026':'TYN WIT','lenglet-2025':'EAS TYN.away','fred-2019':'CHV LEI','pope-2025':'GOR CHV','konate-2026':'EEA WIT','hermoso-2026':'TRA CHV','guimaraes-2026':'SEV GOR','doue-2026':'LEI TYN','buchanan-2026':'FUL TYN','saka-2026':'EEA TRA','almiron-2026':'HIG.away CHV','beachball-2009':'GOR SEV','mendes-2005':'GOR EAS','muntari-2012':'LEI CHV','lampard-2011':'TRA LEI','mata-2012':'STP TYN','devic-2012':'WIT LEI','joaquin-2002':'LEI EAS','dossantos-2014':'EAS TYN','tevez-2010':'TYN STP','perisic-2018':'GOR TYN','boly-2018':'TYN GOR','sterling-2019':'STP LEI','palmer-2026':'TYN HIG','firmino-2019':'CHV SEV','benfica-2026':'EAS EEA','hinshelwood-2025':'HIG TYN','fabinho-2020':'LEI SEV'};
const castOf=id=>CAST[id].split(' ').map(s=>{const[c,k]=s.split('.');return CLUBS[c][k||'home']});
// every typeface the kits, boards and graphics draw with. A slow font server may hold the game up for a few seconds, never for good
const FONTS=[...new Set([...Object.values(SPONSORS).flatMap(s=>[s.font,s.font2]).filter(Boolean),'400 $px Anton','700 $px "Barlow Condensed"','800 $px "Barlow Condensed"','500 $px "Josefin Sans"','900 $px "Sofia Sans Extra Condensed"'])].map(f=>f.replace('$',40));
const fontsReady=()=>Promise.race([Promise.all(FONTS.map(f=>document.fonts?.load(f))).catch(()=>{}),new Promise(ok=>setTimeout(ok,6000))]);
