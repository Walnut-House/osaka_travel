"""걷기·버스 경로(OSRM)와 비행 호를 만들고 캐시한다."""
import json,math,os,time,urllib.request
C=os.path.join(os.path.dirname(os.path.abspath(__file__)),'walk_cache.json')
cache=json.load(open(C)) if os.path.exists(C) else {}
def osrm(kind,pts):
    k=kind+'|'+';'.join(f'{x:.6f},{y:.6f}' for x,y in pts)
    if k not in cache:
        u=f"https://routing.openstreetmap.de/routed-{kind}/route/v1/{'foot' if kind=='foot' else 'driving'}/{k.split('|')[1]}?overview=full&geometries=geojson"
        d=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'trip-map-builder/1.0'}),timeout=40)); r=d['routes'][0]
        cache[k]={'c':r['geometry']['coordinates'],'m':r['distance'],'s':r['duration']}; json.dump(cache,open(C,'w')); time.sleep(1.1)
    return cache[k]
def simp(p,eps=0.00002):
    if len(p)<3: return p
    (ax,ay),(bx,by)=p[0],p[-1];k=math.cos(math.radians(ay));dx,dy=(bx-ax)*k,by-ay;L=math.hypot(dx,dy) or 1e-12;mx=mi=0
    for i,(x,y) in enumerate(p[1:-1],1):
        d=abs(dx*(ay-y)-(ax-x)*k*dy)/L
        if d>mx: mx,mi=d,i
    return [p[0],p[-1]] if mx<eps else simp(p[:mi+1],eps)[:-1]+simp(p[mi:],eps)
rnd=lambda c:[[round(x,5),round(y,5)] for x,y in c]
def walk(*pts): r=osrm('foot',pts); return rnd(simp([list(pts[0])]+r['c']+[list(pts[-1])])),r['m'],r['s']/60
def drive(*pts): r=osrm('car',pts); return rnd(simp(r['c'],0.0001)),r['m'],r['s']/60
def arc(a,b,n=48,h=0.09):
    dx,dy=b[0]-a[0],b[1]-a[1]
    return rnd([[a[0]+dx*t-dy*h*math.sin(math.pi*t)*-1,a[1]+dy*t+dx*h*math.sin(math.pi*t)] for t in [i/n for i in range(n+1)]])
