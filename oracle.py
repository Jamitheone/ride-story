# python3 oracle.py : headless 390x844 + 1280x800, main screen renders, zero console errors, manifest + SW active, then offline reload.
import http.server, threading, functools, sys, os, json
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.abspath(__file__)))
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory='.')
H.log_message = lambda *a, **k: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_port}/'; bad = 0
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h in ((390, 844), (1280, 800)):
        ctx = b.new_context(viewport={'width': w, 'height': h}); pg = ctx.new_page(); errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(url); pg.wait_for_selector('.card h3'); pg.wait_for_function('navigator.serviceWorker.controller || navigator.serviceWorker.ready.then(r=>!!r.active)')
        pg.evaluate('navigator.serviceWorker.ready'); pg.reload(); pg.wait_for_selector('.card h3')
        m = json.loads(pg.evaluate("fetch(document.querySelector('link[rel=manifest]').href).then(r=>r.text())"))
        sw = pg.evaluate("navigator.serviceWorker.getRegistration().then(r=>!!(r&&r.active))")
        title = pg.inner_text('.card h3'); logn = pg.locator('#log li[data-i]').count(); svg = pg.locator('svg path.r').count()
        ctx.set_offline(True); pg.reload(); pg.wait_for_selector('.card h3'); off = pg.inner_text('.card h3')
        overflow = pg.evaluate('document.documentElement.scrollWidth > innerWidth')
        pg.screenshot(path=f'oracle_{w}x{h}.png')
        ok = not errs and sw and m['name'] == 'Ride Story' and title == 'canyon_loop' and logn >= 1 and svg == 1 and off == title and not overflow
        bad += not ok
        print(f'{w}x{h}: main={title!r} log={logn} route_svg={svg} console_errors={len(errs)} {errs} manifest={m["name"]!r} sw_active={sw} offline_reload={off!r} h_overflow={overflow} -> {"PASS" if ok else "FAIL"}')
    b.close()
sys.exit(bad)
