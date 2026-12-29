import json
a=json.load(open('lo.json'));b=json.load(open('ln.json'))
for s in b:
    A,B=a.get(s),b[s]
    mm=min(B[k]['m'][1]-A[k]['m'][1] for k in B); wm=min(B[k]['m'][0]-A[k]['m'][0] for k in B); vv=sorted((B[k]['v'][1]-A[k]['v'][1],k) for k in B)
    print(s,'check h diff',mm,'w',wm,'size',B['diaz-2023']['m'],'| verdict worst',vv[0],vv[1],'min v',min(B[k]['v'][1] for k in B),'orig',min(A[k]['v'][1] for k in B),'| spill',max(B[k]['spill'] for k in B),max(B[k]['sp0'] for k in B),'orig',max(A[k]['spill'] for k in B),'cut',set(x for k in B for x in B[k]['cut']),'next above foot',min(B[k]['nb'] for k in B),'orig',min(A[k].get('nb',0) for k in B),'bugclock',any(B[k]['bugc'] for k in B))
    print('   hits new',[ (k,B[k]['hits']) for k in B if B[k]['hits']][:6],'\n   orig',[(k,A[k]['hits']) for k in A if A[k]['hits']][:6])
