# 오사카 여행 (2027년 1월 22일~26일)

여섯 명의 4박 5일 일정을 3D 지도로 보는 페이지입니다. 휴대폰과 PC에서 모두 열립니다.

https://walnut-house.github.io/osaka_travel/

## 볼 수 있는 것

- 날짜를 고르면 그날의 경로가 실제 선로와 길을 따라 지도에 그려집니다. 「하루 따라가기」를 누르면 순서대로 움직입니다.
- 이름을 고르면 그 사람의 일정만 남습니다.
- 이동을 누르면 노선, 걸리는 시간, 요금이 나옵니다. 장소를 누르면 영업시간, 요금, 예약 방법, 일본어 주소가 나옵니다.
- 점선 동그라미는 여행 시트에 없어서 넣은 추천입니다. 나머지는 시트에 적힌 내용입니다.
- 「준비」에서 지도를 받아 두면 인터넷이 안 될 때도 보입니다.

## 일정 고치기

일정은 `tools/build_data.py`에 있습니다. 고친 다음 아래를 실행하면 `data/`가 새로 만들어지고 검사까지 됩니다.

```sh
python3 tools/build_data.py && python3 tools/check_data.py
```

글자만 바꿀 때도 `data/trip.json`이 아니라 `tools/build_data.py`를 고칩니다. `data/`는 다시 만들 때 덮어씁니다.

내 컴퓨터에서 보려면 이 폴더에서 `python3 -m http.server`를 실행하고 `http://localhost:8000`을 엽니다.

- `?now=2027-01-25T10:30`을 주소에 붙이면 그 시각(일본 시각)에 연 것처럼 보입니다.

## 쓴 것

- 지도: [MapLibre GL JS](https://maplibre.org/), [OpenFreeMap](https://openfreemap.org/), © OpenStreetMap 기여자
- 걷는 길: [OSRM](https://routing.openstreetmap.de/), 선로: OpenStreetMap
- 미니어처: [three.js](https://threejs.org/)로 직접 만든 모형
- 날씨: [Open-Meteo](https://open-meteo.com/)
- 라이선스 파일은 `vendor/`에 있습니다.
