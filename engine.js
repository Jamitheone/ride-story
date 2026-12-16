// Ride Story engine, JS port of RideEngine.swift (facts, template story, number guard). No network, no LLM.
(function (root) {
  const R = 6371008.8, STOP_SPEED = 0.5, STOP_SECS = 120, rad = (d) => d * Math.PI / 180;
  const hav = (a, b) => { const p1 = rad(a[0]), p2 = rad(b[0]), dl = rad(b[1] - a[1]); const h = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const bearing = (a, b) => { const p1 = rad(a[0]), p2 = rad(b[0]), dl = rad(b[1] - a[1]); const d = Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)) * 180 / Math.PI; return ((d % 360) + 360) % 360; };
  const rte = (x) => { const f = Math.floor(x), d = x - f; return d > 0.5 ? f + 1 : d < 0.5 ? f : f % 2 === 0 ? f : f + 1; }; // banker's rounding like Swift/Python
  const r1 = (x) => rte(x * 10) / 10;

  function parseGPX(text) {
    const pts = [], re = /<trkpt\b([^>]*)>([\s\S]*?)<\/trkpt>/g; let m;
    while ((m = re.exec(text))) {
      const lat = /lat="([^"]+)"/.exec(m[1]), lon = /lon="([^"]+)"/.exec(m[1]), t = /<time>([^<]+)<\/time>/.exec(m[2]), e = /<ele>([^<]+)<\/ele>/.exec(m[2]);
      if (!lat || !lon || !t) continue;
      const ms = Date.parse(t[1].trim()); if (isNaN(ms)) continue;
      pts.push({ lat: +lat[1], lon: +lon[1], ele: e ? +e[1] : 0, t: ms });
    }
    if (pts.length < 2) throw new Error('GPX needs 2+ trackpoints with time');
    return pts;
  }

  function facts(pts, name) {
    let dist = 0, moving = 0, top = 0, stops = 0, still = null;
    const ll = pts.map((p) => [p.lat, p.lon]);
    for (let i = 1; i < pts.length; i++) {
      const d = hav(ll[i - 1], ll[i]), dt = (pts[i].t - pts[i - 1].t) / 1000; if (dt <= 0) continue;
      const v = d / dt; dist += d;
      if (v >= STOP_SPEED) { moving += dt; top = Math.max(top, v); if (still !== null) { if ((pts[i - 1].t - still) / 1000 >= STOP_SECS) stops++; still = null; } }
      else if (still === null) still = pts[i - 1].t;
    }
    if (still !== null && (pts[pts.length - 1].t - still) / 1000 >= STOP_SECS) stops++;
    let gain = 0, ref = pts[0].ele;
    for (const p of pts.slice(1)) { if (p.ele - ref >= 3) { gain += p.ele - ref; ref = p.ele; } else if (p.ele < ref) ref = p.ele; }
    const keep = [ll[0]]; for (const q of ll.slice(1)) if (hav(keep[keep.length - 1], q) >= 25) keep.push(q);
    let turn = 0;
    for (let i = 2; i < keep.length; i++) { const d = Math.abs(bearing(keep[i - 1], keep[i]) - bearing(keep[i - 2], keep[i - 1])); turn += Math.min(d, 360 - d); }
    const km = dist / 1000, twisty = km > 0 ? turn / km : 0, secs = rte(moving);
    const date = new Date(pts[0].t).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    return { name: name || 'Ride', date, distanceKm: r1(km), movingTime: secs >= 3600 ? `${Math.floor(secs / 3600)}h ${Math.floor(secs % 3600 / 60)}m` : `${Math.floor(secs / 60)}m`,
      avgKmh: moving > 0 ? rte(dist / moving * 3.6) : 0, topKmh: rte(top * 3.6), elevGainM: rte(gain), twistyScore: rte(twisty), stops, twistyRaw: twisty,
      route: route(pts) };
  }

  // ~120 points, [lon*cos(lat), lat] raw, enough to draw the line offline
  function route(pts) { const step = Math.max(1, Math.floor(pts.length / 120)), out = []; for (let i = 0; i < pts.length; i += step) out.push([+pts[i].lon.toFixed(5), +pts[i].lat.toFixed(5)]); const l = pts[pts.length - 1]; out.push([+l.lon.toFixed(5), +l.lat.toFixed(5)]); return out; }

  const twistyWord = (t) => t < 30 ? 'dead straight' : t < 90 ? 'gently curved' : t < 200 ? 'properly twisty' : 'relentlessly twisty';

  function story(f) {
    const stop = f.stops > 0 ? `I pulled over ${f.stops} time${f.stops === 1 ? '' : 's'} for a proper break, long enough to stretch and drink some water.` : 'I never stopped for more than a couple of minutes.';
    return [
      `I rolled out on ${f.date} with a full tank and nothing on the calendar. The plan was simple: ride, listen to the engine, and let the road decide the rest. By the time I parked the bike I had covered ${f.distanceKm} kilometers, and every one of them was worth it.`,
      `The road itself was ${twistyWord(f.twistyRaw)}. My twisty score came out at ${f.twistyScore} degrees of turning per kilometer, which tells you what kind of day it was for my wrists and my attention. Some stretches asked for patience and a light touch. Others let me settle in and breathe.`,
      `I spent ${f.movingTime} actually moving, with an average of ${f.avgKmh} kilometers per hour. My top speed touched ${f.topKmh}, and I will say it was a short, clean moment, nothing reckless. The climb added up to ${f.elevGainM} meters of elevation gain, and you feel every one of them in the air and in the engine note.`,
      `${stop} Moments like that are half the reason I ride. The numbers are fun to look at later, but what stays with me is the light, the smell of warm asphalt, and the quiet after the helmet comes off.`,
      'Same bike, same road, new story. I already know I am going back.'];
  }

  const nums = (s) => (s.match(/\d+(?:\.\d+)?/g) || []).map(Number);
  // numbers in text that are not in the facts (empty = clean)
  function guardNumbers(text, f) { const ok = new Set(nums(`${f.date} ${f.distanceKm} ${f.movingTime} ${f.avgKmh} ${f.topKmh} ${f.elevGainM} ${f.twistyScore} ${f.stops}`)); return nums(text).filter((n) => !ok.has(n)); }

  const api = { parseGPX, facts, story, guardNumbers, twistyWord };
  if (typeof module !== 'undefined') module.exports = api; else root.RideEngine = api;
})(this);
