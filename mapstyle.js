// 하루 시간대에 맞춰 바뀌는 지도 색. 노선색이 주인공이라 바탕은 채도를 낮춘다.
export const MOODS = {
  day:   { bg: '#e9eef2', land: '#dfe6ec', green: '#cfe1cf', water: '#a9cfe4', road: '#ffffff', major: '#ffffff', casing: '#cdd7df', rail: '#aab6c1', b0: '#f6f8fa', b1: '#d5dee6', label: '#3a4654', halo: '#f4f7f9', sky: '#bcdcf0', horizon: '#eef4f8', fog: '#e9eef2', light: '#ffffff', li: 0.32 },
  dusk:  { bg: '#ece0df', land: '#e4d4d6', green: '#d3cbbd', water: '#93a7cc', road: '#fbf1ea', major: '#fff6ec', casing: '#d2bcc1', rail: '#ab98a6', b0: '#f7e9df', b1: '#dcbfc4', label: '#43324a', halo: '#f7ebe7', sky: '#7f86bd', horizon: '#ffb98a', fog: '#eccdc6', light: '#ffe2cc', li: 0.28 },
  night: { bg: '#1c2338', land: '#212942', green: '#213a3d', water: '#10172b', road: '#3a4460', major: '#59637f', casing: '#171d30', rail: '#4c5670', b0: '#2e3750', b1: '#55607e', label: '#d5dcec', halo: '#171e33', sky: '#0d1430', horizon: '#38415f', fog: '#1c2338', light: '#ffffff', li: 0.16 },
};

const name = ['coalesce', ['get', 'name:ko'], ['get', 'name:ja'], ['get', 'name']];
const both = ['case', ['all', ['has', 'name:ko'], ['has', 'name:ja'], ['!=', ['get', 'name:ko'], ['get', 'name:ja']]],
  ['format', ['get', 'name:ko'], {}, '\n', {}, ['get', 'name:ja'], { 'font-scale': 0.82 }], name];
const w = (...s) => ['interpolate', ['exponential', 1.5], ['zoom'], ...s];
const cls = (...c) => ['match', ['get', 'class'], c, true, false];
const FONT = ['Noto Sans Regular'], BOLD = ['Noto Sans Bold'];

// [레이어 id, 속성, MOODS 키] — 시간대가 바뀔 때 이 표대로 칠한다
const PAINT = [
  ['bg', 'background-color', 'bg'], ['urban', 'fill-color', 'land'], ['green', 'fill-color', 'green'], ['park', 'fill-color', 'green'],
  ['water', 'fill-color', 'water'], ['river', 'line-color', 'water'], ['pier', 'fill-color', 'land'], ['runway', 'line-color', 'road'],
  ['road-minor', 'line-color', 'road'], ['road-mid', 'line-color', 'road'], ['road-major-case', 'line-color', 'casing'], ['road-major', 'line-color', 'major'],
  ['path', 'line-color', 'road'], ['rail', 'line-color', 'rail'],
  ...['l-road', 'l-water', 'l-place', 'l-station'].flatMap(id => [[id, 'text-color', 'label'], [id, 'text-halo-color', 'halo']]),
];
const heightRamp = m => ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 6], 0, m.b0, 120, m.b1];

export function buildStyle(mood = 'day') {
  const m = MOODS[mood], src = { source: 'omt' };
  const L = (id, type, sl, extra) => ({ id, type, ...src, 'source-layer': sl, ...extra });
  const road = (id, classes, width, extra = {}) => L(id, 'line', 'transportation', { filter: ['all', cls(...classes), ['!=', ['get', 'brunnel'], 'tunnel']], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-width': width, ...extra } });
  const text = (id, sl, layout, extra = {}) => L(id, 'symbol', sl, { ...extra, layout: { 'text-font': FONT, 'text-field': name, 'text-size': 12, ...layout }, paint: { 'text-halo-width': 1.4 } });
  const style = {
    version: 8, name: 'osaka-trip', glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: { omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '<a href="https://openfreemap.org">OpenFreeMap</a> <a href="https://www.openmaptiles.org/">© OpenMapTiles</a> 자료 <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' } },
    transition: { duration: 900, delay: 0 },
    layers: [
      { id: 'bg', type: 'background', paint: {} },
      L('urban', 'fill', 'landuse', { filter: cls('residential', 'commercial', 'industrial', 'retail'), paint: { 'fill-opacity': 0.7 } }),
      L('green', 'fill', 'landcover', { filter: cls('wood', 'grass'), paint: { 'fill-opacity': 0.75 } }),
      L('park', 'fill', 'park', { paint: { 'fill-opacity': 0.5 } }),
      L('water', 'fill', 'water', { paint: {} }),
      L('river', 'line', 'waterway', { filter: cls('river', 'canal'), paint: { 'line-width': w(9, 0.6, 14, 3) } }),
      L('pier', 'fill', 'transportation', { filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-opacity': 0.7 } }),
      L('runway', 'line', 'aeroway', { filter: cls('runway', 'taxiway'), paint: { 'line-width': w(10, 1, 14, 18) } }),
      { ...road('path', ['path', 'pedestrian'], w(14, 0.8, 18, 5)), minzoom: 14 },
      { ...road('road-minor', ['minor', 'service', 'track'], w(12.5, 0.4, 14, 1.6, 18, 13)), minzoom: 12.5 },
      { ...road('road-mid', ['secondary', 'tertiary'], w(9.5, 0.4, 13, 2, 18, 20)), minzoom: 9.5 },
      road('road-major-case', ['motorway', 'trunk', 'primary'], w(7, 0.8, 12, 3.4, 18, 30)),
      road('road-major', ['motorway', 'trunk', 'primary'], w(7, 0.5, 12, 2.2, 18, 26)),
      L('rail', 'line', 'transportation', { minzoom: 9, filter: cls('rail', 'transit'), paint: { 'line-width': w(9, 0.5, 14, 1.4, 18, 3), 'line-opacity': 0.65 } }),
      L('building-3d', 'fill-extrusion', 'building', { minzoom: 13, filter: ['!=', ['get', 'hide_3d'], true], paint: {
        'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13, 0, 14.2, ['coalesce', ['get', 'render_height'], 6]],
        'fill-extrusion-base': ['interpolate', ['linear'], ['zoom'], 13, 0, 14.2, ['coalesce', ['get', 'render_min_height'], 0]], 'fill-extrusion-opacity': 0.88, 'fill-extrusion-vertical-gradient': true } }),
      text('l-road', 'transportation_name', { 'symbol-placement': 'line', 'text-size': 11 }, { minzoom: 16 }),
      text('l-water', 'water_name', { 'text-size': 12 }),
      text('l-station', 'poi', { 'text-field': both, 'text-size': 11.5, 'text-max-width': 9, 'text-font': BOLD }, { minzoom: 13.5, filter: ['all', cls('railway'), ['match', ['get', 'subclass'], ['station', 'subway', 'halt'], true, false]] }),
      text('l-place', 'place', { 'text-field': both, 'text-font': BOLD, 'text-size': ['interpolate', ['linear'], ['zoom'], 6, 11, 12, ['match', ['get', 'class'], ['city'], 18, ['town'], 14, 12]], 'symbol-sort-key': ['coalesce', ['get', 'rank'], 99] }, { filter: ['any', cls('city'), ['all', cls('town', 'suburb'), ['>=', ['zoom'], 11]]] }),
    ],
  };
  for (const [id, prop, key] of PAINT) style.layers.find(l => l.id === id).paint[prop] = m[key];
  style.layers.find(l => l.id === 'building-3d').paint['fill-extrusion-color'] = heightRamp(m);
  style.sky = sky(m); style.light = light(m);
  return style;
}
const sky = m => ({ 'sky-color': m.sky, 'horizon-color': m.horizon, 'fog-color': m.fog, 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.75, 'atmosphere-blend': 0 });
const light = m => ({ anchor: 'map', color: m.light, intensity: m.li, position: [1.3, 215, 40] });

export function applyMood(map, mood) {
  const m = MOODS[mood];
  for (const [id, prop, key] of PAINT) if (map.getLayer(id)) map.setPaintProperty(id, prop, m[key]);
  map.setPaintProperty('building-3d', 'fill-extrusion-color', heightRamp(m));
  map.setSky(sky(m)); map.setLight(light(m));
}
