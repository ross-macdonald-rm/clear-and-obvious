const {chromium}=require('/opt/node22/lib/node_modules/playwright'),http=require('http'),fs=require('fs'),path=require('path');
const TY={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.mp3':'audio/mpeg'};
exports.open=async(dir,{w=390,h=844,dpr=1,hash='',touch=false,init,ls}={})=>{
  const srv=http.createServer((q,r)=>{const p=path.join(dir,decodeURIComponent(q.url.split('?')[0]==='/'?'/index.html':q.url.split('?')[0]));if(!fs.existsSync(p)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':TY[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r)}).listen(0);
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,hasTouch:touch,ignoreHTTPSErrors:false});
  if(init)await c.addInitScript(init);if(ls)await c.addInitScript(o=>{for(const k in o)if(localStorage.getItem(k)===null)localStorage.setItem(k,o[k])},ls);
  await c.route('**/three.min.js',r=>r.fulfill({path:'/home/user/t/three/package/build/three.min.js',contentType:'text/javascript'}));
  const cache='/home/user/t/fonts';fs.mkdirSync(cache,{recursive:true});
  await c.route(/fonts\.(googleapis|gstatic)\.com/,async r=>{const u=r.request().url(),k=path.join(cache,Buffer.from(u).toString('base64url').slice(-180));if(!fs.existsSync(k)){const o=require('child_process').execFileSync('curl',['-sL','-A','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36',u],{maxBuffer:3e7});fs.writeFileSync(k,o)}r.fulfill({body:fs.readFileSync(k),contentType:u.includes('googleapis')?'text/css':'font/woff2',headers:{'access-control-allow-origin':'*'}})});
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push('PAGE '+e.stack));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&!/GPU stall|swiftshader|WebGL/i.test(m.text()))p.errs.push(m.type()+' '+m.text())});
  await p.goto(`http://localhost:${srv.address().port}/${hash}`);
  await p.waitForFunction(()=>typeof phase!=='undefined'&&phase==='cover',null,{timeout:180000,polling:300});
  p.done=async()=>{await b.close();srv.close()};return p};
