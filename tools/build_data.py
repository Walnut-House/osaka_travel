"""시트 내용 + 확인한 정보 → data/trip.json, data/routes.json"""
import json,os,sys
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H)
from geo import walk,drive,arc,rnd
OUT=H+'/../data/'
RAIL=json.load(open(H+'/rail.json'))
cut=[c for c in RAIL['chuo_honmachi_tani4']['coords'] if c[0]<=135.50693]+[[135.50693,34.68186]]
RAIL['chuo_honmachi_sakaisuji']={'coords':cut}
E2N=RAIL['sakai_ebisu_nipponbashi']['coords']+RAIL['sakai_honmachi_nipponbashi']['coords'][::-1]
RAIL['sakai_ebisu_honmachi']={'coords':E2N}
ROUTES={}
def R(key):
    """key 끝에 ~ 가 붙으면 거꾸로 달린다."""
    if key not in ROUTES:
        c=RAIL[key.rstrip('~')]['coords']; ROUTES[key]=rnd(c[::-1] if key.endswith('~') else c)
    return key
DIR={ # 어느 쪽 열차를 타는지. 시내 노선은 빠지면 오류로 멈춘다
 ('mido','혼마치','난바'):'나카모즈',('mido','난바','혼마치'):'우메다, 신오사카',('mido','신사이바시','혼마치'):'우메다, 신오사카',('mido','혼마치','요도야바시'):'우메다, 신오사카',
 ('mido','요도야바시','혼마치'):'난바, 나카모즈',('mido','우메다','혼마치'):'난바, 나카모즈',('yotsu','난바','혼마치'):'니시우메다',
 ('chuo','혼마치','코스모스퀘어'):'코스모스퀘어, 유메시마',('chuo','혼마치','오사카코'):'코스모스퀘어, 유메시마',('chuo','오사카코','코스모스퀘어'):'코스모스퀘어, 유메시마',
 ('chuo','다니마치욘초메','사카이스지혼마치'):'코스모스퀘어, 유메시마',('chuo','사카이스지혼마치','혼마치'):'코스모스퀘어, 유메시마',
 ('chuo','코스모스퀘어','혼마치'):'모리노미야, 나가타',('chuo','혼마치','다니마치욘초메'):'모리노미야, 나가타',
 ('sakai','사카이스지혼마치','닛폰바시'):'덴가차야',('sakai','에비스초','사카이스지혼마치'):'덴진바시스지로쿠초메',
 ('nt','코스모스퀘어','트레이드센터마에'):'스미노에코엔',('nt','트레이드센터마에','코스모스퀘어'):'코스모스퀘어',
 ('nankai','간사이공항','난바'):'난바',('nankai','난바','간사이공항'):'간사이공항',
 ('keihan','요도야바시','후시미이나리'):'데마치야나기',('keihan','후시미이나리','기요미즈고조'):'데마치야나기',('keihan','기온시조','후시미이나리'):'요도야바시',('keihan','후시미이나리','요도야바시'):'요도야바시',
 ('hankyu','교토카와라마치','오사카우메다'):'오사카우메다',('kintetsu','오사카난바','긴테쓰나라'):'나라',('kintetsu','긴테쓰나라','오사카난바'):'오사카난바'}
def T(line,frm,to,mn,key,tip=None):
    s=dict(l=line,**{'from':frm},to=to,min=mn,r=R(key))
    if line!='haruka': s['dir']=DIR[(line,frm,to)]
    if tip: s['tip']=tip
    return s
_w={}
def W(a,b,to=None,mn=None):
    pa,pb=[P[x]['ll'] if isinstance(x,str) and x in P else ST[x] for x in (a,b)]
    k=f'w_{a}_{b}'
    if k not in ROUTES: c,m,_=walk(tuple(pa),tuple(pb)); ROUTES[k]=c; _w[k]=m
    s=dict(l='walk',min=mn or max(1,round(_w[k]/75)),r=k)
    if to: s['to']=to
    return s
def Z(a,b,to,mn):
    pa,pb=[P[x]['ll'] if x in P else ST[x] for x in (a,b)]; k=f'z_{a}_{b}'; ROUTES[k]=[pa,pb]; return dict(l='walk',min=mn,to=to,r=k)   # 건물 안 통로
def X(to,mn): return dict(l='walk',min=mn,to=to)           # 역 안 환승(선 없음)
def D(line,key,a,b,frm,to,mn,tip=None):
    if key not in ROUTES: ROUTES[key]=drive(*[tuple(p) for p in (a,b)])[0]
    s=dict(l=line,**{'from':frm},to=to,min=mn,r=key)
    if tip: s['tip']=tip
    return s
def L(a,b,steps,fare=None,min=None,note=None,tips=None,who=None,dep=None):
    # dep: 이 시각에는 나서야 하는 이동(기차나 비행기에 맞춘 것만 적는다)
    d=dict(a=a,b=b,steps=steps)
    for k,v in dict(fare=fare,min=min,note=note,tips=tips,who=who,dep=dep).items():
        if v is not None: d[k]=v
    return d
def S(id,p,t=None,kind='plan',**k): return {kk:v for kk,v in dict(id=id,p=p,t=t,kind=kind,**k).items() if v is not None}

PEOPLE=[dict(id=i,name=n) for i,n in [('anso','안소'),('jeopeol','저펄'),('kira','키라'),('ttolbok','똘복'),('ppanggyu','빵규'),('silde','실데')]]
JEJU=['kira','ttolbok','ppanggyu','silde']
LINES={
 'walk':dict(name='걷기',color='#3d4a63',mode='walk'),
 'mido':dict(name='미도스지선',color='#e5171f'),'yotsu':dict(name='요쓰바시선',color='#0078ba'),'chuo':dict(name='주오선',color='#019a66',chip='#00835a'),
 'sakai':dict(name='사카이스지선',color='#814721'),'nt':dict(name='뉴트램',color='#00a0de',chip='#0079a8'),
 'nankai':dict(name='난카이 공항급행',color='#0b5fa5'),'haruka':dict(name='하루카',color='#3f6fb5'),'keihan':dict(name='게이한 전철',color='#1d7a4f'),
 'hankyu':dict(name='한큐 전철',color='#7a1f33'),'kintetsu':dict(name='긴테쓰 나라선',color='#c8102e'),
 'bus':dict(name='버스',color='#8a6d00'),'shuttle':dict(name='무료 셔틀버스',color='#8a6d00'),
 'ke':dict(name='대한항공',color='#1d5fa8',mode='air'),'rs':dict(name='에어서울',color='#0b8f86',chip='#0a7d76',mode='air'),'7c':dict(name='제주항공',color='#d9530b',chip='#c24a09',mode='air')}

ST={ # 역 (경도, 위도)
 'honM':[135.50065,34.68354],'honC':[135.49872,34.682],'honY':[135.49692,34.68277],'nambaM':[135.50024,34.66616],'nambaY':[135.49762,34.66634],'nambaN':[135.50188,34.66334],
 'nambaK':[135.49777,34.66717],'ocat':[135.49528,34.66643],'trade':[135.41218,34.63872],'osakako':[135.43444,34.65388],'shinsai':[135.50039,34.67452],'tani4':[135.51746,34.68143],
 'nippon':[135.50612,34.66672],'ebisu':[135.50569,34.6556],'yodoM':[135.50093,34.69164],'yodoK':[135.5013,34.69252],'umedaH':[135.49843,34.70543],'umedaM':[135.49756,34.70341],
 'inariK':[135.76924,34.96889],'gojo':[135.76849,34.9956],'gion':[135.77196,35.00323],'kawara':[135.76961,35.00372],'kixS':[135.24369,34.43582],'kyotoB':[135.7588,34.9862],'gojozaka':[135.776823,34.996506],'t2bus':[135.2318,34.43692]}

G='https://maps.app.goo.gl/'
def pl(ko,ja,lng,lat,**k): return {kk:v for kk,v in dict(ko=ko,ja=ja,ll=[lng,lat],**k).items() if v is not None}
GO=['ここへ行きたいです。','여기로 가고 싶어요.']
SEAT=['6人です。席はありますか？','여섯 명이에요. 자리 있나요?']
P={
'icn1':pl('인천공항 1터미널','仁川空港 第1ターミナル',126.45086,37.449645,model='plane',q='인천공항1터미널역',z=13.5,pr=1),
'icn2':pl('인천공항 2터미널','仁川空港 第2ターミナル',126.434231,37.468049,model='plane',q='인천국제공항 제2여객터미널',z=13.5,pr=1),
'kix1':pl('간사이공항 1터미널','関西国際空港 第1ターミナル',135.244947,34.434359,model='plane',z=14.2,pr=5,q='関西国際空港 第1ターミナルビル',
  say=['免税の確認はどこですか？','면세 확인은 어디서 해요?'],src=[['간사이공항 터미널 안내','https://www.kansai-airport.or.jp/flight/airlines']]),
'kix2':pl('간사이공항 2터미널','関西国際空港 第2ターミナル',135.232254,34.438856,model='plane',z=14.2,pr=4,q='関西国際空港 第2ターミナルビル',
  tips=['2터미널에는 전철역이 없어요. 간사이공항역 옆 에어로플라자 1층에서 무료 셔틀버스를 타요.'],
  say=['第2ターミナル行きのバスはどこですか？','2터미널 가는 버스는 어디서 타요?'],src=[['간사이공항 셔틀버스 안내','https://www.kansai-airport.or.jp/faq/241']]),
'hotel':pl('숙소 (아파 호텔 혼마치)','アパホテル＆リゾート〈御堂筋本町駅前タワー〉',135.4999892,34.6822857,model='hotel',pr=4,g=G+'V6ELyyNjcEKiWms18',
  addr='〒541-0054 大阪市中央区南本町4-2-9',hours='체크인 15:00부터, 체크아웃 10:00까지',tips=['혼마치역 18번 출구와 바로 이어져요.','이름이 비슷한 아파 호텔이 근처에 여러 곳 있어요. 택시에서는 주소를 보여 주세요.'],
  say=['このホテルまでお願いします。','이 호텔로 가 주세요.'],src=[['라쿠텐 트래블','https://hotel.travel.rakuten.co.jp/hinfo/176594/']]),
'kyoto':pl('교토역','京都駅',135.75876,34.9853,model='station',pr=4,q='京都駅',z=14.6),
'kiyomizu':pl('기요미즈데라','清水寺',135.78500,34.99483,model='pagoda',pr=6,addr='〒605-0862 京都市東山区清水1丁目294',hours='6:00~18:00',price='500엔',
  tips=['들어가는 길은 기요미즈자카와 차완자카 두 곳이에요. 지도 앱이 막힌 길로 안내할 때가 있어요.','옆에 있는 지슈 신사는 공사로 닫혀 있어요.','삼각대와 셀카봉은 쓸 수 없어요.'],
  src=[['기요미즈데라','https://www.kiyomizudera.or.jp/access.php']]),
'sannen':pl('산넨자카, 니넨자카','産寧坂・二年坂',135.78093,34.99647,pr=3,q='産寧坂 京都',price='무료',tips=['기요미즈데라에서 북쪽으로 내려가는 돌계단 상점가예요.','가게는 해 지기 전에 닫는 곳이 많아요.'],
  src=[['게이한 산책 코스','https://www.keihan.co.jp/tsu/kyoto/course/higashiyama.html']]),
'chionin':pl('지온인 삼문','知恩院 三門',135.78181,35.00479,model='pagoda',px=1,pr=2,q='知恩院 三門',addr='京都市東山区林下町400',hours='9:00~16:00, 접수는 15:30까지',price='800엔',
  tips=['평소에는 못 올라가는 문 위를 1월 28일까지만 열어요. 교토 시내가 내려다보여요.','신발을 벗고 들어가니 양말을 꼭 신으세요. 안에서는 사진을 못 찍어요.','비나 눈이 오면 닫을 수 있어요. 문의 075-585-5181 (10:00부터)'],
  src=[['교토시 관광협회','https://ja.kyoto.travel/event/single.php?event_id=15850']]),
'inari':pl('후시미이나리 신사','伏見稲荷大社',135.773056,34.966944,model='torii',pr=6,addr='京都市伏見区深草薮之内町68番地',hours='24시간',price='무료',
  tips=['붉은 문이 이어진 길은 신이케 연못까지 20~30분, 전망 좋은 요츠츠지까지 30~50분 걸려요.','꼭대기까지 다녀오면 2~3시간이에요.'],src=[['후시미이나리 신사','https://inari.jp/access/']]),
'hill':pl('기요미즈자카에서 점심','清水坂',135.7797,34.99605,pr=1,q='清水坂 レストラン',dq='34.99605,135.7797',near=1,tips=['정해 둔 식당은 없어요. 다섯 명이면 12시 전에 들어가는 편이 자리 잡기 쉬워요.'],say=['5人です。席はありますか？','다섯 명이에요. 자리 있나요?']),
'yasaka':pl('야사카 신사와 기온','八坂神社',135.778387,35.003485,model='lantern',pr=4,hours='24시간',price='무료',tips=['하나미코지 골목 안쪽은 사유지예요. 출입 금지 표시가 있으면 들어가지 마세요.','게이샤나 마이코를 막아서거나 몰래 찍으면 안 돼요.'],
  src=[['야사카 신사','https://www.yasaka-jinja.or.jp/access/']]),
'nishiki':pl('니시키 시장','錦市場',135.76614,35.00503,model='market',pr=3,hours='가게마다 달라요. 18시 무렵 닫는 곳이 많아요',tips=['걸어 다니면서 먹으면 안 돼요. 산 가게 앞이나 안에서 드세요.'],src=[['니시키 시장','https://www.kyoto-nishiki.or.jp/manner/']]),
'doton':pl('도톤보리','道頓堀 戎橋',135.501305,34.669067,model='crab',pr=6,q='戎橋 大阪',br=35,tips=['글리코 간판은 2027년 봄까지 공사 중이에요. 지금은 흰 실루엣이 그려진 가림막이 걸려 있어요.'],src=[['글리코 간판 공사 안내','https://www.glico.com/jp/health/contents/glicosign/']]),
'kushi':pl('쿠시카츠 잇토쿠 에비스바시점','新世界串カツ いっとく 道頓堀戎橋店',135.5023701,34.6688598,q='新世界串カツいっとく道頓堀戎橋店',model='skewer',pr=4,g=G+'GbDfNojdqrKZMt1a8',addr='〒542-0071 大阪市中央区道頓堀1-6-10',tel='06-6212-9499',
  hours='금요일 11:00~다음 날 1:00 (2층은 18:00부터)',price='꼬치 하나 180엔부터, 10개 세트 2,180엔부터',book='1~32명까지 온라인 예약 (일본어 화면)',
  tips=['350석이라 여섯 명도 앉기 좋아요.','무한리필은 없고, 음료는 메뉴판 가격에 100엔이 더 붙어요.','직접 굽는 다코야키도 있어요 (20개 1,980엔).'],say=SEAT,
  src=[['잇토쿠 에비스바시점','https://ittoku94.co.jp/store/ebisubasi/'],['온라인 예약','https://booking.ebica.jp/webrsv/search/e014219401/38089?isfixshop=true']]),
'cruise':pl('도톤보리 리버 크루즈','とんぼりリバークルーズ 太左衛門橋船着場',135.502705,34.669122,pr=1,q='とんぼりリバークルーズ',tel='06-6441-0532',
  hours='11:00~21:00, 매시 정각과 30분에 출발 (20분 코스)',price='2,000엔',book='저녁 배는 일찍 매진돼요. 타기로 하면 웹에서 먼저 예약하세요.',
  tips=['배 시간 15분 전까지 가세요.','타는 곳은 돈키호테 강 쪽 입구 바로 옆이에요.','지붕이 없어서 밤에는 추워요.'],say=['次の船に6人乗れますか？','다음 배에 여섯 명 탈 수 있나요?'],src=[['리버 크루즈 운영사','https://www.ipponmatsu.co.jp/cruise/tombori.html']]),
'donki':pl('돈키호테 도톤보리점','ドン・キホーテ 道頓堀店',135.502729,34.669293,model='wheel',pr=3,addr='〒542-0084 大阪市中央区宗右衛門町7-13',hours='24시간으로 안내돼 있어요',price='세금을 뺀 값 5,000엔부터 면세',
  tips=['면세는 이제 가게에서 빼 주지 않아요. 여권을 보여 주고 세금까지 낸 다음 공항에서 돌려받아요.','한 영수증에서 하나라도 먹거나 쓰면 그 영수증은 전부 환급이 안 돼요. 여행 중에 먹을 것은 따로 계산하세요.'],
  say=['免税でお願いします。','면세로 해 주세요.'],src=[['오사카 관광국','https://osaka-info.jp/spot/tourist-information-donki-dotonbori/'],['일본 관광청 면세 안내','https://www.mlit.go.jp/kankocho/tax-free/page01_000001_00019.html']]),
'atc':pl('리얼 브이켓 행사장 (ATC 10층)','大阪デザイン振興プラザ (ATC ITM棟 10階)',135.4119346,34.6378227,model='vr',pr=7,g=G+'NxuQJh1yxza7SeYY8',addr='大阪市住之江区南港北2-1-10 ATC ITM棟 10F',
  hours='1월 23일 12:00~18:00',book='입장권은 모든 시간대가 매진이에요 (12월 23일 확인)',
  tips=['역 개찰구에서 왼쪽 경사로로 ATC에 들어가요. 에스컬레이터를 내려가 직진하고, 안내소 오른쪽 통로 끝 계단을 올라가면 왼쪽에 노란 6호기 엘리베이터가 있어요. 10층에서 내려 왼쪽 연결 통로를 건너면 돼요.',
   '손목 밴드를 받으면 다시 들어올 수 있어요.','사진은 기업 구역과 무대만 돼요. 영상과 방송은 금지예요.'],say=['このイベントの会場はどこですか？','이 행사장은 어디예요?'],
  src=[['행사 공식 사이트','https://vrkansai.com/visitors/'],['입장권 안내','https://livepocket.jp/e/yvumu'],['행사장 가는 길','https://www.osaka-design.co.jp/about/access']]),
'tonteki':pl('혼마치 돈테키','HONMACHI豚テキ×昭和ホルモン焼肉てんぐ屋',135.4982979,34.6833238,model='tonteki',pr=4,g=G+'6684A3fZZ8xZ9S3G6',addr='大阪市中央区本町4-8-3',tel='06-6241-5345',
  hours='토요일 점심 11:30~15:30, 저녁 17:30부터 (일요일 휴무)',price='돈테키 200g 1,040엔, 400g 1,630엔',
  tips=['간판이 바뀌었어요. 옛 본점은 닫고 바로 옆 「昭和ホルモン焼肉てんぐ屋」와 합쳤어요.','20세 미만은 들어갈 수 없고, 14시부터는 담배를 피울 수 있는 가게예요.'],say=['5人です。席はありますか？','다섯 명이에요. 자리 있나요?'],
  src=[['돈테키 본점','https://tonteki-honten.com/'],['핫페퍼','https://www.hotpepper.jp/strJ004678916/']]),
'kaiyu':pl('해유관 (가이유칸)','海遊館',135.4289645,34.6545182,model='whale',pr=6,g=G+'8hd32XbyMrDh3Q6DA',addr='大阪市港区海岸通1-1-10',hours='1월 23일 9:30~20:00, 입장은 19:00까지',price='이날 어른 2,800엔',
  book='시간을 정하는 e티켓을 미리 사세요. 1월 23일 표는 12월 24일부터 팔아요',tips=['12월부터 해달을 9년 만에 다시 볼 수 있어서 붐벼요. 붐비는 날은 당일 표를 일찍 마감해요.','다 보는 데 2시간쯤 걸려요.','옆 건물 먹자골목 「나니와 쿠이신보 요코초」는 2027년 3월까지 쉬어요. 점심은 먹고 가는 편이 좋아요.'],
  say=['大人5枚ください。','어른 다섯 장 주세요.'],src=[['해유관 영업시간','https://www.kaiyukan.com/info/hours/'],['해유관 요금','https://www.kaiyukan.com/info/ticket/kaiyukan/']]),
'wheel':pl('덴포잔 대관람차','天保山大観覧車',135.4309659,34.6562679,model='wheel',pr=5,g=G+'YABkXozMdmu9vZzn8',addr='大阪市港区海岸通1-1-10',tel='06-6576-6222',hours='토요일 10:00~22:00, 접수는 21:45까지',price='1,000엔',
  tips=['한 바퀴에 15분쯤 걸리고 여덟 명까지 한 칸에 타요.','2027년 1월 운행 달력은 확인하지 못했어요. 가기 전에 전화로 물어보면 안전해요.'],say=['今日は動いていますか？','오늘 운행하나요?'],
  src=[['오사카 주유패스 안내','https://osaka-amazing-pass.com/service_free.html']]),
'sushi':pl('간코 스시 도톤보리점','寿司・和食 がんこ 道頓堀店',135.501952,34.6685738,model='sushi',pr=4,addr='〒542-0071 大阪市中央区道頓堀1-8-24',tel='06-6212-1705',hours='12:00~22:30',price='저녁 스시 코스 5,000엔부터, 낱개로 시키면 2,000~3,000엔쯤',
  book='2~12명까지 온라인 예약 (일본어 화면)',say=SEAT,src=[['간코 도톤보리점','https://www.gankofood.co.jp/shop/detail/su-dotonbori'],['온라인 예약','https://booking.ebica.jp/webrsv/search/e014099201/31749?isfixshop=true']]),
'chojiro':pl('초지로 호젠지점','廻転寿司CHOJIRO 法善寺店',135.5023803,34.6677853,model='sushi',addr='〒542-0076 大阪市中央区難波1-2-10',tel='06-6227-8337',hours='토요일 11:00~22:30',price='한 접시 190엔부터, 보통 2,500엔쯤',
  book='예약해도 자리가 정해지지는 않아요. 여섯 명이면 전화로 물어보세요',say=SEAT,src=[['초지로 호젠지점','https://store.srsholdings.com/chojiro/detail/180195/']]),
'owest':pl('해산물 식당 오웨스트 (ATC)','南港ATC海鮮食堂おーうえすと',135.4113274,34.6382118,model='sushi',addr="〒559-0034 大阪市住之江区南港北2-1-10 ATC O's棟北館3F",tel='06-6625-8335',hours='11:00~23:00',price='점심 해산물 덮밥 1,090엔부터, 저녁 4,000엔쯤',
  tips=['자리만 예약해도 전날부터는 취소 요금이 1인 4,000엔이에요.'],say=SEAT,src=[['가게 사이트','https://nankou-atc-owest.owst.jp/']]),
'gyujiro':pl('규지로 혼마치점','精肉卸問屋直営焼肉店 牛次郎 本町店',135.5017174,34.6803301,model='grill',pr=6,addr='大阪市中央区北久宝寺町3-4-15',tel='06-4708-8029',hours='일요일 11:30~22:30',price='음료 무제한 코스 6,000엔부터',
  book='2~12명까지 온라인 예약. 1월 24일은 빈자리가 있었어요 (12월 23일 확인)',tips=['정육 도매상이 직접 하는 가게예요. 여덟 명 테이블이 있고 전 좌석 금연이에요.','당일 16시 뒤에 취소하면 요금을 전부 내야 해요.'],say=SEAT,src=[['규지로 혼마치점','https://gyujiro-honmachi.owst.jp/']]),
'rikimaru':pl('야키니쿠 리키마루 난바센니치마에점','焼肉力丸 なんば千日前店',135.503494,34.666658,model='grill',addr='〒542-0074 大阪市中央区千日前2-9-17 アムザ1000 2F',tel='050-5487-2536',hours='일요일 11:30~다음 날 1:00',price='90분 무한리필 3,718엔부터',
  book='한국어 화면에서 예약돼요',say=SEAT,src=[['한국어 예약','https://gurunavi.com/ko/kabs800/rst/']]),
'matsu':pl('마쓰사카규 야키니쿠 M 난바점','松阪牛焼肉M 難波店',135.5041938,34.6648156,model='grill',addr='〒542-0075 大阪市中央区難波千日前3-11',tel='06-6606-9887',hours='17:00~23:00, 입장은 22:00까지',price='모둠 1인 9,680엔, 코스 11,880엔부터',
  book='한국어 화면에서 예약돼요. 다 모여야 들어가요',say=SEAT,src=[['한국어 예약','https://www.tablecheck.com/ko/shops/matsusakamnamba/reserve']]),
'ramen':pl('치이카와 라멘 부타','ちいかわラーメン 豚 心斎橋PARCO B2F',135.5009574,34.6738473,model='ramen',pr=7,g=G+'FUnQRbQotaHBAPsn6',addr='大阪市中央区心斎橋筋1-8-3 心斎橋PARCO B2F',hours='11:00~23:00, 입장은 22:00까지',price='미니 1,540엔, 소 1,760엔, 대 1,980엔',
  book='무료 입장권이 있어야 들어가요. 1월 23일 23:59까지 받아요',
  tips=['표에 적힌 시간은 줄 서는 시간이에요. 20분 안에 지하 2층 줄에 서지 않으면 표가 무효가 돼요.','표를 받은 사람은 여권 원본을 가져가세요. 이름이 여권과 같아야 해요.','한 계정에 네 장까지예요. 일행이 다 모여서 함께 줄을 서야 하고, 나중에 끼어들 수 없어요.','한 사람이 라멘 한 그릇씩 시켜야 해요.'],
  say=['チケットを持っています。','입장권을 가지고 있어요.'],src=[['1월 25일 입장권','https://livepocket.jp/e/67mki']]),
'castle':pl('오사카성 천수각','大阪城天守閣',135.5258546,34.6872571,model='castle',pr=8,g=G+'S3XTN8c839y1FH6BA',addr='〒540-0002 大阪市中央区大阪城1-1',hours='9:00~18:00, 입장은 17:30까지',price='1,200엔',book='공식 사이트에서 표를 미리 살 수 있어요',br=-25,
  tips=['다니마치욘초메역 9번 출구에서 20분쯤 걸어요.','엘리베이터는 5층까지만 올라가요. 전망대가 있는 8층까지와 내려오는 길은 계단이에요.','밤에는 니시노마루 정원에서 조명 행사를 해요. 17:00~22:00, 입장은 21:15까지, 2,000엔이에요.'],say=['大人6枚ください。','어른 여섯 장 주세요.'],src=[['오사카성 천수각','https://www.osakacastle.net/guide/']]),
'kuromon':pl('구로몬 시장','黒門市場',135.5062417,34.6653511,model='market',pr=5,g=G+'XSdDykQDBsFoNbMb8',hours='가게마다 달라요. 보통 8:00~18:00',tips=['걸어 다니면서 먹지 말고 산 가게 앞에서 드세요.'],say=['これを一つください。','이거 하나 주세요.'],src=[['재팬가이드','https://www.japan-guide.com/e/e4031.html']]),
'denden':pl('덴덴타운','日本橋でんでんタウン',135.505203,34.660764,model='arcade',pr=5,q='日本橋でんでんタウン オタロード',hours='11~12시에 열어 20시쯤 닫는 가게가 많아요',tips=['애니메이트는 11:00~20:00, 정글은 12:00~20:00이에요.','중심은 큰길 한 칸 서쪽 골목인 오타로드예요.'],
  say=['オタロードはどこですか？','오타로드는 어디예요?'],src=[['애니메이트 닛폰바시점','https://www.animate.co.jp/shop/nipponbashi/']]),
'nara_st':pl('긴테쓰나라역','近鉄奈良駅',135.82855,34.68412,model='station',pr=5,q='近鉄奈良駅',price='큰 로커 600~1,000엔, 특대 800~1,500엔',
  tips=['캐리어는 서쪽 개찰구로 나와 왼쪽 로커룸에 넣으세요. 특대 49칸, 대 276칸이 있어요.','100엔 동전만 받는 로커가 많고 환전기가 없어요. 한 사람에 10~15개쯤 준비하세요.','로커가 꽉 차면 3번 출구 위 관광안내소에 맡기세요. 접수는 14:00까지, 찾는 건 16:00까지예요.'],
  say=['大きい荷物のロッカーはどこですか？','큰 짐 넣는 로커는 어디예요?'],src=[['긴테쓰 로커 안내','https://www.kintetsu.co.jp/foreign/korean/coinlocker/index.html']]),
'udon':pl('우동 무기노쿠라','うどん・ごはん むぎの蔵',135.8288023,34.6834908,model='udon',pr=4,g=G+'tttiURFedNA4nnpn7',addr='奈良市東向中町11 丸八ビル1階',tel='0742-27-6088',hours='11:00~19:00',price='우동 700~2,000엔',
  tips=['간판은 「むぎの蔵」예요. 다이소 맞은편이에요.'],say=SEAT,src=[['무기노쿠라','https://www.udon-muginokura.com/']]),
'katsu':pl('돈카쓰 간코 나라점','とんかつ がんこ 奈良店',135.8284644,34.683638,model='katsu',pr=4,g=G+'xBDaNWrPjHDKM2aYA',addr='〒630-8215 奈良市東向中町19',tel='0742-25-4129',hours='11:00~21:15',book='전화 예약만 받아요',
  tips=['55석이고 네 명 테이블이 많아서 여섯 명이면 나눠 앉을 수 있어요.'],say=SEAT,src=[['돈카쓰 간코 나라점','https://www.gankofood.co.jp/shop/detail/ton-nara']]),
'park':pl('나라공원 사슴','奈良公園',135.8353,34.6836,model='deer',pr=8,dq='34.6836,135.8353',price='무료, 사슴 과자는 200엔쯤',
  tips=['고후쿠지 동쪽이에요. 시트의 핀은 공원 한가운데라 역에서 20분 걸리는데, 기차 시간 때문에 역에서 11분 걸리는 곳으로 잡았어요.','사슴 과자는 보이면 바로 주세요. 들고 약 올리면 달려들 수 있어요.','사슴 과자 말고 다른 음식은 주면 안 돼요.','종이와 비닐봉지도 먹으니 손에 든 것을 조심하세요.'],
  say=['鹿せんべいを一つください。','사슴 과자 하나 주세요.'],src=[['시트의 핀(공원 한가운데)',G+'EKrFe5TbhYHYuH9B9'],['나라현 사슴 안내','https://www.pref.nara.lg.jp/site/park/1008.html'],['나라 사슴 애호회','https://naradeer.com/about/keihatsu.html']]),
'todaiji':pl('도다이지 대불전','東大寺 大仏殿',135.839873,34.688993,model='daibutsu',pr=4,addr='奈良市雑司町406-1',hours='8:00~17:00',price='800엔, 현금만 받아요',say=['大人2枚ください。','어른 두 장 주세요.'],src=[['도다이지','https://www.todaiji.or.jp/information/haikan/']]),
}
P['chionin'].pop('px')

to_hon=lambda: W('hotel','honM','혼마치역')
from_hon=lambda: W('honM','hotel','숙소')
def fly(line,no,a,b,mn):
    k=f'air_{line}_{a}_{b}'; ROUTES[k]=arc(P[a]['ll'],P[b]['ll'])
    return L(a,b,[dict(l=line,**{'from':P[a]['ko']},to=P[b]['ko'],min=mn,r=k,tip=f'편명 {no}')])
NAMBA_HOME=lambda a:[W(a,'nambaM','난바역'),T('mido','난바','혼마치',3,'mido_namba_honmachi'),from_hon()]

OSAKA=['오사카',34.68,135.5]
d22=dict(id='22',date='2027-01-22',dow='금',short='도착',title='오사카로 모이는 날',summary='비행기 세 편으로 나눠 와서 저녁에 도톤보리에서 모여요.',wx='이맘때 오사카는 낮 9도, 새벽 3도쯤이에요. 해는 17:17에 져요.',
 focus=['kix1','kix2','hotel','doton','kiyomizu','inari'],
 alerts=[dict(text='제주항공은 16:00쯤 간사이 2터미널에 내려서 숙소에는 18:30쯤 닿아요. 그래서 도톤보리는 19:00부터로 잡았어요.'),dict(text='글리코 간판은 2027년 봄까지 공사 중이라 불 켜진 모습은 볼 수 없어요.')],
 blocks=[
 dict(who=['anso'],label='안소, 교토 들렀다가 숙소로',items=[
  S('ke','icn2','07:20','fixed',air=1,name='인천 2터미널에서 출발',line='대한항공 KE729',sheet='안소 < 대한항공 07:20 > 인천 2터미널',more=['수속은 06:20에 끝나요.']),
  fly('ke','KE729','icn2','kix1',115),
  S('kix_a','kix1','09:15',est=1,name='간사이 1터미널 도착',more=['캐리어는 JR 개찰구 안 왼쪽 「pikuraku PORTER」 로커에 14:00까지 넣으면 그날 저녁 숙소로 가요 (1,850~2,500엔). 화면에서는 「アパホテル＆リゾート＜御堂筋本町駅タワー＞」를 고르세요. 나란히 나오는 「御堂筋本町駅前」와 「御堂筋本町駅東」는 다른 호텔이에요. 주소가 함께 나오면 南本町4-2-9인지도 보세요.','하루카는 10:16과 10:44에 있어요. 입국이 빨리 끝나면 앞 열차를 타세요.']),
  L('kix1','kyoto',[Z('kix1','kixS','간사이공항역',5),T('haruka','간사이공항','교토',80,'haruka_kix_kyoto','10:44 출발, 12:04 도착. 갈아타지 않아요.')],2700,note='할인권 값',tips=['할인권은 일본에서 살 수 없어요. 한국에서 미리 사세요.'],dep='10:35'),
  S('ky','kyoto','12:04',est=1,line='역에서 간단히 점심',sheet='안소 < 교토 >',more=['시트에는 「교토」라고만 적혀 있어서 코스는 추천으로 채웠어요.']),
  L('kyoto','kiyomizu',[D('bus','b_kyoto_gojozaka',ST['kyotoB'],ST['gojozaka'],'교토역 앞','고조자카',15,'「おこしバスのりば」에서 12:35에 출발하는 기요미즈데라 라인 버스예요. 자리가 차면 못 타요.'),W('gojozaka','kiyomizu','기요미즈데라')],500,dep='12:25',tips=['입국한 뒤 온라인으로 예약하세요. 당일에 바꾸거나 취소하면 100엔이에요.','못 타면 D2 승강장에서 시내버스 206번을 타고 고조자카에서 내려요 (230엔).']),
  S('kz','kiyomizu','13:00','suggest',est=1),
  L('kiyomizu','sannen',[W('kiyomizu','sannen','산넨자카')]),
  S('sn','sannen','14:00','suggest',est=1),
  L('sannen','chionin',[W('sannen','chionin','지온인')]),
  S('ci','chionin','15:00','suggest',est=1),
  L('chionin','inari',[W('chionin','gion','기온시조역'),T('keihan','기온시조','후시미이나리',9,'keihan_fushimi_gion~','15:53 출발 준급. 특급은 후시미이나리에 서지 않아요.'),W('inariK','inari','후시미이나리 신사')],240,dep='15:35',tips=['게이한은 ICOCA나 표로 타세요. 컨택리스 카드가 되는지는 확인하지 못했어요.']),
  S('in','inari','16:10','suggest',est=1,more=['해가 17:15에 지고 위쪽 길은 어두워요. 신이케 연못에서 돌아오는 게 좋아요.']),
  L('inari','hotel',[W('inari','inariK','후시미이나리역'),T('keihan','후시미이나리','요도야바시',52,'keihan_yodo_fushimi~','17:14 출발 준급. 단바바시에서 특급으로 갈아타요.'),X('미도스지선 승강장',3),T('mido','요도야바시','혼마치',2,'mido_yodo_honmachi'),from_hon()],670,dep='17:05',tips=['게이한은 ICOCA나 표로 타세요. 컨택리스 카드가 되는지는 확인하지 못했어요.'])]),
 dict(who=['jeopeol'],label='저펄',items=[
  S('rs','icn2','13:10','fixed',air=1,name='인천 2터미널에서 출발',line='에어서울 RS353',sheet='저펄 < 에어서울 13:10 > 인천 2터미널',more=['카운터는 12:10에 닫아요.']),
  fly('rs','RS353','icn2','kix1',110),
  S('kix_j','kix1','15:00',est=1,name='간사이 1터미널 도착'),
  L('kix1','hotel',[Z('kix1','kixS','간사이공항역',5),T('nankai','간사이공항','난바',48,'nankai_kix_namba','12~30분마다 있어요. 「보통」은 훨씬 느리니 「공항급행」을 타세요.'),X('미도스지선 난바역',6),T('mido','난바','혼마치',3,'mido_namba_honmachi'),from_hon()],1160)]),
 dict(who=JEJU,label='키라, 똘복, 빵규, 실데',items=[
  S('7c','icn1','14:10','fixed',air=1,name='인천 1터미널에서 출발',line='제주항공 7C1393',sheet='키라, 똘복, 빵규, 실데 < 제주항공 14:10 > 인천 1터미널',more=['수속은 13:10에 끝나요.','탑승구가 100번대면 셔틀트레인을 타야 해요. 그날 번호부터 확인하세요.']),
  fly('7c','7C1393','icn1','kix2',110),
  S('kix_7','kix2','16:00',est=1,name='간사이 2터미널 도착'),
  L('kix2','hotel',[D('bus','b_t2_ocat',ST['t2bus'],ST['ocat'],'간사이 2터미널','난바 OCAT',60,'16:52, 17:12, 17:42 출발. 예약 없이 타고, 표는 2터미널 매표기에서 먼저 사세요 (신용카드 가능).'),W('ocat','nambaY','요쓰바시선 난바역'),T('yotsu','난바','혼마치',3,'yotsu_honmachi_namba~'),W('honY','hotel','숙소')],1590,
    tips=['2터미널 앞에서 바로 타고 짐을 짐칸에 실어요.','전철로 가려면 무료 셔틀버스로 1터미널 쪽 역까지 가서 난카이 공항급행을 타요. 1,160엔이고 걸리는 시간은 비슷해요.'])]),
 dict(who='all',label='다 같이',items=[
  S('ci22','hotel','17:00',tt='17:00~18:30',tw=dict(anso='18:20',jeopeol='17:00',kira='18:30',ttolbok='18:30',ppanggyu='18:30',silde='18:30'),name='숙소 체크인',sheet='오후 5시 이후 체크인 예상',more=['15:00부터 체크인이 돼요. 저펄은 17:00쯤, 안소는 18:20쯤, 제주항공 네 명은 18:30쯤 도착해요.']),
  L('hotel','doton',[to_hon(),T('mido','혼마치','난바',3,'mido_namba_honmachi~'),W('nambaM','doton','도톤보리')],190),
  S('dt','doton','19:00',est=1,sheet='도톤보리'),
  L('doton','kushi',[W('doton','kushi','잇토쿠')]),
  S('ks','kushi','19:20',est=1,name='쿠시카츠',line='잇토쿠 에비스바시점',sheet='쿠시카츠 먹고싶다 ( 쿠시카츠 한정 맛집 다인수용가능 매장)'),
  L('kushi','cruise',[W('kushi','cruise','선착장')]),
  S('cr','cruise','21:00','maybe',tt='막배 21:00',name='리버 크루즈',sheet='도톤보리 리버 크루즈 고민 ( 21:00까지 운영 )'),
  L('cruise','donki',[W('cruise','donki','돈키호테')]),
  S('dk','donki','21:30',est=1,name='돈키호테',sheet='돈키호테 도톤보리 간김에 가는 거 추천'),
  L('donki','hotel',NAMBA_HOME('donki'),190),
  S('hm22','hotel',None,name='숙소로 돌아가기')])])

EV=['anso','jeopeol','ttolbok','ppanggyu','silde']
d23=dict(id='23',date='2027-01-23',dow='토',short='행사',title='리얼 브이켓과 바다 쪽 구경',summary='키라는 행사장으로 먼저 가고, 나머지는 가까운 해유관과 대관람차를 봐요.',wx='이맘때 오사카는 낮 9도, 새벽 3도쯤이에요. 바닷가라 바람이 차요. 해는 17:18에 져요.',
 focus=['hotel','atc','kaiyu','wheel','sushi'],
 alerts=[dict(text='행사 입장권은 매진이라 표 없이는 들어갈 수 없어요. 무료 표는 15:00부터 들어가는 시간대라서, 세 명 표에 적힌 시간을 꼭 확인하세요.'),dict(text='대관람차는 1월 하순 평일에 쉰 해가 많았어요. 토요일인 이날 타는 게 좋아요.',who=EV)],
 blocks=[
 dict(who=['kira'],label='키라, 행사장으로',items=[
  S('go23','hotel','09:00','fixed',name='숙소에서 출발',sheet='키라 < 리얼브이켓 in 간사이 > 9시 출발'),
  L('hotel','atc',[W('hotel','honC','혼마치역'),T('chuo','혼마치','코스모스퀘어',15,'chuo_honmachi_cosmo'),T('nt','코스모스퀘어','트레이드센터마에',2,'nt_cosmo_trade'),Z('trade','atc','행사장 10층',5)],290,37,tips=['09:10에 타면 트레이드센터마에역에 09:32에 닿아요. 놓쳐도 6분 뒤에 또 있어요.']),
  S('ev','atc','12:00','fixed',name='리얼 브이켓 in 간사이',line='12:00~18:00, ATC 10층',sheet='ATC홀 10F 행사 운영시간 12:00 ~ 18:00 / 3명 티켓 무료',more=['출전자 반입과 입장 시간은 주최 측이 보낸 안내를 따르세요.'])]),
 dict(who=EV,label='나머지 다섯 명, 해유관과 대관람차',items=[
  S('go23b','hotel','11:20','suggest',est=1,name='숙소에서 출발'),
  L('hotel','tonteki',[W('hotel','tonteki','돈테키 가게')]),
  S('tt','tonteki','11:30',est=1,name='돈테키 점심',sheet='돈테키 밥집추천',more=['여는 시간에 맞추면 기다리지 않고 앉기 쉬워요.','시트에는 23일 돈테키라고만 적혀 있어요. 저녁에 스시가 있어서 점심으로 넣었어요. 키라까지 함께 가려면 스시 대신 저녁(17:30부터)에 가세요.']),
  L('tonteki','kaiyu',[W('tonteki','honC','혼마치역'),T('chuo','혼마치','오사카코',12,'chuo_osakako_honmachi~','갈아타지 않아요. 1번 출구로 나가세요.'),W('osakako','kaiyu','해유관',6)],240),
  S('ky23','kaiyu','13:00',est=1,name='해유관',sheet='윤키라 노동하는동안 해유관 / 대관람차 구경 추천 행사장이랑 가까운 관광지'),
  L('kaiyu','wheel',[W('kaiyu','wheel','대관람차')]),
  S('wh','wheel','15:10',est=1,name='대관람차',sheet='해유관 / 대관람차 구경 추천'),
  L('wheel','atc',[W('wheel','osakako','오사카코역'),T('chuo','오사카코','코스모스퀘어',3,'chuo_cosmo_osakako~'),T('nt','코스모스퀘어','트레이드센터마에',2,'nt_cosmo_trade'),Z('trade','atc','행사장 10층',5)],190,20,tips=['표가 없는 두 명은 오사카코역에서 주오선을 타고 혼마치에서 미도스지선으로 갈아타 난바로 가세요.']),
  S('ev2','atc','16:00','maybe',est=1,name='행사장 들르기',line='입장권 있는 세 명만. 나머지는 난바로',sheet='3명 티켓 무료',more=['표가 없으면 난바에서 쉬거나 구경하다가 19:45에 간코 스시 앞에서 만나요.','한 사람이 표를 여러 장 받았다면 LivePocket의 「분배」로 각자 휴대폰에 보내 두세요.'])]),
 dict(who='all',label='다 같이 저녁',items=[
  L('atc','sushi',[Z('atc','trade','트레이드센터마에역',5),T('nt','트레이드센터마에','코스모스퀘어',2,'nt_cosmo_trade~'),T('chuo','코스모스퀘어','혼마치',15,'chuo_honmachi_cosmo~'),X('미도스지선 승강장',4),T('mido','혼마치','난바',3,'mido_namba_honmachi~'),W('nambaM','sushi','간코 스시')],290,50,dep='18:50',tips=['행사는 18:00에 끝나요. 키라가 부스를 치우는 동안 먼저 난바로 가 있어도 돼요.']),
  S('su','sushi','19:45','suggest',est=1,name='스시',line='간코 스시 도톤보리점',sheet='스시 먹고싶다',more=['행사는 18:00에 끝나고 출전자는 부스를 치워야 해요. 키라가 나올 수 있는 시각에 50분을 더해 예약하세요.','가게는 시트에 없어서 여섯 명 예약이 되는 곳으로 넣었어요. 다른 후보는 「먹을 곳」에 있어요.']),
  L('sushi','hotel',NAMBA_HOME('sushi'),190),
  S('hm23','hotel',None,name='숙소로 돌아가기')])])

KY=['kira','ttolbok','jeopeol','ppanggyu','silde']
d24=dict(id='24',date='2027-01-24',dow='일',short='교토',title='교토 하루',summary='후시미이나리부터 북쪽으로 올라가며 보고, 저녁은 숙소 근처에서 야키니쿠예요.',wx='이맘때 교토는 낮 9도, 새벽 1~2도쯤이에요. 해는 17:17에 져요.',
 focus=['inari','kiyomizu','yasaka','nishiki','hill'],
 by=dict(anso=dict(title='낮에는 자유 시간',summary='저녁 7시에 숙소 근처에서 다 같이 야키니쿠를 먹어요.',wx='이맘때 오사카는 낮 9도, 새벽 3도쯤이에요. 해는 17:19에 져요.',at=OSAKA)),at=['교토',35.01,135.77],
 alerts=[dict(text='시트에는 「교토」라고만 적혀 있어서 가는 곳과 시간은 모두 추천이에요.',who=KY)],
 blocks=[
 dict(who=KY,label='키라, 똘복, 저펄, 빵규, 실데',items=[
  S('go24','hotel','08:20',est=1,name='숙소에서 출발',sheet='키라, 똘복, 저펄, 빵규, 실데 < 교토 >'),
  L('hotel','inari',[to_hon(),T('mido','혼마치','요도야바시',2,'mido_yodo_honmachi~','08:30 출발'),X('게이한 승강장',4),T('keihan','요도야바시','후시미이나리',50,'keihan_yodo_fushimi','08:37에 3번 승강장에서 떠나는 특급을 타고, 단바바시에서 09:20 준급(데마치야나기행)으로 갈아타요. 놓치면 다음 준급이나 보통을 타세요. 특급은 후시미이나리에 서지 않아요. 갈아탈 시간이 3분이라 다섯 명이 붙어 다니세요.'),W('inariK','inari','후시미이나리 신사')],670,66,tips=['게이한은 ICOCA나 표로 타세요. 컨택리스 카드가 되는지는 확인하지 못했어요.']),
  S('in24','inari','09:35','suggest',est=1,line='90분쯤, 요츠츠지까지',more=['10시가 넘으면 많이 붐벼요. 시간이 모자라면 신이케 연못에서 돌아오세요.']),
  L('inari','hill',[W('inari','inariK','후시미이나리역'),T('keihan','후시미이나리','기요미즈고조',7,'keihan_fushimi_gojo','10분마다 있어요.'),W('gojo','hill','기요미즈자카')],240,tips=['게이한은 ICOCA나 표로 타세요. 컨택리스 카드가 되는지는 확인하지 못했어요.']),
  S('lu24','hill','11:45','suggest',est=1),
  L('hill','kiyomizu',[W('hill','kiyomizu','기요미즈데라')]),
  S('kz24','kiyomizu','13:00','suggest',est=1),
  L('kiyomizu','sannen',[W('kiyomizu','sannen','산넨자카')]),
  S('sn24','sannen','14:00','suggest',est=1),
  L('sannen','chionin',[W('sannen','chionin','지온인')]),
  S('ci24','chionin','15:00','suggest',est=1,line='시간이 밀리면 가장 먼저 뺄 곳'),
  L('chionin','yasaka',[W('chionin','yasaka','야사카 신사')]),
  S('ya24','yasaka','15:40','suggest',est=1),
  L('yasaka','nishiki',[W('yasaka','nishiki','니시키 시장')]),
  S('ni24','nishiki','16:20','suggest',est=1),
  L('nishiki','gyujiro',[W('nishiki','kawara','교토카와라마치역'),T('hankyu','교토카와라마치','오사카우메다',43,'hankyu_kawara_umeda','17:20 출발 특급. 18:00에 타면 저녁 예약이 빠듯해요.'),W('umedaH','umedaM','미도스지선 우메다역'),T('mido','우메다','혼마치',4,'mido_umeda_honmachi'),W('honM','gyujiro','규지로')],600,74,dep='17:10')]),
 dict(who=['anso'],label='안소',note='시트에 안소의 24일 낮 일정은 비어 있어요. 저녁은 숙소 근처라 같이 먹는 걸로 넣어 두었어요.',items=[
  S('go24a','hotel','18:50','suggest',est=1,name='숙소에서 출발'),L('hotel','gyujiro',[W('hotel','gyujiro','규지로')])]),
 dict(who='all',label='다 같이 저녁',items=[
  S('yk','gyujiro','19:00','suggest',est=1,name='야키니쿠',line='규지로 혼마치점',sheet='야끼니쿠 조지고싶다',more=['가게는 시트에 없어서 숙소에서 걸어갈 수 있는 곳으로 넣었어요. 다른 후보는 「먹을 곳」에 있어요.']),
  L('gyujiro','hotel',[W('gyujiro','hotel','숙소')]),
  S('hm24','hotel',None,name='숙소로 돌아가기')])])

NOS=['anso','jeopeol','kira','ttolbok','ppanggyu']
d25=dict(id='25',date='2027-01-25',dow='월',short='시내',title='라멘, 오사카성, 시장, 덴덴타운',summary='신사이바시에서 시작해 오사카성을 보고 남쪽으로 내려와요.',wx='이맘때 오사카는 낮 9도, 새벽 3도쯤이에요. 해는 17:20에 져요.',
 alerts=[dict(text='치이카와 라멘은 입장권이 있어야 들어가요. 12월 23일에 보니 11:00 표는 매진이고 11:30 표는 남아 있었어요. 아직이라면 지금 받으세요.',until='2027-01-23'),
  dict(text='입장권 QR과 여권 원본을 챙기세요. 표에 적힌 시각부터 20분 안에 파르코 지하 2층 줄에 서야 해요.',**{'from':'2027-01-24'})],
 blocks=[dict(who='all',items=[
  S('go25','hotel','10:40','suggest',est=1,name='숙소에서 출발'),
  L('hotel','ramen',[W('hotel','ramen','신사이바시 파르코')]),
  S('rm','ramen','11:00','fixed',who=NOS,name='치이카와 라멘',line='파르코 지하 2층',sheet='< 치이카와 라멘 > 11:00~ ( 실데 11:30) 파르코 신바이바시점 B2F'),
  S('rm2','ramen','11:30','fixed',who=['silde'],name='치이카와 라멘, 실데 표',line='파르코 지하 2층',sheet='( 실데 11:30)'),
  L('ramen','castle',[W('ramen','shinsai','신사이바시역'),T('mido','신사이바시','혼마치',2,'mido_honmachi_shinsai~'),X('주오선 승강장',4),T('chuo','혼마치','다니마치욘초메',3,'chuo_honmachi_tani4'),W('tani4','castle','천수각')],190),
  S('cs','castle','13:30',est=1,name='오사카성',sheet='오사카 성'),
  L('castle','kuromon',[W('castle','tani4','다니마치욘초메역'),T('chuo','다니마치욘초메','사카이스지혼마치',2,'chuo_tani4_sakaisuji'),X('사카이스지선 승강장',3),T('sakai','사카이스지혼마치','닛폰바시',4,'sakai_honmachi_nipponbashi'),W('nippon','kuromon','구로몬 시장')],190),
  S('km','kuromon','15:45',est=1,name='구로몬 시장',sheet='구로몬 시장(일본판 광장시장)',more=['17시가 지나면 닫는 가게가 늘어요.']),
  L('kuromon','denden',[W('kuromon','denden','덴덴타운')]),
  S('dd','denden','17:00',est=1,name='덴덴타운',sheet='오타쿠들 덴덴타운 좋아하는데 갈꺼면 이날'),
  L('denden','hotel',[W('denden','ebisu','에비스초역'),T('sakai','에비스초','사카이스지혼마치',5,'sakai_ebisu_honmachi'),X('주오선 승강장',3),T('chuo','사카이스지혼마치','혼마치',2,'chuo_honmachi_sakaisuji~'),W('honC','hotel','숙소')],240),
  S('hm25','hotel',None,name='숙소로 돌아가기',more=['다음 날 체크아웃이 10시예요. 짐을 미리 싸 두세요.'])])])

T1=['jeopeol','anso']
d26=dict(id='26',date='2027-01-26',dow='화',short='나라',title='나라 들렀다가 집으로',summary='체크아웃하고 바로 나라로 가요. 점심 먹고 사슴을 보고 공항으로 나눠 가요.',wx='이맘때 나라는 낮 8도, 새벽 0~1도예요. 오사카보다 추워요.',at=['나라',34.68,135.83],
 focus=['nara_st','udon','park','todaiji'],
 alerts=[dict(text='제주항공 네 명은 공원에서 12:40에 나와 나라에서 13:06 기차를 타세요. 간사이 2터미널 수속이 16:00에 끝나요. 13:26 기차가 마지막이에요.',who=JEJU),
  dict(text='시트에는 키라와 똘복만 13시 출발로 적혀 있지만, 빵규와 실데도 같은 비행기예요. 넷이 함께 나와야 해요.',who=JEJU),
  dict(text='10시에 나서면 점심이 35분, 사슴 볼 시간이 25분쯤이에요. 9시 15분에 체크아웃하면 09:38 기차로 10:13에 나라에 닿아서 한 시간쯤 여유가 생겨요. 놓치면 09:46 기차가 10:24에 닿아요.')],
 blocks=[
 dict(who='all',items=[
  S('co','hotel','10:00','fixed',name='숙소 체크아웃',sheet='10:00 호텔 체크아웃',more=['캐리어를 가지고 나와야 해요. 호텔에 맡기면 다시 들르느라 30분쯤 더 걸려요.']),
  L('hotel','nara_st',[to_hon(),T('mido','혼마치','난바',3,'mido_namba_honmachi~'),X('긴테쓰 오사카난바역',8),T('kintetsu','오사카난바','긴테쓰나라',35,'kintetsu_namba_nara','10:34 쾌속급행이 11:09에 닿아요. 일찍 왔다면 10:22 급행(11:03 도착)을 타세요. 10:32 야마토사이다이지행은 나라까지 안 가니 타지 마세요. 특급권은 필요 없어요.')],870,69,note='기다리는 시간까지'),
  S('ls','nara_st','11:10','suggest',est=1,name='긴테쓰나라역에 짐 맡기기'),
  L('nara_st','udon',[W('nara_st','udon','상점가 안 우동집')]),
  S('ud','udon','11:30',est=1,name='점심, 우동',line='무기노쿠라. 돈카쓰집과 둘 중 한 곳',sheet='사슴공원 주변 추천 밥집 / 우동'),
  S('kt','katsu','11:30',est=1,name='점심, 돈카쓰',line='간코 나라점. 우동집과 둘 중 한 곳',sheet='사슴공원 주변 추천 밥집 / 돈까스'),
  L('katsu','park',[W('katsu','park','고후쿠지 동쪽')],dep='12:05'),
  S('pk','park','12:15',est=1,name='나라공원 사슴',line='제주항공 네 명은 12:40까지',sheet='바로 나라공원 ㄱㄱ / 나라 사슴공원')]),
 dict(who=JEJU,label='키라, 똘복, 빵규, 실데, 간사이 2터미널로',items=[
  L('park','nara_st',[W('park','nara_st','긴테쓰나라역')],dep='12:40',tips=['역에 닿으면 로커에서 짐부터 찾으세요.']),
  S('dn7','nara_st','13:06',name='기차로 나라 출발',line='12:55까지 짐을 찾으세요. 13:26 기차가 마지막이에요',sheet='키라 똘복 나라 사슴공원 나라에서 오후1시 출발 ( 공항까지 1시간 30분 ~ 2시간 )',more=['버스로 가려면 9시 15분쯤 체크아웃하세요. 긴테쓰나라역 12:44 기차로 야마토사이다이지역(12:49)에 가서, 남쪽 출구 11번 승강장에서 13:00 버스를 타요. 2터미널에 14:34에 바로 내려요. 2,400엔이고 미리 예약하는 게 안전해요. 자리가 남으면 당일 12:00까지 예약할 수 있어요.']),
  L('nara_st','kix2',[T('kintetsu','긴테쓰나라','오사카난바',39,'kintetsu_namba_nara~','13:06에 떠나는 오사카난바행 급행이에요.'),W('nambaK','nambaN','난카이 난바역',8),T('nankai','난바','간사이공항',44,'nankai_kix_namba~','14:52 도착. 「공항급행」을 타세요.'),D('shuttle','b_kix_t2',[135.24204,34.436246],ST['t2bus'],'에어로플라자 1층','2터미널',9)],1650,125,note='기다리는 시간까지'),
  S('fk7','kix2','15:10',est=1,name='간사이 2터미널 도착',line='면세 확인, 그다음 짐 부치기. 수속은 16:00까지',more=['면세로 산 것이 있으면 짐을 부치기 전에 확인받으세요. 2터미널에는 단말기가 네 대뿐이에요. 출발 로비에서 면세 전용 와이파이에 연결하면 Visit Japan Web으로 휴대폰에서도 확인받을 수 있어요. 빨간 판정이 나오면 세관 검사 장소에 물건을 보여 주세요.']),
  S('h7','kix2','17:00','fixed',air=1,name='간사이 2터미널에서 출발',line='제주항공 7C1394, 수속은 16:00까지',more=['모바일 탑승권은 전날 17:00부터 받을 수 있어요. 나라로 가기 전에 받아 두세요.'],sheet='키라, 똘복, 빵규, 실데 < 제주항공 17:00 > 간사이 2터미널'),
  fly('7c','7C1394','kix2','icn1',130),
  S('ar7','icn1','19:10',name='인천 1터미널 도착')]),
 dict(who=T1,label='저펄, 안소, 간사이 1터미널로',items=[
  L('park','todaiji',[W('park','todaiji','도다이지')],dep='12:45'),
  S('td','todaiji','13:05','suggest',est=1,name='도다이지 대불전',line='비행기가 한 시간 늦어서 더 볼 수 있어요'),
  L('todaiji','nara_st',[W('todaiji','nara_st','긴테쓰나라역')],dep='13:35',tips=['역에 닿으면 로커에서 짐부터 찾으세요.']),
  S('dn1','nara_st','14:06',name='기차로 나라 출발',line='14:00까지 짐을 찾으세요. 14:26 기차가 마지막이에요'),
  L('nara_st','kix1',[T('kintetsu','긴테쓰나라','오사카난바',39,'kintetsu_namba_nara~','14:06에 떠나는 오사카난바행 급행이에요.'),W('nambaK','nambaN','난카이 난바역',8),T('nankai','난바','간사이공항',44,'nankai_kix_namba~','15:52 도착. 「공항급행」을 타세요.'),Z('kixS','kix1','1터미널',5)],1650,114,note='기다리는 시간까지'),
  S('fk1','kix1','16:00',est=1,name='간사이 1터미널 도착',line='면세 확인, 그다음 짐 부치기',more=['에어서울 카운터는 4층 A예요. 15:50~17:10에 열어요.','대한항공 수속은 17:10에 끝나요.']),
  S('hrs','kix1','18:00','fixed',air=1,who=['jeopeol'],name='저펄 출발',line='에어서울 RS382',sheet='저펄 < 에어서울 18:00 > 간사이 1터미널'),
  S('hke','kix1','18:10','fixed',air=1,who=['anso'],name='안소 출발',line='대한항공 KE726',sheet='안소 < 대한항공 18:10 > 간사이 1터미널'),
  {**fly('rs','RS382','kix1','icn2',125),'who':['jeopeol']},{**fly('ke','KE726','kix1','icn2',135),'who':['anso']},
  S('arr','icn2','20:05',who=['jeopeol'],name='저펄, 인천 2터미널 도착'),S('ark','icn2','20:25',who=['anso'],name='안소, 인천 2터미널 도착')])])

def item(p,why,kind='plan',mood=None): return {k:v for k,v in dict(p=p,kind=kind,why=why,mood=mood).items() if v}
FOOD=[
 dict(title='시트에 적어 둔 곳',note='시트의 구글 지도 핀 그대로예요.',items=[
  item('kushi','22일 저녁. 여섯 명이 한 번에 앉을 수 있는 큰 쿠시카츠집이에요.',mood='night'),item('tonteki','23일. 점심으로 넣어 두었지만 저녁(17:30부터)도 열어요. 숙소에서 걸어서 4분이에요.'),item('ramen','25일 11:00. 만화 속 라멘집을 그대로 옮긴 가게예요.'),
  item('kuromon','25일 오후. 해산물과 꼬치를 하나씩 사 먹는 시장이에요.'),item('udon','26일 점심. 직접 뽑은 면을 쓰는 우동집이에요.'),item('katsu','26일 점심. 우동집 바로 옆이라 줄을 보고 골라도 돼요.')]),
 dict(title='스시 후보',note='시트에 「스시 먹고싶다」라고만 적혀 있어서 골라 봤어요. 일정에는 첫 번째 가게를 넣었어요.',items=[
  item('sushi','여섯 명 온라인 예약이 되는 도톤보리 스시집이에요.','suggest','night'),item('chojiro','한 접시씩 골라 먹는 회전초밥이에요. 여섯 명 방이 있지만 기다릴 수 있어요.','suggest','night'),item('owest','행사장 건물 안에 있어서 이동이 없어요. 회와 해산물 덮밥이 중심이에요.','suggest','night')]),
 dict(title='야키니쿠 후보',note='시트에 「야끼니쿠 조지고싶다」라고 적혀 있어요. 일정에는 첫 번째 가게를 넣었어요.',items=[
  item('gyujiro','교토에서 돌아와 숙소 근처에서 바로 먹을 수 있어요.','suggest','night'),item('rikimaru','난바에 있는 무한리필이에요. 값이 가장 싸요.','suggest','night'),item('matsu','마쓰사카규 전문점이에요. 비싸지만 방이 있어요.','suggest','night')])]

FLY=dict(note='시각은 모두 현지 시각이에요. 도착 시각은 예약 확인서로 한 번 더 맞춰 보세요.',groups=[
 dict(who=['anso'],f=[dict(d='1월 22일 금',dep='07:20',**{'from':'인천 2터미널'},air='대한항공 KE729',arr='09:15',arrEst=1,to='간사이 1터미널',tip='06:20까지 수속을 끝내세요.'),dict(d='1월 26일 화',dep='18:10',**{'from':'간사이 1터미널'},air='대한항공 KE726',arr='20:25',to='인천 2터미널',tip='17:10까지 수속을 끝내세요.')]),
 dict(who=['jeopeol'],f=[dict(d='1월 22일 금',dep='13:10',**{'from':'인천 2터미널'},air='에어서울 RS353',arr='15:00',arrEst=1,to='간사이 1터미널',tip='카운터는 12:10에 닫아요.'),dict(d='1월 26일 화',dep='18:00',**{'from':'간사이 1터미널'},air='에어서울 RS382',arr='20:05',to='인천 2터미널',tip='4층 A 카운터가 15:50~17:10에 열어요. 17:00 전에 끝내면 안전해요.')]),
 dict(who=JEJU,f=[dict(d='1월 22일 금',dep='14:10',**{'from':'인천 1터미널'},air='제주항공 7C1393',arr='16:00',arrEst=1,to='간사이 2터미널',tip='13:10까지 수속을 끝내세요. 탑승구가 100번대면 셔틀트레인을 타요.'),dict(d='1월 26일 화',dep='17:00',**{'from':'간사이 2터미널'},air='제주항공 7C1394',arr='19:10',to='인천 1터미널',tip='16:00까지 수속을 끝내세요. 모바일 체크인은 15:30까지 돼요.')])],
 extra=[dict(h='간사이공항은 터미널이 둘이에요',t='전철역은 1터미널 쪽에만 있어요. 제주항공이 쓰는 2터미널은 역 옆 에어로플라자 1층에서 무료 셔틀버스로 7~9분 걸려요. 걷고 기다리는 시간까지 15~20분을 잡으세요.'),
  dict(h='면세품은 짐 부치기 전에 확인받아요',t='2026년 11월부터 가게에서는 세금까지 내고, 출국할 때 공항에서 돌려받아요. 출발 로비 단말기에 여권을 대서 확인한 다음 짐을 부치세요. 먼저 부치면 환급을 못 받을 수 있어요. 2터미널에는 단말기가 네 대뿐이에요. 출발 로비에서 면세 전용 와이파이에 연결하면 Visit Japan Web으로 휴대폰에서도 확인받을 수 있어요.'),
  dict(h='보조배터리는 들고 타요',t='한 사람에 두 개까지고, 부치는 짐에는 넣을 수 없어요. 비행기 안에서는 쓰지도 충전하지도 못해요. 용량이 적힌 20,000mAh 이하를 가져가면 안전해요.'),
  dict(h='편명이 바뀌었어요',t='에어서울 오사카편은 2026년 10월에 RS713, RS716에서 RS353, RS382로 바뀌었어요. 예전 번호로 찾으면 안 나와요.')])

PREP=[
 dict(id='ramen',t='치이카와 라멘 입장권 받기',s='11:00 표는 매진, 11:30 표는 남아 있었어요 (12월 23일 확인). 접수는 1월 23일 23:59까지고, 받으면 바꾸거나 취소할 수 없어요. 여권과 같은 이름으로 신청하세요.',u='https://livepocket.jp/e/67mki',ul='1월 25일 입장권 페이지',until='2027-01-23'),
 dict(id='vket',t='행사 표에 적힌 입장 시간 확인하기',s='무료 표는 15:00부터 들어가는 시간대예요. 출전자용 참가증이라면 다른 사람에게 넘길 수 없어요. 어떤 표인지 미리 확인하세요.',u='https://vrkansai.com/visitors/',ul='행사 안내'),
 dict(id='vjw',t='Visit Japan Web 등록하기',s='입국 심사와 세관 신고를 QR로 끝내요. 한 사람에 하나씩 필요해요. 돌아올 때 면세 확인에도 쓰니 로그인해 두세요. 1월 20일 01:00~04:00은 점검이에요.',u='https://services.digital.go.jp/visit-japan-web/',ul='Visit Japan Web'),
 dict(id='haruka',t='하루카 할인권 사기',s='간사이공항에서 교토까지 2,700엔이에요. 일본에 도착한 뒤에는 살 수 없어요. QR 표는 인터넷이 돼야 열리니 로밍이나 eSIM도 준비하세요.',u='https://www.westjr.co.jp/global/kr/ticket/westqr/haruka',ul='JR 서일본 안내',who=['anso']),
 dict(id='kbus',t='22일 교토 버스 예약하기',s='교토역에서 12:35에 출발하는 기요미즈데라 라인이에요. 비행기가 늦을 수 있으니 입국한 뒤에 예약하세요.',u='https://www.keihanbus.jp/kiyomizudera_temple_line/',ul='버스 안내',who=['anso']),
 dict(id='kushi',t='22일 쿠시카츠 예약하기',s='19:20쯤 여섯 명. 15분 넘게 늦으면 취소될 수 있어요.',u='https://booking.ebica.jp/webrsv/search/e014219401/38089?isfixshop=true',ul='잇토쿠 예약'),
 dict(id='cruise',t='리버 크루즈 탈지 정하기',s='탄다면 21:00 막배를 웹에서 예약하세요. 12월 23일에는 모든 배에 여섯 자리 넘게 남아 있었어요. 산 뒤에는 바꾸거나 환불할 수 없어요.',u='https://www.ipponmatsu.co.jp/cruise/tombori.html',ul='리버 크루즈 안내'),
 dict(id='kaiyu',t='23일 해유관 표 사기',s='1월 23일 표는 12월 24일부터 팔아요. 들어가는 시간을 정하는 표이고 13:00쯤이 일정과 맞아요. 같은 값의 날짜와 시간으로 두 번까지 바꿀 수 있어요. 가짜 판매 사이트가 있으니 공식 사이트에서 사세요.',u='https://www.kaiyukan.com/info/ticket/kaiyukan/',ul='해유관 표 안내',who=EV),
 dict(id='wheel',t='대관람차가 그날 도는지 확인하기',s='전화 06-6576-6222',who=EV),
 dict(id='sushi',t='23일 스시집 정하고 예약하기',s='키라가 행사장에서 나올 수 있는 시각에 50분을 더해 예약하세요. 「먹을 곳」에 후보가 세 곳 있고, 오웨스트는 행사장 건물 안이라 이동이 없어요.'),
 dict(id='yakiniku',t='24일 야키니쿠집 정하고 예약하기',s='규지로는 1월 24일 자리가 남아 있었어요 (12월 23일 확인).',u='https://gyujiro-honmachi.owst.jp/',ul='규지로 예약'),
 dict(id='nara',t='26일 공항까지 기차로 갈지 버스로 갈지 정하기',s='기차라면 13:06에 나라를 떠나요. 버스는 2터미널에 14:34에 바로 내리지만, 타려면 9시 15분쯤 체크아웃해야 해요. 버스 예약은 12월 26일 09:00부터 열려요. 자리가 남으면 당일 12:00까지 받지만 전날까지 끝내는 게 안전해요.',u='https://www.narakotsu.co.jp/limousine/nara_kanku/',ul='나라 공항버스',who=JEJU),
 dict(id='card',t='교통 결제 수단 준비하기',s='지하철, 난카이, 긴테쓰, 한큐는 컨택리스 카드를 찍고 타요. 게이한은 되는지 확인하지 못했고 JR은 안 될 수 있으니, 교토에 가는 날은 ICOCA나 표를 쓰세요. 아이폰은 지갑 앱에서 ICOCA를 만들 수 있어요.',u='https://www.westjr.co.jp/global/kr/howto/icoca/',ul='ICOCA 안내'),
 dict(id='coin',t='26일에 쓸 100엔 동전 모으기',s='긴테쓰나라역 로커용이에요. 한 사람에 10~15개쯤이요.'),
 dict(id='warm',t='따뜻한 옷과 편한 신발 챙기기',s='나라는 새벽에 0도 가까이 내려가고, 교토는 돌계단이 많아요.')]

INFO=[
 dict(h='돌아다닐 때',items=[
  dict(h='하루 승차권은 토요일에만 볼 만해요',t='지하철 1일권은 주말 620엔이에요. 23일은 여섯 명 모두 1일권이 이득이에요. 다른 날은 그때그때 내는 편이 싸요. 오사카 주유패스(3,500엔)는 오사카성이나 대관람차를 리버 크루즈와 같은 날 탈 때만 조금 이득이고, 크루즈는 그날 매표소에서 표로 바꿔야 해요.',u='https://subway.osakametro.co.jp/guide/page/enjoy-eco.php',ul='오사카메트로 1일권'),
  dict(h='막차',t='교토에서 돌아오는 마지막 열차는 23:29 교토역 출발이에요. 23시 전에 타는 게 안전해요.')]),
 dict(h='면세',items=[
  dict(h='2026년 11월부터 방식이 바뀌었어요',t='가게에서 여권을 보여 주고 세금까지 낸 다음, 공항에서 확인받고 돌려받아요. 한 가게에서 세금을 뺀 값이 5,000엔 이상이어야 해요.',u='https://www.mlit.go.jp/kankocho/tax-free/page01_000001_00019.html',ul='일본 관광청 안내'),
  dict(h='먹을 것은 따로 계산해요',t='영수증 하나에서 물건 하나라도 먹거나 쓰면 그 영수증은 전부 환급이 안 돼요.'),
  dict(h='현금보다 카드로 받는 게 나아요',t='돈키호테는 환급 수수료가 없어요. 현금은 출국 심사를 지난 뒤 기계에서 받고 수수료가 붙어요.')]),
 dict(h='급할 때',items=[
  dict(h='긴급 전화',t='경찰은 110, 구급차와 소방은 119예요. 휴대폰으로도 바로 걸려요.'),
  dict(h='주오사카 대한민국 총영사관',t='여권을 잃어버리면 여기로 연락하세요. 평일 낮은 06-4256-2345, 그 밖의 시간은 090-3050-0746이에요. 영사안전콜센터 +82-2-3210-0404는 24시간 받아요.',u='https://overseas.mofa.go.kr/jp-osaka-ko/index.do',ul='총영사관')])]

for d in (d22,d23,d24,d25,d26): # 예보가 나오면 앞 문장(기온)만 바꾸고 나머지는 남긴다
    d.setdefault('at',OSAKA)
    for x in (d,*d.get('by',{}).values()):
        a,_,b=x['wx'].partition('요. '); x['wx']=a+'요.' if b else a
        if b: x['wx2']=b
TRIP=dict(people=PEOPLE,lines=LINES,places=P,days=[d22,d23,d24,d25,d26],food=FOOD,fly=FLY,prep=PREP,info=INFO,
 checked='영업시간, 요금, 열차 시각은 2026년 12월 23일에 확인했어요. 바뀔 수 있으니 가기 전날 한 번 더 봐 주세요. 「쯤」이 붙은 시각은 짐작한 시간이에요.',
 offline=[[135.405,34.63,135.535,34.71],[135.745,34.96,135.79,35.01],[135.82,34.678,135.848,34.692],[135.225,34.428,135.25,34.442]])
if __name__=='__main__':
    json.dump(TRIP,open(OUT+'trip.json','w'),ensure_ascii=False,indent=1)
    json.dump(ROUTES,open(OUT+'routes.json','w'),separators=(',',':'))
    for k,m in sorted(_w.items()): print(f'{k:28s}{m:7.0f}m {round(m/75)}분')
    print(len(ROUTES),'routes',os.path.getsize(OUT+'routes.json')//1024,'KB;',os.path.getsize(OUT+'trip.json')//1024,'KB')
