// The broadcast: everything the television company would add. The game itself lives in game.js.
// The game's name lives in the <title> of index.html and is read from there, so there is one place to change it.
const GAME=document.title;
const el=(k,c,x)=>{const e=document.createElement(k);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
// a review screen with a ball in the middle. Everything is drawn square and centred, then leaned over as one piece, so nothing drifts to one side
const EMBLEM='<svg class="emblem" viewBox="2.500 7 59 50" aria-hidden="true"><g transform="translate(32 32) skewX(-10) translate(-32 -32)"><path fill="#e4002b" d="M7 7h50v50H7z"/><path fill="none" stroke="#fff" stroke-width="5" d="M16.500 19.500h31v25h-31z"/></g><circle cx="32" cy="32" r="6" fill="#fff"/></svg>';
function logo(){const w=GAME.split(' '),last=w.pop(),h=$('logo');h.innerHTML='';h.append(el('span','l1',w.join(' ')||' '),el('span','l2',last));$('mark').innerHTML=EMBLEM;document.querySelectorAll('.wm').forEach(e=>e.innerHTML=EMBLEM)}

/* ---------- words ---------- */
const CHECK={line:'Possible goal',out:'Ball in or out',offside:'Possible offside',hand:'Possible handball',doubt:'Possible handball',tackle:'Possible penalty',dive:'Possible foul',edge:'Inside or outside the box',beach:'Goal under review'};
// the question names the man it is about, with his number, and never says which side of the answer he is on
function question(i,ask){const n=(m,end=',')=>m.num===1?`keeper ${manOf(m).full}`:`${manOf(m).full}, number\u00a0${m.num}${end}`;if(!i.men[0].kit.club)return ask;
  if(i.type==='offside')return ask.replace('the runner',n(i.runner));
  if(i.type==='hand')return`Did the ball hit ${n(i.who)} on the arm?`;
  if(i.type==='tackle')return`Did ${n(i.who)} get the ball?`;
  if(i.type==='dive')return`Did ${n(i.who)} touch ${manOf(i.hit).full}?`;return ask}
// the whole answer in a few words, from the measured numbers
const words=x=>{const c=Math.abs(x)*100;return c<2.95?`${Math.round(c*10+1e-4)}mm`:`${Math.round(c)}cm`};
function answer(i=inc){const a=truth.ans,by=` by ${words(truth.over??truth.gap??0)}`;switch(i.type){
  case'line':return a==='goal'?'Over the line'+by:'No goal'+by;
  case'out':return a==='in'?'Still in,'+by:'Out'+by;
  case'offside':return(a==='off'?'Offside':'Onside')+by;
  case'hand':return a==='arm'?'It hit the arm':'It hit the shoulder';
  case'doubt':return'No clear proof, so the goal stands';
  case'beach':return'No goal, it hit a beach ball';
  case'dive':return a==='dive'?'Missed him'+by:'There was contact';
  case'edge':return(a==='pen'?'Inside the box':'Outside the box')+by;
  default:return a==='pen'?'He missed the ball':'He got the ball'}}
// the joke under it should not say the answer again
const ECHO=/^(Onside|Offside|Off|Over|Not over|In|Out|Still in|Arm|Shoulder|Foul|Free-kick|Inside|Outside|Just outside|Outside the box|No goal|Ball first|Man, not ball|He got the ball first|He was on|He was onside|He was off|It was in|It was out|It hit the arm)\. /;
// and when the same words run straight on, only the rest of the sentence is kept
const RUNON=/^(?:Onside|Offside|Off|Over|Not over|Out|Still in|Arm),? (?=by |just above )/;
const quip=s=>s.replace(ECHO,'').replace(RUNON,'').replace(/^[a-z]/,c=>c.toUpperCase());

/* ---------- before each call ---------- */
let introT=0;
function intro(i,then){const[h,a]=teams,o=$('intro');$('i1').src=crestUrl(h.c);$('i2').src=crestUrl(a.c);$('n1').textContent=h.name;$('n2').textContent=a.name;$('itype').textContent=CHECK[i.type];$('iwhen').textContent=`${i.min}′   ${h.c} ${score.join('-')} ${a.c}`;
  o.hidden=false;o.classList.remove('on');phase='intro';clearTimeout(introT);intro.then=then;
  // a slow phone is still setting the scene behind this, so the clock starts once it has drawn
  const id=intro.id=(intro.id||0)+1;o.style.visibility='hidden';void o.offsetWidth;o.style.visibility='';o.classList.add('on');requestAnimationFrame(()=>requestAnimationFrame(()=>{if(id===intro.id&&phase==='intro')introT=setTimeout(endIntro,still?1500:2200)}))}
function endIntro(){if(phase!=='intro')return;clearTimeout(introT);phase='check';wipe(()=>{$('intro').hidden=true;intro.then()})}

/* ---------- shirts under the magnifier ---------- */
// a sharper drawing for the nearest shirts, made only once the picture is still, and given back when the call is over
let sharpMen=[],magT=0;
const sharpen=m=>{if(sharpMen.includes(m)||!m.kit.club)return;sharpMen.push(m);m.M.shirt.map=kitTex(m.kit,m.num,m.B,true);dirty=1},blunt=()=>{for(const m of sharpMen){m.M.shirt.map=kitTex(m.kit,m.num,m.B);const k='k'+[m.kit.id,m.num,m.B.id,1].join('_');if(matC[k]){matC[k].dispose();delete matC[k]}}sharpMen=[]};
function magnify(){if(!inc||inc.cover||playing||anim||phase!=='check'&&phase!=='verdict'||views[camI].z<1.8&&camI<3)return;const b=$('main').getBoundingClientRect();aim(cur(),b.width,b.height,views[camI]);
  const near=inc.men.map(m=>{const c=m.p[BI.chest].clone(),d=c.distanceTo(C.position),q=c.project(C);return{m,d:Math.hypot(q.x,q.y),tall:.7*C.projectionMatrix.elements[5]*b.height/2/d}}).filter(o=>o.d<1.5&&o.tall>130).sort((a,b)=>a.d-b.d);for(const o of near)if(sharpMen.length<(quality>1?2:4))sharpen(o.m)}
const lookCloser=()=>{clearTimeout(magT);magT=setTimeout(magnify,220)};
