import json,re,difflib
inc={i['id']:i for i in json.load(open('/mnt/project-files/var-room/real-incidents/incidents.json'))['incidents']}
al={'beachball-2009':'beachball-2009'}
for id,match,txt,names in json.load(open('names.json')):
    i=next((v for k,v in inc.items() if k.split('-')[0]==id.split('-')[0]),{})
    t=txt+' '+json.dumps({k:v for k,v in i.items() if k in('what_happened','rebuild','gaps','panel_votes','margin_note')},ensure_ascii=False)+' '+match
    real={w.lower() for w in re.findall(r"[A-ZÁÉÍÓÚØÖ][\wéíáøöüçã’'-]{2,}",t)}
    for n in names:
        for w in n.lower().replace('’','').split():
            if len(w)<3: continue
            for q in real:
                r=difflib.SequenceMatcher(None,w,q).ratio()
                if r>=.66: print(id,n,'~',q,round(r,2))
