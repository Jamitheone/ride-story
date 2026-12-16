// Ride Story web: ride log (localStorage) + story feed. Everything runs on the device, nothing is uploaded.
(function () {
  const E = window.RideEngine, KEY = 'ridestory.log.v1', $ = (id) => document.getElementById(id);
  let log = []; try { log = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { log = []; }
  let cur = 0, err = '';
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(log)); } catch (e) { err = 'Storage is full, this ride will not persist.'; } };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function routeSvg(r) {
    if (!r || r.length < 2) return '';
    const k = Math.cos(r.reduce((a, p) => a + p[1], 0) / r.length * Math.PI / 180), P = r.map((p) => [p[0] * k, p[1]]);
    const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(Math.max(...xs) - x0, 1e-9), h = Math.max(Math.max(...ys) - y0, 1e-9);
    const s = Math.min(480 / w, 220 / h), ox = (500 - w * s) / 2, oy = (250 + h * s) / 2;
    const pt = P.map((p) => [ox + (p[0] - x0) * s, oy - (p[1] - y0) * s]), d = pt.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
    const a = pt[0], b = pt[pt.length - 1];
    return `<svg viewBox="0 0 500 250" role="img" aria-label="Route line"><path class="r" pathLength="1" d="${d}" fill="none" stroke="#ff6a2b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${a[0]}" cy="${a[1]}" r="6" fill="#f4ede4"/><circle cx="${b[0]}" cy="${b[1]}" r="8" fill="#ff6a2b" stroke="#211c16" stroke-width="3"/></svg>`;
  }

  function render() {
    $('log').innerHTML = log.map((f, i) => `<li tabindex="0" role="button" data-i="${i}" aria-current="${i === cur}"><b>${esc(f.name)}</b><small>${esc(f.date)} · ${f.distanceKm} km · ${esc(f.movingTime)}</small></li>`).join('') || '<li class="empty" style="cursor:default">No rides yet.</li>';
    const f = log[cur], e = err ? `<p class="err" role="alert">${esc(err)}</p>` : '';
    $('main').innerHTML = !f ? `${e}<div class="card empty"><p>Import a GPX file to see your ride story. It never leaves this device.</p></div>` :
      `${e}<article class="card"><h2>Ride card</h2><h3 style="margin:0;font:800 1.5rem ui-serif,Georgia,serif">${esc(f.name)}</h3><div class="empty">${esc(f.date)}</div>
      <div class="stats"><div class="stat"><b>${f.distanceKm} km</b><span>distance</span></div><div class="stat"><b>${esc(f.movingTime)}</b><span>moving</span></div><div class="stat"><b>${f.avgKmh}</b><span>avg km/h</span></div><div class="stat"><b>${f.topKmh}</b><span>top km/h</span></div><div class="stat"><b>${f.elevGainM} m</b><span>climbed</span></div><div class="stat"><b>${f.twistyScore}</b><span>twisty score</span></div><div class="stat"><b>${f.stops}</b><span>${f.stops === 1 ? 'stop' : 'stops'}</span></div></div>
      ${routeSvg(f.route)}</article>
      <article class="card story" style="margin-top:16px"><h2>Story</h2>${E.story(f).map((p) => `<p>${esc(p)}</p>`).join('')}
      <button class="ghost" type="button" id="del">Remove this ride</button></article>`;
  }

  function add(text, name) {
    try { const f = E.facts(E.parseGPX(text), name); if (E.guardNumbers(E.story(f).join('\n'), f).length) throw new Error('Story failed the number guard'); log.unshift(f); cur = 0; err = ''; save(); }
    catch (x) { err = 'Could not read that file: ' + x.message; }
    render();
  }

  $('file').addEventListener('change', (ev) => { const fl = ev.target.files[0]; if (!fl) return; fl.text().then((t) => add(t, fl.name.replace(/\.gpx$/i, ''))); ev.target.value = ''; });
  $('demo').addEventListener('click', () => fetch('samples/canyon_loop.gpx').then((r) => r.text()).then((t) => add(t, 'canyon_loop')).catch(() => { err = 'Sample needs a first online visit.'; render(); }));
  document.querySelector('label[for=file]').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('file').click(); } });
  $('log').addEventListener('click', (e) => { const li = e.target.closest('li[data-i]'); if (li) { cur = +li.dataset.i; render(); } });
  $('log').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { const li = e.target.closest('li[data-i]'); if (li) { e.preventDefault(); cur = +li.dataset.i; render(); } } });
  $('main').addEventListener('click', (e) => { if (e.target.id === 'del') { log.splice(cur, 1); cur = 0; save(); render(); } });

  if (!log.length) { // first visit: seed with the sample so the main screen is never empty
    fetch('samples/canyon_loop.gpx').then((r) => r.text()).then((t) => add(t, 'canyon_loop')).catch(render);
  }
  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
})();
