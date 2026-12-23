"""data/*.json 기계 검사: 빠진 장소·경로, 끊긴 경로, 거꾸로 간 시간, 사람별 이어짐"""
import json,math,os,sys
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/'); T=json.load(open(D+'trip.json')); R=json.load(open(D+'routes.json'))
P,LN=T['places'],T['lines']; ALL=[p['id'] for p in T['people']]; bad=[]; used=set()
def dist(a,b): k=math.cos(math.radians(a[1])); return math.hypot((a[0]-b[0])*k,a[1]-b[1])*111320
mm=lambda t:int(t[:2])*60+int(t[3:])
E=lambda *a: bad.append(' '.join(map(str,a)))
ids=set()
for d in T['days']:
    for f in d.get('focus',[]):
        if f not in P: E(d['id'],'focus',f)
    for b in d['blocks']:
        for i in b['items']:
            if 'p' in i:
                if i['p'] not in P: E('장소 없음',i['p'])
                if (d['id'],i['id']) in ids: E('id 겹침',d['id'],i['id'])
                ids.add((d['id'],i['id']))
                if i['kind'] not in('fixed','plan','maybe','suggest'): E('kind',i)
            else:
                for q in(i['a'],i['b']):
                    if q not in P: E('장소 없음',q)
                last=P[i['a']]['ll']; gap=0
                for s in i['steps']:
                    if s['l'] not in LN: E('노선 없음',s)
                    if 'r' not in s: gap=1   # 역 안 환승은 선이 없다
                    if s['l'] in('mido','yotsu','chuo','sakai','nt','nankai','keihan','hankyu','kintetsu') and not s.get('dir'): E('방면 없음',s['from'],s['to'])
                    if 'r' in s:
                        used.add(s['r'])
                        if s['r'] not in R: E('경로 없음',s['r']); continue
                        c=R[s['r']]; g=dist(last,c[0])
                        if g>(500 if gap else 330): E(d['id'],i['a'],'→',i['b'],s['r'],f'시작이 {g:.0f}m 떨어짐')
                        last=c[-1]; gap=0
                        for u,v in zip(c,c[1:]):
                            if LN[s['l']].get('mode')!='air' and dist(u,v)>9000: E('긴 직선',s['r'],round(dist(u,v)))
                g=dist(last,P[i['b']]['ll'])
                if g>330: E(d['id'],i['a'],'→',i['b'],f'끝이 {g:.0f}m 떨어짐')
                sm=sum(s['min'] for s in i['steps']); 
                if i.get('min') and not 0<=i['min']-sm<=35: E(d['id'],i['a'],'→',i['b'],'합계',sm,'표시',i['min'])
    for who in ALL:   # 사람마다 시간과 자리가 이어지는지
        at=None; t=None; tn=''
        for b in d['blocks']:
            if b['who']!='all' and who not in b['who']: continue
            for i in b['items']:
                if i.get('who') and who not in i['who']: continue
                if 'p' in i:
                    if at and at!=i['p'] and not(at in('udon',) and i['p']=='katsu'): E(d['id'],who,f'{at} 다음이 {i["p"]}인데 이동이 없음')
                    it=i.get('tw',{}).get(who) or i.get('t')
                    if it:
                        if t is not None and (i.get('tw') or not i.get('tt')) and mm(it)<t-1: E(d['id'],who,i['id'],it,f'앞 일정({tn})에서 {t//60:02d}:{t%60:02d}에야 닿음')
                        t=mm(it); tn=i['id']
                    at=i['p']
                else:
                    if at and i['a']!=at: E(d['id'],who,f'이동 시작 {i["a"]}인데 지금 {at}')
                    if i.get('dep'):   # 나서는 시각은 앞 일정보다 늦고, 뒤 일정에는 맞아야 한다
                        if t is not None and mm(i['dep'])<t: E(d['id'],who,f'{i["a"]}→{i["b"]} 출발 {i["dep"]}이 앞 일정({tn})보다 이름')
                        t=mm(i['dep'])
                    if t is not None: t+=i.get('min') or sum(s['min'] for s in i['steps'])
                    at=i['b']
for g in T['food']:
    for i in g['items']:
        if i['p'] not in P: E('먹을 곳',i['p'])
for k in R:
    if k not in used: E('안 쓰는 경로',k)
print('\n'.join(bad) or '문제 없음'); print(len(P),'곳',len(ids),'정류',len(used),'경로'); sys.exit(bool(bad))
