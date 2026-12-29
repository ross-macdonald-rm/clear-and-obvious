# Makes the website version of Clear & Obvious from the game's source.
# Cloudflare Pages runs "python3 website/build.py" after every change to main and publishes the "site" folder.
# By hand: python3 website/build.py [source folder] [output folder] [address]
import sys,os,shutil,re,hashlib
here=os.path.dirname(os.path.abspath(__file__));root=os.path.dirname(here);a=sys.argv[1:]
src=a[0] if a else f'{root}/game'
out=a[1] if len(a)>1 else f'{root}/site'
# Cloudflare gives each upload its own address, https://1a2b3c4d.name.pages.dev. The main one is without the first part
addr=a[2] if len(a)>2 else re.sub(r'//[0-9a-f]{8}\.(?=[^./]+\.pages\.dev)','//',os.environ.get('CF_PAGES_URL') or 'https://clearandobvious.pages.dev')
addr=addr.rstrip('/')
shutil.rmtree(out,ignore_errors=True);os.makedirs(out)
for f in 'style.css world.js cloth.js clubs.js crests.js incidents.js paper.js teletext.js tv.js game.js people.json cloth.json grass.jpg crowd.webp home-tall.webp home-wide.webp crowd.mp3 cheer.mp3 groan.mp3'.split():shutil.copyfile(f'{src}/{f}',f'{out}/{f}')
for f in 'preview.jpg favicon.svg icon.png three.min.js'.split():shutil.copyfile(f'{here}/{f}',f'{out}/{f}')
# LinkedIn and others keep the first picture they see at an address, so a changed picture gets a new name. preview.jpg stays for links already shared
pic='preview-'+hashlib.sha256(open(f'{here}/preview.jpg','rb').read()).hexdigest()[:8]+'.jpg'
shutil.copyfile(f'{here}/preview.jpg',f'{out}/{pic}')
def sub(s,a,b):
    assert s.count(a)==1,(a,s.count(a));return s.replace(a,b)
g=open(f'{src}/game.js').read()
# the shared link is wherever the game is being played, so a new address needs no change here. A single upload's own address is swapped for the main one
g=sub(g,"const LINK='https://claude.ai/artifact/9nc7b9jRagVXE1H1Q4QqML';","const LINK='https://'+location.host.replace(/^[0-9a-f]{8}\\.(?=[^.]+\\.pages\\.dev$)/,'')+'/';")
open(f'{out}/game.js','w').write(g)
h=open(f'{src}/index.html').read()
h=re.sub(r'<meta name="claude:search"[^>]*>\n','',h)
D='You are the video referee. Judge 45 real calls from three camera angles, then find out what the officials did.'
h=sub(h,'<title>Clear &amp; Obvious</title>\n',f'''<title>Clear &amp; Obvious</title>
<meta name="description" content="{D}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Clear &amp; Obvious">
<meta property="og:title" content="Clear &amp; Obvious: can you beat the VAR?">
<meta property="og:description" content="{D}">
<!-- THE ADDRESS: if the site is not at {addr}, change it on these two lines -->
<meta property="og:url" content="{addr}/">
<meta property="og:image" content="{addr}/{pic}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A striker in black and white stripes meets a slide tackle under the floodlights, beside the words Clear and Obvious">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#050d28">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icon.png">
''')
h=sub(h,'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','three.min.js')
# each file is asked for by a mark made from its contents, so a changed file is never confused with an old one
mark=lambda f:f+'?f='+hashlib.sha256(open(f'{out}/{f}','rb').read()).hexdigest()[:10]
g=open(f'{out}/game.js').read()
for f in 'people.json cloth.json grass.jpg crowd.webp'.split():g=sub(g,f"get('{f}'",f"get('{mark(f)}'")
open(f'{out}/game.js','w').write(g)
for f in 'people.json cloth.json home-tall.webp home-wide.webp style.css three.min.js world.js cloth.js clubs.js crests.js incidents.js paper.js teletext.js tv.js game.js'.split():h=sub(h,f'"{f}"',f'"{mark(f)}"')
open(f'{out}/index.html','w').write(h)
open(f'{out}/404.html','w').write('<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Page not found</title><body style="margin:0;display:grid;place-content:center;min-height:100vh;background:#050d28;color:#fff;font:18px/1.5 system-ui;text-align:center"><p>That page is offside.</p><p><a style="color:#fff" href="/">Play Clear &amp; Obvious</a></p>')
# browsers keep each file but ask whether it has changed, which takes one short round trip. Do not let them keep files for good without asking:
# for a few seconds after an update Cloudflare can send an old file at a new address, and a browser that kept it would be stuck with it
open(f'{out}/_headers','w').write('/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n'+''.join(f'/*.{e}\n  Cache-Control: public, max-age=0, must-revalidate\n' for e in('js','css','json','webp')))
n=os.listdir(out);big=max(os.path.getsize(f'{out}/{f}') for f in n)
assert big<25*1024*1024,'Cloudflare Pages refuses files over 25 MB'
print(len(n),'files for',addr+'; largest',big//1024,'KB')
