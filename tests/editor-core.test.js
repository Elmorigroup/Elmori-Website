// node tests/editor-core.test.js template.json  -> prints JSON {ok, moves, ...}
const path = require('path');
const fs = require('fs');
const core = require(path.join(__dirname, '..', 'cards', 'editor-core.js'));
const tpl = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));

let seed = 12345;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const res = { ok: true, lockedChecked: 0, moves: 0, rejectedOrShortened: 0, resizes: 0, violations: [] };

function check(els, safe, label) {
  const ids = Object.keys(els);
  for (const id of ids) {
    const [x, y, w, h] = els[id], [sx, sy, sw, sh] = safe;
    if (x < sx - 1e-9 || y < sy - 1e-9 || x + w > sx + sw + 1e-9 || y + h > sy + sh + 1e-9)
      res.violations.push(`${label}: ${id} outside safe`);
  }
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++)
      if (core.overlaps(els[ids[i]], els[ids[j]])) res.violations.push(`${label}: ${ids[i]} overlaps ${ids[j]}`);
}

for (const layout of Object.keys(tpl.layouts)) {
  const safe = core.safeBox(tpl, layout);
  for (const side of core.sidesOf(tpl, layout)) {
    const locked = core.lockedIds(tpl, layout, side);
    for (const qr of [false, true]) {
      const els = core.elementsFromTemplate(tpl, layout, side, { qr });
      const label = `${layout}/${side}/qr=${qr}`;
      check(els, safe, label + ' initial');
      const lockedStart = Object.fromEntries(locked.filter(k => els[k]).map(k => [k, els[k].slice()]));
      res.lockedChecked += Object.keys(lockedStart).length;
      const ids = Object.keys(els);
      for (let i = 0; i < 4000; i++) {
        const id = ids[Math.floor(rnd() * ids.length)];
        const before = els[id].slice();
        if (rnd() < 0.1) {
          core.resizeElement(els, id, before[2] * (0.7 + rnd() * 0.8), before[3] * (0.7 + rnd() * 0.8), safe, 0, locked);
          res.resizes++;
        } else {
          const dx = (rnd() - 0.5) * 1.2, dy = (rnd() - 0.5) * 1.2; // drags up to 60% of the card, often past the edge
          const b = core.moveElement(els, id, dx, dy, safe, 0, locked);
          if (Math.abs(b[0] - (before[0] + dx)) > 1e-9 || Math.abs(b[1] - (before[1] + dy)) > 1e-9) res.rejectedOrShortened++;
          res.moves++;
        }
        check(els, safe, `${label} step ${i}`);
        for (const [k, b0] of Object.entries(lockedStart)) if (els[k].some((v, j) => v !== b0[j])) res.violations.push(`${label}: locked ${k} moved`);
        if (res.violations.length) break;
      }
    }
  }
}
// explicit edge case: drag far off the card must stop at the 0.2 in safe line
const firstLayout = Object.keys(tpl.layouts)[0];
const safeH = core.safeBox(tpl, firstLayout);
const b = core.clampToSafe([-5, -5, 0.2, 0.1], safeH);
res.edgeClamp = { result: b.map(v => +v.toFixed(5)), safe: safeH, ok: Math.abs(b[0] - safeH[0]) < 1e-9 && Math.abs(b[1] - safeH[1]) < 1e-9 };
res.ok = res.violations.length === 0 && res.edgeClamp.ok;
res.violations = res.violations.slice(0, 5);
console.log(JSON.stringify(res));
if (!res.ok) process.exitCode = 1;
