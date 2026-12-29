// The same result as a page of teletext, laid out the way the football pages were: 40 characters by 25 rows, eight colours, home side on the left,
// away side on the right, the detail in small type underneath, four coloured page names along the bottom. Drawn in code; the service is invented.
const TX={k:'#000',r:'#f00',g:'#0f0',y:'#ff0',b:'#00f',m:'#f0f',c:'#0ff',w:'#fff'},TCW=26,TCH=35,TPX=20,TPY=28,TW=TCW*40+2*TPX,TH=TCH*25+2*TPY;
// big letters are made of blocks, two across and three down in each character, as they had to be
const BLOCKS={F:'111111 110000 110000 111110 110000 110000 110000',O:'011110 110011 110011 110011 110011 110011 011110',T:'111111 001100 001100 001100 001100 001100 001100',B:'111110 110011 110011 111110 110011 110011 111110',A:'011110 110011 110011 111111 110011 110011 110011',L:'110000 110000 110000 110000 110000 110000 111111'};
const shorter=s=>s.replace(/Manchester/g,'Man').replace(/United/g,'Utd').replace('Paris Saint-Germain','Paris SG').replace('Nottingham','Nottm').replace('Sheffield','Sheff');
function teletext(s){const now=new Date(),n=tour.log.length,two=x=>String(x).padStart(2,'0');return canvas(TW,TH,g=>{
  g.fillStyle=TX.k;g.fillRect(0,0,TW,TH);g.font='100px Bedstead,"Courier New",monospace';g.textAlign='left';g.textBaseline='alphabetic';const adv=g.measureText('M').width||60;
  const X=c=>TPX+c*TCW,Y=r=>TPY+r*TCH;
  const bar=(row,h,c,x=0,w=40)=>{g.fillStyle=TX[c];g.fillRect(X(x),Y(row),w*TCW,h*TCH)};
  // one letter to a cell. double height letters take two rows
  const put=(row,col,t,c='w',tall=1)=>{g.fillStyle=TX[c];[...t].forEach((q,i)=>{if(q===' '||col+i>39)return;g.save();g.translate(X(col+i),Y(row+.8*tall));g.scale(TCW/adv,TCH/100*tall);g.fillText(q,0,0);g.restore()})};
  const right=(row,end,t,c,tall)=>put(row,end-[...t].length,t,c,tall),mid=(row,t,c,tall)=>put(row,Math.max(0,(40-[...t].length)>>1),t,c,tall);
  const art=(rows,x,y,c)=>{g.fillStyle=TX[c];rows.split(' ').forEach((r,j)=>[...r].forEach((v,i)=>{if(+v)g.fillRect(X(0)+(x+i)*TCW/2,Math.round(Y(1)+(y+j)*TCH/3),TCW/2,Math.ceil(TCH/3))}))};
  put(0,0,'P338');put(0,7,'GROANTEXT 338');put(0,21,now.toLocaleDateString('en-GB',{weekday:'short',day:'2-digit',month:'short'}).replace(',','').slice(0,10));put(0,32,`${two(now.getHours())}:${two(now.getMinutes())}/${two(now.getSeconds())}`,'y');
  bar(1,3,'g',0,7);bar(1,3,'b',7,33);art('00011111000 01111111110 01111111110 11111111111 11111111111 11111111111 01111111110 01111111110 00011111000',1,0,'w');art('00000000000 00010001000 00000000000 00000100000 10011111001 00001110000 00000000000 00100000100 00000000000',1,0,'k');[...'FOOTBALL'].forEach((q,i)=>art(BLOCKS[q],18+i*7.5|0,1,'y'));
  // a rule of separated blocks
  g.fillStyle=TX.c;for(let i=0;i<80;i++)g.fillRect(X(0)+i*TCW/2+2,Y(4)+3,TCW/2-4,TCH/3-5);
  put(5,0,s.head,'y',2);right(5,40,match?'MADE-UP MATCH':'REAL CALLS','c');right(6,40,match?'FULL TIME':'YOU v OFFICIALS','g');
  const vs=(row,a,score,b,c)=>{put(row,0,a,'w',2);mid(row,score,c,2);right(row,40,b,'w',2)};
  if(match)vs(7,match.home.name,match.sc.join('-'),match.away.name,'y');else vs(7,'You',`${tour.you}-${tour.them}`,'Real officials','y');
  const say=(row,col,who,ok)=>{put(row,col,who,'c');put(row,col+who.length+1,ok?'RIGHT':'WRONG',ok?'g':'r')};
  if(match){put(10,0,'The calls','g');right(10,40,'You','g');tour.log.forEach(([k,ok],i)=>{const row=11+i;put(row,0,SORT[match.kinds[k]]);put(row,20,`${match.min[k]} min`,'c');right(row,40,ok?'RIGHT':'WRONG',ok?'g':'r')});put(12+n,0,'Total right','y');right(12+n,40,s.mark.replace('/',' out of '),'y')}
  else tour.log.forEach(([k,ok],i)=>{const q=REAL[k],row=9+i*2,[a,b]=shorter(q.match).split(' v ');put(row,0,a);mid(row,'v','y');put(row,23,b);put(row+1,1,`${SORT[q.build].replace('Edge of the box','Box edge')} ${q.when.slice(-4)}`,'c');say(row+1,18,'You',ok);say(row+1,29,'Refs',q.right)});
  const L=[''];for(const q of s.body[s.body.length-1].split(' ')){const l=L[L.length-1];if(l&&l.length+1+q.length>40)L.push(q);else L[L.length-1]=l?l+' '+q:q}
  L.forEach((l,i)=>put(match?19+i:24-L.length+i,0,l));
  for(const[x,t,c]of[[0,'Groans','r'],[9,'Transfers','g'],[21,'Horoscopes','y'],[34,'Lunch','c']])put(24,x,t,c)})}

// every result opens on the back page; teletext is one tap away
function showView(v){$('page').hidden=v==='text';$('tele').hidden=v!=='text';for(const b of $('views').children)b.setAttribute('aria-pressed',b.dataset.v===v)}
$('views').onclick=e=>{const b=e.target.closest('button');if(b)showView(b.dataset.v)};
async function setPicture(img,cv,type,alt){const blob=await new Promise(ok=>cv.toBlob(ok,type,.9));if(img.src)URL.revokeObjectURL(img.src);img.src=URL.createObjectURL(blob);img.alt=alt}
