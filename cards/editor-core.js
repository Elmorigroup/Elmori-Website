/* Elmori card editor core: safe-margin clamp + no-overlap moves.
 * Boxes are [x, y, w, h] as fractions of the TRIM box (same as template.json).
 * Usage (browser or Node):
 *   const core = require('./editor-core.js')  // or <script> -> window.ElmoriEditorCore
 *   const safe = core.safeBox(template, 'horizontal')
 *   const box  = core.moveElement(elements, 'name', dx, dy, safe)  // returns the accepted box
 */
(function (root) {
  const EPS = 1e-9;

  function safeBox(template, layout) {
    return template.guides[layout].safe.slice(); // [x, y, w, h]
  }

  function zoneRect(zone, layout, template) {
    let [x, y, w, h] = zone.box;
    const [tw, th] = template.layouts[layout].trimPx;
    if (zone.type === 'qr') w = h * th / tw;
    if (zone.type === 'line') h = Math.max(h, 2 / th);
    return [x, y, w, h];
  }

  // Keep the whole box inside the safe area. A box bigger than the safe area is shrunk to fit.
  function clampToSafe(box, safe) {
    let [x, y, w, h] = box;
    const [sx, sy, sw, sh] = safe;
    w = Math.min(w, sw); h = Math.min(h, sh);
    x = Math.min(Math.max(x, sx), sx + sw - w);
    y = Math.min(Math.max(y, sy), sy + sh - h);
    return [x, y, w, h];
  }

  function overlaps(a, b, gap = 0) {
    return a[0] < b[0] + b[2] + gap - EPS && b[0] < a[0] + a[2] + gap - EPS &&
           a[1] < b[1] + b[3] + gap - EPS && b[1] < a[1] + a[3] + gap - EPS;
  }

  function collides(box, id, elements, gap) {
    return Object.entries(elements).some(([k, b]) => k !== id && overlaps(box, b, gap));
  }

  // Move one element by (dx, dy). Clamped to the safe box; never lands on another element.
  // Tries the full move, then each axis alone, then the furthest collision-free point along the path.
  function moveElement(elements, id, dx, dy, safe, gap = 0, locked = []) {
    const cur = elements[id];
    if (locked.includes(id)) return cur; // reserved areas (postage, barcode) never move
    const cand = (fx, fy) => clampToSafe([cur[0] + dx * fx, cur[1] + dy * fy, cur[2], cur[3]], safe);
    for (const [fx, fy] of [[1, 1], [1, 0], [0, 1]]) {
      const b = cand(fx, fy);
      if (!collides(b, id, elements, gap)) { elements[id] = b; return b; }
    }
    let lo = 0, hi = 1; // binary search along the drag path
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      if (collides(cand(mid, mid), id, elements, gap)) hi = mid; else lo = mid;
    }
    const b = cand(lo, lo);
    if (!collides(b, id, elements, gap)) { elements[id] = b; return b; }
    return cur; // stay where it was
  }

  // Resize keeps the top-left anchor and is clamped the same way.
  function resizeElement(elements, id, newW, newH, safe, gap = 0, locked = []) {
    const cur = elements[id];
    if (locked.includes(id)) return cur;
    const b = clampToSafe([cur[0], cur[1], newW, newH], safe);
    if (collides(b, id, elements, gap)) return cur;
    elements[id] = b; return b;
  }

  function elementsFromTemplate(template, layout, side, opts = {}) {
    const out = {};
    for (const [k, z] of Object.entries(template.layouts[layout][side].zones)) {
      if (z.type === 'qr' && !opts.qr) continue;
      out[k] = zoneRect(z, layout, template);
    }
    return out;
  }

  function lockedIds(template, layout, side) {
    return Object.entries(template.layouts[layout][side].zones).filter(([, z]) => z.locked).map(([k]) => k);
  }

  function sidesOf(template, layout) {
    return ['front', 'back'].filter(s => template.layouts[layout][s]);
  }

  const api = { lockedIds, sidesOf, safeBox, zoneRect, clampToSafe, overlaps, moveElement, resizeElement, elementsFromTemplate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ElmoriEditorCore = api;
})(this);
