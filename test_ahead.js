const A = require('./ahead.js');
const assert = require('assert');
// 東へまっすぐ 10km（1kmごとの点）、緯度35.68
const coords = []; for (let i = 0; i <= 10; i++) coords.push([139.76 + i * 0.011, 35.68]);
const segKm = A.dist(coords[0], coords[1]) / 1000; console.log('1区間', segKm.toFixed(3), 'km');
const cong = ['low','low','moderate','heavy','heavy','low','severe','low','unknown','low'];
// 2.5区間目あたり、ルートから50m北にずれた位置
const pos = [139.76 + 2.5 * 0.011, 35.68045];
const r = A.slice(coords, cong, pos, 5000);
console.log('ズレ', r.off.toFixed(0), 'm / 済み', (r.doneM/1000).toFixed(2), 'km / 先', r.aheadEndM.toFixed(0));
console.log(r.pieces.map(p => `${p.level} ${(p.from/1000).toFixed(2)}-${(p.to/1000).toFixed(2)}`).join(' | '));
console.log('渋滞', r.jams.map(j => `${(j.from/1000).toFixed(2)}km先から${((j.to-j.from)/1000).toFixed(2)}km ${j.worst}`));
assert(Math.abs(r.off - 50) < 2);
assert(Math.abs(r.aheadEndM - 5000) < 1);
assert.strictEqual(r.pieces[0].level, 'moderate');
assert.strictEqual(r.jams.length, 2);           // moderate+heavy がひとかたまり、severe が別
assert.strictEqual(r.jams[0].worst, 'heavy');
assert(Math.abs(r.jams[0].to - r.jams[0].from - 2.5 * segKm * 1000) < 5);
const last = r.pieces[r.pieces.length - 1];
assert(Math.abs(A.dist(pos.map((v,i)=>i?35.68:v), last.coords.at(-1)) - 5000) < 5);
// 終点近く：残りが5km未満なら終点で止まる
const r2 = A.slice(coords, cong, [139.76 + 8 * 0.011, 35.68], 5000);
assert(Math.abs(r2.aheadEndM - 2 * segKm * 1000) < 2); assert.strictEqual(r2.rest.length, 1);
// GeoJSON 化
const g = A.toGeoJSON(r); assert.strictEqual(g.ahead.features.length, r.pieces.length);
assert(g.ahead.features.every(f => f.geometry.coordinates.length >= 2));
// U字ルートで hint が逆戻りを防ぐ
const u = [[139.77,35.68],[139.78,35.68],[139.78,35.6803],[139.77,35.6803]];
const uh = A.slice(u, ['low','low','heavy'], [139.775,35.68028], 2000, 2);
assert.strictEqual(uh.seg, 2);
console.log('向き', A.bearing(coords[0], coords[1]).toFixed(1));
console.log('OK');
