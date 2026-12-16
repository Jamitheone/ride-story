// node test.js : engine matches the Python/Swift facts. Prints "ride-story web tests ok".
const fs = require('fs'), E = require('./engine.js'); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL ' + m); } };
const f = (n) => E.facts(E.parseGPX(fs.readFileSync(__dirname + '/samples/' + n + '.gpx', 'utf8')), n);
const a = f('canyon_loop'), b = f('highway_run');
ok(a.distanceKm === 26.0 && a.twistyScore === 277 && a.elevGainM === 419, 'canyon ' + a.distanceKm + '/' + a.twistyScore);
ok(b.distanceKm === 44.9 && b.twistyScore === 0, 'highway ' + b.distanceKm + '/' + b.twistyScore);
ok(E.guardNumbers(E.story(a).join('\n'), a).length === 0, 'story numbers clean');
ok(E.guardNumbers('I rode 999 km', a).join() === '999', 'guard catches a made-up number');
let t = false; try { E.parseGPX('<gpx/>'); } catch (e) { t = true; } ok(t, 'empty gpx rejected');
console.log(fails ? fails + ' failed' : 'ride-story web tests ok'); process.exit(fails ? 1 : 0);
