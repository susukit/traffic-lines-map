// ルートの「先の区間」だけを切り出して、区間ごとの渋滞レベルをまとめる。
// ブラウザでは window.Ahead、Node では require('./ahead.js') で使う。
(function (root) {
  const R = 6371008.8;
  const rad = d => d * Math.PI / 180;
  const LEVEL = { unknown: 0, low: 0, moderate: 1, heavy: 2, severe: 3 };

  function dist(a, b) {
    const dLat = rad(b[1] - a[1]), dLng = rad(b[0] - a[0]);
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
  }

  function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }

  // 線分 a-b 上で p に一番近い点（短い区間なので平面近似）
  function nearestOnSeg(p, a, b) {
    const k = Math.cos(rad(p[1]));
    const ax = a[0] * k, ay = a[1], bx = b[0] * k, by = b[1], px = p[0] * k, py = p[1];
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    let t = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0;
    t = Math.max(0, Math.min(1, t));
    const q = lerp(a, b, t);
    return { t, point: q, off: dist(p, q) };
  }

  function cumulative(coords) {
    const c = [0];
    for (let i = 1; i < coords.length; i++) c.push(c[i - 1] + dist(coords[i - 1], coords[i]));
    return c;
  }

  // 今いる位置をルートに当てはめる。hint があればその少し手前から探す（行き止まりでの逆戻りを防ぐ）
  function locate(coords, pos, hint) {
    let best = null;
    const from = hint ? Math.max(0, hint - 3) : 0;
    for (let i = from; i < coords.length - 1; i++) {
      const n = nearestOnSeg(pos, coords[i], coords[i + 1]);
      if (!best || n.off < best.off) best = { seg: i, t: n.t, point: n.point, off: n.off };
    }
    return best;
  }

  // coords: ルートの座標 [lng,lat][]、congestion: 区間ごとの渋滞（長さ coords.length-1）
  // pos: 今いる位置、aheadM: 先を何メートル見るか
  function slice(coords, congestion, pos, aheadM, hint) {
    const cum = cumulative(coords);
    const here = locate(coords, pos, hint);
    const segLen = cum[here.seg + 1] - cum[here.seg];
    const startD = cum[here.seg] + segLen * here.t;
    const endD = Math.min(cum[cum.length - 1], startD + aheadM);

    const behind = coords.slice(0, here.seg + 1).concat([here.point]);
    const pieces = []; // {level, coords, from, to}（from/to は今いる位置からの距離 m）
    let cur = null, prev = here.point;
    for (let i = here.seg; i < coords.length - 1 && cum[i] < endD; i++) {
      const lv = congestion[i] || 'unknown';
      let nxt = coords[i + 1];
      if (cum[i + 1] > endD) {
        const t = (endD - cum[i]) / (cum[i + 1] - cum[i]);
        nxt = lerp(coords[i], coords[i + 1], t);
      }
      const a = Math.max(cum[i], startD) - startD, b = Math.min(cum[i + 1], endD) - startD;
      if (cur && cur.level === lv) { cur.coords.push(nxt); cur.to = b; }
      else { cur = { level: lv, coords: [prev, nxt], from: a, to: b }; pieces.push(cur); }
      prev = nxt;
    }
    const restStart = pieces.length ? pieces[pieces.length - 1].coords.slice(-1)[0] : here.point;
    let k = 0; while (k < cum.length && cum[k] <= endD) k++;
    const rest = [restStart].concat(coords.slice(k));

    // 渋滞のかたまり（moderate 以上が続く所）を「何m先から何m」にまとめる
    const jams = [];
    for (const p of pieces) {
      if (!LEVEL[p.level]) continue;
      const last = jams[jams.length - 1];
      if (last && p.from - last.to < 60) { last.to = p.to; last.worst = LEVEL[p.level] > LEVEL[last.worst] ? p.level : last.worst; }
      else jams.push({ from: p.from, to: p.to, worst: p.level, at: p.coords[0] });
    }
    return {
      seg: here.seg, off: here.off, point: here.point,
      doneM: startD, totalM: cum[cum.length - 1], aheadEndM: endD - startD,
      behind, pieces, rest, jams
    };
  }

  // 進む向き（度、北=0・時計回り）
  function bearing(a, b) {
    const y = Math.sin(rad(b[0] - a[0])) * Math.cos(rad(b[1]));
    const x = Math.cos(rad(a[1])) * Math.sin(rad(b[1])) - Math.sin(rad(a[1])) * Math.cos(rad(b[1])) * Math.cos(rad(b[0] - a[0]));
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  function toGeoJSON(r) {
    const f = (coords, props) => ({ type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: coords } });
    return {
      behind: { type: 'FeatureCollection', features: r.behind.length > 1 ? [f(r.behind, {})] : [] },
      ahead: { type: 'FeatureCollection', features: r.pieces.map(p => f(p.coords, { level: p.level, jam: LEVEL[p.level] })) },
      rest: { type: 'FeatureCollection', features: r.rest.length > 1 ? [f(r.rest, {})] : [] }
    };
  }

  const api = { dist, cumulative, locate, slice, bearing, toGeoJSON, LEVEL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Ahead = api;
})(this);
