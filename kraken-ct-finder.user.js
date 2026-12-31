// ==UserScript==
// @name         Kraken Christmas Town Finder
// @namespace    kraken.ct.finder
// @version      2.11.2
// @description  Live snow globe walkthroughs that point the way as you walk, plus a map where you can look up any co-ordinate. Never moves by itself: one press is one tap on Torn's own map.
// @author       -TheKraken- [3616083]
// @match        https://www.torn.com/christmas_town.php*
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @connect      xmastownatlas.felsync.dev
// @connect      api.torn.com
// @downloadURL  https://raw.githubusercontent.com/JaySquire22/krakens-war-room-scripts/main/kraken-ct-finder.user.js
// @updateURL    https://raw.githubusercontent.com/JaySquire22/krakens-war-room-scripts/main/kraken-ct-finder.user.js
// @run-at       document-start
// ==/UserScript==

/*
 * Kraken Christmas Town Finder by -TheKraken- [3616083].
 * Map data and guides: Christmas Town Atlas by Felsync [3921027] - https://xmastownatlas.felsync.dev
 *
 * Data use: talks to xmastownatlas.felsync.dev (maps and guides) and api.torn.com (your snow globes).
 * Your API key goes only to Torn. Progress is stored on this device only.
 * Never moves by itself: each press of the walk button is passed on as one tap on Torn's own map.
 */

(function () {
  'use strict';

  const PW = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
  if (PW.__krakenCtFinder) return;
  PW.__krakenCtFinder = true;

  const API = 'https://xmastownatlas.felsync.dev/api/v1';
  const CLIENT = 'kraken-ct-finder';
  const MAIN_MAP = '5be8379b241ebe455993a48e';
  const STORE = 'krakenCtFinder';
  const COLOURS = {"Snow Patches":"f5f5f5fc","Ground":"bcc0c0ff","Area Ice Cave":"7fa7b5eb","Nature Trees":"82998740","Wall Hedge":"848e5d4c","Area Cave":"3f3d40e9","Indoor Walls":"7b533f21","Snow Edges":"f3f3f3ee","Indoor Carpets":"aba2afe8","Road":"7b7b7bfe","Paths":"cdd0d05c","River":"c8e4f1a6","Area Santa's Grotto":"87a69106","Decorations":"cfc6aa07","Snow Patches Transparent":"bfbfbf19","Area Farm":"ac967609","Area Graveyard":"dee0e0ff","Wall Stone":"aca6a061","Indoor Bathroom and Laundry":"595c5de3","Nature Flora":"4e8a6812","Wall Jail":"8775700c","Road Blocks":"c2bc8e13","Lighting":"c6c18e13","Wall Iron Railings":"7377780b","Minigame Stands":"484441c6","Indoor Living Room":"916c5a3d","Shops":"a7ddee1c","Indoor Lighting":"e3b3530a","Indoor Bedroom":"9b887329","Area Jail":"a57d6bb9","Indoor Kitchen":"bbaaa39b","Area Lake Site":"ada18a24","Indoor Home Office":"66725a26","Cliffs":"a29ea110","Bridge":"babbbc67","Wall Hedge Dark":"6f704946","Indoor Garden":"92615216","Wall Perimeter Fence":"91949714","Pub":"8b6e4815","Area Industrial":"9a947022","First Aid":"7d948416","Gates":"b2cfcd61","Area Carnival":"9f8c8431","Housing Worn":"9d898072","Seating":"8e8d871c","Random Stuff":"8d8c8355","Area Camp Site":"96867220","Area Park":"6673761e","Area Sawmill":"8d7a712e","Decorations Alphabet":"b58e5210","Vehicles":"5f4d592e","Signs":"a38d591c","Housing Fancy Brick":"9b8b8060","Housing Fancy Wood":"8f90906a","Housing Fancy Stone":"aca5a26a"};
  // Pre-drawn maps, 16 px a square in 128-square blocks: id -> [file, left, top, columns, rows, blocks]
  const SHEETS = {"5be8379b241ebe455993a48e":["a",0,512,4,6,[[1,1],[0,3],[1,2],[0,1],[3,0],[0,5],[1,3],[1,4],[3,1],[0,4],[2,0],[1,5],[3,4],[0,2],[3,3],[2,1]]],"6949702ba97d1e63b80ac10e":["b",0,512,6,5,[[3,3],[4,3],[4,4],[2,2],[0,3],[3,4],[3,2],[0,0],[2,3],[5,3],[0,4],[2,4],[1,4],[5,4],[4,2],[1,3]]],"5fff933ec57728037c0d6f79":["c",0,512,8,5,[[2,1],[2,0],[0,0],[6,0],[1,1],[1,2],[3,0],[4,1],[3,1],[1,0],[7,0],[4,0],[3,3],[2,2],[5,1],[3,4],[5,0],[0,1]]],"5fe0f7b0b77f506cf56dddda":["d",0,384,5,4,[[3,2],[2,1],[3,1],[1,0],[2,2],[0,3],[2,0],[1,1],[4,1],[3,3],[4,2]]],"61c618fdde77a73e6f726897":["e",0,512,6,8,[[5,7],[2,7],[0,0],[3,7],[0,7],[1,7],[4,7]]],"61c9b5b6afb19d541f0746f8":["f",256,128,4,3,[[1,2],[2,1],[1,1],[0,1],[2,2],[1,0],[0,0],[3,1],[2,0]]],"5dcad3790bbda5818177f67a":["g",0,128,2,2,[[0,0],[0,1],[1,1],[1,0]]],"5db19d3b0bbda5ba2672c0db":["h",0,512,2,5,[[0,3],[0,4],[1,4],[1,3],[0,0],[1,0]]],"61e05a61dfbf5c4f5d177792":["i",0,512,8,8,[[4,3],[0,0],[1,0],[1,7],[4,4],[7,3],[1,1],[0,7],[3,3],[0,1],[3,4],[7,4],[6,3],[6,4]]],"5db1c849a86d0d10433ff89d":["j",0,128,2,2,[[0,1],[0,0],[1,1],[1,0]]],"69502aeef99cf3b9d20b91c4":["k",256,128,4,2,[[2,0],[0,0],[1,0],[1,1],[0,1],[2,1],[3,0],[3,1]]],"5fadac5ca3778521ed06d5bb":["l",256,256,3,3,[[1,0],[2,1],[0,0],[1,2],[1,1],[2,2]]],"68a5654a52906cc99901c34c":["m",0,256,2,3,[[0,1],[1,1],[0,2],[1,2],[0,0]]],"5ddbf72d9b1c9ed5a02db96b":["n",0,128,2,2,[[0,1],[0,0],[1,1],[1,0]]],"5fe73b1684282e491c4c917e":["o",0,128,2,4,[[0,3],[0,1],[0,2],[0,0],[1,2]]],"6508e6b190cd280ff30ba4ba":["p",0,512,8,8,[[7,7],[7,0],[0,0],[0,7],[6,0]]],"5dd407720bbda57f1c26faa9":["q",0,128,2,2,[[1,1],[1,0],[0,1]]],"5f8f1fce15d0f81cb74d138d":["r",0,128,2,2,[[0,1],[1,1],[0,0],[1,0]]],"5f8db38fb7015a05a01b9312":["s",0,128,5,2,[[4,1],[0,1],[3,0],[3,1],[4,0]]]};
  const SHEET_AT = ['https://cdn.jsdelivr.net/gh/JaySquire22/krakens-war-room-scripts@067cce5ac20576a8ac6de14beb4ecef22e70bd23/ct-maps/', 'https://raw.githubusercontent.com/JaySquire22/krakens-war-room-scripts/main/ct-maps/'];
  const DETAIL = 10;        // px per square at which real artwork is drawn
  const MIN_S = 0.25, MAX_S = 40, FIND_S = 14;

  /* ---------- saved settings ---------- */
  let saved = { map: null, target: null, recent: [] };
  try { saved = Object.assign(saved, JSON.parse(localStorage.getItem(STORE) || '{}')); } catch (_) {}
  if (!Array.isArray(saved.recent)) saved.recent = [];
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch (_) {} };

  /* ---------- state ---------- */
  const VERSION = '2.11.2';
  let you = null, netPos = null, liveMap = null;
  let maps = [], map = null, loadToken = 0;
  let open = false, ui = null;
  const view = { x: 80, y: 40, s: 2 };       // map co-ordinate at the centre of the canvas

  /* ---------- live walkthroughs ---------- */
  // tour = the guide being followed. Each step's route is cut into straight legs [x1, y1, x2, y2]
  let guides = [], tour = null, tourBusy = false, last = null;
  const far = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  const short = (t) => String(t).replace(/\s*Snow ?globe/i, '').replace(/\s*\(?speedrun\)?/i, '').trim();
  const guideFor = (id) => guides.find((q) => q.mapIds[0] === id);

  function legsOf(paths) {
    const out = [];
    for (const a of paths || []) {
      // A path that restarts from an earlier corner is a fork: drop the optional branch, keep the one to the goal
      const end = out[out.length - 1];
      if (end && (end[2] !== a[0] || end[3] !== a[1])) { const k = out.findIndex((l) => l[0] === a[0] && l[1] === a[1]); if (k > 0) out.length = k; }
      for (let i = 0; i + 3 < a.length; i += 2) {
        const l = out[out.length - 1], n = a.slice(i, i + 4);
        if (n[0] === n[2] && n[1] === n[3]) continue;
        if (l && l[2] === n[0] && l[3] === n[1] && Math.atan2(l[2] - l[0], l[3] - l[1]) === Math.atan2(n[2] - n[0], n[3] - n[1])) { l[2] = n[2]; l[3] = n[3]; } else out.push(n);
      }
    }
    return out;
  }
  // Steps that aren't over just because you got there: these wait for Done
  const WAIT = /\b(every|until|till|repeatedly|any parsnip|gathered all)\b/i;
  // Corrections to the Atlas guides, only applied while the step they fix still reads the same
  function mend(id, steps) {
    if (String(id) !== '7' || !steps[37] || steps[9].t !== 'Sleep again' || !/every glyph/.test(steps[37].t)) return null;
    const g = steps[37];
    g.t = 'Step on all six glyphs, then press Done.\nBlue fish · Red ruby · Green holly\nYellow parsnip · Purple 10 wood · Pink raisins\nIf one gives you a hint, that item is still missing.';
    g.areas = [[15, 72, 1, 1], [17, 72, 1, 1], [15, 74, 1, 1], [17, 74, 1, 1], [15, 76, 1, 1], [17, 76, 1, 1]];
    steps[5].t = 'Walk over every square of soil until it says you\u2019ve done all you can here'; steps[5].areas = [[70, 124, 5, 5]];
    steps[12].t = 'Pick up any parsnip.\nIf the plants aren\u2019t grown yet, walk over them all, then go and sleep again.'; steps[12].areas = [[55, 98, 5, 5]];
    const mk = (t, x, y, more) => Object.assign({ part: steps[8].part, t, at: { x, y }, r: 0, raw: [], legs: [], areas: [], wait: false }, more);
    steps.splice(9, 0,
      mk('Leave the house', 39, 117), mk('Go back to the greenhouse', 38, 54),
      mk('Water the plants: walk over every one until it says you\u2019ve done all you can.\nStill bare soil? Finish planting it, then sleep.', 32, 96, { wait: true, areas: [[30, 98, 5, 5]] }),
      mk('Leave the greenhouse', 32, 90), mk('Go back into the house', 45, 55));
    return { from: 9, count: 5 };
  }
  // Doors whose other side depends on how far you've got: map id -> [door x, y, to x, y]
  const MORE_DOORS = { '68a5654a52906cc99901c34c': [[38, 54, 72, 117], [38, 54, 32, 91]] };
  async function begin(id) {
    if (local(id)) return beginOrn(id);
    if (tourBusy) return;
    tourBusy = true;
    if (open) say('Loading walkthrough…');
    try {
      await loadIndex();
      const g = await getJson('/guides/' + encodeURIComponent(id) + '.json');
      if (g.schema !== 1 || !Array.isArray(g.parts)) throw new Error('format');
      const steps = [];
      for (const p of g.parts) for (const s of p.steps) {
        const ok = s.x !== null && s.y !== null && isFinite(s.x) && isFinite(s.y);
        const raw = legsOf(s.arrows);
        steps.push({ part: p.name || 'The route', t: String(s.t || ''), at: ok ? { x: s.x, y: s.y } : null, r: s.r || 0, raw, legs: quicker(id, steps.length, s.arrows) || raw, areas: s.areas || [], wait: WAIT.test(s.t || '') });
      }
      const added = mend(id, steps);
      if (!steps.length) throw new Error('format');
      let at = (saved.prog || {})[id] || 0;
      // Someone part-way through when steps were added keeps their place
      if (added && !(saved.mended || {})[id]) { if (at >= added.from) at += added.count; saved.mended = Object.assign({}, saved.mended, { [id]: 1 }); saved.prog = Object.assign({}, saved.prog, { [id]: at }); }
      tour = { id, map: g.mapIds[0], name: short(g.name), by: g.by && g.by.name, credit: g.credit, steps, i: Math.min(at, steps.length - 1), leg: 0, been: false };
      saved.tour = id; saved.target = null; last = null;
      locate(); save(); fillSteps(); toggle(false); guideDraw(); loadNav(tour.map);
    } catch (_) {
      if (open) say('Couldn\u2019t load the walkthrough. Try again in a moment.');
    }
    tourBusy = false;
  }
  function leave() {
    tour = null; saved.tour = null; save(); worldHide(); heading = null; lightUp();
    ui.hud.hidden = true; badge();
    if (open) { describe(); draw(); }
  }
  // Your position, but only while you are in the map this guide is for
  const walker = () => (you && tour && (!liveMap || liveMap === tour.map) ? you : null);

  function nearest(p, from) {
    let best = null;
    tour.steps[tour.i].legs.forEach((l, i) => {
      if (i < from) return;
      const n = Math.max(Math.abs(l[2] - l[0]), Math.abs(l[3] - l[1]));
      for (let k = 0; k <= n; k++) {
        const q = { x: Math.round(l[0] + (l[2] - l[0]) * k / n), y: Math.round(l[1] + (l[3] - l[1]) * k / n) }, d = far(p, q);
        if (!best || d < best.d) best = { d, q, i };
      }
    });
    return best;
  }
  // Works out which leg you are on from where you are standing
  function locate() {
    const p = walker(); if (!p) return;
    const legs = tour.steps[tour.i].legs; if (!legs.length) return;
    const on = nearest(p, tour.leg);
    if (on.d <= 1) tour.leg = Math.max(tour.leg, on.i);
    else { const back = nearest(p, 0); if (back.d <= 1) tour.leg = back.i; }
    while (tour.leg < legs.length - 1 && far(p, { x: legs[tour.leg][2], y: legs[tour.leg][3] }) <= 1) tour.leg++;
  }
  const startOf = (s) => (s && s.legs.length ? { x: s.legs[0][0], y: s.legs[0][1] } : null);
  function go(i) {
    tour.i = Math.max(0, Math.min(tour.steps.length - 1, i));
    tour.leg = 0; tour.been = false; locate();
    if (nav) { nav.seenDoors.clear(); nav.key = ''; nav.path = null; }
    if (!local(tour.id)) saved.prog = Object.assign({}, saved.prog, { [tour.id]: tour.i });
    save();
    guideDraw();
  }
  // Called every time you move
  function follow() {
    if (!tour) return;
    const p = walker(); if (!p) return guideDraw();
    const st = tour.steps[tour.i], next = tour.steps[tour.i + 1], ns = startOf(next);
    const jumped = last && far(last, p) > 3;
    const before = last;
    if (jumped) usedDoor(last, p);
    last = p;
    // An entrance has just dropped you where the next step begins
    if (jumped && !st.wait && ns && far(p, ns) <= 3 && !(st.legs.length && nearest(p, 0).d <= 1)) return go(tour.i + 1);
    // This step was the door itself, and you're through it
    if (jumped && !st.wait && next && !ns && st.at && nav && nav.doors.has(at(st.at.x, st.at.y)) && far(before, st.at) <= 1) return go(tour.i + 1);
    locate();
    if (st.at && tour.leg >= st.legs.length - 1 && far(p, st.at) <= 1 + st.r) tour.been = true;
    // You did this step and have set off along the next route
    else if (tour.been && !st.wait && next && !jumped && far(p, st.at) >= 2 + st.r) {
      if (ns) {
        const l = next.legs, on = l.some((a) => {
          const n = Math.max(Math.abs(a[2] - a[0]), Math.abs(a[3] - a[1]));
          for (let k = 0; k <= n; k++) if (far(p, { x: Math.round(a[0] + (a[2] - a[0]) * k / n), y: Math.round(a[1] + (a[3] - a[1]) * k / n) }) <= 1) return true;
          return false;
        });
        if (on && far(ns, st.at) <= 3) return go(tour.i + 1);
      } else if (next.at && far(p, next.at) < far(st.at, next.at) - 1 && far(st.at, next.at) <= 40) return go(tour.i + 1);
    }
    guideDraw(); corner(p);
  }
  function words(a, b) {
    const x = b.x - a.x, y = b.y - a.y, o = [];
    if (x) o.push(Math.abs(x) + (x > 0 ? ' right' : ' left'));
    if (y) o.push(Math.abs(y) + (y > 0 ? ' up' : ' down'));
    return o.join(', ');
  }
  // Which way to go right now
  function now() {
    const st = tour.steps[tour.i], p = walker(), l = st.legs[tour.leg];
    if (!p) return { p, to: l ? { x: l[2], y: l[3] } : st.at };
    if (tour.been && (st.wait || far(p, st.at) <= 1 + st.r)) return { p, to: st.at, stay: st.wait };
    if (!l) {
      const path = st.at && far(p, st.at) ? wayTo(p, st) : null;
      return path && path.length > 1 ? { p, to: run(path), path } : { p, to: st.at, straight: true };
    }
    const n = nearest(p, tour.leg);
    if (!n.d) {
      const to = { x: l[2], y: l[3] }, m = (learned[tour.map] || new Map()).get(at(p.x, p.y)) || 0;
      const i = far(p, to) ? Math.round(Math.atan2(to.x - p.x, to.y - p.y) / (Math.PI / 4) + 8) % 8 : -1;
      // Torn says the quicker route is blocked here, so go back to the guide's own
      if (i >= 0 && ((m >> i) & 1) && st.raw !== st.legs) { st.legs = st.raw; tour.leg = 0; locate(); nav && (nav.key = ''); return now(); }
      return { p, to, shut: i >= 0 && !!((m >> i) & 1) };
    }
    const path = wayTo(p, st), b = tour.leg && st.legs[tour.leg - 1];
    // One square short of a corner that can't be cut: finish the straight first
    if (b && n.d === 1 && (!path || path.length > 3) && far(p, { x: b[2], y: b[3] }) === 1) return { p, to: { x: b[2], y: b[3] } };
    if (path && path.length > 1) return { p, to: run(path), path, lost: n.d > 1 };
    return n.d > 1 ? { p, to: n.q, lost: true, blind: true } : { p, to: { x: l[2], y: l[3] } };
  }
  function guideDraw() {
    if (!ui) return;
    ui.hud.hidden = !tour || open;
    badge(); padShow();
    if (!tour) return;
    const st = tour.steps[tour.i], n = now(), legs = st.legs.length, fin = tour.i === tour.steps.length - 1;
    let ang = null, move, hint = '';
    if (you && liveMap && liveMap !== tour.map) {
      const m = maps.find((q) => q.id === tour.map);
      move = 'Different map'; hint = 'This walkthrough is for ' + (m ? m.name : 'another map') + '. It carries on when you\u2019re back.';
    } else if (!n.p) {
      move = n.to ? 'Go to ' + n.to.x + ', ' + n.to.y : 'Follow the text'; hint = 'Take a step so I can see where you are.';
    } else if (!n.to) { move = 'Follow the text'; hint = 'No fixed place for this one. Press Done after.'; }
    else if (n.stay || (tour.been && far(n.p, st.at) <= 1 + st.r)) {
      move = '✓ You\u2019re here'; hint = fin && !local(tour.id) ? 'Last step. Press Finish when you have the globe.' : n.stay ? 'Take your time. This step waits until you press Done.' : 'Do this step, then walk on or press Done.';
      if (!n.stay && far(n.p, st.at)) ang = Math.atan2(st.at.x - n.p.x, st.at.y - n.p.y);
    } else if (!far(n.p, n.to)) move = '✓ You\u2019re here';
    else {
      ang = Math.atan2(n.to.x - n.p.x, n.to.y - n.p.y); move = words(n.p, n.to);
      const d = far(n.p, n.to), at = 'to ' + n.to.x + ', ' + n.to.y;
      hint = n.path && door(n.path) ? 'Through the entrance at ' + door(n.path).x + ', ' + door(n.path).y + ' · ' + (n.path.length - 1) + ' steps in all' : n.lost ? (n.blind && d > 40 ? 'The route is a long way off. You may need an entrance first.' : n.blind ? 'Off the route. Can\u2019t see a way round the walls, so this is a straight line.' : 'Off the route. This leads you back to it.')
        : n.shut ? 'Torn says this way is blocked. You may need to do something here first.'
        : n.straight ? at + (nav && nav.seenDoors.size ? ' · the door you used doesn\u2019t lead there yet, so an earlier step may not be finished' : nav ? ' · no way found on foot, so you may need an entrance' : ' · straight line, walls not checked') : n.path ? at + ' · ' + (n.path.length - 1) + ' steps in all' : at + ' · turn ' + (tour.leg + 1) + ' of ' + legs;
    }
    ui.move.textContent = move; ui.hint.textContent = hint; ui.step.textContent = st.orn && chance(st.orn) ? st.t.split(':')[0] + ': ' + SPENT[chance(st.orn)] : st.t;
    heading = ang === null || (tour.been && far(n.p, st.at) <= 1 + st.r) ? null : Math.round(ang / (Math.PI / 4) + 8) % 8;
    ui.walk.hidden = heading === null; lightUp();
    if (ang !== null) ui.needle.setAttribute('transform', 'rotate(' + (ang * 180 / Math.PI) + ')');
    ui.jump.value = String(tour.i);
    ui.done.textContent = fin ? 'Finish' : 'Done'; ui.prev.disabled = !tour.i;
    worldDraw(st, n);
    if (open) draw();
  }
  function fillSteps() {
    ui.jump.textContent = ''; let group = null;
    tour.steps.forEach((s, i) => {
      if (!i || tour.steps[i - 1].part !== s.part) { group = document.createElement('optgroup'); group.label = s.part; ui.jump.append(group); }
      group.append(new Option((i + 1) + '/' + tour.steps.length + '  ' + s.t.split('\n')[0], i));
    });
    ui.thanks.textContent = 'Red button: tap for a step, double-tap to keep walking, tap again to stop or turn. ' + (local(tour.id) ? '' : tour.name + ' guide by ' + tour.by + (tour.credit ? ', original by ' + tour.credit : '') + ' · Christmas Town Atlas');
  }
  function finish() {
    if (local(tour.id)) { leave(); if (key) check(); return; }
    const n = GLOBES[tour.map], prog = Object.assign({}, saved.prog);
    delete prog[tour.id]; saved.prog = prog;
    if (n && !key) own.add(norm(n));
    leave(); if (key) check(); globes();
  }

  /* ---------- walking ---------- */
  // Torn walks in the direction you tap on its map, and keeps going if you double-tap.
  // Each press of our button is passed on as exactly one tap there. Nothing is ever sent without a press.
  let heading = null, held = { h: 0, t: 0 }, turnAt = '';
  const SIDES = ['top', 'right-top', 'right', 'right-bottom', 'bottom', 'left-bottom', 'left', 'left-top'];
  function lightUp() {
    document.querySelectorAll('.kctf-lit').forEach((e) => { if (heading === null || !tour || !e.classList.contains(SIDES[heading])) e.classList.remove('kctf-lit'); });
    if (tour && heading !== null) { const e = document.querySelector('.map-controls li.' + SIDES[heading]); if (e) e.classList.add('kctf-lit'); }
  }
  let tapping = Promise.resolve(), waiting = 0;
  function press(e, way) {
    const dir = way === undefined ? heading : way;
    if (!e.isTrusted || dir === null || waiting > 1) return;
    // The second tap of a double-tap keeps the first one's direction, even if you've just reached a corner
    const t = Date.now(), h = way === undefined && t - held.t < 400 ? held.h : dir; held = { h, t };
    // Let go of one tap before starting the next, as a finger would
    waiting++; tapping = tapping.then(() => tapMap(h, t)).then(() => { waiting--; }, () => { waiting--; });
  }
  async function tapMap(h, t) {
    const root = document.querySelector('#christmastownroot'), me = document.querySelector('#world .svgImageWrap.you') || document.querySelector('.svgImageWrap.you');
    const b = me && me.getBoundingClientRect();
    if (!root || !b || !b.width) { note('Can\u2019t find you on Torn\u2019s map, so tap the map itself.'); return; }
    const size = b.width > 12 && b.width < 130 ? b.width : 30;
    const x = b.left + b.width / 2 + DIRS[h][0] * size * 1.3, y = b.top + b.height / 2 - DIRS[h][1] * size * 1.3;
    ui.root.style.pointerEvents = 'none'; ui.hud.style.pointerEvents = 'none';
    const el = document.elementFromPoint(x, y);
    ui.root.style.pointerEvents = ''; ui.hud.style.pointerEvents = '';
    if (!el || !root.contains(el)) { note('Scroll so your character is on screen, then press again.'); return; }
    const o = { clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, buttons: 1, pointerId: 1, pointerType: 'touch', isPrimary: true };
    let finger = null;
    try { finger = new Touch({ identifier: t, target: el, clientX: x, clientY: y, pageX: x + scrollX, pageY: y + scrollY }); } catch (_) {}
    const touch = (type, on) => { if (finger) try { el.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: on ? [finger] : [], targetTouches: on ? [finger] : [], changedTouches: [finger] })); } catch (_) {} };
    const P = window.PointerEvent || MouseEvent;
    el.dispatchEvent(new P('pointerdown', o)); touch('touchstart', true); el.dispatchEvent(new MouseEvent('mousedown', o));
    await new Promise((ok) => setTimeout(ok, 90));
    const u = Object.assign({}, o, { buttons: 0 });
    el.dispatchEvent(new P('pointerup', u)); touch('touchend', false); el.dispatchEvent(new MouseEvent('mouseup', u)); el.dispatchEvent(new MouseEvent('click', u));
    await new Promise((ok) => setTimeout(ok, 30));
  }
  // A buzz when it's time to turn, since Torn keeps walking until you stop it
  function corner(p) {
    const k = tour.i + ':' + heading;
    if (turnAt && turnAt !== k && Date.now() - held.t < 60000) try { navigator.vibrate(heading === null ? [60, 60, 60] : 60); } catch (_) {}
    turnAt = k;
  }

  /* ---------- finding a way round walls ---------- */
  // Directions clockwise from up, in the same order as the wall bits
  const DIRS = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
  const at = (x, y) => (x + 2000) * 4096 + (y + 2000);
  let nav = null;
  // Pure black artwork is empty space, not floor
  const VOID = new Set(["Ground/258.png", "Ground/259.png", "Ground/260.png", "Ground/261.png", "Ground/262.png", "Ground/263.png", "Ground/264.png", "River/8.png", "River/9.png"]);
  // What Torn itself says about the sides of squares you've stood on. This beats the Atlas. Map id -> square -> wall bits
  const learned = {};
  const SIDE_NAMES = ['top', 'rightTop', 'right', 'rightBottom', 'bottom', 'leftBottom', 'left', 'leftTop'];
  function learn(p, b) {
    if (!p || !b || typeof b !== 'object' || !liveMap) return;
    let m = 0, known = 0;
    SIDE_NAMES.forEach((k, i) => { if (typeof b[k] === 'boolean') { known++; if (b[k]) m |= 1 << i; } });
    if (known < 8) return;
    const l = learned[liveMap] || (learned[liveMap] = new Map()), k = at(p.x, p.y);
    if (l.get(k) === m) return;
    l.set(k, m);
    if (nav && nav.id === liveMap && (nav.wall.get(k) || 0) !== m) { nav.key = ''; nav.path = null; }
  }
  function shut(x, y, i) {
    const l = learned[nav.id], a = at(x, y), b = at(x + DIRS[i][0], y + DIRS[i][1]), j = (i + 4) % 8;
    if (l && l.has(a)) return (l.get(a) >> i) & 1;
    if (l && l.has(b)) return (l.get(b) >> j) & 1;
    if (nav.trod.has(a * 8 + i)) return 0;   // the guide itself walks this way
    return nav.empty.has(b) || (((nav.wall.get(a) || 0) >> i) & 1) || (((nav.wall.get(b) || 0) >> j) & 1);
  }
  // Walls that are drawn on the map but that nobody has logged. Treated as unlikely ways through, not impossible ones
  let drawnFile = null;
  async function drawnWalls(id) {
    const out = new Map();
    for (const base of drawnFile ? [] : SHEET_AT) { try { const q = await realFetch.call(PW, base + 'walls.json', { credentials: 'omit' }); if (q.ok) { drawnFile = await q.json(); break; } } catch (_) {} }
    const l = (drawnFile || {})[id] || [];
    for (let i = 0; i < l.length; i += 4) for (let k = 0; k < l[i + 2]; k++) out.set(at(l[i + 1] + k, l[i]), l[i + 3]);
    return out;
  }
  async function loadNav(id) {
    if (nav && nav.id === id) return;
    nav = null;
    try {
      const d = await getJson('/maps/' + encodeURIComponent(id) + '.json');
      if (!tour || tour.map !== id || d.schema !== 1) return;
      const seen = new Set(), n = (d.explored && d.explored.block) || 32, w = n / 4, rows = (d.explored && d.explored.rows) || {};
      for (const k of Object.keys(rows)) {
        const [bx, by] = k.split(',').map(Number);
        for (let j = 0; j < n; j++) { const b = parseInt(rows[k].slice(j * w, j * w + w), 16); if (b) for (let i = 0; i < n; i++) if ((b >>> i) & 1) seen.add(at(bx + i, by - j)); }
      }
      const wall = new Map();
      for (const [x, y, m] of (d.walls && d.walls.squares) || []) wall.set(at(x, y), m);
      // Empty space: squares whose top solid floor tile is black, apart from any the guide itself walks on
      const trod = new Set();
      const empty = new Set(), solid = /\/(Ground|River|Road|Indoor Carpets|Paths|Bridge|Area [^/]+)\//;
      for (const t of d.tiles) {
        if (t[5]) continue;
        const name = String(d.pictures[t[4]]), dark = VOID.has(name.split('library/')[1]);
        if (!dark && !solid.test(name)) continue;
        for (let x = Math.floor(t[0]); x < t[0] + t[2]; x++) for (let y = Math.ceil(t[1]); y > t[1] - t[3]; y--) { if (dark) empty.add(at(x, y)); else empty.delete(at(x, y)); }
      }
      for (const st of tour.steps) for (const l of st.raw.concat(st.legs)) {
        const m = Math.max(Math.abs(l[2] - l[0]), Math.abs(l[3] - l[1])), q = (k) => [Math.round(l[0] + (l[2] - l[0]) * k / m), Math.round(l[1] + (l[3] - l[1]) * k / m)];
        for (let k = 0; k < m; k++) { const [x, y] = q(k), [u, v] = q(k + 1), i = DIRS.findIndex((d) => d[0] === u - x && d[1] === v - y); if (i >= 0) { trod.add(at(x, y) * 8 + i); trod.add(at(u, v) * 8 + (i + 4) % 8); } }
      }
      for (const st of tour.steps) {
        if (st.at) empty.delete(at(st.at.x, st.at.y));
        for (const l of st.raw.concat(st.legs)) { const m = Math.max(Math.abs(l[2] - l[0]), Math.abs(l[3] - l[1])); for (let k = 0; k <= m; k++) empty.delete(at(Math.round(l[0] + (l[2] - l[0]) * k / m), Math.round(l[1] + (l[3] - l[1]) * k / m))); }
      }
      // Entrances: walking onto one drops you somewhere else
      const doors = new Map(), avoid = new Set();
      for (const e of d.entrances || []) {
        const k = at(e.x, e.y);
        if (e.hazard) avoid.add(k); else { if (!doors.has(k)) doors.set(k, []); doors.get(k).push([e.toX, e.toY]); }
      }
      for (const [x, y, u, v] of MORE_DOORS[id] || []) { const k = at(x, y); if (!doors.has(k)) doors.set(k, []); if (!doors.get(k).some((o) => o[0] === u && o[1] === v)) doors.get(k).push([u, v]); }
      // Doorways are often drawn over black. Somewhere people come in, go out or have stood isn't empty space
      for (const [k, to] of doors) { empty.delete(k); for (const [x, y] of to) empty.delete(at(x, y)); }
      for (const k of wall.keys()) empty.delete(k);
      nav = { seenDoors: new Map(), id, seen, wall, empty, trod, doors, avoid, drawn: await drawnWalls(id), key: '', path: null };
      if (!tour || tour.map !== id) { nav = null; return; }
      guideDraw();
    } catch (_) { /* no wall data: the arrow falls back to a straight line */ }
  }
  // You've just come through a door: until the step changes, trust where it really led over what the map says
  function usedDoor(a, b) {
    if (!nav || nav.id !== tour.map) return;
    for (const [x, y] of [[0, 0]].concat(DIRS)) {
      const k = at(a.x + x, a.y + y);
      if (nav.doors.has(k)) { nav.seenDoors.set(k, [[b.x, b.y]]); nav.key = ''; nav.path = null; return; }
    }
  }
  // Cheapest walk from p to any square in goals (a Set). Each turn costs a little, so it prefers long straight runs
  function findWay(p, goals) {
    const heap = [], cost = new Map(), from = new Map(), TURN = 0.3;
    const push = (e) => { let i = heap.push(e) - 1; while (i) { const q = (i - 1) >> 1; if (heap[q][0] <= e[0]) break; heap[i] = heap[q]; i = q; } heap[i] = e; };
    const pop = () => {
      const top = heap[0], e = heap.pop(), n = heap.length;
      if (n) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; }
      return top;
    };
    push([0, p.x, p.y, 8]); cost.set(at(p.x, p.y) * 9 + 8, 0);
    let left = 300000;
    while (heap.length && left--) {
      const [c, x, y, d] = pop(), k = at(x, y) * 9 + d;
      if (c > cost.get(k)) continue;
      if (goals.has(at(x, y))) {
        const out = [{ x, y }]; let q = k;
        while (from.has(q)) { q = from.get(q); const v = Math.floor(q / 9); out.push({ x: Math.floor(v / 4096) - 2000, y: (v % 4096) - 2000 }); }
        return out.reverse();
      }
      const out = d !== 8 && (nav.seenDoors.get(at(x, y)) || nav.doors.get(at(x, y)));
      if (out) {
        for (const [tx, ty] of out) { const nk = at(tx, ty) * 9 + 8, nc = c + 4; if (nc < (cost.has(nk) ? cost.get(nk) : Infinity)) { cost.set(nk, nc); from.set(nk, k); push([nc, tx, ty, 8]); } }
        continue;
      }
      for (let i = 0; i < 8; i++) {
        const nx = x + DIRS[i][0], ny = y + DIRS[i][1], n = at(nx, ny), goal = goals.has(n);
        if (!nav.seen.has(n) || shut(x, y, i) || (nav.avoid.has(n) && !goal)) continue;
        // A diagonal costs a hair more, and a bit more again when it brushes past a wall
        const slant = i % 2 ? 0.01 + (shut(x, y, i - 1) || shut(x, y, (i + 1) % 8) ? 0.3 : 0) : 0;
        const known = learned[nav.id] && learned[nav.id].has(at(x, y)), drawn = !known && ((nav.drawn.get(at(x, y)) || 0) >> i) & 1 ? 25 : 0;
        const nk = n * 9 + i, nc = c + 1 + slant + drawn + (d !== 8 && d !== i ? TURN : 0);
        if (nc < (cost.has(nk) ? cost.get(nk) : Infinity)) { cost.set(nk, nc); from.set(nk, k); push([nc, nx, ny, i]); }
      }
    }
    return null;
  }
  // The guides mostly walk in right angles. QUICK holds shorter versions of their routes, worked out from the map artwork
  // and walls: guide id -> step -> [the guide's route it replaces, the quicker one]. If the guide changes, it isn't used
  const QUICK = {"1": {"0": [[40, 47, 75, 47, 75, 56, 78, 56, 78, 61], [40, 47, 73, 47, 75, 49, 75, 55, 77, 57, 78, 57, 78, 61]], "3": [[116, -201, 126, -201, 126, -195, 125, -195, 125, -191, 135, -191, 135, -187, 134, -187, 134, -184, 136, -184, 136, -182, 131, -182, 131, -181], [116, -201, 124, -201, 126, -199, 126, -198, 125, -197, 125, -194, 128, -191, 135, -191, 136, -190, 136, -183, 135, -182, 131, -182, 131, -181]], "4": [[131, -181, 131, -172, 134, -172, 134, -166, 135, -166, 135, -161, 118, -161, 118, -160, 117, -160], [131, -181, 131, -172, 133, -172, 134, -171, 134, -166, 135, -165, 135, -164, 132, -161, 118, -161, 117, -160]], "5": [[117, -160, 104, -160, 104, -166, 129, -166, 129, -164, 131, -164, 131, -165, 132, -165, 132, -164], [117, -160, 106, -160, 104, -162, 104, -165, 105, -166, 125, -166, 127, -164, 131, -164, 131, -165, 132, -165, 132, -164]], "6": [[108, -137, 102, -137, 102, -134, 114, -134, 114, -131, 123, -131, 123, -134, 118, -134], [108, -137, 102, -137, 102, -136, 104, -134, 112, -134, 114, -132, 122, -132, 123, -133, 123, -134, 118, -134]], "8": [[118, -134, 124, -134, 124, -142, 133, -142], [118, -134, 125, -134, 133, -142]], "17": [[118, -134, 127, -134, 127, -142, 133, -142], [118, -134, 125, -134, 133, -142]], "19": [[40, 47, 94, 47, 94, 19, 135, 19, 135, 21, 157, 21, 157, 28], [40, 47, 90, 47, 94, 43, 94, 21, 96, 19, 127, 19, 129, 21, 156, 21, 157, 22, 157, 28]], "20": [[16, -160, 16, -152, 15, -152, 15, -151], [16, -160, 15, -159, 15, -151]], "24": [[183, 159, 183, 163, 185, 163, 185, 171, 178, 171, 178, 167, 167, 167, 167, 181, 198, 181, 198, 157, 200, 157, 200, 158], [183, 159, 183, 162, 185, 164, 185, 170, 184, 171, 178, 171, 178, 167, 167, 167, 167, 181, 198, 181, 198, 158, 199, 157, 200, 157, 200, 158]], "25": [[131, 223, 131, 225, 132, 225, 132, 228], [131, 223, 131, 224, 132, 225, 132, 228]], "30": [[137, 265, 137, 263, 39, 263, 39, 267], [137, 265, 137, 264, 136, 263, 41, 263, 39, 265, 39, 267]], "31": [[30, 279, 30, 290, 40, 290, 40, 288], [30, 279, 30, 288, 32, 290, 40, 290, 40, 288]], "32": [[40, 288, 40, 280, 36, 280, 36, 283], [40, 288, 40, 281, 39, 280, 38, 280, 36, 282, 36, 283]], "34": [[66, 283, 66, 284, 65, 284, 65, 287, 68, 287, 68, 291, 64, 291], [66, 283, 66, 284, 65, 284, 65, 287, 68, 287, 68, 290, 67, 291, 64, 291]]}, "2": {"1": [[499, 1, 500, 1, 500, -1, 496, -1, 496, 0, 492, 0, 492, 8], [499, 1, 500, 1, 500, -1, 497, -1, 492, 4, 492, 8]], "2": [[492, 8, 492, -42, 451, -42, 451, -66, 453, -66, 453, -74, 451, -74, 451, -82, 432, -82, 432, -91, 431, -91, 431, -96, 429, -96, 429, -100, 436, -100, 436, -111, 433, -111, 433, -110], [492, 8, 492, -37, 487, -42, 455, -42, 451, -46, 451, -66, 453, -66, 453, -73, 452, -74, 451, -74, 451, -81, 450, -82, 433, -82, 432, -83, 432, -88, 429, -91, 429, -99, 433, -99, 436, -102, 436, -111, 433, -111, 433, -110]], "3": [[381, -110, 379, -110, 379, -103, 377, -103, 377, -101, 376, -101, 376, -99, 378, -99], [381, -110, 380, -110, 379, -109, 379, -103, 378, -103, 376, -101, 376, -99, 378, -99]], "4": [[378, -99, 374, -99, 374, -95], [378, -99, 375, -99, 374, -98, 374, -95]], "5": [[374, -95, 374, -99, 378, -99], [374, -95, 374, -98, 375, -99, 378, -99]], "6": [[378, -99, 376, -99, 376, -102, 378, -102, 378, -110], [378, -99, 376, -99, 376, -101, 378, -103, 378, -110]], "7": [[500, 0, 500, -1, 513, -1, 513, 7, 541, 7, 541, 33, 538, 33, 538, 40, 537, 40, 537, 45, 539, 45, 539, 56, 540, 56, 540, 73], [500, 0, 500, -1, 507, -1, 515, 7, 539, 7, 541, 9, 541, 30, 538, 33, 538, 41, 537, 42, 539, 44, 539, 51, 540, 52, 540, 73]], "8": [[477, 41, 480, 41, 480, 45], [477, 41, 480, 44, 480, 45]], "9": [[540, 73, 540, 52, 539, 52, 539, 44, 537, 44, 537, 39, 538, 39, 538, 32, 542, 32, 542, 29, 544, 29, 544, 30], [540, 73, 540, 53, 539, 52, 539, 44, 537, 42, 538, 41, 538, 33, 542, 29, 543, 29, 544, 30]], "10": [[456, 40, 456, 43, 453, 43, 453, 44], [456, 40, 456, 41, 453, 44]], "11": [[453, 44, 455, 44, 455, 47, 456, 47, 456, 48], [453, 44, 455, 46, 455, 47, 456, 47, 456, 48]], "18": [[544, 30, 544, 28, 540, 28, 540, 34, 538, 34, 538, 40, 537, 40, 537, 45, 534, 45, 534, 51, 535, 51, 535, 56, 523, 56, 523, 59, 522, 59, 522, 60], [544, 30, 544, 29, 543, 29, 540, 32, 540, 34, 538, 34, 538, 41, 534, 45, 534, 47, 535, 48, 535, 53, 532, 56, 524, 56, 522, 58, 522, 60]], "26": [[522, 60, 523, 60, 523, 55, 535, 55, 535, 49, 534, 49, 534, 45, 554, 45, 554, 46], [522, 60, 522, 58, 525, 55, 533, 55, 535, 53, 535, 50, 534, 49, 534, 46, 535, 45, 553, 45, 554, 46]], "28": [[554, 46, 554, 45, 543, 45, 543, 49, 542, 49, 542, 58, 540, 58, 540, 73], [554, 46, 553, 45, 545, 45, 542, 48, 542, 52, 540, 54, 540, 73]], "29": [[478, 40, 478, 44, 480, 44, 480, 45], [478, 40, 478, 41, 480, 43, 480, 45]], "30": [[540, 72, 540, 52, 539, 52, 539, 44, 537, 44, 537, 39, 538, 39, 538, 32, 541, 32, 541, 6, 538, 6, 538, -4, 530, -4, 530, -9, 527, -9, 527, -13, 535, -13, 535, -16, 533, -16, 533, -21, 531, -21, 531, -25, 532, -25, 532, -31, 527, -31, 527, -32, 528, -32, 528, -34, 530, -34, 530, -38, 545, -38, 545, -37], [540, 72, 540, 53, 539, 52, 539, 44, 537, 42, 538, 41, 538, 33, 541, 30, 541, 9, 538, 6, 538, -4, 533, -4, 530, -7, 530, -9, 527, -9, 527, -13, 531, -13, 532, -14, 532, -21, 531, -21, 531, -23, 532, -24, 532, -31, 527, -31, 529, -33, 529, -34, 533, -38, 544, -38, 545, -37]], "36": [[545, -37, 545, -44, 518, -44, 518, -21, 506, -21, 506, -12, 508, -12, 508, 0, 509, 0, 509, 2, 510, 2, 510, 9, 506, 9, 506, 19], [545, -37, 545, -44, 518, -44, 518, -26, 513, -21, 509, -21, 509, 0, 510, 1, 510, 5, 506, 9, 506, 19]], "37": [[506, 19, 506, 21, 504, 21, 504, 22, 503, 22], [506, 19, 506, 21, 504, 21, 503, 22]], "38": [[300, 60, 300, 52, 297, 52, 297, 51], [300, 60, 300, 54, 297, 51]], "64": [[484, 29, 484, 22, 483, 22, 483, 19, 493, 19, 493, 4, 506, 4, 506, 5, 511, 5, 511, -1, 513, -1, 513, -5, 515, -5, 515, -4, 556, -4, 556, -6, 566, -6], [484, 29, 484, 22, 493, 13, 493, 7, 496, 4, 503, 4, 504, 5, 510, 5, 511, 4, 511, -1, 514, -4, 536, -4, 538, -6, 566, -6]], "65": [[568, -6, 568, -27, 571, -27, 571, -23, 574, -23, 574, -26, 577, -26, 577, -23, 580, -23, 580, -21, 586, -21, 586, -20, 589, -20, 589, -17, 585, -17, 585, -8, 591, -8, 591, -5, 596, -5, 596, -2, 599, -2, 599, 1, 601, 1, 601, 4, 606, 4, 606, -2, 609, -2, 609, 6, 606, 6, 606, 10, 601, 10, 601, 16, 615, 16, 615, 9, 613, 9, 613, -6, 606, -6, 606, -9, 603, -9, 603, -15, 610, -15, 610, -11, 612, -11, 612, -18, 609, -18, 609, -23, 612, -23, 612, -21, 622, -21, 622, -17, 618, -17, 618, -9, 624, -9, 624, -5, 630, -5, 630, -3, 635, -3, 635, 3, 640, 3, 640, -3, 644, -3, 644, 7, 641, 7, 641, 10, 635, 10, 635, 16, 650, 16, 650, 9, 646, 9, 646, -6, 640, -6, 640, -9, 637, -9, 637, -15, 644, -15, 644, -12, 646, -12, 646, -18, 642, -18, 642, -21, 643, -21, 643, -26, 639, -26, 639, -24, 636, -24, 636, -26], [568, -6, 568, -27, 571, -27, 571, -24, 573, -24, 574, -25, 574, -26, 576, -26, 576, -25, 578, -23, 579, -23, 580, -22, 580, -21, 586, -21, 586, -20, 589, -20, 589, -18, 588, -17, 585, -17, 585, -8, 591, -8, 591, -6, 592, -5, 596, -5, 596, -4, 598, -2, 599, -2, 599, 1, 601, 1, 601, 3, 602, 4, 605, 4, 607, 2, 607, -2, 609, -2, 609, 6, 608, 6, 606, 8, 606, 9, 605, 10, 601, 10, 601, 15, 602, 16, 614, 16, 615, 15, 615, 10, 614, 9, 613, 9, 613, -4, 611, -6, 606, -6, 606, -8, 605, -8, 603, -10, 603, -15, 608, -15, 610, -13, 610, -11, 611, -11, 612, -12, 612, -17, 611, -18, 609, -18, 609, -23, 611, -23, 612, -22, 612, -21, 621, -21, 622, -20, 622, -18, 621, -17, 618, -17, 618, -9, 624, -9, 624, -6, 628, -6, 630, -4, 630, -3, 633, -3, 635, -1, 635, 3, 640, 3, 640, -2, 641, -3, 643, -3, 644, -2, 644, 6, 643, 7, 641, 7, 641, 8, 639, 10, 635, 10, 635, 16, 649, 16, 650, 15, 650, 10, 649, 9, 647, 9, 646, 8, 646, -5, 645, -6, 641, -6, 641, -7, 639, -9, 638, -9, 637, -10, 637, -13, 639, -15, 642, -15, 644, -13, 644, -12, 646, -12, 646, -17, 645, -18, 642, -18, 642, -20, 643, -21, 643, -25, 642, -26, 640, -26, 639, -25, 639, -24, 637, -24, 636, -25, 636, -26]]}, "3": {"0": [[356, 32, 356, 27, 421, 27, 421, 31, 423, 31, 423, 35], [356, 32, 356, 30, 359, 27, 415, 27, 419, 31, 423, 31, 423, 35]], "1": [[423, 35, 423, 36, 445, 36, 445, 38, 448, 38, 448, 40, 451, 40, 451, 43, 455, 43, 455, 44, 465, 44, 465, 45, 475, 45, 475, 46, 477, 46, 477, 44, 481, 44, 481, 48, 477, 48, 477, 53, 469, 53, 469, 57, 459, 57, 459, 58, 455, 58, 455, 61, 458, 61, 458, 65], [423, 35, 443, 35, 446, 38, 448, 38, 454, 44, 473, 44, 475, 46, 477, 44, 480, 44, 480, 45, 472, 53, 471, 53, 467, 57, 461, 57, 460, 58, 455, 58, 455, 60, 456, 60, 458, 62, 458, 65]], "2": [[587, 65, 584, 65, 584, 64, 580, 64, 580, 76], [587, 65, 586, 65, 585, 64, 580, 64, 580, 76]]}, "4": {"3": [[480, 64, 481, 64, 481, 66, 482, 66, 482, 67, 483, 68, 485, 68, 485, 69, 488, 69, 488, 70, 489, 70, 489, 73, 491, 73, 491, 76, 489, 76, 489, 79, 494, 79, 494, 80, 497, 80, 497, 79, 499, 77, 502, 77, 503, 78, 503, 79, 506, 79, 506, 77, 510, 77, 510, 80], [480, 64, 481, 64, 481, 65, 482, 66, 483, 66, 486, 69, 487, 69, 489, 71, 489, 72, 491, 74, 489, 76, 489, 78, 490, 79, 492, 79, 493, 80, 496, 80, 499, 77, 501, 77, 503, 79, 505, 79, 507, 77, 509, 77, 510, 78, 510, 80]], "4": [[510, 79, 508, 79, 508, 78, 506, 78, 506, 79, 503, 79, 503, 80, 502, 80, 502, 81, 500, 81, 500, 80, 499, 80, 499, 79, 496, 79, 496, 80, 493, 80, 493, 78, 491, 78, 491, 79, 489, 79, 489, 76, 487, 76, 487, 73, 489, 73, 489, 70, 488, 70, 488, 69, 484, 69, 484, 68, 483, 68, 482, 67, 482, 66, 481, 66, 481, 65, 480, 65], [510, 79, 508, 79, 507, 78, 506, 79, 504, 79, 502, 81, 500, 81, 500, 80, 499, 79, 496, 79, 495, 80, 494, 79, 490, 79, 489, 78, 489, 76, 488, 76, 487, 75, 489, 73, 489, 71, 487, 69, 486, 69, 483, 66, 482, 66, 481, 65, 480, 65]]}, "5": {"3": [[95, 58, 95, 71, 74, 71, 74, 4, 79, 4, 79, -7, 83, -7, 83, -6, 85, -6], [95, 58, 95, 71, 74, 71, 74, 4, 79, 4, 79, -7, 84, -7, 85, -6]], "6": [[145, -4, 145, 0, 151, 0, 151, -18, 132, -18, 132, -24, 119, -24, 119, -22, 115, -22], [145, -4, 145, 0, 151, 0, 151, -18, 132, -18, 132, -24, 119, -24, 119, -23, 118, -22, 115, -22]]}, "6": {"1": [[496, 3, 496, 7, 484, 7, 484, 4, 486, 4, 486, 5, 488, 5, 488, 4, 491, 4], [496, 3, 496, 4, 493, 7, 484, 7, 484, 4, 485, 4, 486, 5, 488, 5, 489, 4, 491, 4]], "2": [[70, 494, 87, 494, 87, 456, 99, 456, 99, 451, 89, 451, 89, 446], [70, 494, 85, 494, 87, 492, 87, 458, 91, 454, 99, 454, 99, 451, 89, 451, 89, 446]], "3": [[81, 415, 81, 409, 96, 409, 96, 404, 99, 404, 99, 405, 105, 405, 105, 404, 114, 404, 114, 409, 120, 409, 121, 408, 124, 408, 124, 406, 126, 406, 126, 405, 127, 405, 127, 400, 119, 400, 119, 397, 121, 397, 121, 392, 134, 392, 134, 398, 131, 398, 131, 408, 134, 408, 134, 410, 138, 410, 138, 413, 160, 413, 160, 417, 171, 417], [81, 415, 81, 413, 85, 409, 94, 409, 96, 407, 96, 405, 97, 404, 98, 404, 99, 405, 113, 405, 114, 406, 114, 408, 115, 409, 120, 409, 121, 408, 123, 408, 127, 404, 127, 400, 121, 400, 119, 398, 119, 397, 121, 397, 121, 392, 134, 392, 134, 398, 131, 398, 131, 406, 135, 410, 137, 410, 140, 413, 159, 413, 163, 417, 171, 417]], "4": [[916, 450, 916, 486, 900, 486, 900, 487], [916, 450, 916, 478, 908, 486, 901, 486, 900, 487]], "12": [[627, 489, 629, 489, 629, 493], [627, 489, 629, 491, 629, 493]], "14": [[207, 489, 209, 489, 209, 491], [207, 489, 208, 489, 209, 490, 209, 491]], "15": [[229, 490, 235, 490, 235, 491], [229, 490, 234, 490, 235, 491]], "16": [[215, 470, 209, 470, 209, 471], [215, 470, 214, 471, 209, 471]], "17": [[229, 470, 232, 470, 232, 471], [229, 470, 230, 471, 232, 471]], "18": [[212, 450, 215, 450, 215, 451], [212, 450, 213, 451, 215, 451]], "19": [[235, 450, 232, 450, 232, 451], [235, 450, 234, 451, 232, 451]], "20": [[212, 430, 209, 430, 209, 431], [212, 430, 211, 431, 209, 431]], "21": [[229, 430, 235, 430, 235, 431], [229, 430, 234, 430, 235, 431]], "22": [[215, 410, 212, 410, 212, 411], [215, 410, 214, 411, 212, 411]], "23": [[232, 410, 229, 410, 229, 411], [232, 410, 231, 411, 229, 411]], "24": [[215, 390, 212, 390, 212, 391], [215, 390, 214, 391, 212, 391]], "25": [[232, 390, 235, 390, 235, 391], [232, 390, 233, 391, 235, 391]], "26": [[215, 370, 209, 370, 209, 371], [215, 370, 214, 371, 209, 371]], "27": [[229, 370, 235, 370, 235, 371], [229, 370, 234, 370, 235, 371]], "28": [[293, 476, 291, 476, 291, 485, 274, 485, 274, 483, 271, 483, 271, 475, 280, 475, 280, 470, 293, 470, 293, 467, 300, 467, 300, 476], [293, 476, 291, 478, 291, 482, 288, 485, 273, 485, 271, 483, 271, 480, 276, 475, 277, 475, 280, 472, 280, 471, 289, 471, 293, 467, 299, 467, 300, 468, 300, 476]], "31": [[364, 396, 364, 372, 360, 372, 360, 355, 351, 355, 351, 334], [364, 396, 364, 380, 360, 376, 360, 361, 351, 352, 351, 334]], "32": [[352, 334, 352, 333, 353, 333, 353, 331, 362, 331, 364, 333, 364, 334, 372, 334, 372, 329, 373, 329, 373, 315, 378, 315, 378, 317, 379, 317, 379, 319, 383, 319, 383, 307, 374, 307, 374, 297, 368, 297, 368, 299, 372, 299, 372, 308, 368, 308, 368, 301, 359, 301, 359, 312], [352, 334, 352, 333, 353, 333, 355, 331, 361, 331, 364, 334, 372, 334, 372, 333, 373, 332, 373, 315, 376, 315, 379, 318, 379, 319, 383, 319, 383, 307, 375, 307, 374, 306, 374, 297, 368, 297, 368, 299, 372, 299, 372, 308, 369, 308, 368, 307, 368, 301, 360, 301, 359, 302, 359, 312]], "34": [[259, 259, 260, 259, 260, 268, 256, 268, 256, 269], [259, 259, 260, 260, 260, 266, 258, 268, 256, 268, 256, 269]], "36": [[253, 248, 246, 248, 246, 245, 245, 245, 245, 243, 247, 243, 247, 240, 250, 240, 250, 239, 255, 239], [253, 248, 247, 248, 245, 246, 245, 243, 249, 239, 255, 239]]}, "7": {"0": [[42, 52, 43, 52, 43, 54, 45, 54, 45, 55], [42, 52, 43, 52, 45, 54, 45, 55]], "3": [[45, 54, 43, 54, 43, 53, 36, 53, 36, 54], [45, 54, 44, 53, 36, 53, 36, 54]], "4": [[36, 54, 36, 53, 38, 53, 38, 54], [36, 54, 36, 53, 37, 53, 38, 54]], "7": [[38, 53, 43, 53, 43, 54, 45, 54, 45, 55], [38, 53, 44, 53, 45, 54, 45, 55]], "11": [[45, 54, 43, 54, 43, 53, 38, 53, 38, 54], [45, 54, 44, 53, 39, 53, 38, 54]], "14": [[38, 53, 38, 52, 35, 52, 35, 51, 32, 51, 32, 50], [38, 53, 36, 51, 32, 51, 32, 50]], "15": [[32, 50, 31, 50, 31, 45, 32, 45, 32, 44, 35, 44, 36, 43, 36, 32, 47, 32, 47, 33], [32, 50, 31, 50, 31, 45, 32, 44, 35, 44, 36, 43, 36, 41, 45, 32, 47, 32, 47, 33]], "18": [[47, 33, 47, 32, 35, 32, 35, 44, 42, 44], [47, 33, 47, 32, 45, 32, 35, 42, 35, 43, 36, 44, 42, 44]], "20": [[41, 48, 41, 52, 43, 52, 43, 53, 78, 53, 78, 43, 80, 43, 80, 40, 92, 40, 92, 14, 84, 14, 84, 3], [41, 48, 41, 49, 45, 53, 76, 53, 78, 51, 78, 45, 83, 40, 92, 40, 92, 28, 84, 20, 84, 3]], "25": [[84, 3, 84, 25, 92, 25, 92, 34, 120, 34, 120, 40, 121, 40], [84, 3, 84, 12, 92, 20, 92, 33, 93, 34, 120, 34, 120, 39, 121, 40]], "32": [[117, 39, 114, 39, 112, 37, 112, 33, 113, 33], [117, 39, 113, 35, 113, 33]], "35": [[113, 33, 112, 33, 112, 38, 110, 40, 110, 56, 119, 56, 119, 57], [113, 33, 112, 34, 112, 53, 116, 57, 119, 57]], "36": [[119, 56, 108, 56, 108, 52, 88, 52, 88, 65, 91, 65, 91, 66], [119, 56, 112, 56, 108, 52, 90, 52, 88, 54, 88, 63, 91, 66]], "37": [[16, 70, 16, 72, 15, 72, 15, 76, 17, 76, 17, 72], [16, 70, 16, 72, 17, 72]], "39": [[91, 64, 88, 64, 88, 51, 85, 51], [91, 64, 88, 61, 88, 53, 86, 51, 85, 51]]}, "8": {"0": [[500, 0, 500, -2, 522, -2, 522, -11, 525, -11, 525, -10], [500, 0, 517, 0, 522, -5, 522, -9, 524, -11, 525, -10]]}, "9": {"0": [[53, 72, 53, 71, 49, 71, 49, 72], [53, 72, 53, 71, 50, 71, 49, 72]], "1": [[49, 72, 49, 71, 45, 71, 45, 79, 41, 79, 41, 89, 40, 89, 40, 91], [49, 72, 48, 71, 47, 71, 44, 74, 44, 79, 42, 79, 42, 80, 41, 81, 41, 89, 40, 89, 40, 91]], "4": [[40, 90, 40, 85, 41, 85, 41, 70, 34, 70, 32, 68, 32, 67, 24, 67, 24, 66, 11, 66, 11, 68, 7, 68, 7, 71], [40, 90, 40, 86, 41, 85, 41, 76, 32, 67, 24, 67, 24, 66, 10, 66, 7, 69, 7, 71]], "6": [[16, 69, 16, 71, 7, 71, 7, 68, 20, 68, 20, 66, 28, 66, 28, 67, 39, 67, 39, 69, 63, 69, 63, 68], [16, 69, 14, 71, 7, 71, 7, 69, 8, 68, 18, 68, 20, 66, 26, 66, 27, 67, 30, 67, 32, 69, 63, 69, 63, 68]], "9": [[86, 63, 88, 63, 88, 66, 81, 66, 81, 67, 63, 67, 63, 70, 33, 70, 33, 72], [86, 63, 88, 63, 88, 66, 81, 66, 81, 67, 63, 67, 63, 69, 36, 69, 33, 72]], "12": [[33, 72, 40, 72, 40, 70, 63, 70, 63, 68], [33, 72, 36, 69, 63, 69, 63, 68]], "14": [[87, 57, 87, 50, 109, 50, 109, 48], [87, 57, 87, 56, 93, 50, 109, 50, 109, 48]], "15": [[109, 47, 99, 47, 99, 41, 109, 41, 109, 42], [109, 47, 101, 47, 99, 45, 99, 41, 109, 41, 109, 42]], "19": [[41, 458, 41, 451, 51, 451, 51, 460, 45, 460, 45, 461, 44, 461, 44, 462], [41, 458, 41, 452, 42, 451, 51, 451, 51, 457, 48, 460, 46, 460, 44, 462]], "21": [[55, 461, 55, 464, 44, 464, 44, 461, 45, 461, 45, 458, 51, 458, 51, 449, 48, 449, 48, 447], [55, 461, 55, 464, 44, 464, 44, 462, 45, 461, 47, 461, 51, 457, 51, 450, 48, 447]], "22": [[154, 30, 154, 27, 120, 27, 120, 32, 119, 32, 119, 36, 120, 36, 120, 42, 121, 42, 121, 44, 119, 44, 119, 47, 109, 47, 109, 55, 104, 55, 104, 74, 108, 74, 108, 84, 115, 84], [154, 30, 151, 27, 122, 27, 119, 30, 119, 45, 117, 47, 109, 47, 109, 50, 104, 55, 104, 74, 106, 74, 108, 76, 108, 82, 110, 84, 115, 84]]}, "10": {"1": [[484, 5, 484, -36, 483, -37, 418, -37, 418, -41, 416, -41], [484, 5, 484, -35, 482, -37, 420, -37, 416, -41]], "4": [[335, -5, 332, -5, 332, 6, 324, 6, 324, 7, 310, 7, 310, 9, 308, 9, 308, 11], [335, -5, 334, -5, 334, 2, 330, 6, 328, 6, 327, 7, 311, 7, 308, 10, 308, 11]], "6": [[308, 11, 308, 7, 327, 7, 327, 6, 330, 6, 330, 7], [308, 11, 308, 10, 311, 7, 326, 7, 327, 6, 329, 6, 330, 7]], "10": [[471, -29, 471, -25, 472, -25, 472, -23, 473, -23], [471, -29, 471, -25, 473, -23]], "11": [[456, -142, 454, -142, 454, -139, 453, -139], [456, -142, 455, -142, 453, -140, 453, -139]], "12": [[467, -142, 466, -142, 466, -141], [467, -142, 466, -141]], "13": [[478, -142, 478, -137, 479, -137], [478, -142, 479, -141, 479, -137]], "14": [[456, -155, 456, -150, 457, -150], [456, -155, 457, -154, 457, -150]], "15": [[475, -23, 476, -23, 476, -24, 480, -24, 480, -23], [475, -23, 476, -24, 479, -24, 480, -23]], "16": [[405, -36, 405, -34, 403, -34, 403, -32], [405, -36, 403, -34, 403, -32]], "17": [[491, -107, 485, -107, 485, -108, 482, -108, 482, -107], [491, -107, 490, -107, 489, -108, 482, -108, 482, -107]], "18": [[489, -140, 488, -140, 488, -136, 492, -136, 492, -135], [489, -140, 488, -140, 488, -136, 491, -136, 492, -135]], "19": [[518, -135, 521, -135, 521, -138, 523, -138, 523, -136, 525, -136], [518, -135, 521, -138, 523, -138, 523, -137, 524, -136, 525, -136]], "22": [[640, -52, 640, -57, 642, -57], [640, -52, 640, -55, 642, -57]], "23": [[642, -57, 642, -53, 652, -53, 652, -52], [642, -57, 642, -55, 645, -52, 652, -52]]}, "11": {"0": [[10, 60, 18, 60, 18, 51], [10, 60, 15, 60, 18, 57, 18, 51]], "2": [[59, -8, 51, -8, 51, -5], [59, -8, 52, -8, 51, -7, 51, -5]], "4": [[94, -3, 94, 1, 101, 1], [94, -3, 94, 0, 95, 1, 101, 1]], "6": [[11, -40, 14, -40, 14, -46, 18, -46], [11, -40, 14, -43, 14, -44, 16, -46, 18, -46]], "7": [[39, -46, 40, -46, 40, -49, 36, -49, 36, -48, 35, -48], [39, -46, 40, -46, 40, -49, 39, -49, 38, -48, 35, -48]], "9": [[11, -69, 15, -69, 15, -65], [11, -69, 12, -69, 15, -66, 15, -65]], "11": [[35, -62, 35, -68, 37, -68, 37, -69], [35, -62, 35, -67, 37, -69]], "12": [[35, -93, 36, -93, 36, -85, 29, -85, 29, -93], [35, -93, 36, -92, 36, -87, 34, -85, 31, -85, 29, -87, 29, -93]], "15": [[57, -92, 57, -89, 55, -89, 55, -88, 54, -88], [57, -92, 57, -91, 55, -89, 55, -88, 54, -88]]}, "12": {"0": [[6, -463, 9, -463, 9, -462, 12, -462, 12, -461, 14, -461, 14, -458, 11, -458, 11, -457, 9, -457, 9, -456, 6, -456, 6, -455], [6, -463, 9, -463, 9, -462, 10, -462, 11, -461, 14, -461, 14, -459, 13, -459, 10, -456, 7, -456, 6, -455]], "1": [[7, 493, 7, 436, 67, 436, 67, 441], [7, 493, 7, 440, 11, 436, 65, 436, 67, 438, 67, 441]], "2": [[35, -492, 31, -492, 31, -490, 29, -490, 29, -492, 26, -492, 26, -491, 25, -490, 24, -490, 24, -485, 34, -485, 34, -486], [35, -492, 33, -490, 29, -490, 29, -492, 27, -492, 24, -489, 24, -485, 34, -485, 34, -486]], "3": [[43, -484, 43, -485, 54, -485], [43, -484, 44, -485, 54, -485]], "4": [[91, -488, 92, -488, 92, -482], [91, -488, 92, -487, 92, -482]], "7": [[107, -470, 107, -468, 110, -468, 110, -466, 109, -466, 109, -461], [107, -470, 107, -468, 110, -468, 110, -467, 109, -466, 109, -461]], "8": [[137, -462, 138, -462, 138, -464, 137, -464, 137, -469, 145, -469, 145, -468], [137, -462, 138, -462, 138, -464, 137, -464, 137, -469, 144, -469, 145, -468]], "10": [[165, -464, 165, -467, 166, -467, 166, -469, 169, -469], [165, -464, 165, -466, 168, -469, 169, -469]], "12": [[179, -460, 180, -460, 180, -467, 179, -467, 179, -468], [179, -460, 180, -461, 180, -467, 179, -468]], "13": [[206, -468, 206, -460, 204, -460, 204, -459, 200, -459, 200, -458], [206, -468, 206, -461, 205, -460, 204, -460, 204, -459, 200, -459, 200, -458]], "16": [[678, -472, 676, -472, 676, -474, 677, -474, 677, -473], [678, -472, 676, -472, 676, -473, 677, -474, 677, -473]], "17": [[711, -473, 711, -482, 708, -482, 708, -483, 705, -483, 705, -486, 702, -486, 702, -488, 699, -488, 699, -493, 697, -493, 697, -490, 691, -490, 691, -477, 692, -477, 692, -473, 694, -473, 694, -472, 702, -472, 702, -471], [711, -473, 711, -479, 707, -483, 705, -483, 705, -485, 702, -488, 699, -488, 699, -493, 698, -493, 695, -490, 692, -490, 691, -489, 691, -478, 692, -477, 692, -475, 695, -472, 701, -472, 702, -471]], "18": [[736, -471, 736, -472, 726, -472, 726, -479, 735, -479, 735, -478, 738, -478, 738, -480, 739, -480, 739, -479], [736, -471, 735, -472, 729, -472, 726, -475, 726, -477, 728, -479, 733, -479, 734, -478, 738, -478, 738, -480, 739, -480, 739, -479]]}, "13": {"0": [[2, -495, 17, -495, 17, -488], [2, -495, 11, -495, 17, -489, 17, -488]], "1": [[985, -497, 985, -495, 991, -495, 991, -496], [985, -497, 985, -496, 986, -495, 991, -495, 991, -496]], "2": [[991, -496, 991, -495, 985, -495, 984, -494, 984, -485, 989, -485, 989, -484, 993, -484, 993, -483], [991, -496, 991, -495, 986, -495, 984, -493, 984, -486, 985, -485, 988, -485, 989, -484, 993, -484, 993, -483]], "3": [[993, -483, 993, -454, 973, -454, 973, -451, 972, -451], [993, -483, 993, -456, 991, -454, 977, -454, 974, -451, 972, -451]], "4": [[972, -451, 971, -451, 971, -448, 968, -448, 968, -451, 967, -451, 967, -453, 971, -453, 971, -455, 969, -455, 969, -457, 965, -457, 965, -459, 971, -459, 971, -461, 968, -461, 968, -465, 965, -465, 965, -468, 969, -468, 969, -469, 965, -469, 965, -471, 962, -471, 962, -469, 957, -469, 957, -465, 954, -465, 954, -467, 949, -467, 949, -469, 955, -469, 955, -472, 957, -472, 957, -473, 951, -473, 951, -477, 948, -477, 948, -475, 946, -475, 946, -477, 945, -477, 945, -465, 940, -465, 940, -467, 943, -467, 943, -469, 939, -469, 939, -473, 943, -473, 943, -479, 938, -479, 938, -483, 936, -483, 936, -481, 933, -481, 933, -487, 935, -487, 935, -489, 933, -489, 933, -493, 941, -493, 941, -491, 957, -491, 957, -496, 959, -496, 959, -494, 965, -494, 965, -496, 971, -496, 971, -486, 972, -486], [972, -451, 971, -451, 971, -449, 970, -448, 968, -448, 968, -451, 967, -451, 967, -453, 971, -453, 971, -455, 969, -455, 969, -456, 968, -457, 965, -457, 965, -459, 971, -459, 971, -461, 968, -461, 968, -465, 965, -465, 965, -468, 969, -468, 969, -469, 965, -469, 965, -470, 964, -471, 962, -471, 962, -469, 957, -469, 957, -466, 956, -465, 954, -465, 954, -467, 949, -467, 949, -469, 954, -469, 955, -470, 955, -472, 957, -472, 957, -473, 951, -473, 951, -476, 950, -477, 948, -477, 948, -475, 946, -475, 946, -477, 945, -477, 945, -466, 944, -465, 940, -465, 940, -467, 942, -467, 943, -468, 942, -469, 939, -469, 939, -473, 942, -473, 943, -474, 943, -478, 942, -479, 938, -479, 938, -483, 936, -483, 936, -481, 933, -481, 933, -487, 935, -487, 935, -489, 933, -489, 933, -493, 940, -493, 941, -492, 941, -491, 956, -491, 957, -492, 957, -496, 958, -496, 959, -495, 959, -494, 964, -494, 965, -495, 965, -496, 971, -496, 972, -495, 972, -486]], "6": [[974, -486, 978, -486, 978, -485, 985, -485, 985, -493, 984, -493], [974, -486, 977, -486, 978, -485, 983, -485, 985, -487, 985, -493, 984, -493]], "7": [[948, 481, 944, 481, 944, 482, 936, 482, 936, 483], [948, 481, 946, 483, 936, 483]], "8": [[936, 483, 936, 482, 948, 482, 948, 481], [936, 483, 938, 481, 948, 481]]}, "14": {"2": [[188, 72, 189, 72, 189, 74, 192, 74, 192, 75, 195, 75, 195, 76, 196, 76, 196, 81, 195, 81, 195, 85, 192, 85, 192, 87, 193, 87, 193, 88, 194, 88, 194, 91, 195, 91, 195, 92, 197, 92, 197, 94, 198, 94, 198, 95], [188, 72, 189, 72, 189, 73, 190, 74, 191, 74, 192, 75, 194, 75, 196, 77, 195, 78, 195, 91, 196, 92, 197, 92, 197, 94, 198, 94, 198, 95]]}, "15": {"0": [[20, 5, 20, 6, 25, 6, 25, 8, 34, 8, 34, 15, 45, 15], [20, 5, 21, 6, 23, 6, 25, 8, 28, 8, 35, 15, 45, 15]], "10": [[24, 64, 24, 59, 8, 59], [24, 64, 24, 63, 20, 59, 8, 59]]}, "16": {"0": [[90, 0, 92, 0, 92, 16, 95, 16], [90, 0, 92, 2, 92, 15, 93, 16, 95, 16]], "1": [[66, -68, 78, -68, 78, -66, 87, -66], [66, -68, 68, -66, 87, -66]], "3": [[114, -88, 111, -88, 111, -89, 108, -89], [114, -88, 113, -89, 108, -89]], "8": [[16, -25, 17, -25, 17, -18, 15, -18, 15, -16, 13, -16, 13, -14, 11, -14, 11, -13], [16, -25, 17, -24, 17, -18, 15, -18, 15, -17, 11, -13]], "9": [[11, -13, 11, -12, 9, -12, 9, -5, 11, -5, 11, -4, 12, -4, 12, 1, 10, 1, 10, 3, 9, 3, 9, 5, 7, 5, 7, 7, 5, 7, 5, 10, 6, 10, 6, 11, 8, 11, 8, 13, 10, 13, 10, 15, 4, 15, 4, 18, 3, 18, 3, 22, 5, 22, 5, 24, 7, 24, 7, 25, 9, 25, 9, 26, 11, 26, 11, 31, 10, 31, 10, 32, 8, 32, 8, 33, 6, 33, 6, 34, 4, 34, 4, 40, 7, 40, 7, 41, 9, 41, 9, 42, 11, 42, 11, 43, 13, 43, 13, 44, 15, 44, 15, 50], [11, -13, 9, -11, 9, -5, 10, -5, 12, -3, 12, 1, 10, 1, 10, 3, 9, 3, 9, 5, 7, 5, 7, 7, 5, 7, 5, 10, 6, 10, 10, 14, 4, 20, 4, 23, 5, 24, 7, 24, 9, 26, 11, 26, 11, 31, 10, 32, 8, 32, 6, 34, 4, 34, 4, 39, 8, 39, 15, 46, 15, 50]], "10": [[15, 50, 15, 53, 26, 53, 26, 58], [15, 50, 15, 51, 17, 53, 26, 53, 26, 58]], "12": [[46, 94, 46, 93, 49, 93, 49, 88, 51, 88, 51, 87, 52, 87, 52, 86, 60, 86], [46, 94, 46, 93, 49, 93, 49, 89, 52, 86, 60, 86]]}};
  function quicker(id, i, arrows) {
    // Matched on the route itself, so it still works if steps are added to a guide
    if (!arrows || arrows.length !== 1) return null;
    const all = QUICK[id] || {}, raw = String(arrows[0]), q = all[i] && String(all[i][0]) === raw ? all[i] : Object.values(all).find((v) => String(v[0]) === raw);
    return q ? legsOf([q[1]]) : null;
  }
  // Squares still to walk on this step's route
  function squares(from) {
    const out = new Set();
    tour.steps[tour.i].legs.forEach((l, i) => {
      if (i < from) return;
      const n = Math.max(Math.abs(l[2] - l[0]), Math.abs(l[3] - l[1]));
      for (let k = 0; k <= n; k++) out.add(at(Math.round(l[0] + (l[2] - l[0]) * k / n), Math.round(l[1] + (l[3] - l[1]) * k / n)));
    });
    return out;
  }
  // A walkable path from p back to the route, or to the goal of a step with no route
  function wayTo(p, st) {
    if (!nav || nav.id !== tour.map) return null;
    const key = tour.i + ':' + tour.leg;
    if (nav.key === key && nav.path) { const i = nav.path.findIndex((q) => q.x === p.x && q.y === p.y); if (i >= 0) return nav.path.slice(i); }
    if (nav.key === key + '@' + p.x + ',' + p.y) return nav.path;
    let goals = st.legs.length ? squares(tour.leg) : new Set([at(st.at.x, st.at.y)]);
    let path = findWay(p, goals);
    // People often stand on squares you can't step onto, so next to them will do
    if (!path && !st.legs.length) { goals = new Set(DIRS.map(([x, y]) => at(st.at.x + x, st.at.y + y))); path = findWay(p, goals); }
    nav.path = path; nav.key = path ? key : key + '@' + p.x + ',' + p.y;
    return path;
  }
  const jump = (a, b) => far(a, b) > 1;
  // First entrance a path goes through, if any
  function door(path) { for (let i = 1; i < path.length; i++) if (jump(path[i - 1], path[i])) return path[i - 1]; return null; }
  // Far end of the first straight run of a path
  function run(path) {
    if (path.length < 2 || jump(path[0], path[1])) return path[0];
    const dx = path[1].x - path[0].x, dy = path[1].y - path[0].y; let i = 1;
    while (i + 1 < path.length && path[i + 1].x - path[i].x === dx && path[i + 1].y - path[i].y === dy) i++;
    return path[i];
  }

  /* The route on Torn's own map: things there sit at left = x * 30, top = -y * 30 inside .objects-layer */
  const RED = '#ff2d35', ARROW = 'M0-12 9 0H3.5V11H-3.5V0H-9Z';
  let world = null;
  const NS = 'http://www.w3.org/2000/svg';
  function worldHide() { if (world) world.style.display = 'none'; }
  function worldDraw(st, n) {
    const layer = document.querySelector('#world .objects-layer, .objects-layer');
    if (!layer || !n.p) return worldHide();
    if (!world || world.parentNode !== layer) {
      if (world) world.remove();
      world = document.createElementNS(NS, 'svg');
      world.setAttribute('width', 1); world.setAttribute('height', 1);
      world.style.cssText = 'position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none;z-index:9999';
      layer.appendChild(world);
    }
    world.style.display = ''; world.textContent = '';
    const c = (v, up) => (up ? -v : v) * 30 + 15;
    const add = (tag, a) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); world.appendChild(e); };
    const line = (pts, w, col) => add('polyline', { points: pts.map((q) => c(q.x) + ',' + c(q.y, 1)).join(' '), fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    for (const [x, y, w, h] of st.areas) add('rect', { x: x * 30, y: -y * 30, width: w * 30, height: h * 30, fill: '#ff2d3533', stroke: RED, 'stroke-width': 2 });
    const rest = st.legs.slice(tour.leg);
    // Separate runs, so a gap in the route isn't joined up
    const runs = [];
    rest.forEach((l, i) => { if (!i || rest[i - 1][2] !== l[0] || rest[i - 1][3] !== l[1]) runs.push([i || n.path || n.lost ? { x: l[0], y: l[1] } : n.p]); runs[runs.length - 1].push({ x: l[2], y: l[3] }); });
    for (const r of runs) { line(r, 4.5, '#ffffff99'); line(r, 2.5, RED); }
    // The way back to the route, or to the goal, dashed
    if (n.path) {
      const parts = [[n.path[0]]];
      for (let i = 1; i < n.path.length; i++) { if (jump(n.path[i - 1], n.path[i])) parts.push([]); parts[parts.length - 1].push(n.path[i]); }
      for (const q of parts) { line(q, 4.5, '#ffffff99'); line(q, 2.5, RED); world.lastChild.setAttribute('stroke-dasharray', '1 6'); }
    }
    // Where this straight run ends: stop or turn here
    if (n.to && !n.stay && far(n.p, n.to)) add('rect', { x: n.to.x * 30 + 3, y: -n.to.y * 30 + 3, width: 24, height: 24, rx: 5, fill: '#ff2d3533', stroke: RED, 'stroke-width': 2.5 });
    // A small arrow beside you, pointing the way
    if (n.to && !n.stay && far(n.p, n.to)) {
      const a = Math.atan2(n.to.x - n.p.x, n.to.y - n.p.y);
      add('path', { d: ARROW, fill: RED, stroke: '#1a0506', 'stroke-width': 1.6, 'stroke-linejoin': 'round',
        transform: 'translate(' + (c(n.p.x) + Math.sin(a) * 40) + ' ' + (c(n.p.y, 1) - Math.cos(a) * 40) + ') rotate(' + a * 180 / Math.PI + ')' });
    }
    if (st.at) add('circle', { cx: c(st.at.x), cy: c(st.at.y, 1), r: 12, fill: 'none', stroke: RED, 'stroke-width': 2.5 });
  }

  /* ---------- snow globes ---------- */
  const GLOBES = { '5be8379b241ebe455993a48e': 'Candy Cane', '6949702ba97d1e63b80ac10e': 'Angel', '69502aeef99cf3b9d20b91c4': 'Teddy', '5fe0f7b0b77f506cf56dddda': 'Seraphim', '68a5654a52906cc99901c34c': 'Krampus', '6508e6b190cd280ff30ba4ba': 'Ambulance', '5fff933ec57728037c0d6f79': 'Fairground', '61c9b5b6afb19d541f0746f8': 'Industrial', '61e05a61dfbf5c4f5d177792': 'Scarecrow', '5dcad3790bbda5818177f67a': 'Car', '5db1c849a86d0d10433ff89d': 'Gravestone', '5db19d3b0bbda5ba2672c0db': 'Skates', '61c618fdde77a73e6f726897': 'Twinkle', '5fadac5ca3778521ed06d5bb': 'Ship Wheel', '5dd407720bbda57f1c26faa9': 'Sawmill', '5f8f1fce15d0f81cb74d138d': 'Puzzle', '5ddbf72d9b1c9ed5a02db96b': 'Labyrinth', '5fe73b1684282e491c4c917e': 'Gargoyle', '5f8db38fb7015a05a01b9312': 'House' };
  const PDA_KEY = '###PDA-APIKEY###';   // Torn PDA swaps this for your own key
  const KEYOK = /^[A-Za-z0-9]{16}$/;
  const norm = (t) => String(t).toLowerCase().replace(/[^a-z]/g, '').replace(/snowglobe|globe$/, '');
  const own = new Set(Array.isArray(saved.own) ? saved.own : []);
  const has = (n) => own.has(norm(n));
  // How long each globe takes: map id -> [squares walked, steps, bars out of 5, score to sort by]
  // Squares were counted by following each guide to the end. Score = squares + 5 a step + 25 for each step you repeat until it works
  const EFFORT = {"6949702ba97d1e63b80ac10e":[1980,70,5,2434],"5be8379b241ebe455993a48e":[1210,35,5,1435],"5db19d3b0bbda5ba2672c0db":[800,32,4,981],"5fff933ec57728037c0d6f79":[760,37,4,941],"68a5654a52906cc99901c34c":[440,45,4,867],"61c9b5b6afb19d541f0746f8":[520,29,3,662],"5fe0f7b0b77f506cf56dddda":[430,14,3,502],"61c618fdde77a73e6f726897":[400,20,3,497],"6508e6b190cd280ff30ba4ba":[410,11,3,491],"5ddbf72d9b1c9ed5a02db96b":[450,7,3,482],"5dcad3790bbda5818177f67a":[410,13,3,475],"5db1c849a86d0d10433ff89d":[390,11,3,444],"69502aeef99cf3b9d20b91c4":[230,7,2,266],"5fe73b1684282e491c4c917e":[120,17,2,204],"5dd407720bbda57f1c26faa9":[44,7,1,79],"61e05a61dfbf5c4f5d177792":[32,2,1,42]};
  const bars = (id) => (EFFORT[id] ? '■'.repeat(EFFORT[id][2]) + '□'.repeat(5 - EFFORT[id][2]) : '');
  const LENGTH = ['', 'Shortest', 'Short', 'Medium', 'Long', 'Longest'];
  // What a globe gives you. Every one is +1% item spawn in 2026; Torn's own list replaces that when your key can read it
  const bonus = (n) => (saved.bonus && saved.bonus[norm(n)]) || [1, 'item_spawn'];
  const perk = (n) => { const [v, k] = bonus(n); return '+' + v + '% ' + (k === 'speed' ? 'walking speed' : 'item spawn'); };
  function learnBonus(list) {
    const b = Object.assign({}, saved.bonus);
    for (const g of Array.isArray(list) ? list : []) if (isFinite(g.modifier) && g.modifier_type) b[norm(g.name)] = [Number(g.modifier), String(g.modifier_type)];
    saved.bonus = b; save();
  }
  async function officialBonuses() {
    if (saved.bonusAt && Date.now() - saved.bonusAt < 864e5) return;   // once a day is plenty
    try {
      const q = await within(realFetch.call(PW, 'https://api.torn.com/v2/torn/christmastown?comment=ct-finder&key=' + encodeURIComponent(key), { credentials: 'omit' }).then((x) => x.json()), 12000);
      if (q.christmastown) { learnBonus(q.christmastown.snow_globes); saved.bonusAt = Date.now(); save(); globes(); offer(); }
    } catch (_) { /* the figures already here still stand */ }
  }
  // A key you've added yourself comes first. PDA's own key may not be allowed to read Christmas Town
  let key = '', fromPda = false;
  try { key = localStorage.getItem(STORE + 'Key') || ''; } catch (_) {}
  if (!KEYOK.test(key)) { key = KEYOK.test(PDA_KEY) ? PDA_KEY : ''; fromPda = !!key; }
  let checkedAt = 0, checking = false, trouble = '';
  // One line under the map picker, so missing ticks always have a reason
  function tickLine() {
    if (!ui) return;
    const n = maps.filter((m) => has(GLOBES[m.id])).length;
    ui.gline.textContent = checking && !checkedAt ? 'Checking your globes with Torn…'
      : !key ? 'To see ticks for globes you\u2019ve found, press Globes and add a Minimal key.'
      : trouble ? 'Globe ticks may be out of date: ' + trouble
      : checkedAt ? (n ? '✅ = globe found. You have ' + n + ' of these.' : 'Torn says you don\u2019t have any of these globes yet.')
      : '';
  }
  // kind: 'good', 'bad' or nothing, for the colour of the message box
  function tell(text, kind) { ui.gstat.textContent = text; ui.gstat.className = 'gstat ' + (kind || ''); }
  const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
  let turn = 0;
  // Asks Torn for your Christmas Town inventory, which lists the snow globes you own by name
  async function check() {
    if (!key) return;
    const mine = ++turn;   // a newer check always replaces an older one that is still waiting
    checking = true; tickLine(); tell('Checking with Torn…');
    const url = 'https://api.torn.com/v2/user/christmastown?comment=ct-finder&key=' + encodeURIComponent(key);
    let d = null;
    for (const ask of [() => realFetch.call(PW, url, { credentials: 'omit', cache: 'no-store' }).then((q) => q.json()), () => pdaGet(url), () => gmGet(url)]) {
      try { d = await within(ask(), 12000); if (d && (d.error || d.christmastown)) break; d = null; } catch (_) {}
      if (mine !== turn) return;
    }
    if (mine !== turn) return;
    checking = false;
    if (!d) {
      trouble = 'couldn\u2019t reach Torn.';
      tell('Couldn\u2019t reach Torn, so nothing has been checked. Press Refresh to try again.', 'bad');
    } else if (d.error) {
      const c = d.error.code, pda = fromPda;
      if ([2, 16, 18].includes(c)) {   // this key won't do, so ask for one that will
        key = ''; fromPda = false;
        if (!pda) try { localStorage.removeItem(STORE + 'Key'); } catch (_) {}
      }
      trouble = c === 2 ? 'Torn doesn\u2019t recognise that key.' : c === 16 ? 'that key can\u2019t read Christmas Town.' : 'Torn said: ' + d.error.error;
      tell(pda && !key ? 'Torn PDA\u2019s own key isn\u2019t allowed to read Christmas Town. Paste a Minimal key below, or tap the circles yourself.'
        : c === 2 ? 'Torn doesn\u2019t recognise that key. Copy it again and paste the whole thing.'
        : c === 16 ? 'Torn knows that key, but it isn\u2019t allowed to read Christmas Town. Make one with Minimal access.' : 'Torn said: ' + d.error.error + ' (error ' + c + ')', 'bad');
    } else if (!Array.isArray(d.christmastown.snow_globes)) {
      trouble = 'Torn changed its reply.';
      tell('Your key works, but Torn\u2019s reply had no snow globe list in it, so the script needs an update.', 'bad');
    } else {
      const c = d.christmastown, names = c.snow_globes.map((g) => String(g.name)), known = new Set([...Object.values(GLOBES), 'Tree', 'Jail'].map(norm));
      own.clear(); names.forEach((n) => own.add(norm(n)));
      learnBonus(c.snow_globes); officialBonuses();
      if (Array.isArray(c.ornaments)) { orn.clear(); c.ornaments.forEach((o) => orn.add(onorm(o.name))); }
      checkedAt = Date.now(); trouble = '';
      const t = c.today || {}, todo = [!t.santa_visited && 'Santa', !t.wheel_spun && 'the wheel', !t.present_picked && 'your present'].filter(Boolean);
      const odd = names.filter((n) => !known.has(norm(n)));
      tell('✅ Key works. Torn lists ' + names.length + ' snow globe' + (names.length === 1 ? '' : 's') + ' for you' + (names.length ? ': ' + names.map((n) => n.replace(/\s*snow ?globe/i, '')).join(', ') : '') + '.'
        + (odd.length ? ' Not matched to a map: ' + odd.join(', ') + '.' : '')
        + (todo.length ? ' Still to do today: ' + todo.join(', ') + '.' : ' Santa, wheel and present all done today.'), 'good');
    }
    globes();
    if (saved.haulTab) { ui.gstat.hidden = !!key; haulSync(); } else haulDraw();
  }
  function globes() {
    if (!ui) return;
    saved.own = [...own]; save(); ornaments();
    const rows = maps.filter((m) => GLOBES[m.id]).sort((a, b) => {
      const x = EFFORT[a.id], y = EFFORT[b.id];
      return has(GLOBES[a.id]) - has(GLOBES[b.id]) || !x - !y || (x && y ? (y[3] - x[3]) * (saved.shortFirst ? -1 : 1) : 0);
    });
    ui.sort.textContent = saved.shortFirst ? 'Shortest first' : 'Longest first';
    ui.globes.textContent = rows.length ? 'Globes ' + rows.filter((m) => has(GLOBES[m.id])).length + '/' + rows.length : 'Globes';
    ui.keyform.hidden = !!key; ui.keynote.hidden = !!key; ui.forget.hidden = !key || fromPda; ui.refresh.hidden = !key;
    for (const o of ui.select.options) { const m = maps.find((q) => q.id === o.value); if (m) o.textContent = (has(GLOBES[m.id]) ? '✅ ' : '') + m.name + (EFFORT[m.id] && !o.selected ? '  ' + bars(m.id) : ''); }
    tickLine();
    const sum = (l) => l.reduce((t, m) => t + (bonus(GLOBES[m.id])[1] === 'item_spawn' ? bonus(GLOBES[m.id])[0] : 0), 0), got = sum(rows.filter((m) => has(GLOBES[m.id]))), all = sum(rows);
    ui.gain.textContent = !rows.length ? '' : got === all ? 'You have the full +' + all + '% item spawn from these globes.' : 'Item spawn from these globes: +' + got + '% so far, +' + (all - got) + '% still to get. Bonuses are permanent.';
    ui.list.textContent = '';
    for (const m of rows) {
      const n = GLOBES[m.id], g = guideFor(m.id), row = document.createElement('div'), a = document.createElement('button'), t = document.createElement('button'), b = document.createElement('b'), s = document.createElement('span');
      row.className = 'row' + (has(n) ? ' on' : ''); a.type = t.type = 'button'; a.className = 'name'; t.className = 'tick';
      b.textContent = n; s.textContent = m.name + (g ? ' · walkthrough' : ' · map only'); a.append(b, s);
      const f = EFFORT[m.id], e = document.createElement('span');
      e.className = 'effort';
      if (f) {
        const i = document.createElement('i'); i.className = 'meter'; i.setAttribute('aria-hidden', 'true');
        for (let k = 0; k < 5; k++) { const c = document.createElement('i'); if (k < f[2]) c.className = 'fill'; i.append(c); }
        e.append(i, LENGTH[f[2]] + ' · about ' + f[0].toLocaleString('en-GB') + ' moves, ' + f[1] + ' steps');
      } else e.textContent = 'Not rated, no guide to count from';
      const z = document.createElement('span'); z.className = 'perk'; z.textContent = (has(n) ? 'You have ' : 'Gives ') + perk(n);
      a.append(z, e);
      a.onclick = () => { ui.gpanel.hidden = true; saved.map = m.id; saved.target = null; save(); loadMap(m.id); };
      t.textContent = has(n) ? '✓' : ''; t.disabled = !!key; t.setAttribute('aria-label', n + ' collected'); t.setAttribute('aria-pressed', has(n));
      t.onclick = () => { if (has(n)) own.delete(norm(n)); else own.add(norm(n)); const y = ui.gpanel.scrollTop; globes(); ui.gpanel.scrollTop = y; };
      row.append(a, t); ui.list.append(row);
    }
  }
  /* ---------- ornaments ---------- */
  // Name, bonus %, x, y, where, tip. Tents and the shop are all on the main Christmas Town map
  const TENTS = [
    ['Rope', 3, 82, 25, 'Hangman', 'Solve 1 word.'], ['Wreath', 3, 97, 6, 'Christmas Wreath', 'Find 35 of the 42 decorations.'],
    ['Present', 3, 60, 24, 'Present Pick', 'Pick a present.'], ['Snowball', 3, 75, 27, 'Snowball Shooter', 'Clear 3 levels. Only hit the Grinch.'],
    ['Cat', 3, 82, 5, 'Santa Claws', 'Clear 3 levels.'], ['Gingerbread', 3, 68, 28, 'Gingerbread Men', 'Catch 10.'],
    ['Word', 3, 73, 11, 'Word Fixer', 'Clear 1 level.'], ['Typing', 3, 70, 4, 'Typocalypse', 'Type 5 words.'], ['Garland', 3, 76, 6, 'Garland Assemble', 'Finish the garland.'],
  ];
  const SHOP = [['Snowshoes', 5, 30], ['Skis', 5, 85], ['Snowboard', 5, 120], ['Sleigh', 5, 270], ['Snowmobile', 5, 495]];
  const DROPS = [['T', 5], ['O', 5], ['R', 5], ['N', 5], ['Rifle', 4], ['Shotgun', 3], ['SMG', 2], ['Chainsaw', 2], ['Taser', 2], ['Sword', 2], ['Ninja Star', 2],
    ['Handgun', 1], ['Grenade', 1], ['Dagger', 1], ['Axe', 1], ['Crowbar', 1], ['Shrooms', 1], ['Cannabis', 1], ['Brick', 1]];
  const SHOP_AT = { x: 123, y: 63 };
  const ALSO = { snowshoe: 'snowshoes', ski: 'skis', gingerbreadman: 'gingerbread', gingerbreadmen: 'gingerbread', wordnoel: 'word', noel: 'word', ninjastars: 'ninjastar' };
  const onorm = (t) => { const k = String(t).toLowerCase().replace(/ornament/g, '').replace(/[^a-z]/g, ''); return ALSO[k] || k; };
  const orn = new Set(Array.isArray(saved.orn) ? saved.orn : []);
  const gotOrn = (n) => orn.has(onorm(n));
  const local = (id) => /^orn/.test(String(id));
  // A walkthrough made here rather than by the Atlas: 'orn' visits every tent you still need, 'orn:Rope' just the one, 'orn:shop' the shop
  // Each tent pays out once a day and only five pay in total, so remember which chances are gone. Torn's day is UTC
  const today = () => new Date().toISOString().slice(0, 10);
  const spent = () => (saved.tents && saved.tents.day === today() ? saved.tents : { day: today(), n: 0, won: [] });
  const chance = (n) => (gotOrn(n) ? 'got' : spent().won.includes(n) ? 'used' : spent().n >= 5 ? 'capped' : '');
  const SPENT = { got: '\u2713 You have this ornament.', used: 'Today\u2019s chance is used. Come back after midnight Torn time.', capped: 'All 5 of today\u2019s chances are used. Come back after midnight Torn time.' };
  function seeResult() {   // reads "1 / 5 received today" off the result screen you're looking at
    if (!you || (liveMap && liveMap !== MAIN_MAP)) return;
    const t = TENTS.find((x) => far(you, { x: x[2], y: x[3] }) === 0), root = t && document.querySelector('#christmastownroot');
    const text = root ? root.textContent : '', m = /congratulations/i.test(text) && text.match(/(\d)\s*\/\s*5\s*received today/i);
    if (!m) return;
    const d = spent(), n = Math.max(d.n, +m[1]);
    if (d.won.includes(t[0]) && d.n === n) return;
    saved.tents = { day: d.day, n, won: [...new Set([...d.won, t[0]])] }; save();
    ornaments(); guideDraw();
    if (key && !gotOrn(t[0])) setTimeout(() => check().then(guideDraw), 4000);   // did it drop?
  }
  function ornSteps(id) {
    const one = String(id).split(':')[1];
    const step = (t, x, y) => ({ part: 'Ornaments', t, at: { x, y }, r: -1, raw: [], legs: [], areas: [], wait: true });
    if (one === 'shop') {
      const need = SHOP.filter((s) => !gotOrn(s[0]));
      return [step('Ornaments Shop. ' + (need.length ? 'Still to buy: ' + need.map((s) => s[0] + ' (' + s[2] + ')').join(', ') + ' Christmas Bucks.' : 'You have all five speed ornaments.'), SHOP_AT.x, SHOP_AT.y)];
    }
    let left = TENTS.filter((t) => (one ? t[0] === one : !chance(t[0]))), p = (!liveMap || liveMap === MAIN_MAP) && you ? you : { x: 80, y: 40 };
    const out = [];
    while (left.length) {   // nearest next
      left.sort((a, b) => far(p, { x: a[2], y: a[3] }) - far(p, { x: b[2], y: b[3] }));
      const t = left.shift(); p = { x: t[2], y: t[3] };
      out.push(Object.assign(step(t[4] + ': a win gives you a chance of the ' + t[0] + ' ornament (+' + t[1] + '% item spawn).\nTo win: ' + t[5], t[2], t[3]), { orn: t[0] }));
    }
    return out;
  }
  function beginOrn(id) {
    const steps = ornSteps(id);
    if (!steps.length) { saved.tour = null; save(); return tell(TENTS.every((t) => gotOrn(t[0])) ? 'You have all nine tent ornaments.' : 'No chances left today. Come back after midnight Torn time.', 'good'); }
    tour = { id, map: MAIN_MAP, name: String(id) === 'orn' ? 'Ornament tents' : String(id) === 'orn:shop' ? 'Ornaments Shop' : id.split(':')[1] + ' ornament', steps, i: 0, leg: 0, been: false };
    saved.tour = id; saved.target = null; last = null; save();
    fillSteps(); toggle(false); guideDraw(); loadNav(tour.map);
  }
  function ornaments() {
    if (!ui) return;
    saved.orn = [...orn]; save();
    ui.olist.textContent = '';
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
    const go = (text, id) => { const b = el('button', 'wide', text); b.type = 'button'; b.onclick = () => beginOrn(id); ui.olist.append(b); };
    const group = (title, about, list, kind, line, act) => {
      const have = list.filter((x) => gotOrn(x[0])), sum = (l) => l.reduce((t, x) => t + x[1], 0);
      ui.olist.append(el('h3', '', title + ' · ' + have.length + '/' + list.length), el('p', 'perk', '+' + sum(have) + '% of +' + sum(list) + '% ' + kind), el('p', '', about));
      return () => {
        for (const x of [...list].sort((a, b) => gotOrn(a[0]) - gotOrn(b[0]))) {
          const on = gotOrn(x[0]), row = el('div', 'row' + (on ? ' on' : '')), a = el(act ? 'button' : 'div', 'name'), t = el('button', 'tick', on ? '✓' : '');
          a.append(el('b', '', x[0])); a.append(el('span', '', line(x)));
          if (act) { a.type = 'button'; a.onclick = () => beginOrn(act(x)); }
          t.type = 'button'; t.disabled = !!key; t.setAttribute('aria-label', x[0] + ' ornament collected'); t.setAttribute('aria-pressed', on);
          t.onclick = () => { const k = onorm(x[0]); if (on) orn.delete(k); else orn.add(k); const y = ui.gpanel.scrollTop; ornaments(); ui.gpanel.scrollTop = y; };
          row.append(a, t); ui.olist.append(row);
        }
      };
    };
    const a = group('Mini-game tents', 'Each tent gives its own ornament. It\u2019s a random drop, not a sure thing. You get one chance a day per tent, on the win that pays a Prize Coupon, and only five of those a day in total. Play the tents you\u2019re missing first.', TENTS, 'item spawn', (x) => '+' + x[1] + '% · ' + x[4] + ' at ' + x[2] + ', ' + x[3] + ' · ' + (gotOrn(x[0]) || !chance(x[0]) ? x[5] : SPENT[chance(x[0])]), (x) => 'orn:' + x[0]);
    const open9 = TENTS.filter((x) => !chance(x[0])).length;
    if (open9) go('Guide me round the ' + open9 + ' I can try today', 'orn');
    else if (TENTS.some((x) => !gotOrn(x[0]))) ui.olist.append(el('p', 'perk', 'No chances left today. Come back after midnight Torn time.'));
    a();
    const b = group('Ornaments Shop', 'Bought with Christmas Bucks. All five cost 1,000.', SHOP, 'walking speed', (x) => '+' + x[1] + '% speed · ' + x[2] + ' Christmas Bucks', () => 'orn:shop');
    go('Guide me to the shop', 'orn:shop'); b();
    group('Chests and Santa', 'Random drops, so there\u2019s no route to follow. Visit Santa every day, and open every chest you find. Bronze, silver and gold chests need a matching key; combination chests need a 3-digit code.', DROPS, 'item spawn', (x) => '+' + x[1] + '% item spawn')();
  }

  /* ---------- haul: everything Christmas Town has given you, at today's prices ---------- */
  // Read from your own Torn log (category 210, Christmas town), kept on this device and topped up by itself
  const LOGCAT = 210, HAUL = STORE + 'Haul', LOGS_FROM = 1606780800;   // Torn's Christmas Town logs begin in December 2020
  const KEYLINK = 'https://www.torn.com/preferences.php#tab=api?step=addNewKey&title=CT%20Finder&user=christmastown,log&torn=items,christmastown&logIds=' + LOGCAT;
  let haul = { rows: {}, newest: 0, past: false, prices: {}, pricedAt: 0, at: 0, v: 2 }, haulBusy = false, haulMsg = ['', ''], haulYear = '', haulT = 0; const haulOpen = new Set();
  try { const h = JSON.parse(localStorage.getItem(HAUL)); if (h && h.rows && h.v === 2) haul = Object.assign(haul, h); } catch (_) {}
  const haulSave = () => { try { localStorage.setItem(HAUL, JSON.stringify(haul)); } catch (_) {} };
  const eventYear = (ts) => { const d = new Date(ts * 1000); return d.getUTCFullYear() - (d.getUTCMonth() < 6 ? 1 : 0); };
  const thisYear = () => eventYear(Date.now() / 1000), yearStart = () => Date.UTC(thisYear(), 11, 1) / 1000;
  const cash = (n) => (n < 0 ? '-' : '') + '$' + Math.abs(Math.round(n)).toLocaleString('en-GB');
  const count = (v) => { const m = String(v == null ? '' : v).replace(/,/g, '').match(/\d+(\.\d+)?/); return m ? Number(m[0]) : 0; };
  function logItems(d) {   // Torn has written these as {id: amount}, as a list, and as one item with a quantity
    const out = {}, add = (id, n) => { if (/^\d+$/.test(String(id)) && n > 0) out[id] = (out[id] || 0) + n; };
    const one = (x, q) => (x && typeof x === 'object' ? add(x.id != null ? x.id : x.item_id != null ? x.item_id : x.item, count(x.qty != null ? x.qty : x.quantity != null ? x.quantity : x.amount != null ? x.amount : q || 1)) : add(x, count(q || 1)));
    if (Array.isArray(d.items)) d.items.forEach((x) => one(x));
    else if (d.items && typeof d.items === 'object') for (const id in d.items) add(id, d.items[id] && typeof d.items[id] === 'object' ? count(d.items[id].qty || d.items[id].quantity || 1) : count(d.items[id]));
    if (d.item != null && !Object.keys(out).length) one(d.item, d.quantity);
    return out;
  }
  function logSource(type, d) {
    if (type === 8930 || type === 8931) return 'Found on the ground';
    if (type === 8934 || type === 8935) return 'Bought with Christmas Bucks';
    if (type === 8936) return 'Put in the Pot';
    if (type === 8946) return 'Coupon exchange';
    if (d.chest_color) return d.chest_color + ' chests';
    const m = plain(d.minigame), c = /opened an? (\w+) chest/i.exec(m);
    if (c) return c[1] + ' chests';
    if (/santa$/i.test(m)) return 'Santa'; if (/present/i.test(m)) return 'Present Pick';
    if (/npc/i.test(m)) return 'NPCs'; if (/wheel/i.test(m)) return 'Christmas Wheel'; if (/\bpot$/i.test(m)) return 'The Pot';
    const g = m.replace(/^(completed|won|played|visited)\s+/i, '');
    return g ? g[0].toUpperCase() + g.slice(1) : 'Other';
  }
  // One log entry -> { s: source, i: items, n: items given away, m: cash, b/B: Bucks in/out, c/C: coupons in/out, k: keys, o: ornaments }
  function logRow(e) {
    const info = e.details || {}, type = Number(info.id != null ? info.id : e.log), d = Object.assign({}, e.params, e.data);
    const r = { t: Number(e.timestamp) || 0, y: type, s: logSource(type, d) }, items = logItems(d), any = Object.keys(items).length;
    if (any) r[type === 8936 ? 'n' : 'i'] = items;
    if (type !== 8936 && count(d.money)) r.m = count(d.money);
    if (count(d.bucks)) r[type === 8934 || type === 8935 ? 'B' : 'b'] = count(d.bucks);
    if (type === 8946) r.C = count(d.coupons); else if (type === 8945 || d.coupons != null) r.c = count(d.coupons) || 1;
    if (type === 8931) r.k = plain(d.key_color) || 'Key';
    if (d.ornament != null) r.o = count(d.ornament && typeof d.ornament === 'object' ? d.ornament.id : d.ornament) || '?';
    if (d.hat != null) r.h = 1;
    if (Object.keys(r).length === 3) r.q = plain(info.title) || String(type);   // nothing recognised in it
    return r;
  }
  async function tornAsk(path) {
    const url = 'https://api.torn.com/v2/' + path + (path.includes('?') ? '&' : '?') + 'comment=ct-finder&key=' + encodeURIComponent(key);
    for (const ask of [() => realFetch.call(PW, url, { credentials: 'omit', cache: 'no-store' }).then((q) => q.json()), () => pdaGet(url), () => gmGet(url)]) {
      let d = null; try { d = await within(ask(), 15000); } catch (_) {}
      if (d && typeof d === 'object') { if (d.error) throw Object.assign(new Error(d.error.error), { code: d.error.code }); return d; }
    }
    throw new Error('no answer');
  }
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  async function readLogs(from, to) {
    let cursor = '', end = to || 0, read = 0;
    for (let page = 0; page < 150; page++) {
      const d = await tornAsk('user/log?cat=' + LOGCAT + '&limit=100&from=' + from + (cursor ? '&nanostamp=' + encodeURIComponent(cursor) : end ? '&to=' + end : '') + '&timestamp=' + Math.floor(Date.now() / 1000));
      const list = Array.isArray(d.log) ? d.log : Object.entries(d.log || {}).map(([id, v]) => Object.assign({ id }, v));
      let fresh = 0, low = Infinity;
      for (const e of list) { const t = Number(e.timestamp); low = Math.min(low, t); if (!haul.rows[e.id]) { fresh++; haul.rows[e.id] = logRow(e); } }
      read += list.length;
      if (list.length < 100) return;
      const next = d._metadata && d._metadata.nanostamp ? String(d._metadata.nanostamp) : '';
      if (next && next !== cursor) cursor = next;
      else { cursor = ''; const was = end; end = fresh ? low : low - 1; if (!isFinite(end) || end < from || end === was) return; }
      haulMsg = ['Reading your Torn log… ' + read.toLocaleString('en-GB') + ' entries so far', '']; haulDraw();
      await pause(700);   // well inside Torn's 100 calls a minute
    }
    throw new Error('there was more in the log than I could read in one go');
  }
  async function readPrices() {
    const ids = new Set(); for (const r of Object.values(haul.rows)) for (const id of Object.keys(Object.assign({}, r.i, r.n))) ids.add(id);
    const stale = Date.now() - haul.pricedAt > 3 * 36e5, want = [...ids].filter((id) => stale || !haul.prices[id]);
    for (let k = 0; k < want.length; k += 50) {
      const d = await tornAsk('torn/' + want.slice(k, k + 50).join(',') + '/items');
      for (const i of Array.isArray(d.items) ? d.items : []) haul.prices[i.id] = [String(i.name), Number(i.value && i.value.market_price) || 0, String(i.type || 'Other')];
      if (k + 50 < want.length) await pause(700);
    }
    if (stale) haul.pricedAt = Date.now();
  }
  async function haulSync(past) {
    if (haulBusy || !key) return haulDraw();
    haulBusy = true; haulMsg = [past ? 'Reading past years from your Torn log…' : 'Reading your Torn log…', '']; haulDraw();
    const mine = key;
    try {
      const began = Math.floor(Date.now() / 1000);
      if (past) { await readLogs(LOGS_FROM, yearStart() - 1); haul.past = true; }
      await readLogs(Math.max(yearStart(), haul.newest - 300));
      if (mine !== key) throw new Error('the key changed');
      haul.newest = began; haul.at = Date.now(); haulMsg = ['', ''];
      try { await readPrices(); } catch (e) { haulMsg = ['Got your log, but couldn\u2019t get prices: ' + e.message + '. Press Refresh to try again.', 'bad']; }
    } catch (e) {
      haulMsg = e.code === 16 || e.code === 2 ? ['access', 'bad'] : ['Couldn\u2019t finish: ' + e.message + (e.code === 5 ? '. Wait a minute' : '') + '. Press Refresh to carry on.', 'bad'];
    }
    haulBusy = false;
    if (mine === key) haulSave();
    haulDraw();
  }
  function haulForget() { haul = { rows: {}, newest: 0, past: false, prices: {}, pricedAt: 0, at: 0, v: 2 }; haulMsg = ['', '']; try { localStorage.removeItem(HAUL); } catch (_) {} }
  function haulSoon() { if (haul.at && key) { clearTimeout(haulT); haulT = setTimeout(() => haulSync(), 40000); } }   // after a pickup, once Torn's log has caught up
  function haulSum(year) {
    const s = { got: {}, by: {}, days: {}, years: {}, types: {}, keys: {}, orn: [], cash: 0, worth: 0, gross: 0, count: 0, b: 0, B: 0, c: 0, C: 0, odd: {} };
    const price = (id) => (haul.prices[id] ? haul.prices[id][1] : 0);
    for (const r of Object.values(haul.rows).sort((a, b) => a.t - b.t)) {
      const y = eventYear(r.t); if (year && y !== year) continue;
      const g = s.by[r.s] || (s.by[r.s] = { v: 0, n: 0, cash: 0, items: {}, goes: 0, last: -9, one: 0, best: 0, worst: Infinity });
      let v = r.m || 0; s.cash += v; g.cash += v;
      for (const id in r.i || {}) { const n = r.i[id], w = n * price(id), k = haul.prices[id] ? haul.prices[id][2] || 'Other' : 'Other'; s.got[id] = (s.got[id] || 0) + n; g.items[id] = (g.items[id] || 0) + n; g.n += n; s.count += n; s.gross += w; if (w) s.types[k] = (s.types[k] || 0) + w; v += w; }
      for (const id in r.n || {}) v -= r.n[id] * price(id);
      s.worth += v - (r.m || 0); g.v += v;
      // Items, Bucks and an ornament from one chest or game are separate entries at the same moment. Finds on the ground are one each
      if (r.t - g.last > 1 || r.y === 8930) { if (g.goes) { g.best = Math.max(g.best, g.one); g.worst = Math.min(g.worst, g.one); } g.goes++; g.one = 0; }
      g.last = r.t; g.one += v;
      const d = Math.floor(r.t / 86400); s.days[d] = (s.days[d] || 0) + v; s.years[y] = (s.years[y] || 0) + v;
      for (const k of ['b', 'B', 'c', 'C']) s[k] += r[k] || 0;
      if (r.k) s.keys[r.k] = (s.keys[r.k] || 0) + 1;
      if (r.o) s.orn.push(r.o);
      if (r.q) s.odd[r.q] = (s.odd[r.q] || 0) + 1;
    }
    for (const g of Object.values(s.by)) { g.best = Math.max(g.best, g.one); g.worst = Math.min(g.worst, g.one); }
    s.total = s.cash + s.worth;
    return s;
  }
  function haulDraw() {
    if (!ui || !ui.hlist) return;
    const box = ui.hlist, el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
    const button = (text, fn) => { const b = el('button', 'wide', text); b.type = 'button'; b.disabled = haulBusy; b.onclick = fn; return b; };
    box.textContent = '';
    const note = (cls, text) => { const p = el('p', cls, text); box.append(p); return p; };
    if (haulMsg[0] === 'access' || !key) {
      note('', key ? 'Your key can\u2019t read your Christmas Town log, so I can\u2019t add up your haul yet. It needs a key with one extra permission.' : 'Add a key and I\u2019ll read your Christmas Town log, then add up everything you\u2019ve found and won.');
      const pda = typeof PW.PDA_httpGet === 'function' || !!PW.flutter_inappwebview;
      const a = el('a', 'wide', 'Make the key on Torn'); a.href = KEYLINK; if (!pda) { a.target = '_blank'; a.rel = 'noopener'; } box.append(a);
      if (pda) {
        note('', 'If that only shows your list of keys, Torn PDA has dropped the form. Copy the link and open it in Samsung Internet or Chrome instead.');
        const link = el('input', 'link'); link.readOnly = true; link.value = KEYLINK; link.setAttribute('aria-label', 'Link that makes the key'); link.onclick = () => link.select();
        const copy = button('Copy the link', async () => {
          let ok = false;
          try { await PW.navigator.clipboard.writeText(KEYLINK); ok = true; } catch (_) { link.focus(); link.select(); try { ok = document.execCommand('copy'); } catch (_) {} }
          copy.textContent = ok ? 'Copied. Now open it in your browser' : 'Press and hold the link below to copy it';
        });
        copy.classList.add('ghost'); box.append(copy, link);
      }
      note('', 'It should show Christmas town as the only log category. That way it can\u2019t read your trades, attacks, messages or anything else in your log. It does everything the old key did too.');
      if (key) box.append(button('Paste the new key', () => { ui.forget.onclick(); ui.gpanel.scrollTop = 0; ui.keyform.querySelector('input').focus(); }));
      return;
    }
    if (haulMsg[0]) note('gstat ' + haulMsg[1], haulMsg[0]);
    const all = Object.values(haul.rows);
    if (!all.length) { if (!haulBusy) { note('', haul.at ? 'Torn\u2019s log has no Christmas Town entries for you this year.' : 'Reads your own Torn log and values everything at today\u2019s market price.'); box.append(button(haul.at ? 'Check again' : 'Add up my haul', () => haulSync())); if (haul.at && !haul.past) box.append(button('Look at past years, back to 2020', () => haulSync(true))); } return; }
    const years = [...new Set(all.map((r) => eventYear(r.t)).concat(thisYear()))].sort((a, b) => b - a);
    if (haulYear === '') haulYear = thisYear();
    const s = haulSum(haulYear), price = (id) => (haul.prices[id] ? haul.prices[id][1] : 0), name = (id) => (haul.prices[id] ? haul.prices[id][0] : 'Item ' + id);
    const PIC = 'https://www.torn.com/images/items/', TOWN = PIC + 'christmas_town/', n0 = (n) => Math.round(n).toLocaleString('en-GB'), many = (n, one, more) => n0(n) + ' ' + (n === 1 ? one : more || one + 's');
    const short = (n) => { const a = Math.abs(n), f = (d, u) => (a / d).toFixed(a / d < 10 ? 2 : a / d < 100 ? 1 : 0) + u; return (n < 0 ? '-$' : '$') + (a >= 1e9 ? f(1e9, 'b') : a >= 1e6 ? f(1e6, 'm') : a >= 1e4 ? f(1e3, 'k') : n0(a)); };
    const pic = (src, alt) => { const i = new Image(); i.loading = 'lazy'; i.alt = alt; i.src = src; i.onerror = () => { const t = el('span', 'nopic', alt); i.replaceWith(t); }; return i; };
    if (years.length > 1) {
      const pick = el('select'); pick.setAttribute('aria-label', 'Which year');
      for (const y of years) pick.append(new Option(y === thisYear() ? 'This year (' + y + ')' : String(y), y)); pick.append(new Option('All years', 0));
      pick.value = String(haulYear); pick.onchange = () => { haulYear = Number(pick.value); haulDraw(); }; box.append(pick);
    }
    const card = (title, right) => { const c = el('section', 'hcard'); if (title) { const h = el('div', 'hhead'); h.append(el('h3', '', title)); if (right) h.append(el('strong', right.startsWith('-') ? 'minus' : '', right)); c.append(h); } box.append(c); return c; };
    const figures = (into, list) => { const d = el('div', 'hfigs'); for (const [v, l, p] of list) { const f = el('div'); if (p) f.append(pic(p, '')); f.append(el('b', '', v), el('span', '', l)); d.append(f); } into.append(d); };
    // Picture tiles with how many you got. Tap one for its name and price
    const tiles = (into, set, id0, first) => {
      const list = Object.entries(set).filter((x) => x[1] > 0).sort((a, b) => b[1] * price(b[0]) - a[1] * price(a[0]) || b[1] - a[1]), all = haulOpen.has(id0 + ':all');
      if (!list.length) return;
      const g = el('div', 'htiles'), say = el('p', 'hsay', 'Tap an item to see its name and price.'); say.setAttribute('aria-live', 'polite');
      for (const [id, n] of all ? list : list.slice(0, first)) {
        const b = el('button', 'htile'), v = price(id) * n; b.type = 'button'; b.setAttribute('aria-label', n0(n) + ' ' + name(id) + (v ? ', ' + cash(v) : ''));
        b.append(pic(PIC + id + '/large.png', name(id)), el('i', '', '×' + n0(n)), el('span', '', v ? short(v) : 'no price'));
        b.onclick = () => { for (const o of g.children) o.setAttribute('aria-pressed', o === b); say.textContent = name(id) + ': ' + n0(n) + (price(id) ? ' × ' + cash(price(id)) + ' = ' + cash(v) : ', no market price'); };
        g.append(b);
      }
      into.append(g, say);
      if (list.length > first) { const m = el('button', 'hmore', all ? 'Show fewer' : 'Show all ' + list.length + ' kinds'); m.type = 'button'; m.onclick = () => { const y = ui.gpanel.scrollTop; if (all) haulOpen.delete(id0 + ':all'); else haulOpen.add(id0 + ':all'); haulDraw(); ui.gpanel.scrollTop = y; }; into.append(m); }
    };
    // Headline
    const top = card();
    top.classList.add('hero'); top.append(el('p', 'cap', haulYear ? 'Christmas Town ' + haulYear : 'Every Christmas Town'), el('p', 'big', cash(s.total)), el('p', 'perk', cash(s.worth) + ' in items, ' + cash(s.cash) + ' in cash'));
    const days = Object.keys(s.days).length;
    figures(top, [[short(s.total / (days || 1)), 'a day'], [n0(s.count), 'items'], [short(s.count ? s.gross / s.count : 0), 'an item']]);
    const best = Object.keys(s.got).filter(price).sort((a, b) => price(b) - price(a))[0];
    if (best) { const b = el('div', 'hbest'), t = el('div'); t.append(el('span', '', 'Most valuable find'), el('b', '', name(best)), el('span', '', cash(price(best)) + (s.got[best] > 1 ? ' each, you got ' + n0(s.got[best]) : ''))); b.append(pic(PIC + best + '/large.png', ''), t); top.append(b); }
    // One bar for each day, or for each year when looking at them all
    const spots = [];
    if (haulYear) { const k = Object.keys(s.days).map(Number).sort((a, b) => a - b); if (k.length) for (let d = k[0]; d <= k[k.length - 1] && spots.length < 40; d++) { const w = new Date(d * 864e5); spots.push([String(w.getUTCDate()), w.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }), s.days[d] || 0]); } }
    else for (const y of Object.keys(s.years).sort()) spots.push([y, y, s.years[y]]);
    if (spots.length > 1) {
      const c = card(haulYear ? 'Day by day' : 'Year by year'), g = el('div', 'hbars'), max = Math.max(1, ...spots.map((x) => x[2])), say = el('p', 'hsay'); say.setAttribute('aria-live', 'polite');
      const show = (b, x) => { for (const o of g.children) o.setAttribute('aria-pressed', o === b); say.textContent = x[1] + ': ' + cash(x[2]) + (x[2] === max ? ', your best' : ''); };
      for (const x of spots) { const b = el('button'), i = el('i'); b.type = 'button'; b.setAttribute('aria-label', x[1] + ', ' + cash(x[2])); i.style.height = Math.max(x[2] > 0 ? 2 : 0, x[2] / max * 100) + '%'; const w = el('span', 'plot'); w.append(i); b.append(w, el('span', '', x[0])); b.onclick = () => show(b, x); g.append(b); if (x[2] === max && !say.textContent) show(b, x); }
      c.append(g, say);
    }
    const every = card('Everything you got', short(s.gross)); tiles(every, s.got, 'every', 12);
    // Where it came from: tap one to open it
    const from = card('Where it came from'), srcs = Object.entries(s.by).filter((x) => x[1].v || x[1].n).sort((a, b) => b[1].v - a[1].v), most = Math.max(1, ...srcs.map((x) => x[1].v));
    for (const [n, g] of srcs) {
      const d = el('details'), u = el('summary'), h = el('div', 'hhead'), id = 'src:' + n, chest = / chests$/.test(n);
      h.append(el('b', '', n), el('strong', g.v < 0 ? 'minus' : '', short(g.v))); const m = el('div', 'hmeter'), f = el('i'); f.style.width = Math.max(0, g.v / most * 100) + '%'; m.append(f);
      const bits = [chest && many(g.goes, 'chest') + ' opened', g.n && many(g.n, 'item'), g.goes > 1 && g.v > 0 && !/^(Bought|Put)/.test(n) && short(g.v / g.goes) + (chest ? ' a chest' : n === 'Found on the ground' ? ' a find' : ' a go')].filter(Boolean);
      u.append(h, m, el('span', 'sub', bits.join(' · '))); d.append(u); d.open = haulOpen.has(id); d.ontoggle = () => { if (d.open) haulOpen.add(id); else haulOpen.delete(id); };
      if (chest && g.best > 0 && g.goes > 1) d.append(el('p', '', 'Best one: ' + cash(g.best) + '. Worst: ' + cash(g.worst) + '.'));
      if (g.cash) d.append(el('p', '', cash(g.cash) + ' of this was cash.'));
      tiles(d, g.items, id, 8); from.append(d);
    }
    const kinds = Object.entries(s.types).sort((a, b) => b[1] - a[1]);
    if (kinds.length > 1) {
      const c = card('Value by type'), list = kinds.slice(0, 7); if (kinds.length > 7) list.push(['Everything else', kinds.slice(7).reduce((t, x) => t + x[1], 0)]);
      for (const [k, v] of list) { const r = el('div', 'htype'), h = el('div', 'hhead'), m = el('div', 'hmeter'), f = el('i'); h.append(el('span', '', k), el('strong', '', short(v))); f.style.width = v / Math.max(...list.map((x) => x[1])) * 100 + '%'; m.append(f); r.append(h, m); c.append(r); }
    }
    const coin = card('Coupons and Christmas Bucks'), ex = s.by['Coupon exchange'];
    figures(coin, [[n0(s.c), 'coupons won', TOWN + 'coupon/coupon-1.png'], [n0(s.C), 'exchanged', TOWN + 'coupon/coupon-1.png'], [n0(s.b), 'Bucks won', TOWN + 'bucks/bucks-1.png'], [n0(s.B), 'Bucks spent', TOWN + 'bucks/bucks-1.png']]);
    if (s.C && ex) coin.append(el('p', '', 'Your exchanges paid ' + short(ex.v / s.C) + ' a coupon.'));
    const keys = card('Chest keys found'); figures(keys, [['Gold', 93], ['Silver', 92], ['Bronze', 91]].map(([k, i]) => [n0(s.keys[k] || 0), k, TOWN + 'keys/keys-' + i + '.png']));
    if (s.orn.length) { const c = card('Ornaments and globes', String(s.orn.length)), g = el('div', 'horns'); for (const o of s.orn) g.append(pic(TOWN + 'ornaments/ornaments-' + o + '.png', 'Ornament ' + o)); c.append(g); }
    note('', 'Items are at today\u2019s Torn market value, before selling fees. Coupons, Bucks, keys and ornaments aren\u2019t in the total.' + (haul.at ? ' Updated ' + new Date(haul.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + '.' : ''));
    const odd = Object.entries(s.odd); if (odd.length) note('', 'Entries I couldn\u2019t read: ' + odd.map(([k, n]) => k + ' (' + n + ')').join(', ') + '.');
    if (!haul.past) box.append(button('Add past years, back to 2020', () => { haulYear = 0; haulSync(true); }));
    if (bar) bar.haul.textContent = 'My haul · ' + cash(haulSum(thisYear()).total);
  }

  function offer() {
    if (!ui) return;
    const g = guideFor(saved.map), on = tour && g && tour.id === g.id;
    ui.start.hidden = !g;
    const n = GLOBES[saved.map]; ui.prize.hidden = !n;
    if (n) ui.prize.textContent = n + ' globe: ' + perk(n) + (has(n) ? ' ✅ found' : '');
    if (g) ui.start.textContent = on ? 'Back to the live walkthrough' : ((saved.prog || {})[g.id] ? 'Carry on with the ' : 'Start the ') + short(g.title) + ' walkthrough';
  }

  /* ---------- reading the game (nothing is ever sent to Torn) ---------- */
  const num = (v) => (v !== null && v !== '' && isFinite(v) ? Number(v) : null);
  function posFrom(o) {
    if (!o || typeof o !== 'object') return null;
    for (const k of ['position', 'pos', 'coordinates', 'userPosition', 'currentPosition', 'user']) {
      const p = o[k];
      if (p && typeof p === 'object') {
        const x = num(p.x), y = num(p.y);
        if (x !== null && y !== null) return { x, y };
      }
    }
    return null;
  }
  /* ---------- rings round gifts, chests and keys ---------- */
  // Our own layer above the scenery. It never touches Torn's items or another script's rings
  const LOOT = { gift: ['#ff2fd0', 'Gift'], chest: ['#ffc400', 'Chest'], combo: ['#a45cff', 'Combination chest'], key: ['#00d5ff', 'Key'] };
  const lootKind = (u) => (/combinationChest/i.test(u) ? 'combo' : /\/keys?\//i.test(u) ? 'key' : /\/chests?\//i.test(u) ? 'chest' : 'gift');
  let loot = [], rings = null, ringSig = '';
  function readLoot(md) {
    if (!Array.isArray(md.items)) return;
    loot = md.items.map((i) => { const p = (i && i.position) || i || {}; return { x: num(p.x), y: num(p.y), k: lootKind(String((i && i.image && (i.image.url || i.image)) || '')) }; }).filter((i) => i.x !== null && i.y !== null);
  }
  const ringsOn = () => saved.rings !== false;
  function ringDraw() {
    const world = document.querySelector('#world .objects-layer, .objects-layer');
    if (!world || !ringsOn()) { if (rings) rings.style.display = 'none'; ringSig = ''; return; }
    if (!rings) {
      rings = document.createElement('div'); rings.className = 'kctf-rings';
      rings.style.cssText = 'position:absolute;left:0;top:0;width:100px;height:100px;overflow:visible;pointer-events:none;z-index:9998';
    }
    if (rings.parentNode !== world) world.appendChild(rings);
    rings.style.display = '';
    // Where Torn has actually drawn each one, whatever zoom the map is at
    const o = rings.getBoundingClientRect(), z = o.width / 100 || 1, at = [];
    for (const el of document.querySelectorAll('.items-layer .ct-item')) {
      const img = el.querySelector('img'); if (!img) continue;
      let b = img.getBoundingClientRect(); if (!b.width) b = el.getBoundingClientRect();
      const cx = (b.left - o.left) / z + (b.width / z || 30) / 2, cy = (b.top - o.top) / z + (b.height / z || 30) / 2;
      at.push([Math.round(cx), Math.round(cy), lootKind(img.getAttribute('src') || '')]);
    }
    if (!at.length) for (const l of loot) at.push([l.x * 30 + 15, -l.y * 30 + 15, l.k]);   // no pictures found: use the positions Torn sent
    const sig = at.join(';');
    if (sig === ringSig) return;
    ringSig = sig;
    // Keep the ones already pinging, so they don't start again each time another comes into view
    const old = new Map([...rings.children].map((e) => [e.dataset.at, e]));
    for (const a of at) {
      const id = String(a), [x, y, k] = a;
      if (old.delete(id)) continue;
      const e = document.createElement('div'); e.className = 'kctf-ring'; e.dataset.at = id;
      e.style.cssText = 'left:' + x + 'px;top:' + y + 'px;--c:' + LOOT[k][0];
      e.append(document.createElement('i'), document.createElement('i'), document.createElement('i')); rings.append(e);
    }
    for (const e of old.values()) e.remove();
  }
  function nearLoot() {
    if (!you || !ringsOn()) return null;
    const near = loot.filter((l) => far(you, l) > 0).sort((a, b) => far(you, a) - far(you, b))[0];
    return near && far(you, near) <= 30 ? { text: LOOT[near.k][1] + ': ' + words(you, near), more: loot.filter((l) => far(you, l) > 0).length - 1 } : null;
  }

  /* ---------- the maze on the main map: every corridor that leads somewhere ---------- */
  // Worked out from the Atlas's floor squares (31 Dec 2026): dead ends, and loops that only come back to themselves, are left out.
  // Each entry is a straight run from (330 + a, 325 + b): c squares right, or up when c is negative
  const MAZE = '54,11,1 65,11,5 63,12,2 55,14,13 59,17,4 68,17,4 57,18,2 72,20,3 57,22,12 72,22,3 48,23,2 52,23,2 57,25,3 72,25,3 50,26,2 54,27,3 59,27,4 75,27,4 47,28,1 79,28,3 44,29,3 69,29,4 49,30,3 66,31,3 75,31,8 42,32,5 51,32,3 57,32,3 38,33,4 60,33,3 66,33,7 49,34,2 47,36,4 60,36,10 75,36,8 38,37,4 70,37,3 42,38,2 46,39,5 60,39,15 48,41,3 38,42,4 64,42,3 70,42,5 36,43,2 44,43,2 71,45,2 89,45,4 40,46,8 96,46,6 36,48,2 71,48,3 80,48,5 93,48,3 100,48,2 99,49,1 85,50,4 92,50,7 38,51,6 72,51,2 91,51,1 46,52,2 94,52,10 48,53,5 42,54,2 80,54,2 38,55,4 98,55,6 51,56,2 72,56,3 79,57,3 91,57,3 102,57,14 8,58,3 46,58,2 54,58,8 116,58,2 39,59,3 51,59,3 75,59,4 98,59,2 42,61,6 51,61,5 59,61,8 71,61,8 105,61,4 98,62,4 42,63,4 57,63,2 73,63,4 109,63,3 64,64,5 71,64,2 98,64,2 18,65,14 48,65,16 73,65,4 91,66,3 105,66,4 11,67,7 29,67,3 42,67,13 67,67,2 71,67,4 94,68,4 118,68,5 11,69,4 22,69,19 44,69,7 76,69,3 84,69,5 91,69,3 105,69,2 22,70,1 55,70,12 13,71,7 29,71,3 35,71,6 47,71,4 76,71,2 89,71,8 100,71,1 22,72,7 32,72,3 101,72,1 11,73,4 37,73,4 44,73,5 64,73,9 78,73,6 102,73,5 17,74,3 22,74,5 29,74,6 54,74,8 84,74,5 92,74,5 11,75,6 35,75,6 47,75,4 18,76,4 51,76,3 60,77,7 11,78,9 49,79,2 53,80,11 35,81,2 55,82,11 47,83,4 53,84,2 57,84,4 37,85,12 62,86,2 35,87,9 47,87,4 57,88,5 47,89,2 64,89,2 35,90,6 51,90,2 40,91,5 53,91,2 57,91,7 45,92,6 40,93,3 55,93,11 59,95,5 55,97,11 55,99,5 62,100,4 55,101,3 70,103,5 81,103,3 55,104,11 73,105,2 64,106,4 70,106,2 75,106,3 81,106,3 88,106,4 58,107,4 78,107,1 84,107,4 70,108,5 60,109,8 75,110,2 81,110,2 88,110,4 64,111,2 70,112,5 83,112,3 88,112,3 93,112,3 68,113,2 77,113,2 79,114,4 90,114,3 96,114,8 24,115,7 72,115,3 62,116,6 70,116,2 75,116,11 88,116,2 93,116,3 31,117,4 72,117,3 84,118,9 31,119,10 45,119,2 33,121,10 64,121,4 92,121,2 84,122,6 94,122,4 43,124,2 47,124,4 53,124,9 66,124,2 90,124,4 37,125,4 33,126,2 51,126,2 58,126,4 39,127,2 66,127,2 62,128,4 31,129,2 35,129,4 37,131,6 38,133,5 38,135,7 11,58,-9 11,69,-4 11,75,-3 13,71,-7 14,67,-2 15,69,-4 15,75,-3 17,71,-4 18,65,-2 18,76,-2 20,71,-7 22,69,-7 23,69,-1 25,69,-5 27,69,-5 29,65,-9 31,115,-2 31,119,-10 32,65,-2 32,69,-5 33,121,-8 35,69,-6 35,81,-9 35,117,-2 35,126,-3 36,43,-5 37,73,-12 37,125,-6 38,33,-4 38,42,-1 38,48,-7 38,69,-4 38,87,-3 38,133,-2 39,55,-4 39,127,-2 40,46,-5 40,90,-3 41,69,-6 41,87,-4 41,119,-2 41,125,-6 42,32,-1 42,37,-1 42,42,-19 42,63,-4 43,91,-2 43,121,-12 44,29,-3 44,38,-5 44,51,-10 44,67,-6 44,85,-2 45,91,-1 45,119,-16 46,39,-4 46,52,-6 46,63,-4 47,28,-8 47,69,-6 47,83,-4 47,89,-3 47,119,-5 48,23,-5 48,41,-5 48,52,-13 49,30,-4 49,73,-2 49,79,-6 49,89,-3 50,23,-3 51,32,-4 51,39,-2 51,56,-5 51,69,-10 51,83,-9 51,124,-2 52,23,-3 52,30,-2 53,53,-3 53,80,-11 53,124,-2 54,6,-5 54,23,-9 54,58,-1 54,74,-2 55,11,-3 55,65,-5 55,82,-2 55,91,-2 55,97,-7 56,58,-3 57,18,-7 57,27,-5 57,63,-2 57,84,-7 58,82,-2 58,101,-6 58,124,-2 59,17,-1 59,27,-5 59,58,-3 59,63,-2 59,93,-2 60,14,-3 60,22,-3 60,32,-1 60,36,-3 60,70,-10 60,88,-3 60,95,-2 60,99,-5 60,107,-2 61,82,-2 62,22,-5 62,58,-3 62,65,-5 62,86,-2 62,100,-7 62,116,-12 63,12,-5 63,27,-6 63,97,-3 64,39,-3 64,61,-4 64,77,-3 64,86,-5 64,93,-2 64,106,-15 65,11,-3 66,31,-5 66,82,-11 66,97,-7 66,111,-5 66,121,-7 67,39,-3 67,61,-3 67,67,-10 68,14,-3 68,106,-15 68,124,-3 69,22,-7 69,31,-2 69,64,-3 70,11,-6 70,36,-1 70,39,-3 70,103,-5 70,112,-4 71,45,-3 71,61,-6 72,17,-3 72,22,-3 72,51,-5 72,106,-2 72,112,-5 73,29,-8 73,42,-3 73,63,-2 73,67,-6 73,103,-2 74,48,-3 75,20,-2 75,25,-2 75,31,-11 75,56,-3 75,65,-2 75,103,-14 76,69,-2 77,63,-2 77,110,-3 78,71,-2 78,106,-1 79,27,-4 79,57,-2 79,61,-8 79,107,-7 80,48,-6 81,103,-7 82,28,-3 82,54,-3 83,31,-5 83,110,-4 84,69,-5 84,103,-4 84,118,-4 85,48,-2 86,112,-4 88,106,-1 88,110,-6 89,45,-5 89,69,-5 90,114,-2 90,122,-2 91,51,-6 91,66,-3 91,112,-2 92,50,-1 92,71,-3 92,106,-4 92,118,-3 93,45,-3 93,112,-2 93,116,-2 94,52,-5 94,66,-5 94,121,-3 96,46,-2 96,112,-4 97,71,-3 98,55,-7 98,64,-4 98,114,-8 99,49,-1 100,48,-1 100,55,-4 100,64,-7 101,71,-1 102,46,-2 102,57,-5 102,72,-1 104,52,-3 105,57,-12 107,69,-4 109,61,-5 112,57,-6 116,57,-1 118,58,-10';
  let maze = null;
  const mazeOn = () => saved.maze !== false;
  function mazeDraw() {
    const world = document.querySelector('#world .objects-layer, .objects-layer');
    const inside = mazeOn() && world && you && you.x >= 325 && you.x <= 465 && you.y >= 320 && you.y <= 470;
    // Torn often doesn't say which map this is (when the script starts late, or after a teleport), so its carpets count too
    const here = inside && (liveMap === MAIN_MAP || !liveMap || !!document.querySelector('#christmastownroot [src*="Indoor%20Carpets"], #christmastownroot [src*="Indoor Carpets"], #christmastownroot [style*="Indoor%20Carpets"], #christmastownroot [style*="Indoor Carpets"]'));
    if (!here) { if (maze) maze.style.display = 'none'; return; }
    if (!maze) {
      const NS = 'http://www.w3.org/2000/svg'; maze = document.createElementNS(NS, 'svg'); maze.setAttribute('class', 'kctf-maze'); maze.setAttribute('width', 1); maze.setAttribute('height', 1);
      maze.style.cssText = 'position:absolute;left:0;top:0;overflow:visible;pointer-events:none;z-index:9996';
      const d = MAZE.split(' ').map((t) => { const [a, b, c] = t.split(',').map(Number); return 'M' + ((330 + a) * 30 + 15) + ' ' + (15 - (325 + b) * 30) + (c > 0 ? 'h' + c * 30 : 'v' + c * 30); }).join('');
      for (const [c, w] of [['#06280f', 5], ['#23e05a', 2.5]]) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', c); p.setAttribute('stroke-width', w); p.setAttribute('stroke-linecap', 'round'); maze.append(p); }
    }
    if (maze.parentNode !== world) world.appendChild(maze);
    maze.style.display = '';
  }

  /* ---------- "You found a ..." ---------- */
  // Fills the screen for one second when you pick something up. It ignores taps, so it can't get in the way of walking
  const plain = (t) => String(t == null ? '' : t).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim();
  function foundText(item, message) {
    const said = (/you\s+(?:find|found|receive|received|got)\s+(.{1,80}?)\s*(?:[.!]|$)/i.exec(plain(message)) || [])[1] || '';
    const name = plain(item && (item.name || item.title)), qty = Number(item && (item.quantity || item.qty)) || 1;
    if (!name) return said;
    if (qty > 1) return qty + 'x ' + name;
    const at = said.toLowerCase().indexOf(name.toLowerCase()), lead = at > 0 ? said.slice(0, at).trim() : '';
    if (/^(an?|the|some|\d+\s*x?)$/i.test(lead)) return lead + ' ' + name;
    if (/[^s]s$/i.test(name.split(/ of /i)[0])) return name;   // Handcuffs, Christmas Crackers
    return (/^([aeiou]|SMG|MP\d|M\d)/i.test(name) ? 'an ' : 'a ') + name;
  }
  let foundEl = null, foundT = 0, foundWas = { k: '', t: 0 };
  function showFound(item, message) {
    const text = foundText(item, message);
    if (!text || saved.flash === false) return;
    const p = netPos || {}, k = text + '|' + p.x + ',' + p.y;
    if (foundWas.k === k && Date.now() - foundWas.t < 3000) return;   // the same pickup reported twice
    foundWas = { k, t: Date.now() };
    if (!foundEl) {
      foundEl = document.createElement('div'); foundEl.id = 'kctffound'; foundEl.setAttribute('role', 'status');
      foundEl.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none;display:none;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding:24px;box-sizing:border-box;background:rgba(14,22,33,.93);color:#fff;font:700 34px/1.2 Arial,Helvetica,sans-serif;text-align:center;overflow-wrap:anywhere';
    }
    foundEl.textContent = '';
    const pic = item && (item.image && item.image.url || (typeof item.image === 'string' ? item.image : ''));
    try {
      const u = pic && new URL(pic, 'https://www.torn.com');
      if (u && /(^|\.)torn\.com$/.test(u.hostname)) {
        const i = new Image(); i.alt = ''; i.style.cssText = 'max-width:min(60vw,260px);max-height:30vh;min-width:120px;object-fit:contain'; i.onerror = () => i.remove(); i.src = u.href; foundEl.append(i);
      }
    } catch (_) {}
    const line = document.createElement('div'); line.textContent = 'You found ' + text; foundEl.append(line);
    document.body.append(foundEl); foundEl.style.display = 'flex';
    clearTimeout(foundT); foundT = setTimeout(() => { foundEl.style.display = 'none'; }, 1000);
  }
  function pickup(md) {
    const t = md.trigger;
    if (!t || typeof t !== 'object') return;
    const item = t.item && typeof t.item === 'object' ? t.item : Array.isArray(t.prizes) ? t.prizes[0] : null;
    if (item && (/you\s+(find|found|receive|got)/i.test(plain(t.message)) || /^tornItems$/i.test(item.category || ''))) showFound(item, t.message);
  }
  function onGameData(data, moved) {
    const md = data && data.mapData;
    if (!md) return;
    if (md.map && md.map.id && String(md.map.id) !== liveMap) {
      liveMap = String(md.map.id);
      netPos = null;
      if (saved.map !== liveMap) { saved.map = liveMap; saved.target = null; save(); }
      you = null; last = null; loot = []; badge(); guideDraw();
      if (open) loadMap(liveMap);
    }
    netPos = posFrom(md) || posFrom(data) || netPos;
    learn(posFrom(md), md.currentBlocking);
    readLoot(md);
    if (moved && md.trigger && md.trigger.item) haulSoon();
    if (moved) try { pickup(md); } catch (_) {}
    tick(); badge(); setTimeout(ringDraw, 60);
  }
  const realFetch = PW.fetch;
  if (typeof realFetch === 'function') {
    PW.fetch = function (...args) {
      const p = realFetch.apply(this, args);
      try {
        const url = String((args[0] && args[0].url) || args[0] || '');
        if (/christmas_town\.php\?q=(move|initMap|teleport)/.test(url)) {
          p.then((r) => r.clone().json()).then((d) => onGameData(d, url.includes('q=move'))).catch(() => {});
        }
      } catch (_) {}
      return p;
    };
  }
  // While our screen is open it keeps its own scrolling and keys. Torn walks on the arrow keys, and other scripts can swallow the wheel
  const listOpen = () => open && ui && !ui.gpanel.hidden;
  PW.addEventListener('wheel', (e) => {
    if (!listOpen() || e.ctrlKey || !ui.panel.contains(e.target)) return;
    e.stopImmediatePropagation();
    if (ui.gpanel.contains(e.target) && !e.defaultPrevented) return;   // the browser scrolls it as usual
    e.preventDefault(); ui.gpanel.scrollTop += e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? ui.gpanel.clientHeight : 1);
  }, { capture: true, passive: false });
  PW.addEventListener('keydown', (e) => {
    if (!listOpen() || e.ctrlKey || e.altKey || e.metaKey) return;
    const t = e.target, typing = t && t.closest && t.closest('input, textarea, select, [contenteditable=""], [contenteditable=true]');
    if (typing) return;
    const p = ui.gpanel, page = p.clientHeight * 0.9, by = { ArrowDown: 60, ArrowUp: -60, PageDown: page, PageUp: -page, Home: -1e6, End: 1e6 }[e.key];
    const side = e.key === 'ArrowLeft' || e.key === 'ArrowRight';
    if (by === undefined && !side) return;
    e.stopImmediatePropagation(); e.preventDefault(); if (by) p.scrollTop += by;
  }, true);
  let posEl = null, scanned = 0;
  function domPos() {
    const root = document.querySelector('#christmastownroot') || document.body;
    if (!root) return null;
    for (const el of root.querySelectorAll('[class*="position___"], [class*="coordinates"]')) {
      if (ui && ui.root.contains(el)) continue;
      const t = el.textContent || '';
      if (t.length > 60) continue;
      const m = t.match(/(-?\d{1,4})\s*,\s*(-?\d{1,4})/);
      if (m) return { x: +m[1], y: +m[2] };
    }
    // Torn may rename that class, so fall back to any element whose whole text is "x, y"
    const whole = (el) => { const m = el && el.isConnected && /^\s*\[?\s*(-?\d{1,4})\s*,\s*(-?\d{1,4})\s*\]?\s*$/.exec(el.textContent); return m ? { x: +m[1], y: +m[2] } : null; };
    const hit = whole(posEl); if (hit) return hit;
    if (netPos || Date.now() - scanned < 3000) return null;
    scanned = Date.now();
    for (const el of root.querySelectorAll('span, p, div, b')) {
      if (el.childElementCount || (ui && ui.root.contains(el))) continue;
      const p = whole(el); if (p) { posEl = el; return p; }
    }
    return null;
  }

  /* ---------- downloading map data ---------- */
  function gmGet(url) {
    return new Promise((ok, no) => {
      if (typeof GM_xmlhttpRequest !== 'function') return no(new Error('no GM'));
      GM_xmlhttpRequest({
        method: 'GET', url, timeout: 45000,
        onload: (r) => { try { if (r.status && r.status !== 200) throw new Error('HTTP ' + r.status); ok(JSON.parse(r.responseText)); } catch (e) { no(e); } },
        onerror: () => no(new Error('network')), ontimeout: () => no(new Error('timeout')),
      });
    });
  }
  async function pdaGet(url) {
    if (typeof PW.PDA_httpGet !== 'function') throw new Error('no PDA');
    const r = await PW.PDA_httpGet(url, {});
    return JSON.parse(r.responseText);
  }
  async function getJson(path) {
    const url = API + path + '?client=' + CLIENT;
    try {
      const r = await realFetch.call(PW, url, { credentials: 'omit' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } catch (_) {
      try { return await pdaGet(url); } catch (__) { return gmGet(url); }
    }
  }

  async function loadIndex() {
    if (maps.length) return;
    const d = await getJson('/index.json');
    if (d.schema !== 1) throw new Error('format');
    maps = d.maps.filter((m) => !m.hidden && m.name);
    guides = (d.guides || []).filter((g) => !g.hidden && Array.isArray(g.mapIds) && g.mapIds.length);
    globes(); if (key && !checkedAt) check();
  }

  async function loadMap(id) {
    const token = ++loadToken;
    map = null;
    say('Loading map…');
    draw();
    try {
      await loadIndex();
      if (token !== loadToken) return;
      fillMaps(id);
      if (!maps.some((m) => m.id === id)) {
        say('This map isn\u2019t in the Atlas yet, so there\u2019s no picture of it. Direction and distance still work.');
        return;
      }
      const d = await getJson('/maps/' + encodeURIComponent(id) + '.json');
      if (token !== loadToken) return;
      if (d.schema !== 1) throw new Error('format');
      map = prepare(d);
      centreStart();
      describe();
      draw();
      getJson('/notes/' + encodeURIComponent(id) + '.json').then((n) => {
        if (token === loadToken && map && n && Array.isArray(n.notes)) { map.notes = n.notes; describe(); draw(); }
      }).catch(() => {});
    } catch (e) {
      if (token === loadToken) say(e.message === 'format'
        ? 'The Atlas changed its map format, so this script needs an update.'
        : 'Couldn\u2019t download the map. Close and reopen this panel to try again.');
    }
  }

  function prepare(d) {
    // Low tiles first, then the ones drawn above the player
    const tiles = d.tiles.filter((t) => !t[5]).concat(d.tiles.filter((t) => t[5]));
    const box = { l: Infinity, t: -Infinity, r: -Infinity, b: Infinity };
    for (const [x, y, w, h] of tiles) {
      if (x < box.l) box.l = x;
      if (y > box.t) box.t = y;
      if (x + w > box.r) box.r = x + w;
      if (y - h < box.b) box.b = y - h;
    }
    if (!tiles.length) Object.assign(box, { l: 0, t: 50, r: 100, b: -50 });
    const cols = d.pictures.map((p) => {
      const c = COLOURS[p.split('/').slice(-2)[0]];
      return '#' + (c || '9aa3adb0');
    });
    // Explored squares: 32x32 blocks, 8 hex digits a row, top row first, lowest bit = leftmost square
    const ex = new Set();
    const rows = (d.explored && d.explored.rows) || {}, n = (d.explored && d.explored.block) || 32;
    for (const key of Object.keys(rows)) {
      const [bx, by] = key.split(',').map(Number), hex = rows[key], w = n / 4;
      for (let j = 0; j < n; j++) {
        const bits = parseInt(hex.slice(j * w, j * w + w), 16);
        if (bits) for (let i = 0; i < n; i++) if ((bits >>> i) & 1) ex.add((bx + i) + ',' + (by - j));
      }
    }
    for (const key of ex) {
      const [x, y] = key.split(',').map(Number);
      box.l = Math.min(box.l, x); box.r = Math.max(box.r, x + 1); box.t = Math.max(box.t, y); box.b = Math.min(box.b, y - 1);
    }
    const ground = document.createElement('canvas');
    ground.width = box.r - box.l; ground.height = box.t - box.b;
    const gg = ground.getContext('2d');
    gg.fillStyle = '#eef1f4';
    for (const key of ex) { const [x, y] = key.split(',').map(Number); gg.fillRect(x - box.l, box.t - y, 1, 1); }
    const k = 2, cv = document.createElement('canvas');
    cv.width = (box.r - box.l) * k; cv.height = (box.t - box.b) * k;
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false; g.drawImage(ground, 0, 0, cv.width, cv.height);
    for (const [x, y, w, h, p] of tiles) {
      g.fillStyle = cols[p];
      g.fillRect((x - box.l) * k, (box.t - y) * k, w * k, h * k);
    }
    return { id: d.id, bounds: d.bounds, tiles, box, ex, ground, overview: cv, pictures: d.pictures,
      base: d.pictureBase || 'https://www.torn.com/', img: [], npcs: d.npcs || [], entrances: d.entrances || [], notes: [] };
  }

  /* ---------- drawing ---------- */
  let queued = false;
  function draw() {
    if (!open || queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; paint(); });
  }
  function picture(i) {
    let im = map.img[i];
    if (!im) {
      im = map.img[i] = new Image();
      im.onload = draw;
      im.src = /^https:\/\/www\.torn\.com\//.test(map.pictures[i]) ? map.pictures[i]
        : map.base + map.pictures[i].split('/').map(encodeURIComponent).join('/');
    }
    return im.complete && im.naturalWidth ? im : null;
  }
  const sheets = {};
  function sheet(name, n) {
    let im = sheets[name];
    if (!im) {
      im = sheets[name] = new Image(); n = n || 0;
      im.onload = draw;
      im.onerror = () => { if (n + 1 < SHEET_AT.length) { sheets[name] = null; sheet(name, n + 1); } };
      im.src = SHEET_AT[n] + name + '.webp';
    }
    return im.complete && im.naturalWidth ? im : null;
  }
  function paint() {
    if (!ui) return;
    const cv = ui.canvas, dpr = Math.min(PW.devicePixelRatio || 1, 2.5);
    const W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#16202b'; g.fillRect(0, 0, W, H);
    const s = view.s;
    // Square (x, y) covers x..x+1 across and -y..-y+1 down
    const sx = (x) => W / 2 + (x - view.x - 0.5) * s;
    const sy = (y) => H / 2 + (view.y - y - 0.5) * s;

    if (map) {
      const b = map.box;
      g.imageSmoothingEnabled = s < 2;
      g.drawImage(map.overview, sx(b.l), sy(b.t), (b.r - b.l) * s, (b.t - b.b) * s);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      const sh = SHEETS[map.id];
      if (sh) {
        const [f, l, t0, c, r, blocks] = sh, w = 128 * s, all = sheet(f);
        if (all) g.drawImage(all, sx(l), sy(t0), c * w, r * w);
        if (s * dpr > 2.2) blocks.forEach(([i, j], k) => {
          const x = sx(l + i * 128), y = sy(t0 - j * 128);
          if (x > W || y > H || x + w < 0 || y + w < 0) return;
          const im = sheet(f + k); if (im) g.drawImage(im, x, y, w, w);
        });
      }
      if (s >= DETAIL) {
        const x0 = view.x - W / 2 / s - 1, x1 = view.x + W / 2 / s + 1;
        const y0 = view.y - H / 2 / s - 1, y1 = view.y + H / 2 / s + 1;
        const seen = map.tiles.filter((t) => t[0] <= x1 && t[0] + t[2] >= x0 && t[1] >= y0 && t[1] - t[3] <= y1);
        const pics = seen.map((t) => picture(t[4]));
        // Swap to artwork once most of it has arrived, so half-loaded areas don't flicker
        if (pics.filter(Boolean).length >= pics.length * (sh ? 0.98 : 0.6)) {
          g.fillStyle = '#16202b'; g.fillRect(0, 0, W, H);
          g.imageSmoothingEnabled = false;
          g.drawImage(map.ground, sx(b.l), sy(b.t), (b.r - b.l) * s, (b.t - b.b) * s);
          g.imageSmoothingEnabled = true;
          seen.forEach((t, i) => {
            if (pics[i]) g.drawImage(pics[i], sx(t[0]), sy(t[1]), t[2] * s, t[3] * s);
            else { g.fillStyle = '#' + (COLOURS[map.pictures[t[4]].split('/').slice(-2)[0]] || '9aa3adb0'); g.fillRect(sx(t[0]), sy(t[1]), t[2] * s, t[3] * s); }
          });
        }
      }
      if (s >= 7) {
        g.strokeStyle = '#ff5fae'; g.lineWidth = 2;
        for (const e of map.entrances) g.strokeRect(sx(e.x) + 1, sy(e.y) + 1, s - 2, s - 2);
        for (const n of map.npcs) label(g, sx(n.x) + s / 2, sy(n.y) - 3, nice(n.name), W, H);
        for (const n of map.notes) label(g, sx(n.x) + s / 2, sy(n.y) - 3, n.text.split('\n')[0], W, H);
      }
    }
    const t = saved.target, me = here();
    if (tour && tour.map === saved.map) {
      const st = tour.steps[tour.i], n = now(), h = s / 2;
      const line = (a, w, c) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(sx(a[0]) + h, sy(a[1]) + h); g.lineTo(sx(a[2]) + h, sy(a[3]) + h); g.stroke(); };
      g.lineCap = 'round';
      for (const [x, y, w, k] of st.areas) { g.fillStyle = '#ff2d3540'; g.fillRect(sx(x), sy(y), w * s, k * s); }
      st.legs.forEach((a) => line(a, 4.5, '#ffffffb0'));
      st.legs.forEach((a, i) => line(a, 2.5, i < tour.leg ? '#8494a3' : RED));
      if (n.path) { g.setLineDash([2, 6]); for (let i = 1; i < n.path.length; i++) if (!jump(n.path[i - 1], n.path[i])) line([n.path[i - 1].x, n.path[i - 1].y, n.path[i].x, n.path[i].y], 2.5, RED); g.setLineDash([]); }
      if (n.p && n.to && !n.stay && far(n.p, n.to)) {
        const a = Math.atan2(n.to.x - n.p.x, n.to.y - n.p.y);
        g.save(); g.translate(sx(n.p.x) + h + Math.sin(a) * 28, sy(n.p.y) + h - Math.cos(a) * 28); g.rotate(a);
        const k = new Path2D(ARROW); g.fillStyle = RED; g.fill(k); g.lineWidth = 1.6; g.strokeStyle = '#1a0506'; g.stroke(k); g.restore();
      }
      if (st.at) { g.beginPath(); g.arc(sx(st.at.x) + h, sy(st.at.y) + h, 10, 0, 7); g.lineWidth = 2.5; g.strokeStyle = RED; g.stroke(); }
      g.lineCap = 'butt';
    }
    if (t && me) {
      g.setLineDash([7, 6]); g.lineWidth = 2.5; g.strokeStyle = '#ffd34d';
      g.beginPath(); g.moveTo(sx(me.x + 0.5), sy(me.y - 0.5)); g.lineTo(sx(t.x + 0.5), sy(t.y - 0.5)); g.stroke();
      g.setLineDash([]);
    }
    if (me) {
      const cx = sx(me.x + 0.5), cy = sy(me.y - 0.5);
      g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fillStyle = '#2f9bff'; g.fill();
      g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
    }
    if (t) {
      const cx = sx(t.x + 0.5), cy = sy(t.y - 0.5);
      if (s >= 6) { g.lineWidth = 3; g.strokeStyle = '#e0242f'; g.strokeRect(sx(t.x), sy(t.y), s, s); }
      g.beginPath(); g.moveTo(cx, cy);
      g.bezierCurveTo(cx - 5, cy - 13, cx - 14, cy - 17, cx - 14, cy - 27);
      g.arc(cx, cy - 27, 14, Math.PI, 0);
      g.bezierCurveTo(cx + 14, cy - 17, cx + 5, cy - 13, cx, cy);
      g.fillStyle = '#e0242f'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
      g.beginPath(); g.arc(cx, cy - 27, 5, 0, 7); g.fillStyle = '#fff'; g.fill();
    }
  }
  const nice = (s) => String(s || 'NPC').replace(/_/g, ' ');
  function label(g, x, y, text, W, H) {
    if (x < -80 || y < -20 || x > W + 80 || y > H + 20) return;
    g.font = '600 12px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'bottom';
    g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = 'rgba(10,18,26,.9)'; g.strokeText(text, x, y);
    g.fillStyle = '#fff'; g.fillText(text, x, y);
  }

  /* ---------- finding ---------- */
  function parse(text) {
    const m = String(text).replace(/[\u2212\u2013\u2014]/g, '-').match(/^[^\d-]*(-?\d{1,4})[^\d-]+(-?\d{1,4})\D*$/);
    return m ? { x: +m[1], y: +m[2] } : null;
  }
  // Your position only belongs on the map you are actually standing in
  const here = () => (you && (!liveMap || liveMap === saved.map) ? you : null);
  function way(me, t) {
    const dx = t.x - me.x, dy = t.y - me.y;
    if (!dx && !dy) return { arrow: '✓', text: 'You\u2019re standing on it.' };
    const o = Math.round(Math.atan2(dx, dy) / (Math.PI / 4) + 8) % 8;
    const bits = [];
    if (dy) bits.push(Math.abs(dy) + (dy > 0 ? ' up' : ' down'));
    if (dx) bits.push(Math.abs(dx) + (dx > 0 ? ' right' : ' left'));
    return { arrow: '↑↗→↘↓↙←↖'[o], text: bits.join(', ') + ' from you' };
  }
  function setTarget(t, zoom) {
    saved.target = t;
    if (zoom) {
      saved.recent = [t].concat(saved.recent.filter((r) => r.x !== t.x || r.y !== t.y)).slice(0, 8);
      view.x = t.x; view.y = t.y; view.s = Math.max(view.s, FIND_S);
      fillRecent();
    }
    save(); describe(); draw(); badge();
  }
  function describe() {
    if (!ui) return;
    offer();
    const t = saved.target;
    if (!t) { if (map) say('Type a co-ordinate, or tap the map to read one.'); return; }
    const me = here(), out = [];
    if (me) { const w = way(me, t); out.push(w.arrow + ' ' + w.text); }
    else if (you) { const m = maps.find((q) => q.id === liveMap); out.push('You\u2019re in ' + (m ? m.name : 'a different map') + ', so there\u2019s no direction to show'); }
    else out.push('Can\u2019t see your position yet. Close this and take a step');
    if (map) {
      const b = map.bounds;
      if (b && (t.x < b.left || t.x > b.right || t.y > b.top || t.y < b.bottom)) out.push('Outside this map. Check the map name above.');
      else if (!map.ex.has(t.x + ',' + t.y)) out.push('Nobody has mapped this spot yet.');
      const near = (o) => Math.max(Math.abs(o.x - t.x), Math.abs(o.y - t.y)) <= 2;
      const e = map.entrances.find(near);
      if (e) out.push((e.hazard ? 'Hazard, sends you to ' : 'Entrance to ') + e.toX + ', ' + e.toY);
      const names = [...new Set(map.npcs.filter(near).map((n) => nice(n.name)))];
      if (names.length) out.push('Seen here: ' + names.slice(0, 3).join(', '));
      const note = map.notes.find(near);
      if (note) out.push('Note: ' + note.text.replace(/\n/g, ' '));
    }
    say(out.join(' · '), t.x + ', ' + t.y);
  }
  function say(text, head) {
    if (!ui) return;
    ui.info.textContent = '';
    if (head) { const b = document.createElement('b'); b.textContent = head; ui.info.append(b, text ? '  ' : ''); }
    ui.info.append(text);
  }
  function badge() {
    if (!ui) return;
    const t = saved.target, me = here();
    if (!bar || Date.now() < barNote) return;
    bar.label.style.whiteSpace = '';
    const w = t && me && way(me, t), g = nearLoot();
    bar.label.classList.toggle('near', !!g);
    if (g) { bar.label.textContent = '🎁 ' + g.text + (g.more ? ' (+' + g.more + ' more)' : ''); return; }
    bar.label.textContent = tour ? tour.name + (local(tour.id) ? '' : ' · ' + perk(GLOBES[tour.map] || '')) : w ? w.arrow + ' ' + t.x + ', ' + t.y + ' · ' + w.text.replace(' from you', '') : t ? '📍 ' + t.x + ', ' + t.y : 'Christmas Town Finder';
  }
  function tick() {
    placeBar(); padShow(); ringDraw(); mazeDraw();
    const p = domPos() || netPos;
    if (tour) lightUp();
    if (tour && !open && you && (!world || !world.isConnected)) guideDraw();   // Torn redrew its map
    if (!p || (you && you.x === p.x && you.y === p.y)) return;
    you = p;
    badge(); follow();
    if (open && map) { describe(); draw(); }
  }

  /* ---------- the bar above the map, its menu, and the d-pad ---------- */
  let bar = null, barNote = 0;
  const pad = () => saved.pad !== false;
  const BAR_CSS = `
  :host{all:initial;display:block;clear:both;width:100%;font-family:Arial,sans-serif}
  *{box-sizing:border-box;font-family:inherit} [hidden]{display:none!important}
  .wrap{background:#16222e;border:1px solid #000;border-bottom:2px solid #c4252f;color:#eef3f7}
  .top{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;padding:0 6px 0 12px;border:0;background:none;color:inherit;font-size:15px;text-align:left;cursor:pointer}
  .label{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700} .label.near{padding:6px 8px;border-radius:7px;background:#ff2fd0;color:#1a0013}
  .cog{flex:none;padding:8px 12px;border-radius:7px;background:#c4252f;color:#fff;font-size:14px;font-weight:700}
  .list{border-top:1px solid #33475a;padding:4px 12px 8px;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:thin;scrollbar-color:#8fa6b8 #16222e}
  .list button{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:46px;padding:4px 0;border:0;border-bottom:1px solid #2a3d50;background:none;color:#eef3f7;font-size:16px;text-align:left;cursor:pointer}
  .list button:last-of-type{border-bottom:0}
  .sw{flex:none;width:48px;height:26px;border-radius:13px;background:#b3202a;position:relative}
  .sw::after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff}
  [aria-checked=true] .sw{background:#2f9e57} [aria-checked=true] .sw::after{left:25px}
  .tip{margin:6px 0 0;font-size:13px;line-height:1.35;color:#b8c7d4}
  :focus-visible{outline:3px solid #ffd34d;outline-offset:-2px}`;
  function makeBar() {
    const host = document.createElement('div'); host.id = 'kctfbar';
    const r = host.attachShadow({ mode: 'open' });
    r.innerHTML = `<style>${BAR_CSS}</style><div class="wrap">
      <button class="top" type="button" aria-expanded="false"><span class="label"></span><span class="cog">☰ Menu</span></button>
      <div class="list" hidden>
        <button class="find" type="button">Find a co-ordinate</button>
        <button class="walk" type="button" hidden></button>
        <button class="stop" type="button" hidden>Exit walkthrough</button>
        <button class="globes" type="button">Snow globes and API key</button>
        <button class="orn" type="button">Ornaments</button>
        <button class="haul" type="button">My haul</button>
        <button class="clear" type="button" hidden>Clear the pinned spot</button>
        <button class="pad" type="button" role="switch"><span>Floating d-pad</span><span class="sw"></span></button>
        <button class="ring" type="button" role="switch"><span>Ping gifts, chests and keys</span><span class="sw"></span></button>
        <button class="maze" type="button" role="switch"><span>Green lines in the maze</span><span class="sw"></span></button>
        <button class="flash" type="button" role="switch"><span>Show what I find full screen</span><span class="sw"></span></button>
        <button class="home" type="button">Put the d-pad back in its corner</button>
        <p class="tip">D-pad: tap an arrow for one step, double-tap to keep walking that way, tap once to stop. Drag the middle to move it. It hides during a walkthrough.</p>
        <p class="tip ver"></p>
      </div></div>`;
    const q = (s) => r.querySelector(s);
    bar = { host, top: q('.top'), label: q('.label'), list: q('.list'), walk: q('.walk'), stop: q('.stop'), clear: q('.clear'), pad: q('.pad'), flash: q('.flash'), ring: q('.ring'), maze: q('.maze'), ver: q('.ver'), haul: q('.haul') };
    const act = (sel, fn) => { q(sel).onclick = () => { menu(false); fn(); }; };
    bar.top.onclick = () => menu(bar.list.hidden);
    for (const ev of ['touchstart', 'touchmove', 'wheel']) bar.list.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });   // so Torn's map doesn't take the swipe
    act('.find', () => toggle(true));
    act('.globes', () => { toggle(true); ui.tab(false); ui.globes.onclick(); });
    act('.haul', () => { toggle(true); ui.tab('haul'); ui.gpanel.hidden = true; ui.globes.onclick(); });
    act('.orn', () => { toggle(true); ui.tab(true); ui.globes.onclick(); });
    act('.walk', () => { const g = guideFor(liveMap || saved.map); if (g) begin(g.id); });
    act('.stop', leave);
    act('.clear', () => { saved.target = null; save(); badge(); });
    bar.pad.onclick = () => { saved.pad = !pad(); save(); showMenu(); padShow(); };
    bar.ring.onclick = () => { saved.rings = !ringsOn(); save(); showMenu(); ringDraw(); badge(); };
    bar.maze.onclick = () => { saved.maze = !mazeOn(); save(); showMenu(); mazeDraw(); };
    bar.flash.onclick = () => { saved.flash = saved.flash === false; save(); showMenu(); };
    act('.home', () => { saved.padAt = null; saved.pad = true; save(); padShow(); });
  }
  function menu(on) {
    bar.list.hidden = !on; bar.top.setAttribute('aria-expanded', on);
    if (!on) return;
    showMenu(); menuFit();
    loadIndex().then(() => { showMenu(); menuFit(); }).catch(() => {});
  }
  // The bar sits inside Torn's map box, which cuts off anything taller than itself, so let the menu scroll within it
  function menuFit() {
    const l = bar.list; l.style.maxHeight = '';
    let box = bar.host.parentElement;
    while (box && box !== document.body && !/hidden|clip|auto|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
    if (!box || box === document.body) return;
    const room = Math.floor(box.getBoundingClientRect().bottom - l.getBoundingClientRect().top) - 4;
    if (room >= 120 && l.scrollHeight > room) l.style.maxHeight = room + 'px';
  }
  function showMenu() {
    const g = guideFor(liveMap || saved.map || MAIN_MAP);
    bar.walk.hidden = !g || !!tour; bar.stop.hidden = !tour; bar.clear.hidden = !saved.target;
    if (g) bar.walk.textContent = ((saved.prog || {})[g.id] ? 'Carry on with the ' : 'Start the ') + short(g.title) + ' walkthrough';
    { const m = maps.find((x) => x.id === liveMap); bar.ver.textContent = 'Version ' + VERSION + ' · ' + (liveMap ? (m ? m.name : 'map ' + liveMap.slice(-6)) : 'map not named by Torn yet') + (you ? ' · ' + you.x + ', ' + you.y : ' · no position yet') + (maze && maze.style.display !== 'none' && maze.isConnected ? ' · maze lines on' : ''); }
    bar.pad.setAttribute('aria-checked', pad()); bar.ring.setAttribute('aria-checked', ringsOn()); bar.maze.setAttribute('aria-checked', mazeOn()); bar.flash.setAttribute('aria-checked', saved.flash !== false);
  }
  // Keeps the bar directly above the map, putting it back if Torn redraws the page
  function placeBar() {
    if (!ui) return;
    if (!bar) { makeBar(); badge(); }
    const box = document.querySelector('.user-map-container'), root = document.querySelector('#christmastownroot');
    const row = box && box.parentNode && /flex|grid/.test(getComputedStyle(box.parentNode).display);
    if (box && row) { if (box.firstChild !== bar.host) box.prepend(bar.host); }
    else { const spot = box || root; if (spot && spot.previousElementSibling !== bar.host) spot.before(bar.host); }
  }
  function note(text) {   // something went wrong with a press: say so where they're looking
    if (tour) { ui.hint.textContent = text; return; }
    if (!bar) return;
    barNote = Date.now() + 4000; bar.label.textContent = text; bar.label.style.whiteSpace = 'normal';
    setTimeout(badge, 4050);
  }

  function padShow() {
    if (!ui) return;
    const on = pad() && !tour && !open && !!document.querySelector('.svgImageWrap.you');
    ui.pad.hidden = !on;
    if (!on) return;
    const w = ui.pad.offsetWidth, h = ui.pad.offsetHeight, a = saved.padAt || { x: innerWidth - w - 10, y: innerHeight - h - 120 };
    ui.pad.style.left = Math.max(4, Math.min(innerWidth - w - 4, a.x)) + 'px';
    ui.pad.style.top = Math.max(4, Math.min(innerHeight - h - 4, a.y)) + 'px';
  }
  function padReady() {
    ui.pad.querySelectorAll('[data-d]').forEach((b) => { b.onclick = (e) => press(e, +b.dataset.d); });
    const grip = ui.pad.querySelector('.grip'); let from = null;
    grip.addEventListener('pointerdown', (e) => {
      const r = ui.pad.getBoundingClientRect(); from = { x: e.clientX - r.left, y: e.clientY - r.top };
      try { grip.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    });
    grip.addEventListener('pointermove', (e) => { if (from) { saved.padAt = { x: e.clientX - from.x, y: e.clientY - from.y }; padShow(); } });
    const end = () => { if (!from) return; from = null; const r = ui.pad.getBoundingClientRect(); if (saved.padAt) saved.padAt = { x: r.left, y: r.top }; save(); };
    grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
    window.addEventListener('resize', padShow);
  }

  /* ---------- panel ---------- */
  const CSS = `
  #kctf{all:initial;font-family:Arial,sans-serif}
  #kctf *{box-sizing:border-box;font-family:inherit}
  #kctf .pad{position:fixed;z-index:999980;display:grid;grid-template-columns:repeat(3,46px);gap:3px;padding:5px;border-radius:16px;background:rgba(15,24,34,.55);touch-action:none;user-select:none;-webkit-user-select:none}
  #kctf .pad button{width:46px;height:46px;padding:0;border:0;border-radius:10px;background:rgba(196,37,47,.88);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
  #kctf .pad button:active{background:#7d1219} #kctf .pad svg{width:26px;height:26px;margin:auto;display:block;pointer-events:none}
  #kctf .pad .grip{display:flex;align-items:center;justify-content:center;border-radius:10px;background:rgba(15,24,34,.85);color:#fff;font-size:24px;cursor:move;touch-action:none}
  #kctf .panel{position:fixed;inset:0;z-index:999999;display:none;flex-direction:column;background:#0f1822;color:#eef3f7}
  #kctf .panel.on{display:flex}
  #kctf form{margin:0}
  #kctf .bar{display:flex;gap:8px;padding:8px;align-items:center}
  #kctf .bar:first-child{padding-top:max(8px,env(safe-area-inset-top))}
  #kctf input,#kctf select{height:44px;border-radius:8px;border:1px solid #4b6076;background:#1c2a38;color:#fff;font-size:16px;padding:0 10px;min-width:0;margin:0}
  #kctf input{flex:1;font-size:18px} #kctf select{flex:1}
  #kctf input::placeholder{color:#9db0c2}
  #kctf .bar button{height:44px;min-width:44px;border:0;border-radius:8px;background:#2a3d50;color:#fff;font-size:16px;font-weight:700;padding:0 14px;cursor:pointer}
  #kctf .bar button.go{background:#c4252f}
  #kctf .bar button:disabled{opacity:.45}
  #kctf :focus-visible{outline:3px solid #ffd34d;outline-offset:1px}
  #kctf .recent{display:flex;gap:6px;overflow-x:auto;padding:0 8px 8px;scrollbar-width:none}
  #kctf .recent:empty{display:none}
  #kctf .recent button{flex:none;height:36px;border:1px solid #4b6076;border-radius:18px;background:none;color:#dbe6ef;font-size:14px;padding:0 12px;cursor:pointer}
  #kctf .mapbox{position:relative;flex:1;min-height:0}
  #kctf canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}
  #kctf .zoom{position:absolute;right:10px;bottom:10px;display:flex;flex-direction:column;gap:8px}
  #kctf .zoom button{width:46px;height:46px;border:1px solid #fff;border-radius:8px;background:rgba(15,24,34,.88);color:#fff;font-size:22px;line-height:1;padding:0;cursor:pointer}
  #kctf [hidden]{display:none!important}
  #kctf .start{margin:0 12px 8px;height:46px;border:0;border-radius:8px;background:#c4252f;color:#fff;font-size:16px;font-weight:700;cursor:pointer}
  #kctf .gpanel{position:absolute;inset:0;z-index:2;overflow-y:scroll!important;overscroll-behavior:contain;scrollbar-width:auto!important;scrollbar-color:#9fb6c8 #22333f!important;background:#0f1822;padding:10px max(12px,calc((100% - 900px)/2)) 20px;font-size:15px;line-height:1.4}
  #kctf .panel>:has(>.gpanel:not([hidden]))~*{display:none}
  #kctf .gpanel .gstat{border:1px solid #4b6076;border-radius:8px;padding:10px 12px;margin:0 0 10px;background:#1c2a38}
  #kctf .gpanel .gstat.good{border-color:#4fc07a;background:#14301f} #kctf .gpanel .gstat.bad{border-color:#e05a62;background:#3a1518}
  #kctf .gpanel p{margin:0 0 8px} #kctf .gpanel a{color:#8fc7ff} #kctf .gpanel .bar{padding:0 0 8px}
  #kctf .row{display:flex;align-items:center;gap:10px;border-bottom:1px solid #2a3d50}
  #kctf .row .name{flex:1;min-height:54px;border:0;background:none;color:#fff;text-align:left;font-size:16px;padding:4px 0;cursor:pointer}
  #kctf .row .name span{display:block;font-size:14px;color:#b3c2cf}
  #kctf .row .name .effort{display:flex;align-items:center;gap:8px;margin-top:3px}
  #kctf .meter{display:inline-flex;gap:3px;flex:none} #kctf .meter i{width:14px;height:9px;border-radius:2px;background:#33475a} #kctf .meter .fill{background:#ff4a52}
  #kctf .hlist h3{margin:20px 0 4px;font-size:19px} #kctf .hlist .big{font-size:36px;font-weight:700;margin:10px 0 2px;line-height:1.1} #kctf .hlist .perk{color:#8fe0a8;font-weight:700;margin:0 0 4px}
  #kctf .hlist .wide{display:flex;align-items:center;justify-content:center;width:100%;min-height:46px;margin:10px 0;border:0;border-radius:8px;background:#c4252f;color:#fff;font-size:16px;font-weight:700;text-decoration:none;cursor:pointer} #kctf .hlist .wide:disabled{opacity:.5}
  #kctf .hlist .link{width:100%;min-height:42px;margin:0 0 10px;font-size:13px} #kctf .hlist .plain{display:inline-block;padding:8px 0;margin:0 0 6px}
  #kctf .hlist .ghost{background:none;border:1px solid #4b6076}
  #kctf .hlist select{width:100%;margin-bottom:10px} #kctf .hlist .minus{color:#ff9aa2}
  #kctf .hcard{background:#16232f;border-radius:12px;padding:14px;margin:0 0 12px} #kctf .hcard p:last-child{margin-bottom:0}
  #kctf .hcard h3{margin:0;font-size:17px} #kctf .hhead{display:flex;justify-content:space-between;align-items:baseline;gap:12px} #kctf .hhead strong{font-variant-numeric:tabular-nums}
  #kctf .hero{background:#17382a} #kctf .hero .cap{margin:0;color:#b9d8c6} #kctf .hlist .hero .big{margin:2px 0 4px;font-size:clamp(28px,10vw,42px)}
  #kctf .hfigs{display:grid;grid-template-columns:repeat(auto-fit,minmax(64px,1fr));gap:8px;margin:12px 0 4px} #kctf .hfigs div{text-align:center} #kctf .hfigs b{display:block;font-size:19px;font-variant-numeric:tabular-nums} #kctf .hfigs span{font-size:13px;color:#b4c6d4} #kctf .hfigs img{display:block;width:38px;height:38px;object-fit:contain;margin:0 auto 2px}
  #kctf .hbest{display:flex;align-items:center;gap:14px;margin-top:14px;padding-top:12px;border-top:1px solid #2f5a45} #kctf .hbest img{width:92px;height:46px;object-fit:contain;background:#e9eef2;border-radius:8px;padding:4px;box-sizing:border-box} #kctf .hbest b,#kctf .hbest span{display:block} #kctf .hbest span{font-size:13px;color:#b9d8c6}
  #kctf .htiles{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 0 8px} #kctf .htile{position:relative;padding:0;border:0;background:none;color:#dbe6ef;font-size:13px;cursor:pointer;min-width:0} #kctf .htile img,#kctf .htile .nopic{display:flex;align-items:center;justify-content:center;width:100%;height:46px;object-fit:contain;background:#e9eef2;border-radius:8px;padding:5px;box-sizing:border-box;margin-bottom:3px;color:#1b2a37;font-size:10px;line-height:1.1;overflow:hidden}
  #kctf .htile i{position:absolute;top:-5px;right:-3px;padding:1px 5px;border-radius:9px;background:#c4252f;color:#fff;font-size:12px;font-style:normal;font-weight:700} #kctf .htile[aria-pressed=true] img{outline:3px solid #8fe0a8}
  #kctf .hsay{color:#c5d4df;font-size:14px;min-height:20px} #kctf .hmore{width:100%;min-height:44px;border:1px solid #4b6076;border-radius:8px;background:none;color:#eef3f7;font-size:15px;cursor:pointer}
  #kctf .hbars{display:flex;gap:2px;height:130px;margin:14px 0 6px} #kctf .hbars button{flex:1;min-width:0;display:flex;flex-direction:column;padding:0;border:0;background:none;color:#a9bccb;font-size:12px;cursor:pointer} #kctf .hbars .plot{flex:1;display:flex;align-items:flex-end;justify-content:center;border-bottom:1px solid #4b6076;margin-bottom:4px;width:100%} #kctf .hbars i{display:block;width:80%;max-width:24px;border-radius:4px 4px 0 0;background:#3f8f63} #kctf .hbars [aria-pressed=true] i{background:#8fe0a8} #kctf .hbars [aria-pressed=true]{color:#fff;font-weight:700}
  #kctf .hcard details{border-top:1px solid #2a3d50;padding:10px 0} #kctf .hcard summary{list-style:none;cursor:pointer;min-height:44px} #kctf .hcard summary::-webkit-details-marker{display:none} #kctf .hcard summary b::before{content:'▸';display:inline-block;width:16px;color:#8fa6b8} #kctf .hcard details[open]>summary b::before{content:'▾'} #kctf .hcard .sub{display:block;font-size:13px;color:#a9bccb}
  #kctf .hmeter{height:8px;margin:6px 0;border-radius:4px;background:#22333f;overflow:hidden} #kctf .hmeter i{display:block;height:100%;border-radius:4px;background:#8fe0a8} #kctf .htype{margin-top:10px}
  #kctf .horns{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px} #kctf .horns img{width:46px;height:46px}
  .kctf-ring{position:absolute;width:0;height:0;pointer-events:none}
  .kctf-ring i{position:absolute;left:-90px;top:-90px;width:180px;height:180px;box-sizing:border-box;border:7px solid var(--c);border-radius:50%;box-shadow:0 0 0 2px #000a,inset 0 0 0 2px #000a,0 0 16px 4px var(--c);opacity:0;animation:kctfping 2.1s linear infinite}
  .kctf-ring i:nth-child(2){animation-delay:.7s} .kctf-ring i:nth-child(3){animation-delay:1.4s}
  @keyframes kctfping{0%{transform:scale(.15);opacity:1} 60%{opacity:.75} 100%{transform:scale(1);opacity:0}}
  @media (prefers-reduced-motion:reduce){.kctf-ring i{animation:none} .kctf-ring i:first-child{opacity:1;transform:scale(.35)}}
  #kctf .tabs{display:flex;gap:6px;margin:0 0 10px} #kctf .tabs button{flex:1;height:44px;border:1px solid #4b6076;border-radius:8px;background:none;color:#dbe6ef;font-size:16px;font-weight:700;cursor:pointer} #kctf .tabs [aria-pressed=true]{background:#c4252f;border-color:#c4252f;color:#fff}
  #kctf .olist h3{margin:18px 0 2px;font-size:19px} #kctf .olist .perk{color:#8fe0a8;font-weight:700;margin:0 0 4px}
  #kctf .olist .wide{width:100%;min-height:46px;margin:2px 0 8px;border:0;border-radius:8px;background:#c4252f;color:#fff;font-size:16px;font-weight:700;cursor:pointer}
  #kctf .row .name .perk{color:#8fe0a8;font-weight:700}
  #kctf .prize{margin:0 12px 8px;font-size:15px;color:#8fe0a8;font-weight:700}
  #kctf .row .tick{flex:none;width:44px;height:44px;border-radius:22px;border:1px solid #4b6076;background:none;font-size:20px;color:#0f1822}
  #kctf .row.on .tick{background:#eef3f7}
  #kctf .hud{position:fixed;left:8px;right:8px;bottom:8px;max-width:460px;margin:0 auto;z-index:999990;background:#0f1822f2;color:#eef3f7;border:1px solid #c4252f;border-radius:14px;padding:8px 10px;box-shadow:0 3px 14px rgba(0,0,0,.5)}
  #kctf .hud.up{bottom:auto;top:8px}
  #kctf .hud .turn{display:flex;align-items:center;gap:12px;min-height:58px}
  #kctf .hud svg{flex:none;width:56px;height:56px;background:#fff;border-radius:50%;display:block}
  #kctf .hud .say{flex:1;min-width:0}
  #kctf .hud .walk{flex:none;width:92px;padding:6px 0 5px;border:0;border-radius:12px;background:#c4252f;color:#fff;font-size:13px;font-weight:700;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
  #kctf .hud .walk svg{margin:0 auto 3px;pointer-events:none} #kctf .hud .walk:active{background:#8f161e}
  .map-controls li.kctf-lit{filter:drop-shadow(0 0 3px #ff2d35) drop-shadow(0 0 5px #ff2d35)!important;background-color:#ff2d3566!important;border-radius:50%!important;color:#ff2d35!important}
  #kctf .hud .move{font-size:21px;font-weight:700;line-height:1.15} #kctf .hud .hint{font-size:13px;line-height:1.3;color:#c6d3de;margin-top:2px}
  #kctf .hud .step{font-size:15px;font-weight:700;line-height:1.3;white-space:pre-line;max-height:80px;overflow-y:auto;margin:6px 0}
  #kctf .hud .btns{display:flex;gap:6px} #kctf .hud .btns button{flex:1;height:44px;min-width:0;border:0;border-radius:8px;background:#2a3d50;color:#fff;font-size:15px;font-weight:700;padding:0;cursor:pointer}
  #kctf .hud .btns .done{flex:1.6} #kctf .hud button:disabled{opacity:.45}
  #kctf .hud .more{margin-top:6px} #kctf .hud .more select{width:100%;height:44px;font-size:14px}
  #kctf .hud .thanks{font-size:12px;color:#a9bac9;margin-top:6px}
  #kctf .gline{padding:0 10px 8px;font-size:13px;color:#c6d3de} #kctf .gline:empty{display:none}
  #kctf .info{padding:10px 12px 4px;font-size:15px;line-height:1.4;min-height:52px}
  #kctf .info b{font-size:18px}
  #kctf .credit{padding:0 12px max(8px,env(safe-area-inset-bottom));font-size:12px;color:#a9bac9}
  #kctf .credit a{color:#8fc7ff}`;

  function build() {
    if (ui || !document.body) return;
    const root = document.createElement('div');
    root.id = 'kctf';
    root.innerHTML = `<style>${CSS}</style>
      <div class="pad" role="group" aria-label="Walking d-pad" hidden>${[7, 0, 1, 6, -1, 2, 5, 4, 3].map((d) => d < 0 ? '<div class="grip" title="Drag to move">✥</div>'
        : `<button type="button" data-d="${d}" aria-label="Walk ${['up', 'up and right', 'right', 'down and right', 'down', 'down and left', 'left', 'up and left'][d]}"><svg viewBox="-12 -12 24 24" aria-hidden="true"><path transform="rotate(${d * 45})" d="M0-8 7 1H2.5V8H-2.5V1H-7Z" fill="#fff"/></svg></button>`).join('')}</div>
      <div class="panel" role="dialog" aria-label="Christmas Town finder">
        <form class="bar"><input type="text" autocomplete="off" enterkeyhint="search" placeholder="e.g. 77, 48" aria-label="Co-ordinate">
          <button class="go" type="submit">Find</button><button class="x" type="button" aria-label="Close">✕</button></form>
        <div class="recent"></div>
        <div class="bar" style="padding-top:0"><select aria-label="Map"></select><button class="me" type="button">Me</button><button class="globes" type="button">Globes</button></div>
        <div class="gline" aria-live="polite"></div>
        <div class="mapbox"><canvas></canvas><div class="zoom">
          <button type="button" data-z="1.6" aria-label="Zoom in">+</button><button type="button" data-z="0.625" aria-label="Zoom out">−</button>
          <button type="button" data-z="fit" aria-label="Show whole map">⤢</button></div>
          <div class="gpanel" hidden><div class="tabs" role="group" aria-label="What to show"><button class="tg" type="button">Snow globes</button><button class="to" type="button">Ornaments</button><button class="th" type="button">My haul</button></div><p class="gstat" aria-live="polite">Tap a circle to tick off a globe, or add your key to fill these in from Torn.</p>
            <form class="bar keyform"><input type="password" autocomplete="off" placeholder="Torn API key" aria-label="Torn API key"><button type="submit">Check</button></form>
            <p class="keynote"><a href="https://www.torn.com/preferences.php#tab=api?step=addNewKey&amp;title=CT%20Finder&amp;user=christmastown,log&amp;torn=items,christmastown&amp;logIds=210" target="_blank" rel="noopener">Make a key</a>. It reads your Christmas Town inventory and your Christmas Town log, and nothing else in your log. A Minimal key also works, but not for My haul. Your key is kept only on this device, sent only to Torn, and used only for your globes, ornaments and haul, and for Torn\u2019s bonus list and item prices.</p>
            <div class="bar"><button class="sort" type="button" aria-label="Change the order"></button><button class="refresh" type="button">Refresh</button><button class="forget" type="button">Forget key</button></div>
            <p class="gain"></p>
            <div class="list"></div><div class="olist" hidden></div><div class="hlist" hidden></div></div></div>
        <div class="info" aria-live="polite"></div>
        <p class="prize" hidden></p><button class="start" type="button" hidden></button>
        <div class="credit">Map and guides: <a href="https://xmastownatlas.felsync.dev" target="_blank" rel="noopener">Christmas Town Atlas</a> by Felsync [3921027]</div>
      </div>
      <div class="hud" role="region" aria-label="Walkthrough" hidden>
        <div class="turn"><div class="say" aria-live="polite"><div class="move"></div><div class="hint"></div></div><button class="walk" type="button" aria-label="Walk this way. Double-tap to keep walking"><svg viewBox="-30 -30 60 60" aria-hidden="true"><path d="M0-20 14-2H5V19H-5V-2H-14Z" fill="#d81f2a"/></svg><span>×2 to walk</span></button></div>
        <div class="step"></div>
        <div class="btns"><button class="prev" type="button">Back</button><button class="done" type="button">Done</button><button class="full" type="button">Map</button><button class="dots" type="button" aria-label="More options">•••</button></div>
        <div class="more" hidden><select aria-label="Jump to step"></select><div class="btns" style="margin-top:6px"><button class="flip" type="button">Move to top</button><button class="exit" type="button">Exit walkthrough</button></div><div class="thanks"></div></div>
      </div>`;
    document.body.appendChild(root);
    const q = (s) => root.querySelector(s);
    ui = { root, pad: q('.pad'), panel: q('.panel'), form: q('form'), input: q('input'), recent: q('.recent'),
      select: q('select'), me: q('.me'), canvas: q('canvas'), info: q('.info'),
      start: q('.start'), globes: q('.globes'), gline: q('.gline'), gpanel: q('.gpanel'), gstat: q('.gstat'), keyform: q('.keyform'), keynote: q('.keynote'), refresh: q('.refresh'), forget: q('.forget'), list: q('.list'), sort: q('.sort'), gain: q('.gain'), olist: q('.olist'), tg: q('.tg'), to: q('.to'), th: q('.th'), hlist: q('.hlist'), prize: q('.prize'),
      hud: q('.hud'), walk: q('.walk'), needle: q('.hud svg path'), move: q('.move'), hint: q('.hint'), step: q('.step'), prev: q('.prev'), done: q('.done'), jump: q('.more select'), thanks: q('.thanks') };
    const flip = () => { ui.hud.classList.toggle('up', !!saved.up); q('.flip').textContent = saved.up ? 'Move to bottom' : 'Move to top'; };
    flip();
    q('.flip').onclick = () => { saved.up = !saved.up; save(); flip(); };
    q('.dots').onclick = () => { q('.more').hidden = !q('.more').hidden; };
    q('.exit').onclick = () => { q('.more').hidden = true; leave(); };
    q('.full').onclick = () => { saved.map = tour.map; save(); toggle(true); };
    ui.walk.onclick = (e) => press(e);
    ui.prev.onclick = () => go(tour.i - 1);
    ui.done.onclick = () => (tour.i === tour.steps.length - 1 ? finish() : go(tour.i + 1));
    ui.jump.onchange = () => { go(+ui.jump.value); q('.more').hidden = true; };
    ui.start.onclick = () => { const g = guideFor(saved.map); if (!g) return; if (tour && tour.id === g.id) toggle(false); else begin(g.id); };
    ui.globes.onclick = () => { ui.gpanel.hidden = !ui.gpanel.hidden; if (!ui.gpanel.hidden) { globes(); if (key && Date.now() - checkedAt > 60000) check(); } };
    ui.tab = (o) => {   // false: globes, true: ornaments, 'haul': haul
      const h = o === 'haul'; saved.haulTab = h;
      for (const e of [ui.list, ui.gain, ui.sort]) e.hidden = !!o;
      ui.gstat.hidden = h && !!key;
      ui.olist.hidden = o !== true; ui.hlist.hidden = !h; ui.gpanel.scrollTop = 0;
      ui.tg.setAttribute('aria-pressed', !o); ui.to.setAttribute('aria-pressed', o === true); ui.th.setAttribute('aria-pressed', h);
      if (h) { haulDraw(); if (haul.at && Date.now() - haul.at > 60000) haulSync(); }
    };
    ui.tg.onclick = () => ui.tab(false); ui.to.onclick = () => { ornaments(); ui.tab(true); }; ui.th.onclick = () => ui.tab('haul'); ui.tab(false);
    ui.sort.onclick = () => { saved.shortFirst = !saved.shortFirst; globes(); };
    ui.refresh.onclick = () => { if (saved.haulTab) haulSync(); else check(); };
    ui.forget.onclick = () => { key = ''; checkedAt = 0; trouble = ''; try { localStorage.removeItem(STORE + 'Key'); } catch (_) {} haulForget(); ui.gstat.hidden = false; tell('Key removed.'); globes(); haulDraw(); };
    const box = q('.keyform input');
    // Takes the key as soon as a whole one is in the box, so nothing depends on hitting the button with the keyboard open
    const take = (pressed) => {
      const found = box.value.match(/[A-Za-z0-9]+/g) || [], k = found.find((v) => v.length === 16), n = box.value.trim().length;
      if (k) { key = k; fromPda = false; trouble = ''; try { localStorage.setItem(STORE + 'Key', k); } catch (_) {} box.value = ''; box.blur(); ui.gpanel.scrollTop = 0; globes(); check(); }
      else if (pressed || n) tell(n ? 'That\u2019s ' + n + ' characters. A Torn key is 16 letters and numbers.' : 'The box is empty. Paste your key first.', pressed ? 'bad' : '');
    };
    box.addEventListener('input', () => take(false));
    ui.keyform.onsubmit = (e) => { e.preventDefault(); take(true); };
    q('.keyform button').onclick = (e) => { e.preventDefault(); take(true); };
    ui.hud.addEventListener('keydown', (e) => e.stopPropagation());

    // Keep typing from also walking your character
    for (const ev of ['keydown', 'keyup', 'keypress']) ui.panel.addEventListener(ev, (e) => { if (e.key === 'Escape' && ev === 'keydown') toggle(false); e.stopPropagation(); });
    padReady();
    q('.x').onclick = () => toggle(false);
    ui.form.onsubmit = (e) => {
      e.preventDefault();
      ui.gpanel.hidden = true;
      const t = parse(ui.input.value);
      if (!t) return say('Type two numbers, like 77, 48 or 51, -190.');
      ui.input.blur();
      setTarget(t, true);
    };
    ui.select.onchange = () => { ui.gpanel.hidden = true; saved.map = ui.select.value; saved.target = null; save(); badge(); loadMap(saved.map); };
    ui.me.onclick = () => {
      const me = here();
      if (!me) return say(you ? 'You\u2019re in a different map to the one shown.' : 'Can\u2019t see your position yet. Take a step in Christmas Town first.');
      view.x = me.x; view.y = me.y; view.s = Math.max(view.s, FIND_S); draw();
    };
    q('.zoom').onclick = (e) => {
      const z = e.target.dataset && e.target.dataset.z;
      if (z === 'fit') fit(); else if (z) zoomAt(+z);
      draw();
    };
    gestures(ui.canvas);
    window.addEventListener('resize', draw);
    fillRecent();
    badge();
  }
  function fillMaps(id) {
    ui.select.textContent = '';
    if (!maps.some((m) => m.id === id)) ui.select.add(new Option('Unmapped area', id));
    for (const m of maps) ui.select.add(new Option(m.name, m.id));
    ui.select.value = id;
    globes(); offer();
  }
  function fillRecent() {
    if (!ui) return;
    ui.recent.textContent = '';
    for (const r of saved.recent) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = r.x + ', ' + r.y;
      b.onclick = () => { ui.input.value = b.textContent; setTarget({ x: r.x, y: r.y }, true); };
      ui.recent.append(b);
    }
  }
  function toggle(on) {
    open = on;
    ui.panel.classList.toggle('on', on);
    guideDraw();
    if (!on) return;
    ui.gpanel.hidden = true;
    if (key && Date.now() - checkedAt > 60000) check();
    const id = (tour && tour.map) || liveMap || saved.map || MAIN_MAP;
    if (saved.map !== id) { saved.map = id; save(); }
    if (!map || map.id !== id) loadMap(id); else { if (tour) centreStart(); describe(); draw(); }
  }
  function centreStart() {
    const c = saved.target || here() || (tour && tour.map === saved.map && now().to);
    if (c) { view.x = c.x; view.y = c.y; view.s = FIND_S; } else fit();
  }
  function fit() {
    if (!map) return;
    const b = map.box, c = ui.canvas;
    view.x = (b.l + b.r) / 2; view.y = (b.t + b.b) / 2;
    view.s = Math.max(MIN_S, Math.min(MAX_S, Math.min(c.clientWidth / (b.r - b.l), c.clientHeight / (b.t - b.b)) * 0.96));
  }
  function zoomAt(f, px, py) {
    const c = ui.canvas, ns = Math.max(MIN_S, Math.min(MAX_S, view.s * f));
    const ox = (px === undefined ? c.clientWidth / 2 : px) - c.clientWidth / 2;
    const oy = (py === undefined ? c.clientHeight / 2 : py) - c.clientHeight / 2;
    view.x += ox / view.s - ox / ns; view.y -= oy / view.s - oy / ns; view.s = ns;
  }
  function gestures(c) {
    const pts = new Map();
    let moved = 0, multi = false;
    const at = (e) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    c.addEventListener('pointerdown', (e) => {
      try { c.setPointerCapture(e.pointerId); } catch (_) {}
      if (!pts.size) { moved = 0; multi = false; }
      pts.set(e.pointerId, at(e)); if (pts.size > 1) multi = true;
      ui.input.blur();
    });
    c.addEventListener('pointermove', (e) => {
      const a = pts.get(e.pointerId); if (!a) return;
      const b = at(e);
      moved += Math.hypot(b.x - a.x, b.y - a.y);
      const n = pts.size;
      view.x -= (b.x - a.x) / view.s / n; view.y += (b.y - a.y) / view.s / n;
      if (n === 2) {
        const o = [...pts.entries()].find(([k]) => k !== e.pointerId)[1];
        const was = Math.hypot(a.x - o.x, a.y - o.y), now = Math.hypot(b.x - o.x, b.y - o.y);
        if (was > 10) zoomAt(now / was, (b.x + o.x) / 2, (b.y + o.y) / 2);
      }
      pts.set(e.pointerId, b); draw();
    });
    const up = (e) => {
      const p = pts.get(e.pointerId); if (!p) return;
      pts.delete(e.pointerId);
      if (e.type === 'pointerup' && !multi && moved < 8) {
        const t = { x: Math.floor(view.x + 0.5 + (p.x - c.clientWidth / 2) / view.s), y: Math.ceil(view.y - 0.5 - (p.y - c.clientHeight / 2) / view.s) };
        ui.input.value = t.x + ', ' + t.y;
        setTarget(t, false);
      }
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', (e) => { e.preventDefault(); const p = at(e); zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, p.x, p.y); draw(); }, { passive: false });
  }

  /* ---------- start ---------- */
  const start = () => { build(); tick(); setInterval(tick, 300); setInterval(seeResult, 1000); if (saved.tour) begin(saved.tour); haulDraw(); if (haul.at && Date.now() - haul.at > 6e5) setTimeout(() => haulSync(), 5000); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
