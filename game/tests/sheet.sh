python3 - "$@" <<'P'
import sys
from PIL import Image
for a in sys.argv[1:]:
    t,W,H=a.split(':');W=int(W);H=int(H);n=4 if H>=W else 2
    w=Image.new('RGB',(W*n,H*(4//n)))
    for i in range(4):
        im=Image.open(f'p_{t}_{i}.png').resize((W,H));w.paste(im,((i%n)*W,(i//n)*H))
    w.save(t+'.png')
P
