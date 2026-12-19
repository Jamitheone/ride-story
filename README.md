# Ride Story (web)

Turn a ride into a card and a short story. Free, private, installs to your phone, works offline. Plain HTML and JS, no framework, no build, no network calls, no account.

**Try it now (no install):** https://jamitheone.github.io/ride-story/ — opens in any browser; "Add to Home Screen" to install it as an app.

- Import a GPX file, or tap "Try a sample".
- Ride log: every ride you import is kept on your device (localStorage).
- Ride card: distance, moving time, average and top speed, climb, twisty score, stops, and the route line.
- Story: written from your own numbers, with a guard that blocks any figure not in your track.

## Run

```
python3 -m http.server 8080
```

Open http://localhost:8080. On a phone, serve over https and use Add to Home Screen. A service worker caches everything so it opens offline.

## Check

```
node test.js                # engine facts match the reference numbers
python3 oracle.py           # headless 390x844 and 1280x800, needs playwright
```

This is the free tier only. The native iOS app lives separately.

MIT licensed, see LICENSE.
