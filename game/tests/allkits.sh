cd /home/user/t; H=${1:-home}
A="CHV.$H,TRA.$H,EAS.$H" B="STP.$H,HIG.$H,FUL.$H" C="SEV.$H,TYN.$H,WIT.$H" D="GOR.$H,LEI.$H,TRA.gk"
for v in "$A a" "$B b" "$C c" "$D d"; do set -- $v; timeout 110 node kits.js $1 k_$2.png both & done; wait
python3 -c "
from PIL import Image
w=Image.new('RGB',(2028,1092))
[w.paste(Image.open(f'k_{c}.png'),(0,i*546)) for i,c in enumerate('ab')];w.save('kits_${H}_1.png');[w.paste(Image.open(f'k_{c}.png'),(0,i*546)) for i,c in enumerate('cd')];w.save('kits_${H}_2.png')"
