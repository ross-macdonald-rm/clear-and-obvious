# Turns the Freesound recordings into crowd.mp3, cheer.mp3 and groan.mp3 (sources and licences in game/ASSETS.md).
# Run it in a folder holding the three downloads. wrap.py joins the ends of the crowd so it can loop.
B=494350_1402315.mp3
ffmpeg -v error -y -i 237678_2378802.mp3 -af "atrim=3.2:13.2,asetpts=PTS-STARTPTS,afade=t=in:d=0.12,afade=t=out:st=4.5:d=5.5:curve=qsin" -ar 44100 c.wav
ffmpeg -v error -y -i 237682_2378802.mp3 -af "atrim=5:12.5,asetpts=PTS-STARTPTS,afade=t=in:d=0.15,afade=t=out:st=4:d=3.5:curve=qsin" -ar 44100 g.wav
norm(){ I=$(ffmpeg -hide_banner -i $1 -af ebur128 -f null - 2>&1 | awk '/^ *I:/{v=$2}END{print v}'); G=$(awk "BEGIN{print $2-($I)}"); ffmpeg -v error -y -i $1 -af "volume=${G}dB,alimiter=limit=0.85:level=0" -ar 44100 -c:a libmp3lame -b:a 96k -map_metadata -1 out/$3.mp3; echo $3 in $I gain $G; }
norm l.wav -18 crowd; norm c.wav -14 cheer; norm g.wav -15 groan
