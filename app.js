import { buildStyle, applyMood } from './mapstyle.js';

const $ = (s, r = document) => r.querySelector(s);
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('osaka:' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('osaka:' + k, JSON.stringify(v)); } catch { /* 저장 막힘 */ } } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = matchMedia('(min-width: 900px), (min-width: 640px) and (max-height: 520px)');   // style.css와 같은 조건
let ml;   // 지도 라이브러리는 initMap에서 불러온다. 못 불러와도 일정은 보인다

async function getJSON(u) { for (let k = 0; ; k++) { try { const r = await fetch(u); if (!r.ok) throw new Error(r.status); return await r.json(); } catch (e) { if (k) throw e; await new Promise(r => setTimeout(r, 800)); } } }
const [TRIP, ROUTES] = await Promise.all(['data/trip.json', 'data/routes.json'].map(getJSON)).catch(e => {
  $('#body').innerHTML = '<section class="sec"><h2>일정을 불러오지 못했어요</h2><p>인터넷을 확인하고 다시 열어 주세요.</p><button type="button" class="act go">다시 열기</button></section>';
  $('#body button').onclick = () => location.reload(); throw e;
});
const { people: PEOPLE, lines: LINES, places: PLACES, days: DAYS } = TRIP;
const KIND = { fixed: '시간 확정', plan: '계획', maybe: '고민 중', suggest: '추천' };
const ALL = PEOPLE.map(p => p.id);

const S = { tab: 'plan', day: DAYS[0].id, who: store.get('who', 'all'), stop: null, leg: null, snap: 'half' };
if (S.who !== 'all' && !ALL.includes(S.who)) S.who = 'all';

/* ---------- 시간(일본 시각 기준) ---------- */
const testNow = new URLSearchParams(location.search).get('now');            // 점검용 ?now=2027-01-25T10:30
const jst = () => { const d = testNow ? new Date(testNow + ':00+09:00') : new Date(); return new Date(d.getTime() + 9 * 36e5); };
const ymd = d => d.toISOString().slice(0, 10), hm = d => d.toISOString().slice(11, 16);
const mins = t => { const [h, m] = t.split(':'); return h * 60 + +m; };
const moodAt = t => { const m = mins(t || '12:00'); return m >= 1065 || m < 360 ? 'night' : m >= 975 ? 'dusk' : 'day'; };

/* ---------- 화면에 쓸 일정 만들기 ---------- */
const mine = who => S.who === 'all' || !who || who === 'all' || who.includes(S.who);
function view(dayId) {
  const day = DAYS.find(d => d.id === dayId), stops = [], legs = [], blocks = [];
  for (const b of day.blocks) {
    if (!mine(b.who)) continue;
    const items = [];
    for (const it of b.items) {
      if (!mine(it.who)) continue;
      if (it.p) { const s = { ...PLACES[it.p], ...it, pid: it.p, n: stops.length + 1, b: b }, own = S.who !== 'all' && it.tw?.[S.who]; if (own) { s.t = own; s.est = 1; delete s.tt; } stops.push(s); items.push(s); }
      else { const l = { ...it, isLeg: true, i: legs.length }; legs.push(l); items.push(l); }
    }
    if (items.length || b.note) blocks.push({ ...b, items });
  }
  return { day, stops, legs, blocks };
}
let V = view(S.day);
const walky = l => l === 'walk';
const hex = c => /^#[0-9a-f]{3,8}$/i.test(c) ? c : '', color = l => hex(LINES[l]?.color) || '#526079', chipColor = l => hex(LINES[l]?.chip) || color(l);   // chip: 흰 글자를 얹는 바탕색
const mainLine = leg => leg ? (leg.steps.filter(s => !walky(s.l)).sort((a, b) => b.min - a.min)[0]?.l || 'walk') : null;
const total = leg => leg.min ?? leg.steps.reduce((a, s) => a + (s.min || 0), 0);
const dur = m => m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ' ' + m % 60 + '분' : ''}` : `${m}분`;
const yen = n => n.toLocaleString('ko-KR') + '엔';
const toks = who => `<span class="toks">${(who === 'all' ? ALL : who).map(id => { const p = PEOPLE.find(x => x.id === id); return `<span class="tok" title="${esc(p.name)}">${esc(p.name[0])}</span>`; }).join('')}</span>`;
const names = who => who === 'all' ? '모두' : who.map(id => PEOPLE.find(p => p.id === id).name).join(', ');
const whose = s => s.who || s.b.who, share = (x, y) => x === 'all' || y === 'all' || x.some(p => y.includes(p));
const brief = w => S.who !== 'all' || w === 'all' ? '' : ` (${names(w.slice(0, 1))}${w.length > 1 ? ` 외 ${w.length - 1}명` : ''})`;
const ro = w => { const c = (w.charCodeAt(w.length - 1) - 0xAC00) % 28; return w + (c > 0 && c !== 8 ? '으로' : '로'); };
const due = x => { const d = ymd(jst()); return (!x.from || d >= x.from) && (!x.until || d <= x.until); };   // 날짜가 지난 안내는 숨긴다
const gq = p => encodeURIComponent(p.q || `${p.ja || p.ko}`), gd = p => p.dq ? encodeURIComponent(p.dq) : gq(p);   // dq: 이름으로 못 찾는 곳의 좌표
const gdir = (a, b, mode) => `https://www.google.com/maps/dir/?api=1${a ? `&origin=${gd(a)}` : ''}&destination=${gd(b)}&travelmode=${mode}`;
const pin = p => p.g || `https://www.google.com/maps/search/?api=1&query=${p.near ? gq(p) : gd(p)}`;

/* ---------- 왼쪽(아래) 창 ---------- */
const body = $('#body'), panel = $('#panel');
function renderChrome() {
  $('#days').innerHTML = DAYS.map(d => `<button type="button" data-day="${esc(d.id)}" aria-current="${S.tab === 'plan' && d.id === S.day}" class="${d.date === ymd(jst()) ? 'today' : ''}"><b>${+d.id}일</b>${esc(d.dow)} ${esc(d.short)}</button>`).join('');
  $('#who').innerHTML = [{ id: 'all', name: '모두' }, ...PEOPLE].map(p => `<button type="button" data-who="${esc(p.id)}" aria-pressed="${S.who === p.id}">${esc(p.name)}</button>`).join('');
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.tab === S.tab));
}
const clock = s => s.tt || (s.t ? s.t + (s.est ? '쯤' : '') : '');
const timeHTML = s => s.t ? `<time class="${s.est || s.tt ? 'est' : ''}">${esc(clock(s))}</time>` : '';

// 앞뒤 정류는 같은 사람이 실제로 지나는 곳으로 고른다. 묶음이 갈리거나 합쳐지는 자리에서는 갈림 표시를 보여 준다.
const near = (s, d) => { const i = V.stops.indexOf(s); return (d > 0 ? V.stops.slice(i + 1) : V.stops.slice(0, i).reverse()).find(x => share(whose(x), whose(s))); };
function stepBtn(s, d) {
  const x = near(s, d); if (!x) return `<button type="button" disabled>${d < 0 ? '하루 시작' : '하루 끝'}</button>`;
  if (S.who === 'all' && s.b.who === 'all' && x.b.who !== 'all') { const bi = V.blocks.indexOf(V.blocks.find(b => b.items.includes(x))), k = V.blocks.filter((b, i) => b.who !== 'all' && b.items.length && (d > 0 ? i >= bi : i <= bi)).length; return `<button type="button" data-step="${d}" data-fork="${d > 0 ? bi : V.blocks.findIndex(b => b.who !== 'all')}">${d < 0 ? '▲ ' : ''}${['', '한', '두', '세'][k] || k} 팀${d < 0 ? '이 모여요' : '으로 나뉘어요 ▼'}</button>`; }
  return `<button type="button" data-step="${d}" data-goto="${esc(x.id)}">${d < 0 ? '◀ ' : ''}${esc(x.name || x.ko)}${d > 0 ? ' ▶' : ''}</button>`;
}
// 이름표 색은 이 정류에 오는 사람의 노선으로 칠한다(18:00 에어서울과 18:10 대한항공이 섞이지 않게).
function ownLeg(s, d) { const f = V.blocks.find(b => b.items.includes(s)).items, i = f.indexOf(s), r = d > 0 ? f.slice(i + 1) : f.slice(0, i).reverse(); return r.find(l => l.isLeg && (d > 0 ? l.a : l.b) === s.pid && (!l.who || !s.who || share(l.who, s.who))) || null; }
function signHTML() {
  const s = V.stops.find(x => x.id === S.stop), c0 = chipColor(mainLine(ownLeg(s, -1) || legInto(s))), c1 = chipColor(mainLine(ownLeg(s, 1) || legOut(s)));
  return `<div class="sign" style="--c0:${c0};--c1:${c1}"><div class="sign-in"><p class="t">${esc(clock(s)) || '시간 자유'}${whose(s) !== 'all' && S.who === 'all' ? ', ' + esc(names(whose(s))) : ''}</p><h2>${esc(s.ko)}</h2><p class="ja" lang="ja">${esc(s.ja || '')}</p></div>
  <div class="sign-band">${stepBtn(s, -1)}<i></i>${stepBtn(s, 1)}</div></div>`;
}
const itemsFlat = () => V.blocks.flatMap(b => b.items);
// 같은 묶음 안에서 바로 앞뒤 이동을 찾고, 묶음이 갈리거나 합쳐지는 자리면 앞(뒤) 묶음까지 본다.
function legInto(s) { const bi = V.blocks.findIndex(b => b.items.includes(s)), f = V.blocks[bi].items, i = f.indexOf(s); if (i) return f[i - 1].isLeg ? f[i - 1] : null; return V.blocks.slice(0, bi).flatMap(b => b.items.slice(-1)).find(l => l.isLeg && l.b === s.pid) || null; }
function legOut(s) { const bi = V.blocks.findIndex(b => b.items.includes(s)), f = V.blocks[bi].items, i = f.indexOf(s); if (i < f.length - 1) return f[i + 1].isLeg ? f[i + 1] : null; return V.blocks.slice(bi + 1).map(b => b.items[0]).find(l => l?.isLeg && l.a === s.pid) || null; }

const telHTML = t => `<a href="tel:+81${t.replace(/\D/g, '').slice(1)}">${esc(t)}</a>`;
function stopHTML(s) {
  const on = s.id === S.stop, inL = legInto(s), outL = legOut(s), cx = l => l ? (mainLine(l) === 'walk' ? 'transparent' : color(mainLine(l))) : 'transparent';
  const rows = [['영업', s.hours], ['요금', s.price], ['예약', s.book], ['전화', s.tel && telHTML(s.tel), 1], ['주소', s.addr && `<span lang="ja">${esc(s.addr)}</span>`, 1]].filter(r => r[1]);
  return `<li class="stop ${esc(s.kind)} ${on ? 'on' : ''}" data-id="${esc(s.id)}" style="--c0:${cx(inL)};--c1:${cx(outL)}"><span class="n">${s.n}</span>
  <button type="button" data-stop="${esc(s.id)}" aria-expanded="${on}"><span class="h">${timeHTML(s)}<span class="nm">${esc(s.name || s.ko)}</span><span class="tag ${esc(s.kind)}">${KIND[s.kind]}</span>${s.who ? toks(s.who) : ''}</span>${s.line ? `<span class="s">${esc(s.line)}</span>` : ''}</button>
  ${on ? `<div class="more">${s.sheet ? `<p class="memo"><b>시트에 적힌 내용</b>${esc(s.sheet)}</p>` : ''}
    ${rows.length ? `<dl>${rows.map(([k, v, raw]) => `<dt>${k}</dt><dd>${raw ? v : esc(v)}</dd>`).join('')}</dl>` : ''}
    ${[...(s.tips || []), ...(s.more || [])].length ? `<ul>${[...(s.more || []), ...(s.tips || [])].map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
    <div class="acts"><a class="act go" target="_blank" rel="noopener" href="${esc(gdir(null, s, 'transit'))}">지금 위치에서 길찾기</a><a class="act" target="_blank" rel="noopener" href="${esc(pin(s))}">${s.near ? '근처 식당 찾기' : '구글 지도'}</a>${s.pid.startsWith('icn') ? '' : `<button type="button" class="act" data-card="${esc(s.pid)}">일본어로 보여 주기</button>`}</div>
    ${s.src?.length ? `<p class="src">확인한 곳: ${s.src.map(([t, u]) => `<a target="_blank" rel="noopener" href="${esc(u)}">${esc(t)}</a>`).join(', ')}</p>` : ''}</div>` : ''}</li>`;
}
function legHTML(l) {
  const on = S.leg === l.i, m = mainLine(l), a = PLACES[l.a], b = PLACES[l.b];
  const chip = s => walky(s.l) ? `<span class="ln walk">걷기 ${s.min}분</span>` : `<span class="ln" style="--c:${chipColor(s.l)}">${esc(LINES[s.l].name)}</span>`;
  return `<li class="leg ${m === 'walk' ? 'walk' : ''} ${on ? 'on' : ''}" style="--c:${color(m)}"><button type="button" data-leg="${l.i}" aria-expanded="${on}"><span class="steps">${l.steps.filter(s => !walky(s.l) || l.steps.length === 1 || s.min >= 8).map(chip).join('')}</span>${m === 'walk' && !l.dep ? '' : `<span class="sum">${l.dep ? `<b class="dep">${esc(l.dep)}에는 출발</b>` : ''}${m === 'walk' ? '' : `${l.dep ? ', ' : ''}<b>${dur(total(l))}</b>${l.fare ? ', ' + yen(l.fare) : ''}${l.note ? ' (' + esc(l.note) + ')' : ''}`}</span>`}</button>
  ${on ? `<ol>${l.steps.map(s => `<li style="--c:${walky(s.l) ? 'var(--rule)' : color(s.l)}">${walky(s.l) ? `걷기 ${s.min}분${s.to ? ', ' + esc(s.to) + '까지' : ''}` : `<b>${esc(LINES[s.l].name)}</b> ${esc(s.from)}에서 ${esc(s.to)}까지 ${s.min}분${s.dir ? `<br><b>${esc(s.dir)} 방면</b>` : ''}${s.tip ? `<br>${esc(s.tip)}` : ''}`}</li>`).join('')}</ol>${(l.tips || []).length ? `<ul class="s">${l.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${LINES[m]?.mode === 'air' ? '' : `<div class="acts"><a class="act go" target="_blank" rel="noopener" href="${esc(gdir(a, b, m === 'walk' ? 'walking' : 'transit'))}">${m === 'walk' ? '구글 지도로 걷는 길 보기' : '구글 지도로 시간표 보기'}</a></div>`}` : ''}</li>`;
}
const note = () => ({ ...V.day, ...(V.day.by?.[S.who] || {}) });   // 그날 따로 움직이는 사람에게는 그 사람 말로 보여 준다
function renderPlan() {
  panel.classList.toggle('has-stop', !!S.stop); const { blocks } = V, day = note(), hasSug = V.stops.some(s => s.kind === 'suggest'), split = S.who === 'all' && blocks.some(b => b.who !== 'all');
  body.innerHTML = `${S.stop ? signHTML() : ''}
  <div class="daynote"><strong>${esc(day.title)}</strong>${esc(day.summary)} <span class="wx"><span id="wx">${esc(day.wx)}</span> ${esc(day.wx2 || '')}</span></div>
  ${(day.alerts || []).filter(a => mine(a.who) && due(a)).map(a => `<p class="alert">${esc(a.text)}</p>`).join('')}
  ${split || hasSug ? `<p class="legend">${split ? '위에서 이름을 고르면 그 사람 일정만 보여요. ' : ''}${hasSug ? '점선 동그라미는 장소나 시간을 추천으로 채운 곳이에요. 마음대로 바꿔도 돼요.' : ''}</p>` : ''}
  ${blocks.map(b => `<section class="block">${b.label && S.who === 'all' ? `<h3>${toks(b.who)}${esc(b.label)}</h3>` : ''}${b.note ? `<p class="s bnote">${esc(b.note)}</p>` : ''}<ol class="line">${b.items.map(i => i.isLeg ? legHTML(i) : stopHTML(i)).join('')}</ol></section>`).join('')}`;
  weather();
}
const placeItem = f => { const p = PLACES[f.p]; return `<article class="item"><h3>${esc(p.ko)} <span class="tag ${esc(f.kind)}">${f.kind === 'suggest' ? '추천' : '시트에 있음'}</span></h3><p class="d">${esc(f.why)}</p><p>${[p.hours, p.price, p.book].filter(Boolean).map(esc).concat(p.tel ? telHTML(p.tel) : []).join('<br>')}</p><div class="acts"><button type="button" class="act go" data-see="${esc(f.p)}" data-mood="${esc(f.mood || 'day')}">지도에서 보기</button><a class="act" target="_blank" rel="noopener" href="${esc(pin(p))}">구글 지도</a><button type="button" class="act" data-card="${esc(f.p)}">일본어로 보여 주기</button></div>${p.src?.length ? `<p class="src">확인한 곳: ${p.src.map(([t, u]) => `<a target="_blank" rel="noopener" href="${esc(u)}">${esc(t)}</a>`).join(', ')}</p>` : ''}</article>`; };
function renderFood() { body.innerHTML = TRIP.food.map(g => `<section class="sec"><h2>${esc(g.title)}</h2><p>${esc(g.note)}</p>${g.items.map(placeItem).join('')}</section>`).join(''); }
function renderFly() {
  body.innerHTML = `<section class="sec"><h2>비행기</h2><p>${esc(TRIP.fly.note)}</p>${TRIP.fly.groups.filter(g => mine(g.who)).map(g => `<article class="pass"><header><span>${esc(names(g.who))}</span>${toks(g.who)}</header>${g.f.map(f => `<div class="flt"><div><span>${esc(f.d)}</span><b>${esc(f.dep)}</b><span>${esc(f.from)}</span></div><div class="air">${esc(f.air)}</div><div><span>${f.arrEst ? '도착 예정' : '도착'}</span><b>${esc(f.arr)}</b><span>${esc(f.to)}</span></div><p>${esc(f.tip)}</p></div>`).join('')}</article>`).join('')}</section>
  ${TRIP.fly.extra.map(x => `<section class="item"><h3>${esc(x.h)}</h3><p class="d">${esc(x.t)}</p></section>`).join('')}`;
}
function renderPrep() {
  const done = store.get('done', []);
  body.innerHTML = `<section class="sec"><h2>떠나기 전에 할 것</h2><p>체크는 이 기기에만 저장돼요.</p>${TRIP.prep.filter(c => mine(c.who) && due(c)).map(c => `<label class="chk"><input type="checkbox" value="${esc(c.id)}" ${done.includes(c.id) ? 'checked' : ''}><span>${esc(c.t)}${c.s ? `<small>${esc(c.s)}</small>` : ''}${c.u ? `<small><a target="_blank" rel="noopener" href="${esc(c.u)}">${esc(c.ul || '열기')}</a></small>` : ''}</span></label>`).join('')}</section>
  <section class="sec"><h2>인터넷이 안 될 때 쓸 지도 받기</h2><p>일정은 한 번 열면 인터넷 없이도 보여요. 지도까지 쓰려면 떠나기 며칠 전에 와이파이에서 받아 두세요.</p><button type="button" class="act go" id="btn-off">오사카·교토·나라 지도 받기</button><div class="prog" id="prog" hidden><i></i></div><p id="offmsg" aria-live="polite"></p></section>
  ${TRIP.info.map(x => `<section class="sec"><h2>${esc(x.h)}</h2>${x.items.map(i => `<div class="item"><h3>${esc(i.h)}</h3><p class="d">${esc(i.t)}</p>${i.u ? `<p><a target="_blank" rel="noopener" href="${esc(i.u)}">${esc(i.ul)}</a></p>` : ''}</div>`).join('')}</section>`).join('')}
  <p class="src" style="padding:18px 0">${esc(TRIP.checked)}</p>`;
}
function render() {
  const f = document.activeElement?.dataset, key = f && ['step', 'day', 'who', 'stop', 'leg'].find(k => f[k] != null), val = key && f[key];
  panel.classList.toggle('has-stop', S.tab === 'plan' && !!S.stop); renderChrome(); ({ plan: renderPlan, food: renderFood, fly: renderFly, prep: renderPrep })[S.tab]();
  if (key) document.querySelector(`[data-${key}="${val}"]`)?.focus({ preventScroll: true });   // 다시 그려도 키보드 위치를 잃지 않게
}

/* ---------- 지금/다음 ---------- */
let lastDay = ymd(jst());
function putNow(text, jump) {
  const box = $('#now'), b = $('button', box); if (!jump) { if (b || box.textContent !== text) box.textContent = text; return; }
  if (!b) { box.innerHTML = `<button type="button" data-jump="${jump}"></button>`; return putNow(text, jump); }
  b.dataset.jump = jump; if (b.textContent !== text) b.textContent = text;
}
// 다음에 할 일을 고른다. 기차나 비행기에 맞춰 나서야 하는 이동은 도착이 아니라 출발 시각으로 알린다.
function nowLine() {
  const n = jst(), today = ymd(n), last = DAYS.at(-1); if (today !== lastDay) { lastDay = today; renderChrome(); }
  if (today < DAYS[0].date) { putNow(`출발까지 ${Math.round((new Date(DAYS[0].date + 'T00:00:00Z') - new Date(today + 'T00:00:00Z')) / 864e5)}일`); return null; }
  if (today > last.date) { putNow('여행이 끝났어요'); return null; }
  const di = DAYS.findIndex(d => d.date === today), v = view(DAYS[di].id), id = v.day.id, t = mins(hm(n));
  const list = [...v.stops.filter(s => s.t).map(s => ({ t: mins(s.t), who: whose(s), stop: s.id, say: s.name || s.ko })),
    ...v.blocks.flatMap(b => b.items.filter(l => l.isLeg && l.dep).map(l => ({ t: mins(l.dep), who: l.who || b.who, leg: l.i, say: '출발' + (S.who === 'all' && b.who !== 'all' ? '' : ', ' + ro(PLACES[l.b].ko.replace(/ \(.*/, ''))) })))].sort((a, b) => a.t - b.t);
  const next = list.find(e => e.t > t);
  if (next) { putNow(`${dur(next.t - t)} 뒤 ${next.say}${brief(next.who)}`, next.leg != null ? `${id}/~${next.leg}` : `${id}/${next.stop}`); return { day: id, stop: next.stop, leg: next.leg, split: S.who === 'all' && next.who !== 'all' }; }
  const cur = v.stops.filter(s => s.t).sort((a, b) => mins(b.t) - mins(a.t))[0], home = v.legs.at(-1);
  if (di === DAYS.length - 1 || !cur || !home) { putNow('오늘 일정은 끝났어요'); return null; }
  if (t < Math.max(1260, mins(cur.t) + 30)) { putNow(`지금 ${cur.name || cur.ko}, 다음은 숙소`, `${id}/${cur.id}`); return { day: id, stop: cur.id }; }
  const morn = view(DAYS[di + 1].id).stops.filter(s => s.t).map(s => s.t).sort()[0];
  putNow(`숙소로 돌아가기, 내일은 ${morn}부터`, `${id}/~${home.i}`); return { day: id, leg: home.i };
}
const wxData = {};
async function weather() {
  const box = $('#wx'), day = V.day, left = (new Date(day.date) - Date.now()) / 864e5; if (left > 15 || left < -1) return;
  const [city, lat, lon] = note().at;
  try {
    wxData[city] ??= fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FTokyo&forecast_days=16`).then(r => r.json());
    const w = (await wxData[city]).daily, i = w.time.indexOf(day.date); if (i < 0 || !box?.isConnected || w.temperature_2m_max[i] == null) return;
    box.textContent = `${city} 예보는 최고 ${Math.round(w.temperature_2m_max[i])}도, 최저 ${Math.round(w.temperature_2m_min[i])}도, 비 올 확률 ${w.precipitation_probability_max[i] ?? '-'}%예요.`;
  } catch { delete wxData[city]; }
}

/* ---------- 지도 ---------- */
let map, marks = [], layer = null, mood = 'day', flat = false, playing = null, mapOK = false;
const short = () => innerHeight <= 520, colW = () => panel.offsetWidth;
function pad() {
  if (wide.matches) return { left: colW() + 95, right: short() ? 90 : 130, top: short() ? 80 : 120, bottom: short() ? 50 : 70 };
  const top = $('.top').offsetHeight + 46, bottom = Math.min(visible(), H() - snaps().half) + 58 + 60;   // 창을 끝까지 올렸을 때도 내린 뒤에 맞는 크기로
  return { left: 64, right: 72, top, bottom: Math.min(bottom, Math.max(0, innerHeight - 30 - top)) };
}
const geo = leg => leg.steps.map(s => ({ s, c: s.r ? ROUTES[s.r] : null })).filter(x => x.c);
function setMood(m) { if (m === mood || !mapOK) return; mood = m; applyMood(map, m); layer?.setMood(m); }
function drawDay() {
  if (!mapOK) return;
  const fs = V.legs.flatMap(l => geo(l).map(({ s, c }) => ({ type: 'Feature', properties: { leg: l.i, color: walky(s.l) ? '#3d4a63' : color(s.l), mode: LINES[s.l]?.mode || 'rail' }, geometry: { type: 'LineString', coordinates: c } })));
  map.getSource('routes').setData({ type: 'FeatureCollection', features: fs });
  marks.forEach(m => m.remove()); const seen = new Map();
  marks = V.stops.map(s => {
    const again = seen.get(s.pid); if (again) { again.ids.push(s.id); return null; }
    const e = el(`<div class="mk ${esc(s.kind)}" role="button" tabindex="0" aria-label="${esc(s.ko)} 보기"><span class="n">${s.n}</span><span class="l">${esc(s.name || s.ko)}</span></div>`);
    const mk = new ml.Marker({ element: e, anchor: 'top', offset: [0, -13] }).setLngLat(s.ll).addTo(map); Object.assign(mk, { s, ids: [s.id], e }); seen.set(s.pid, mk);
    e.addEventListener('click', ev => { ev.stopPropagation(); stopPlay(); const cur = mk.ids.indexOf(S.stop); select(mk.ids[(cur + 1) % mk.ids.length]); });
    e.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); stopPlay(); select(mk.ids[0]); } });
    return mk;
  }).filter(Boolean);
  paintSel();
}
// 열어 둔 이동의 양 끝 정류. 같은 공항이라도 그 비행기를 타는 사람의 정류로 고른다.
function legEnds(l) {
  const f = itemsFlat(), i = f.indexOf(l), w = l.who || V.blocks.find(b => b.items.includes(l)).who, ok = p => x => !x.isLeg && x.pid === p && share(whose(x), w);
  return [f.slice(0, i).reverse().find(ok(l.a)), f.slice(i + 1).find(ok(l.b))].filter(Boolean);
}
let shown = [];   // 지도에서 이름표를 먼저 보여 줄 정류
function paintSel() {
  if (!mapOK) return;
  const sel = V.stops.find(s => s.id === S.stop); shown = S.leg != null ? legEnds(V.legs[S.leg]) : sel ? [sel] : [];
  marks.forEach(m => { const t = m.now = shown.find(x => x.pid === m.s.pid) || m.s; m.e.classList.toggle('on', !!sel && m.s.pid === sel.pid); $('.n', m.e).textContent = t.n; $('.l', m.e).textContent = t.name || t.ko; m.e.setAttribute('aria-label', `${t.name || t.ko} 보기`); });
  const lit = S.leg ?? -1; for (const [id, a, b] of [['r-line', 5, 9], ['r-case', 9, 14], ['r-walk', 4, 6]]) map.setPaintProperty(id, 'line-width', ['case', ['==', ['get', 'leg'], lit], b, a]);
  map.setPaintProperty('r-line', 'line-opacity', lit < 0 ? 1 : ['case', ['==', ['get', 'leg'], lit], 1, 0.35]);
  declutter();
}
function declutter() { // 겹치는 이름표와 미니어처를 정리한다. 고른 곳이 먼저다.
  if (!mapOK) return;
  const sel = V.stops.find(s => s.id === S.stop)?.pid, first = shown.map(x => x.pid), legOn = S.leg != null, taken = [], items = [];
  const order = [...marks].sort((a, b) => first.includes(b.s.pid) - first.includes(a.s.pid) || (b.s.pr || 0) - (a.s.pr || 0));
  for (const m of order) {
    const p = map.project(m.s.ll), w = Math.min(m.s.pid === sel ? 220 : 130, ((m.now || m.s).name || m.s.ko).length * 12.5 + 14) / 2;
    const hit = legOn && !first.includes(m.s.pid) || taken.some(q => Math.abs(q.x - p.x) < q.w + w && Math.abs(q.y - p.y) < 30), near = taken.some(q => q.big && Math.hypot(q.x - p.x, q.y - p.y) < 50);
    m.e.classList.toggle('off', hit); m.e.classList.toggle('gone', taken.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 19)); if (!hit || !near) { if (m.s.model && !near) items.push({ model: m.s.model, lngLat: m.s.ll, px: m.s.pid === sel ? 92 : 58, rot: m.s.rot || 0 }); }
    if (!hit || (m.s.model && !near)) taken.push({ x: p.x, y: p.y, w: hit ? 20 : w, big: m.s.model && !near });
  }
  if (extra) items.push(extra);
  layer?.setItems(items);
}
let extra = null, seeMark = null;   // 「먹을 곳」에서 지도로 보낸 가게
function clearSee() { if (!extra && !seeMark) return; seeMark?.remove(); seeMark = null; extra = null; declutter(); }
const cam = o => calm ? map.jumpTo(o) : map.flyTo({ duration: 1500, essential: true, ...o });
// 지도에 이미 걸려 있는 여백을 빼고 모자란 만큼만 더한다(그냥 넘기면 여백이 두 번 들어가 화면에 안 맞는다).
function fit(b, o) { const now = map.getPadding(), want = pad(), padding = {}; for (const k in want) padding[k] = want[k] - (now[k] || 0); map.fitBounds(b, { ...o, padding }); }
function fitDay() {
  if (!mapOK) return; const b = new ml.LngLatBounds(); (V.day.focus || V.stops.map(s => s.pid)).forEach(p => V.stops.some(s => s.pid === p) && b.extend(PLACES[p].ll));
  if (b.isEmpty()) V.stops.forEach(s => b.extend(s.ll)); if (b.isEmpty()) return; fit(b, { pitch: flat ? 0 : 48, bearing: flat ? 0 : -14, maxZoom: 15.2, duration: calm ? 0 : 1400 });
}
function lookStop(s) { if (mapOK) cam({ center: s.ll, zoom: s.z || 15.7, pitch: flat ? 0 : 60, bearing: flat ? 0 : (s.br ?? 20), padding: pad() }); }
function lookLeg(l) { if (!mapOK) return; const b = new ml.LngLatBounds(); geo(l).forEach(x => x.c.forEach(c => b.extend(c))); if (b.isEmpty()) [l.a, l.b].forEach(p => b.extend(PLACES[p].ll)); fit(b, { pitch: flat ? 0 : 45, bearing: 0, maxZoom: 16, duration: calm ? 0 : 1300 }); }

async function initMap() {
  const fail = text => { const n = $('#mapnote'); n.hidden = false; n.textContent = text; $('#mapbar').hidden = true; };
  try { ml = await import('./vendor/maplibre-gl.mjs'); } catch { return fail('지도를 불러오지 못했어요. 인터넷을 확인하고 다시 열어 주세요. 일정은 그대로 볼 수 있어요.'); }
  try {
    map = new ml.Map({ locale: { 'Map.Title': '여행 지도', 'NavigationControl.ZoomIn': '확대', 'NavigationControl.ZoomOut': '축소', 'NavigationControl.ResetBearing': '끌어서 돌리기, 누르면 북쪽이 위로', 'GeolocateControl.FindMyLocation': '내 위치 보기', 'GeolocateControl.LocationNotAvailable': '위치를 알 수 없어요', 'AttributionControl.ToggleAttribution': '지도 출처 보기' }, container: 'map', style: buildStyle('day'), center: [135.5, 34.68], zoom: 10.5, pitch: 48, bearing: -14, maxPitch: 75, attributionControl: false, localIdeographFontFamily: '"IBM Plex Sans KR","Apple SD Gothic Neo","Hiragino Sans",sans-serif', canvasContextAttributes: { antialias: true } });
  } catch { return fail('이 기기에서는 3D 지도를 열 수 없어요. 일정과 구글 지도 버튼은 그대로 쓸 수 있어요.'); }
  map.addControl(new ml.AttributionControl({ compact: true }), 'bottom-right');
  map.addControl(new ml.NavigationControl({ visualizePitch: true, showZoom: wide.matches }), 'top-right');
  map.addControl(new ml.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true }), 'top-right');
  if (new URLSearchParams(location.search).has('debug')) window.__map = map;
  await new Promise(r => map.once('style.load', r));
  const src = id => ({ id, source: 'routes', layout: { 'line-cap': 'round', 'line-join': 'round' } });
  map.addSource('routes', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  const not = ['!', ['in', ['get', 'mode'], ['literal', ['walk', 'air']]]];
  map.addLayer({ ...src('r-case'), type: 'line', filter: not, paint: { 'line-color': '#fff', 'line-width': 9 } });
  map.addLayer({ ...src('r-line'), type: 'line', filter: not, paint: { 'line-color': ['get', 'color'], 'line-width': 5 } });
  map.addLayer({ ...src('r-walkcase'), type: 'line', filter: ['==', ['get', 'mode'], 'walk'], paint: { 'line-color': '#fff', 'line-width': 7, 'line-opacity': 0.8 } });
  map.addLayer({ ...src('r-walk'), type: 'line', filter: ['==', ['get', 'mode'], 'walk'], layout: { 'line-cap': 'butt' }, paint: { 'line-color': ['get', 'color'], 'line-width': 4, 'line-dasharray': [1.6, 0.9] } });
  map.addLayer({ ...src('r-air'), type: 'line', filter: ['==', ['get', 'mode'], 'air'], paint: { 'line-color': ['get', 'color'], 'line-width': 3, 'line-dasharray': [0.5, 2] } });
  map.on('click', 'r-case', e => { const i = e.features[0]?.properties.leg; if (i != null) pickLeg(i); });
  map.on('moveend', declutter); map.on('zoom', declutter);
  map.on('dragstart', () => stopPlay()); ['zoomstart', 'rotatestart', 'pitchstart'].forEach(k => map.on(k, e => e.originalEvent && stopPlay()));
  mapOK = true; drawDay(); setTimeout(() => $('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'), 6000);
  import('./landmarks.js').then(m => { layer = m.createLandmarkLayer(ml, { reducedMotion: calm }); map.addLayer(layer); layer.setMood(mood); declutter(); }).catch(() => { /* 미니어처 없이도 지도는 쓸 수 있다 */ });
}

/* ---------- 하루 따라가기 ---------- */
const metres = (a, b) => { const k = Math.cos(a[1] * Math.PI / 180); return Math.hypot((a[0] - b[0]) * k, a[1] - b[1]) * 111320; };
function stopPlay() { if (!playing) return; playing.stop = true; playing = null; layer?.setToken(null); playBtn(false); S.leg = null; paintSel(); }
const playBtn = on => { const b = $('#btn-play'); b.classList.toggle('on', on); $('span', b).textContent = on ? '멈추기' : '하루 따라가기'; $('path', b).setAttribute('d', on ? 'M6 5h4.5v14H6zM13.5 5H18v14h-4.5z' : 'M7 4.5v15l12-7.5z'); };
async function play() {
  if (playing) return stopPlay(); if (!mapOK) return;
  clearSee(); if (S.tab !== 'plan') { S.tab = 'plan'; render(); }
  const run = playing = { stop: false }; playBtn(true);
  setSnap('peek'); const wait = ms => new Promise(r => setTimeout(r, ms)), seq = itemsFlat();
  for (const it of seq) {
    if (run.stop) return;
    if (!it.isLeg) { S.leg = null; S.stop = it.id; if (it.t) setMood(moodAt(it.t)); renderPlan(); paintSel(); lookStop(it); scrollSel(); await wait(calm ? 1200 : 2900); continue; }
    const parts = geo(it); if (!parts.length || calm) continue;
    S.leg = it.i; paintSel(); lookLeg(it); await wait(1400);
    for (const { s, c } of parts) {
      const cum = [0]; for (let i = 1; i < c.length; i++) cum.push(cum[i - 1] + metres(c[i - 1], c[i])); const L = cum.at(-1) || 1, T = Math.min(5200, 700 + Math.sqrt(L) * 22), t0 = performance.now();
      const model = LINES[s.l]?.mode === 'air' ? 'plane' : 'train';
      await new Promise(done => { const step = now => { if (run.stop) return done(); const k = Math.min(1, (now - t0) / T), d = (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2) * L; let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const u = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1), A = c[i - 1], B = c[i], p = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u]; layer?.setToken({ model, lngLat: p, px: walky(s.l) ? 14 : 24, rot: Math.atan2(B[1] - A[1], (B[0] - A[0]) * Math.cos(A[1] * Math.PI / 180)) }); k < 1 ? requestAnimationFrame(step) : done(); }; requestAnimationFrame(step); });
    }
    layer?.setToken(null);
  }
  if (run.stop) return; stopPlay(); S.stop = null; S.leg = null; render(); setHash(); paintSel(); fitDay();
}

/* ---------- 고르기 ---------- */
// 주소에 보고 있는 날을 적는다. 페이지가 스스로 적은 날짜를 함께 남겨, 다음 날 다시 열면 그날 일정으로 넘어가게 한다.
function setHash() { history.replaceState({ on: ymd(jst()) }, '', `#${S.day}${S.stop ? '/' + S.stop : ''}`); }
function scrollSel() { const li = $('.stop.on', body) || $('.leg.on', body), sign = $('.sign', body); if (!li) return; const top = li.offsetTop - (sign ? sign.offsetHeight : 0) - 8; body.scrollTo({ top, behavior: calm ? 'auto' : 'smooth' }); }
function select(id, { fly = true } = {}) {
  const s = V.stops.find(x => x.id === id); if (!s) return; if (S.tab !== 'plan') S.tab = 'plan';
  S.stop = id; S.leg = null; clearSee(); render(); setHash(); if (S.snap === 'full' && !wide.matches && fly) setSnap('half'); setMood(moodAt(s.t || '12:00')); paintSel(); if (fly) lookStop(s); requestAnimationFrame(scrollSel);
}
function pickLeg(i) { stopPlay(); clearSee(); S.leg = S.leg === i ? null : i; S.stop = null; if (S.tab !== 'plan') S.tab = 'plan'; render(); setHash(); paintSel(); if (S.leg != null) { if (S.snap === 'full' && !wide.matches) setSnap('half'); lookLeg(V.legs[i]); requestAnimationFrame(scrollSel); } }
function setDay(id) { const from = S.tab; stopPlay(); clearSee(); S.day = id; S.tab = 'plan'; S.stop = S.leg = null; V = view(id); render(); setHash(); if (from !== 'plan' && !wide.matches) setSnap('half'); setMood('day'); drawDay(); fitDay(); body.scrollTop = 0; }
function setWho(id) { stopPlay(); clearSee(); S.who = id; store.set('who', id); const keep = S.stop; V = view(S.day); S.leg = null; S.stop = V.stops.some(s => s.id === keep) ? keep : null; render(); setHash(); drawDay(); if (!S.stop) fitDay(); nowLine(); }

function showCard(pid) {
  const p = PLACES[pid], d = $('#card'); const say = p.say || ['ここへ行きたいです。', '여기로 가고 싶어요.'];
  d.innerHTML = `<small>${esc(p.ko)}</small><p class="big" lang="ja">${esc(p.ja)}</p><p class="adr" lang="ja">${esc(p.addr || '')}</p><p class="say" lang="ja">${esc(say[0])}<small>${esc(say[1])}</small></p><div class="acts"><button type="button" class="act go" data-close>닫기</button><button type="button" class="act" data-copy="${esc(p.ja + ' ' + (p.addr || ''))}">일본어 이름과 주소 복사</button></div>`;
  d.showModal();
}

/* ---------- 창 끌기(모바일) ---------- */
let y = 0;
const H = () => panel.offsetHeight, snaps = () => ({ full: 0, half: Math.max(0, Math.round(H() - Math.max(236, innerHeight * 0.4))), peek: Math.max(0, H() - 168) });
const visible = () => H() - y;
function setY(v) { y = v; panel.style.setProperty('--y', v + 'px'); }
function setSnap(n) { S.snap = n; if (!wide.matches) setY(snaps()[n]); else setY(0); }
{
  let start = null; const zone = [$('#grab')];
  zone.forEach(z => {
    z.addEventListener('pointerdown', e => { if (wide.matches) return; start = { y0: e.clientY, from: y, t: e.timeStamp, moved: 0 }; z.setPointerCapture(e.pointerId); });
    z.addEventListener('pointermove', e => { if (!start) return; const d = e.clientY - start.y0; start.moved = Math.max(start.moved, Math.abs(d)); if (start.moved < 5) return; panel.classList.add('drag'); setY(Math.max(0, Math.min(H() - 60, start.from + d))); });
    const end = e => { if (!start) return; panel.classList.remove('drag'); const s = snaps(), v = (y - start.from) / Math.max(1, e.timeStamp - start.t), was = start; start = null; if (was.moved < 5) { setSnap(S.snap === 'full' ? 'half' : 'full'); return; } const names = ['full', 'half', 'peek']; let n = names.reduce((a, b) => Math.abs(s[b] - y) < Math.abs(s[a] - y) ? b : a); if (Math.abs(v) > 0.5) { const order = names.filter(k => v > 0 ? s[k] > was.from : s[k] < was.from); if (order.length) n = v > 0 ? order[0] : order.at(-1); } setSnap(n); };
    z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end);
  });
  $('#grab').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSnap({ peek: 'half', half: 'full', full: 'peek' }[S.snap]); } });
  addEventListener('resize', () => setSnap(S.snap)); wide.addEventListener('change', () => { setSnap('half'); setTimeout(aim, 200); });   // 폰을 돌리면 고른 곳이 다시 보이게
  new ResizeObserver(() => { document.documentElement.style.setProperty('--topbar', $('.top').offsetHeight + 'px'); if (!panel.classList.contains('drag')) setSnap(S.snap); }).observe($('.top'));   // 글자를 키워도 겹치지 않게
}

/* ---------- 오프라인 지도 ---------- */
async function saveMap() {
  const btn = $('#btn-off'), bar = $('#prog'), msg = $('#offmsg');
  if (!navigator.serviceWorker?.controller) { msg.textContent = '저장 준비가 아직 안 됐어요. 페이지를 새로 고친 뒤 다시 눌러 주세요.'; return; }
  btn.disabled = true; bar.hidden = false; const tj = await fetch('https://tiles.openfreemap.org/planet').then(r => r.json()).catch(() => null);
  if (!tj) { msg.textContent = '지도 서버에 연결하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.'; btn.disabled = false; return; }
  const X = (lon, z) => Math.floor((lon + 180) / 360 * 2 ** z), Y = (lat, z) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };
  const urls = new Set(), add = ([w, s, e, n], z0, z1) => { for (let z = z0; z <= z1; z++) for (let x = X(w, z); x <= X(e, z); x++) for (let yy = Y(n, z); yy <= Y(s, z); yy++) urls.add(tj.tiles[0].replace('{z}', z).replace('{x}', x).replace('{y}', yy)); };
  add([135.18, 34.38, 135.88, 35.05], 6, 11); TRIP.offline.forEach(b => add(b, 12, 14));
  const list = [...urls]; let ok = 0, bad = 0, bytes = 0;
  const work = async () => { while (list.length) { const u = list.pop(); try { const r = await fetch(u); if (!r.ok) throw 0; bytes += (await r.arrayBuffer()).byteLength; ok++; } catch { bad++; } $('i', bar).style.width = (ok + bad) / urls.size * 100 + '%'; msg.textContent = `${urls.size}칸 중 ${ok}칸을 받았어요 (${(bytes / 1e6).toFixed(1)}MB)`; } };
  await Promise.all(Array.from({ length: 6 }, work)); btn.disabled = false;
  msg.textContent = bad ? `${bad}칸을 못 받았어요. 다시 누르면 이어서 받아요.` : `다 받았어요 (${(bytes / 1e6).toFixed(1)}MB). 비행기 모드에서도 지도가 보여요.`; if (!bad) store.set('off', ymd(jst()));
}

/* ---------- 이벤트 ---------- */
document.addEventListener('click', async e => {
  const t = e.target.closest('button,a,label'); if (!t) return; const d = t.dataset;
  if (d.day) setDay(d.day); else if (d.who) setWho(d.who);
  else if (d.tab) { stopPlay(); clearSee(); S.tab = d.tab; render(); body.scrollTop = 0; if (!wide.matches) setSnap(d.tab === 'plan' ? 'half' : 'full'); }
  else if (d.stop) { stopPlay(); if (S.stop === d.stop) { S.stop = null; render(); setHash(); paintSel(); fitDay(); } else select(d.stop); }
  else if (d.leg) pickLeg(+d.leg);
  else if (d.goto) { stopPlay(); select(d.goto); }
  else if (d.fork) { stopPlay(); const sec = body.querySelectorAll('.block')[+d.fork]; if (sec) body.scrollTo({ top: sec.offsetTop - ($('.sign', body)?.offsetHeight || 0), behavior: calm ? 'auto' : 'smooth' }); }
  else if (d.jump) { const [a, b] = d.jump.split('/'); stopPlay(); if (S.day !== a) setDay(a); setSnap('half'); openAt(b); }
  else if (d.card) showCard(d.card);
  else if ('close' in d) $('#card').close();
  else if (d.copy) { try { await navigator.clipboard.writeText(d.copy); t.textContent = '복사했어요'; } catch { t.textContent = '복사가 막혀 있어요. 글자를 길게 눌러 복사해 주세요.'; } }
  else if (d.see) { const p = PLACES[d.see]; clearSee(); S.stop = S.leg = null; setHash(); paintSel(); setSnap('half'); setMood(d.mood); extra = { model: p.model, lngLat: p.ll, px: 96 }; if (mapOK) { seeMark = new ml.Marker({ element: el(`<div class="mk on"><span class="n">!</span><span class="l">${esc(p.ko)}</span></div>`), anchor: 'top', offset: [0, -13] }).setLngLat(p.ll).addTo(map); declutter(); lookStop({ ...p }); } }
  else if (t.id === 'btn-play') play();
  else if (t.id === 'btn-fit') { stopPlay(); clearSee(); S.leg = null; S.stop = null; if (S.tab === 'plan') render(); setHash(); paintSel(); fitDay(); }
  else if (t.id === 'btn-tilt') { flat = !flat; t.textContent = flat ? '3D' : '2D'; map?.easeTo({ pitch: flat ? 0 : 55, bearing: flat ? 0 : -14, duration: calm ? 0 : 700 }); }
  else if (t.id === 'btn-off') saveMap();
});
$('#card').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
document.addEventListener('change', e => { if (e.target.closest('.chk')) store.set('done', [...document.querySelectorAll('.chk input:checked')].map(i => i.value).concat(store.get('done', []).filter(id => !document.querySelector(`.chk input[value="${id}"]`)))); });
addEventListener('hashchange', () => fromHash());
function openAt(x) {
  if (x[0] !== '~') return select(x); const i = +x.slice(1); if (S.leg !== i) return pickLeg(i);
  clearSee(); S.tab = 'plan'; render(); paintSel(); lookLeg(V.legs[i]); requestAnimationFrame(scrollSel);   // 이미 열려 있으면 닫지 않고 다시 보여 준다
}
// 지도를 지금 고른 것에 맞춘다.
function aim() { if (!mapOK || playing || seeMark) return; const s = V.stops.find(x => x.id === S.stop); if (s) lookStop(s); else if (S.leg != null) lookLeg(V.legs[S.leg]); else fitDay(); }
// 오늘 일정으로 가서 다음 할 일을 연다. 모두로 볼 때 다음 일이 일부 사람 것이면 카드는 열지 않는다. 남의 일정을 내 것으로 보지 않게.
const todayOf = () => DAYS.find(d => d.date === ymd(jst())), stale = () => todayOf() && history.state?.on && history.state.on !== todayOf().date;
function goToday(live) { if (live) { setDay(live.day); if (!live.split) openAt(live.leg != null ? '~' + live.leg : live.stop); } else setDay(todayOf()?.id ?? S.day); }
function fromHash() {
  const [d, s] = location.hash.slice(1).split('/'), day = DAYS.find(x => x.id === d); if (!day) return false; stopPlay();
  const known = s && day.blocks.some(b => b.items.some(i => i.id === s)), hid = known && !view(d).stops.some(x => x.id === s);
  if (hid) S.who = 'all';   // 받은 링크가 다른 사람 일정이면 이번만 모두로 본다(고른 이름은 그대로 저장돼 있다)
  if (d !== S.day || !known || hid) setDay(d); if (hid) nowLine(); if (known) select(s); return true;
}

/* ---------- 시작 ---------- */
render(); setSnap('half'); const live = nowLine(); setInterval(nowLine, 30000);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
if (stale() || !fromHash()) goToday(live);   // 어제 열어 둔 화면이면 오늘로
await initMap();
{ const s = V.stops.find(x => x.id === S.stop); if (s) setMood(moodAt(s.t || '12:00')); aim(); }

// 오래 열어 둔 화면이 다시 보이면 바뀐 일정이 있는지 확인한다.
let hiddenAt = 0;
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  const next = nowLine(); if (stale() && mins(hm(jst())) >= 240) goToday(next);   // 밤새 켜 둔 화면은 아침에 오늘 일정으로. 자정 넘어 돌아가는 길에는 그대로 둔다
  if (Date.now() - hiddenAt < 18e5) return;
  try { if (JSON.stringify(await getJSON('data/trip.json')) !== JSON.stringify(TRIP)) location.reload(); } catch { /* 인터넷이 없으면 그대로 둔다 */ }
});
