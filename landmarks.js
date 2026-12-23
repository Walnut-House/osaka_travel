// 지도 위 미니어처. 모두 코드로 만든 저폴리 모델이고, 단위는 미터(위쪽이 +Y, 북쪽이 -Z).
import * as T from './vendor/three.bundle.js';

const C = {
  white: 0xf7f5f0, stone: 0xb9b6ad, roof: 0x3f7f78, gold: 0xe0a82e, red: 0xd9342b, deepred: 0xa8231f,
  wood: 0x8a5a3c, dark: 0x2b3242, grey: 0x8d98a5, light: 0xdfe5ea, blue: 0x2c6fb7, sky: 0x7cc1e6,
  yellow: 0xf5c431, green: 0x3d9b63, leaf: 0x5aa267, orange: 0xee7b2d, pink: 0xe45a8d, tan: 0xc79a63,
  brown: 0x7a4b2c, meat: 0xb5443d, fat: 0xf3cfc0, rice: 0xfbfaf5, salmon: 0xf0814f, broth: 0xe2b26a, noodle: 0xf3dc96, ink: 0x1f2937,
};

class Kit {
  constructor() { this.parts = []; }
  add(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    const m = new T.Matrix4().makeRotationFromEuler({ isEuler: true, x: r[0], y: r[1], z: r[2], order: 'XYZ' });
    m.scale(new T.Vector3(...s)); m.setPosition(...p);
    g.applyMatrix4(m); g.computeVertexNormals();
    const c = new T.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new T.Float32BufferAttribute(a, 3));
    this.parts.push(g); return this;
  }
  box(w, h, d, color, o) { return this.add(new T.BoxGeometry(w, h, d), color, o); }
  cyl(rt, rb, h, seg, color, o) { return this.add(new T.CylinderGeometry(rt, rb, h, seg), color, o); }
  sph(r, color, o, a = 10, b = 7) { return this.add(new T.SphereGeometry(r, a, b), color, o); }
  tor(r, t, color, o, seg = 28) { return this.add(new T.TorusGeometry(r, t, 6, seg), color, o); }
  bar(a, b, r, color, seg = 6) { // 두 점을 잇는 막대
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const g = new T.CylinderGeometry(r, r, L, seg).toNonIndexed(); g.deleteAttribute('uv');
    const up = new T.Vector3(0, 1, 0), dir = d.clone().normalize(), ax = up.clone().cross(dir), s = ax.length(), c = up.dot(dir);
    const m = new T.Matrix4(); if (s > 1e-5) m.makeRotationAxis(ax.normalize(), Math.atan2(s, c)); else if (c < 0) m.makeRotationX(Math.PI);
    g.applyMatrix4(m); const mid = A.add(B).multiplyScalar(0.5);
    return this.add(g, color, { p: [mid.x, mid.y, mid.z] });
  }
  mesh() { const g = T.mergeGeometries(this.parts); g.computeBoundingBox(); return new T.Mesh(g, Kit.mat); }
}
Kit.mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide });

// 네모 지붕: 처마가 넓고 위가 좁은 사각뿔대
const roof = (k, w, h, y, color, top = 0.45) => {
  k.add(new T.CylinderGeometry(w * top * 0.7071, w * 0.7071, h, 4, 1), color, { p: [0, y + h / 2, 0], r: [0, Math.PI / 4, 0] });
  k.box(w * 1.01, h * 0.12, w * 1.01, C.gold, { p: [0, y + h * 0.05, 0] });
};
const mirror = f => { f(1); f(-1); };

const MODELS = {
  castle() {
    const k = new Kit();
    k.add(new T.CylinderGeometry(33, 42, 16, 4), C.stone, { p: [0, 8, 0], r: [0, Math.PI / 4, 0] });
    let y = 16, w = 42;
    for (let i = 0; i < 5; i++) {
      k.box(w, 9, w, i === 4 ? C.dark : C.white, { p: [0, y + 4.5, 0] });
      for (let j = -1; j <= 1; j++) k.box(w * 0.12, 3, w * 1.01, C.dark, { p: [j * w * 0.28, y + 4.6, 0] }).box(w * 1.01, 3, w * 0.12, C.dark, { p: [0, y + 4.6, j * w * 0.28] });
      y += 8; roof(k, w * 1.32, 6.4, y, C.roof, 0.6); y += 4.6; w *= 0.8;
    }
    k.add(new T.CylinderGeometry(0.1, w * 0.62, 7, 4), C.roof, { p: [0, y + 4, 0], r: [0, Math.PI / 4, 0] });
    mirror(s => k.box(1.6, 5, 2.2, C.gold, { p: [s * 5, y + 7.5, 0], r: [0, 0, -s * 0.4] }));
    return k.mesh();
  },
  wheel() { // 관람차: 바퀴는 따로 돌린다
    const g = new T.Group(), f = new Kit(), R = 42, H = 52;
    mirror(z => { f.bar([-24, 0, z * 9], [0, H, z * 5], 1.5, C.light); f.bar([24, 0, z * 9], [0, H, z * 5], 1.5, C.light); });
    f.box(58, 4, 26, C.grey, { p: [0, 2, 0] }); f.cyl(3, 3, 13, 12, C.dark, { p: [0, H, 0], r: [Math.PI / 2, 0, 0] });
    const w = new Kit(), cols = [C.red, C.orange, C.yellow, C.green, C.sky, C.blue, C.pink];
    mirror(z => w.tor(R, 0.9, C.white, { p: [0, 0, z * 3] }, 40)); w.tor(R * 0.55, 0.6, C.light, {}, 32);
    for (let i = 0; i < 20; i++) {
      const a = i / 20 * Math.PI * 2, x = Math.cos(a) * R, y = Math.sin(a) * R;
      if (i % 2 === 0) mirror(z => w.bar([0, 0, z * 3], [x, y, z * 3], 0.35, C.light, 4));
      w.sph(3.1, cols[i % 7], { p: [x * 1.04, y * 1.04, 0] }, 7, 5);
    }
    const wm = w.mesh(); wm.position.set(0, H, 0); wm.userData.spin = 0.12;
    g.add(f.mesh(), wm); return g;
  },
  whale() { // 해유관 고래상어
    const k = new Kit();
    k.box(56, 16, 40, C.blue, { p: [0, 8, 0] }).box(40, 14, 34, C.red, { p: [0, 22, 0] }).box(24, 10, 24, C.sky, { p: [0, 33, 0] });
    const y = 62; k.add(new T.SphereGeometry(13, 14, 10), 0x35608f, { p: [0, y, 0], s: [2.4, 0.95, 1.15] });
    k.add(new T.SphereGeometry(12.2, 14, 8), C.light, { p: [1, y - 3, 0], s: [2.3, 0.8, 1.08] });
    k.add(new T.ConeGeometry(6, 26, 6), 0x35608f, { p: [-34, y + 2, 0], r: [0, 0, 1.35] });
    k.add(new T.ConeGeometry(4, 22, 4), 0x35608f, { p: [-46, y + 11, 0], r: [0, 0, 0.5], s: [1, 1, 0.4] }).add(new T.ConeGeometry(3.4, 15, 4), 0x35608f, { p: [-45, y - 5, 0], r: [0, 0, 2.5], s: [1, 1, 0.4] });
    k.add(new T.ConeGeometry(4, 13, 4), 0x35608f, { p: [-6, y + 15, 0], r: [0, 0, 0.45], s: [1, 1, 0.35] });
    mirror(s => { k.add(new T.ConeGeometry(4.5, 22, 4), 0x35608f, { p: [8, y - 5, s * 20], r: [s * 1.9, 0, 0.35], s: [1, 1, 0.4] }); k.sph(1.1, C.ink, { p: [27, y + 1, s * 7.6] }, 6, 5); });
    for (let i = 0; i < 26; i++) { const a = (i * 2.399) % 6.283, u = -0.75 + 1.5 * ((i * 0.618) % 1), rr = Math.sqrt(1 - u * u); const yy = Math.abs(Math.sin(a)); k.sph(0.95, C.white, { p: [u * 31, y + yy * rr * 12.1, Math.cos(a) * rr * 14.6] }, 5, 4); }
    return k.mesh();
  },
  vr() { // 리얼 브이켓: VR 헤드셋
    const k = new Kit(), y = 26;
    k.box(46, 6, 30, C.light, { p: [0, 3, 0] }).cyl(3, 4, 14, 8, C.grey, { p: [0, 11, 0] });
    k.add(new T.CapsuleGeometry(13, 24, 4, 12), C.white, { p: [0, y + 6, 0], r: [0, 0, Math.PI / 2], s: [1, 1, 0.8] });
    k.add(new T.CapsuleGeometry(10.5, 22, 4, 12), C.ink, { p: [0, y + 6, 4.5], r: [0, 0, Math.PI / 2], s: [1, 1, 0.72] });
    mirror(s => k.box(3, 2.4, 1.6, C.sky, { p: [s * 11, y + 8, 12.4] }));
    k.add(new T.TorusGeometry(20, 2.2, 6, 20, Math.PI), C.dark, { p: [0, y + 6, -4], r: [-Math.PI / 2, 0, 0], s: [1.1, 1.1, 1.6] });
    k.add(new T.TorusGeometry(19, 1.6, 6, 16, Math.PI), C.dark, { p: [0, y + 8, -10], r: [-0.4, 0, 0], s: [1, 0.9, 1] });
    return k.mesh();
  },
  hotel() {
    const k = new Kit(), h = 118;
    k.box(30, h, 26, C.white, { p: [0, h / 2, 0] }).box(34, 12, 30, C.dark, { p: [0, 6, 0] }).box(31.5, 5, 27.5, C.orange, { p: [0, h + 2, 0] });
    for (let f = 0; f < 15; f++) for (let c = -2; c <= 2; c++) { const y = 18 + f * 6.5, lit = (f * 5 + c * 3 + 20) % 4 !== 0 ? 0xf6d98b : 0x5c7690; k.box(3.6, 3.4, 26.8, lit, { p: [c * 5.6, y, 0] }); if (Math.abs(c) < 2) k.box(30.8, 3.4, 3.6, lit, { p: [0, y, c * 6.6] }); }
    k.box(20, 9, 3, C.orange, { p: [0, h + 10, 0] }).box(16, 5, 3.6, C.white, { p: [0, h + 10, 0] });
    return k.mesh();
  },
  crab() { // 도톤보리 간판 게
    const k = new Kit(), y = 40;
    k.box(60, 24, 14, C.dark, { p: [0, 12, 0] }).box(54, 8, 15, 0xf6d98b, { p: [0, 14, 0] }).box(64, 3, 18, C.red, { p: [0, 25, 0] });
    k.add(new T.SphereGeometry(13, 10, 7), C.red, { p: [0, y, 0], s: [1.5, 0.8, 0.75] });
    mirror(s => {
      k.bar([s * 5, y + 8, 5], [s * 6, y + 14, 6], 0.8, C.red); k.sph(1.9, C.ink, { p: [s * 6, y + 15, 6] }, 7, 5);
      k.bar([s * 16, y + 3, 2], [s * 28, y + 12, 3], 2.3, C.red); k.bar([s * 28, y + 12, 3], [s * 25, y + 24, 4], 2.6, C.red);
      k.add(new T.ConeGeometry(4.6, 15, 5), C.deepred, { p: [s * 22, y + 31, 4], r: [0, 0, s * 0.45] }).add(new T.ConeGeometry(3, 11, 5), C.deepred, { p: [s * 29, y + 30, 4], r: [0, 0, -s * 0.3] });
      for (let i = 0; i < 3; i++) { k.bar([s * 15, y - 2 - i * 2, 1], [s * (29 - i * 3), y + 1 - i * 5, 2], 1.4, C.red); k.bar([s * (29 - i * 3), y + 1 - i * 5, 2], [s * (33 - i * 5), y - 12 - i * 3, 3], 1.1, C.deepred); }
    });
    return k.mesh();
  },
  oval() { // 도톤보리 노란 타원 관람차
    const k = new Kit();
    k.box(38, 34, 20, C.dark, { p: [0, 17, 0] }).box(38.6, 5, 20.6, C.yellow, { p: [0, 24, 0] }).box(38.6, 3, 20.6, C.red, { p: [0, 10, 0] });
    mirror(s => k.box(4, 62, 6, C.yellow, { p: [s * 13, 58, 0] })); k.add(new T.TorusGeometry(13, 2, 6, 14, Math.PI), C.yellow, { p: [0, 89, 0], s: [1, 1, 1.5] });
    for (let i = 0; i < 5; i++) mirror(s => k.box(6, 5.6, 7.5, i % 2 ? C.sky : C.red, { p: [s * 13, 40 + i * 11, 2] }));
    k.sph(8, C.white, { p: [0, 62, 1] }).cyl(6, 6, 34, 8, C.light, { p: [0, 50, -1] });
    return k.mesh();
  },
  skewer() {
    const k = new Kit();
    for (let j = -1; j <= 1; j++) {
      k.bar([j * 13, 0, 0], [j * 13, 62, -8], 1.1, C.tan);
      k.add(new T.CapsuleGeometry(5.4, 26, 3, 9), j ? C.orange : C.broth, { p: [j * 13, 40, -5], r: [-0.13, 0, 0] });
      for (let i = 0; i < 9; i++) k.sph(1.5, C.tan, { p: [j * 13 + Math.cos(i * 2.4) * 5, 26 + i * 3.3, -4 + Math.sin(i * 2.4) * 5] }, 5, 4);
    }
    k.cyl(24, 19, 9, 16, C.white, { p: [0, 4, 0] }).cyl(21, 21, 1.5, 16, C.brown, { p: [0, 8.6, 0] });
    return k.mesh();
  },
  ramen() {
    const k = new Kit();
    k.cyl(30, 15, 20, 18, C.red, { p: [0, 14, 0] }).cyl(13, 14, 5, 14, C.deepred, { p: [0, 2.5, 0] }).tor(30, 1.4, C.white, { p: [0, 24, 0], r: [Math.PI / 2, 0, 0] }, 24);
    k.cyl(28, 28, 1.5, 18, C.broth, { p: [0, 23, 0] });
    for (let i = 0; i < 5; i++) k.tor(6 + i * 3.4, 1, C.noodle, { p: [-3, 24.2, 3], r: [Math.PI / 2, 0, 0] }, 16);
    k.cyl(9, 9, 2.4, 14, C.meat, { p: [11, 26, -8], r: [0.15, 0, -0.1] }).cyl(5, 5, 2.6, 12, C.fat, { p: [11, 26.4, -8], r: [0.15, 0, -0.1] });
    k.add(new T.SphereGeometry(6.4, 10, 7), C.white, { p: [-12, 26, -9], s: [1, 0.6, 1.2] }).sph(3.4, C.orange, { p: [-12, 28.2, -9] }, 8, 5);
    k.box(14, 17, 1, C.ink, { p: [2, 31, -22], r: [-0.25, 0, 0] });
    k.bar([18, 27, 12], [46, 44, -6], 1, C.brown).bar([14, 27, 15], [45, 46, 0], 1, C.brown);
    return k.mesh();
  },
  sushi() {
    const k = new Kit(); k.box(70, 4, 34, C.brown, { p: [0, 9, 0] }); mirror(s => k.box(6, 8, 30, C.wood, { p: [s * 24, 4, 0] }));
    [[-19, C.salmon], [3, C.meat], [24, C.yellow]].forEach(([x, c], i) => {
      k.add(new T.CapsuleGeometry(6.6, 13, 3, 9), C.rice, { p: [x, 16, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.85] });
      k.add(new T.CapsuleGeometry(7.6, 15, 3, 9), c, { p: [x, 21, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.5] });
      if (i < 2) for (let j = -1; j <= 1; j++) k.box(13, 0.7, 1.4, C.fat, { p: [x, 24.4, j * 6], r: [0, 0.3, 0] }); else k.box(15.8, 9, 4, C.ink, { p: [x, 20, 0] });
    });
    return k.mesh();
  },
  grill() { // 야키니쿠
    const k = new Kit();
    k.cyl(28, 22, 14, 16, C.dark, { p: [0, 10, 0] }).cyl(18, 22, 4, 12, C.grey, { p: [0, 2, 0] }).cyl(25, 25, 1, 16, C.orange, { p: [0, 16.6, 0] });
    for (let i = -4; i <= 4; i++) k.box(1.4, 1.4, Math.sqrt(27 * 27 - (i * 6) ** 2) * 2, C.grey, { p: [i * 6, 19, 0] }); k.tor(28, 1.6, C.light, { p: [0, 19, 0], r: [Math.PI / 2, 0, 0] }, 22);
    [[-10, -8, 0.4], [9, -9, -0.5], [-2, 9, 1.1], [14, 8, 0.2]].forEach(([x, z, r]) => { k.box(14, 2.6, 9, C.meat, { p: [x, 21.5, z], r: [0, r, 0] }).box(14.2, 1, 2, C.fat, { p: [x, 22.7, z], r: [0, r, 0] }); });
    return k.mesh();
  },
  tonteki() { // 두툼한 돼지고기 스테이크 접시
    const k = new Kit();
    k.cyl(34, 26, 4, 20, C.white, { p: [0, 3, 0] }).box(34, 8, 20, C.brown, { p: [-3, 9, 2], r: [0, 0.2, 0] }).box(35, 3, 4, C.fat, { p: [-1, 10, -8], r: [0, 0.2, 0] });
    for (let i = 0; i < 4; i++) k.box(1.4, 1, 20.4, C.deepred, { p: [-14 + i * 7, 13.2, 2], r: [0, 0.2, 0] });
    for (let i = 0; i < 9; i++) k.sph(5, i % 2 ? C.leaf : 0xbfe0a0, { p: [8 + (i % 3) * 7, 8 + (i % 2) * 3, -14 + Math.floor(i / 3) * 4] }, 6, 4);
    return k.mesh();
  },
  udon() {
    const k = new Kit();
    k.cyl(28, 15, 18, 16, C.dark, { p: [0, 12, 0] }).cyl(14, 14, 4, 12, C.ink, { p: [0, 2, 0] }).cyl(26, 26, 1.5, 16, C.broth, { p: [0, 20.5, 0] });
    for (let i = 0; i < 5; i++) k.tor(5 + i * 3.6, 1.7, C.rice, { p: [0, 21.6, 2], r: [Math.PI / 2, 0, 0] }, 14);
    k.box(18, 2.4, 14, C.tan, { p: [7, 25, -6], r: [0.1, 0.5, 0] }); for (let i = 0; i < 6; i++) k.cyl(1.6, 1.6, 1.4, 7, C.leaf, { p: [-12 + (i % 3) * 5, 24, 8 + (i % 2) * 5] });
    return k.mesh();
  },
  katsu() {
    const k = new Kit();
    k.box(64, 3, 40, C.dark, { p: [0, 2, 0] }).cyl(26, 24, 2, 18, C.white, { p: [-4, 4.5, 0] });
    for (let i = 0; i < 6; i++) k.box(5.6, 9, 22, C.tan, { p: [-20 + i * 6.6, 10, 2], r: [0, 0, -0.18] }).box(3, 6.4, 22.4, C.fat, { p: [-20 + i * 6.6, 10, 2], r: [0, 0, -0.18] });
    for (let i = 0; i < 8; i++) k.sph(4.4, 0xcfe8b0, { p: [-16 + i * 4.2, 9, -14 + (i % 2) * 3] }, 6, 4); k.cyl(7, 5, 7, 12, C.red, { p: [25, 7, 10] }).cyl(6, 6, 1, 12, C.brown, { p: [25, 10.4, 10] });
    return k.mesh();
  },
  market() { // 구로몬 시장
    const k = new Kit(), n = 7, w = 9;
    k.box(62, 14, 26, C.wood, { p: [0, 7, 0] }).box(58, 3, 22, C.sky, { p: [0, 15, 2] }); mirror(s => k.box(2.4, 42, 2.4, C.brown, { p: [s * 30, 21, 13] }).box(2.4, 48, 2.4, C.brown, { p: [s * 30, 24, -12] }));
    for (let i = 0; i < n; i++) k.box(w, 1.6, 34, i % 2 ? C.white : C.red, { p: [(i - 3) * w, 45, 2], r: [0.2, 0, 0] });
    for (let i = 0; i < 4; i++) { const x = -21 + i * 14; k.add(new T.SphereGeometry(4.6, 9, 6), i % 2 ? C.salmon : 0x6f8fa8, { p: [x, 19, 4], s: [1.5, 0.7, 0.8] }).add(new T.ConeGeometry(3.6, 6, 4), i % 2 ? C.salmon : 0x6f8fa8, { p: [x - 8, 19, 4], r: [0, 0, -Math.PI / 2], s: [1, 1, 0.5] }); }
    k.sph(5, C.red, { p: [-20, 34, 16] }).sph(5, C.red, { p: [20, 34, 16] });
    return k.mesh();
  },
  arcade() { // 덴덴타운 오락기
    const k = new Kit();
    k.box(30, 56, 24, C.blue, { p: [0, 28, -3] }).box(30, 10, 34, C.pink, { p: [0, 26, 3], r: [0.18, 0, 0] }).box(24, 18, 2, C.ink, { p: [0, 43, 9.6], r: [-0.12, 0, 0] }).box(31, 11, 27, C.yellow, { p: [0, 61, -1] });
    [[-7, 44], [-3, 47], [1, 44], [5, 47], [-3, 41], [5, 41]].forEach(([x, y]) => k.box(3, 2.4, 1, C.green, { p: [x, y, 11] }));
    k.bar([-8, 30, 13], [-8, 38, 13], 1, C.light).sph(2.8, C.red, { p: [-8, 39.5, 13] }); [2, 8].forEach((x, i) => k.cyl(2.2, 2.2, 2, 10, i ? C.sky : C.yellow, { p: [x, 32.4, 13], r: [0.18, 0, 0] }));
    return k.mesh();
  },
  torii() { // 후시미이나리
    const k = new Kit();
    for (let i = 0; i < 6; i++) { const z = 26 - i * 11, s = 1 - i * 0.03; mirror(x => k.cyl(1.9 * s, 2.3 * s, 38 * s, 9, C.red, { p: [x * 15 * s, 19 * s, z] }).cyl(2.7 * s, 2.7 * s, 4, 9, C.ink, { p: [x * 15 * s, 2, z] })); k.box(34 * s, 3, 2.6, C.red, { p: [0, 30 * s, z] }).box(44 * s, 3.2, 4.4, C.red, { p: [0, 38 * s, z] }).box(47 * s, 1.8, 5.2, C.ink, { p: [0, 40.6 * s, z] }); }
    return k.mesh();
  },
  pagoda() { // 기요미즈데라·야사카의 탑
    const k = new Kit(); k.box(40, 5, 40, C.stone, { p: [0, 2.5, 0] }); let y = 5, w = 24;
    for (let i = 0; i < 5; i++) { k.box(w, 8, w, i % 2 ? C.red : C.white, { p: [0, y + 4, 0] }).box(w * 1.02, 1.4, w * 1.02, C.red, { p: [0, y + 1, 0] }); y += 7.4; k.add(new T.CylinderGeometry(w * 0.5, w * 1.18, 4.6, 4), C.dark, { p: [0, y + 2.3, 0], r: [0, Math.PI / 4, 0] }); y += 4; w *= 0.88; }
    k.cyl(0.6, 1.2, 20, 6, C.gold, { p: [0, y + 9, 0] }); for (let i = 0; i < 5; i++) k.tor(2.4, 0.5, C.gold, { p: [0, y + 4 + i * 2.6, 0], r: [Math.PI / 2, 0, 0] }, 10);
    return k.mesh();
  },
  lantern() { // 기온 거리 등롱
    const k = new Kit();
    k.box(66, 26, 22, C.wood, { p: [0, 13, -6] }).add(new T.CylinderGeometry(15, 27, 11, 4, 1, false, Math.PI / 4), C.dark, { p: [0, 31, -4], s: [2, 1, 0.95] });
    for (let i = -7; i <= 7; i++) k.box(1.1, 16, 1, C.brown, { p: [i * 4, 12, 5.6] }); [-24, -8, 8, 24].forEach(x => { k.add(new T.SphereGeometry(4.4, 9, 7), C.red, { p: [x, 20, 11], s: [1, 1.25, 1] }).cyl(2.4, 2.4, 1.2, 8, C.ink, { p: [x, 25.6, 11] }); });
    return k.mesh();
  },
  deer() {
    const k = new Kit(), b = 0xb97a45;
    k.cyl(36, 38, 4, 18, C.leaf, { p: [0, 2, 0] }).add(new T.CapsuleGeometry(8.5, 20, 4, 9), b, { p: [0, 31, 0], r: [0, 0, Math.PI / 2] });
    mirror(z => { [-11, 11].forEach(x => k.bar([x, 27, z * 4.5], [x + 1, 4, z * 5], 1.6, b)); k.bar([19, 59, z * 2.4], [16, 72, z * 8], 0.9, C.wood).bar([17.4, 66, z * 5.4], [24, 74, z * 9], 0.8, C.wood).bar([16, 72, z * 8], [19, 80, z * 9], 0.7, C.wood); k.add(new T.ConeGeometry(2.4, 8, 5), b, { p: [15, 57, z * 6], r: [z * 1.2, 0, 0.3] }); k.sph(0.9, C.ink, { p: [23.5, 55, z * 4] }, 5, 4); for (let i = 0; i < 6; i++) k.sph(1.3, C.white, { p: [-13 + i * 5, 35 + (i % 2) * 3, z * (7.6 - (i % 2) * 1.6)] }, 5, 4); });
    k.bar([12, 34, 0], [18, 53, 0], 4.4, b).add(new T.SphereGeometry(6, 9, 7), b, { p: [21, 55, 0], s: [1.4, 0.95, 0.9] }).sph(1.7, C.ink, { p: [29.4, 54, 0] }, 6, 5).sph(3.4, C.white, { p: [-20, 34, 0] }, 7, 5);
    k.cyl(5, 5, 1.6, 12, C.tan, { p: [30, 6, 10] }).cyl(5, 5, 1.6, 12, C.broth, { p: [27, 7.6, 12] });
    return k.mesh();
  },
  daibutsu() { // 도다이지 대불전
    const k = new Kit(); k.box(92, 6, 64, C.stone, { p: [0, 3, 0] }).box(76, 20, 50, C.white, { p: [0, 16, 0] }); for (let i = -4; i <= 4; i++) k.box(2, 20, 51, C.deepred, { p: [i * 9, 16, 0] });
    k.add(new T.CylinderGeometry(33, 52, 9, 4, 1, false, Math.PI / 4), C.dark, { p: [0, 30, 0], s: [1.32, 1, 0.95] }).box(52, 9, 30, C.white, { p: [0, 38, 0] }).add(new T.CylinderGeometry(9, 44, 20, 4, 1, false, Math.PI / 4), C.dark, { p: [0, 51, 0], s: [1.32, 1, 0.85] }).box(34, 3, 5, C.dark, { p: [0, 61, 0] });
    mirror(s => k.box(3, 8, 3, C.gold, { p: [s * 15, 65, 0], r: [0, 0, -s * 0.3] })); return k.mesh();
  },
  plane() {
    const k = new Kit(), y = 40;
    k.add(new T.CapsuleGeometry(6, 58, 5, 12), C.white, { p: [0, y, 0], r: [0, 0, Math.PI / 2] }).box(60, 1.6, 12.4, C.blue, { p: [0, y + 1, 0] });
    mirror(s => { k.add(new T.BoxGeometry(15, 1.4, 42), C.light, { p: [-5, y - 2, s * 24], r: [0, s * 0.42, 0] }).cyl(3, 3, 11, 9, C.blue, { p: [2, y - 5, s * 17], r: [0, 0, Math.PI / 2] }).add(new T.BoxGeometry(8, 1.2, 16), C.light, { p: [-31, y + 2, s * 9], r: [0, s * 0.4, 0] }); });
    k.add(new T.BoxGeometry(11, 17, 1.6), C.blue, { p: [-32, y + 12, 0], r: [0, 0, 0.35] }).box(3, 3, 8, C.ink, { p: [33, y + 2.4, 0] });
    return k.mesh();
  },
  station() {
    const k = new Kit(); k.box(70, 24, 36, C.light, { p: [0, 12, 0] }).box(74, 4, 40, C.dark, { p: [0, 26, 0] }).box(40, 10, 37, C.sky, { p: [0, 12, 0] }).cyl(11, 11, 4, 20, C.white, { p: [0, 40, 8], r: [Math.PI / 2, 0, 0] }).tor(11, 1.6, C.red, { p: [0, 40, 8] }, 20).bar([0, 40, 11], [0, 47, 11], 0.8, C.ink).bar([0, 40, 11], [5, 38, 11], 0.8, C.ink);
    return k.mesh();
  },
  train() { // 이동 중인 토큰. 색은 노선색으로 갈아 끼운다
    const k = new Kit(); k.box(48, 15, 15, C.white, { p: [0, 11, 0] }).box(48.4, 5, 15.4, C.ink, { p: [0, 13, 0] }).box(44, 2, 13, C.light, { p: [0, 19.4, 0] }).box(44, 4, 12, C.dark, { p: [0, 2, 0] });
    for (let i = -1; i <= 1; i++) k.box(4, 9, 15.8, C.light, { p: [i * 15, 9, 0] }); k.box(1, 6, 11, C.sky, { p: [24.2, 13, 0] }); return k.mesh();
  },
};

const LIGHT = { // 시간대별 조명
  day: { hemi: [0xffffff, 0xb9c4d0, 2.1], sun: [0xfff4e0, 2.1, [0.5, 1, 0.35]] },
  dusk: { hemi: [0xfff0e4, 0xa79bb4, 2.0], sun: [0xffc08a, 2.2, [-1, 0.6, 0.3]] },
  night: { hemi: [0xffffff, 0x8f9cc8, 2.1], sun: [0xfff1d0, 1.5, [0.3, 1, 0.6]] },
};

export const landmarkNames = Object.keys(MODELS);
export const buildModel = name => MODELS[name]();
export const three = T;
export const lightFor = LIGHT;

/** MapLibre 커스텀 레이어. items: [{id, model, lngLat, px, rot}] */
export function createLandmarkLayer(ml, { reducedMotion = false } = {}) {
  let map, renderer, items = [], mood = 'day', token = null, spinT = 0, last = 0, spinUntil = 0;
  const cam = new T.Camera(), scene = new T.Scene(), hemi = new T.HemisphereLight(), sun = new T.DirectionalLight();
  scene.add(hemi, sun); const cache = new Map();
  const get = name => { if (!cache.has(name)) { const o = buildModel(name); const box = { h: 0, w: 0 }; o.traverse(m => { if (m.geometry) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, p = m.position; box.h = Math.max(box.h, b.max.y + p.y); box.w = Math.max(box.w, 2 * Math.abs(b.min.x + p.x), 2 * Math.abs(b.max.x + p.x), 2 * Math.abs(b.min.z + p.z), 2 * Math.abs(b.max.z + p.z)); } }); o.userData.h = box.h; o.userData.w = box.w; cache.set(name, o); } return cache.get(name); };
  const applyMood = () => {
    const L = LIGHT[mood]; hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2];
    sun.color.set(L.sun[0]); sun.intensity = L.sun[1]; sun.position.set(...L.sun[2]);
  };
  const drawOne = (main, it, now) => {
    const obj = get(it.model), z = map.getZoom(), lat = it.lngLat[1];
    const mpp = 40075016.686 * Math.cos(lat * Math.PI / 180) / (512 * 2 ** z);            // 화면 1px이 몇 m인지
    const pxH = (it.px || 58) * (z < 10.5 ? Math.max(0.62, 1 - (10.5 - z) * 0.16) : 1);
    const s = Math.max(it.min || 0.55, Math.min(pxH / obj.userData.h, pxH * 1.35 / obj.userData.w) * mpp);   // 납작한 음식이 지도를 덮지 않게 너비도 묶는다
    const mc = ml.MercatorCoordinate.fromLngLat(it.lngLat, it.alt || 0), u = mc.meterInMercatorCoordinateUnits() * s;
    const m = new T.Matrix4().makeTranslation(mc.x, mc.y, mc.z).scale(new T.Vector3(u, -u, u)).multiply(new T.Matrix4().makeRotationX(Math.PI / 2)).multiply(new T.Matrix4().makeRotationY(it.rot || 0));
    cam.projectionMatrix.fromArray(main).multiply(m);
    obj.traverse(c => { if (c.userData.spin && !reducedMotion) c.rotation.z = now * c.userData.spin; });
    scene.add(obj); renderer.resetState(); renderer.render(scene, cam); scene.remove(obj);
  };
  return {
    id: 'landmarks', type: 'custom', renderingMode: '3d',
    onAdd(m, gl) { map = m; renderer = new T.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true }); renderer.autoClear = false; applyMood(); },
    onRemove() { renderer?.dispose(); },
    render(gl, args) {
      const main = args.defaultProjectionData.mainMatrix, clock = performance.now(), turning = clock < spinUntil && !reducedMotion && !document.hidden;
      if (turning) spinT += Math.min(0.1, (clock - last) / 1000); last = clock; const now = spinT;
      const b = map.getBounds(); let spinning = false;
      gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); // 건물에 묻히지 않게 항상 위에 그린다
      for (const it of items) {
        const [x, y] = it.lngLat, pad = 0.02;
        if (x < b.getWest() - pad || x > b.getEast() + pad || y < b.getSouth() - pad || y > b.getNorth() + pad) continue;
        drawOne(main, it, now); if (it.model === 'wheel' && map.getZoom() > 12.5) spinning = true;
      }
      if (token) drawOne(main, token, now);
      if (spinning && turning) setTimeout(() => map.triggerRepaint(), 40);
    },
    setItems(list) { items = list; spinUntil = performance.now() + 6000;   // 관람차는 지도를 움직인 뒤 잠깐만 돈다(배터리)
      map?.triggerRepaint(); },
    setMood(m) { mood = m; if (renderer) applyMood(); map?.triggerRepaint(); },
    setToken(t) { token = t; map?.triggerRepaint(); },
  };
}
