// ==UserScript==
// @name         Kraken Christmas Town Finder
// @namespace    kraken.ct.finder
// @version      2.1.1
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
  const SHEET_AT = ['https://cdn.jsdelivr.net/gh/JaySquire22/krakens-war-room-scripts@b30c74e24ada5c4e2ffd68c8f1dcac093380c5cf/ct-maps/', 'https://raw.githubusercontent.com/JaySquire22/krakens-war-room-scripts/main/ct-maps/'];
  const DETAIL = 10;        // px per square at which real artwork is drawn
  const MIN_S = 0.25, MAX_S = 40, FIND_S = 14;

  /* ---------- saved settings ---------- */
  let saved = { map: null, target: null, recent: [] };
  try { saved = Object.assign(saved, JSON.parse(localStorage.getItem(STORE) || '{}')); } catch (_) {}
  if (!Array.isArray(saved.recent)) saved.recent = [];
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch (_) {} };

  /* ---------- state ---------- */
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
  async function begin(id) {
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
        steps.push({ part: p.name || 'The route', t: String(s.t || ''), at: ok ? { x: s.x, y: s.y } : null, r: s.r || 0, legs: legsOf(s.arrows), areas: s.areas || [] });
      }
      if (!steps.length) throw new Error('format');
      const at = (saved.prog || {})[id] || 0;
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
    saved.prog = Object.assign({}, saved.prog, { [tour.id]: tour.i }); save();
    guideDraw();
  }
  // Called every time you move
  function follow() {
    if (!tour) return;
    const p = walker(); if (!p) return guideDraw();
    const st = tour.steps[tour.i], next = tour.steps[tour.i + 1], ns = startOf(next);
    const jumped = last && far(last, p) > 3;
    last = p;
    // An entrance has just dropped you where the next step begins
    if (jumped && ns && far(p, ns) <= 3 && !(st.legs.length && nearest(p, 0).d <= 1)) return go(tour.i + 1);
    locate();
    if (st.at && tour.leg >= st.legs.length - 1 && far(p, st.at) <= 1 + st.r) tour.been = true;
    // You did this step and have set off along the next route
    else if (tour.been && next && !jumped && far(p, st.at) >= 2 + st.r) {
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
    if (tour.been && far(p, st.at) <= 1 + st.r) return { p, to: st.at };
    if (!l) {
      const path = st.at && far(p, st.at) ? wayTo(p, st) : null;
      return path && path.length > 1 ? { p, to: run(path), path } : { p, to: st.at, straight: true };
    }
    const n = nearest(p, tour.leg);
    if (!n.d) {
      const to = { x: l[2], y: l[3] }, m = (learned[tour.map] || new Map()).get(at(p.x, p.y)) || 0;
      const i = far(p, to) ? Math.round(Math.atan2(to.x - p.x, to.y - p.y) / (Math.PI / 4) + 8) % 8 : -1;
      return { p, to, shut: i >= 0 && !!((m >> i) & 1) };
    }
    const path = wayTo(p, st);
    if (path && path.length > 1) return { p, to: run(path), path, lost: n.d > 1 };
    return n.d > 1 ? { p, to: n.q, lost: true, blind: true } : { p, to: { x: l[2], y: l[3] } };
  }
  function guideDraw() {
    if (!ui) return;
    ui.hud.hidden = !tour || open;
    ui.button.style.display = tour ? 'none' : '';
    if (!tour) return;
    const st = tour.steps[tour.i], n = now(), legs = st.legs.length, fin = tour.i === tour.steps.length - 1;
    let ang = null, move, hint = '';
    if (you && liveMap && liveMap !== tour.map) {
      const m = maps.find((q) => q.id === tour.map);
      move = 'Different map'; hint = 'This walkthrough is for ' + (m ? m.name : 'another map') + '. It carries on when you\u2019re back.';
    } else if (!n.p) {
      move = n.to ? 'Go to ' + n.to.x + ', ' + n.to.y : 'Follow the text'; hint = 'Take a step so I can see where you are.';
    } else if (!n.to) { move = 'Follow the text'; hint = 'No fixed place for this one. Press Done after.'; }
    else if (tour.been && far(n.p, st.at) <= 1 + st.r) {
      move = '✓ You\u2019re here'; hint = fin ? 'Last step. Press Finish when you have the globe.' : 'Do this step, then walk on or press Done.';
      if (far(n.p, st.at)) ang = Math.atan2(st.at.x - n.p.x, st.at.y - n.p.y);
    } else if (!far(n.p, n.to)) move = '✓ You\u2019re here';
    else {
      ang = Math.atan2(n.to.x - n.p.x, n.to.y - n.p.y); move = words(n.p, n.to);
      const d = far(n.p, n.to), at = 'to ' + n.to.x + ', ' + n.to.y;
      hint = n.path && door(n.path) ? 'Through the entrance at ' + door(n.path).x + ', ' + door(n.path).y + ' · ' + (n.path.length - 1) + ' steps in all' : n.lost ? (n.blind && d > 40 ? 'The route is a long way off. You may need an entrance first.' : n.blind ? 'Off the route. Can\u2019t see a way round the walls, so this is a straight line.' : 'Off the route. This leads you back to it.')
        : n.shut ? 'Torn says this way is blocked. You may need to do something here first.'
        : n.straight ? at + (nav ? ' · no way found on foot, so you may need an entrance' : ' · straight line, walls not checked') : n.path ? at + ' · ' + (n.path.length - 1) + ' steps in all' : at + ' · turn ' + (tour.leg + 1) + ' of ' + legs;
    }
    ui.move.textContent = move; ui.hint.textContent = hint; ui.step.textContent = st.t;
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
    ui.thanks.textContent = 'Red button: tap for a step, double-tap to keep walking, tap again to stop or turn. ' + tour.name + ' guide by ' + tour.by + (tour.credit ? ', original by ' + tour.credit : '') + ' · Christmas Town Atlas';
  }
  function finish() {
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
  function press(e) {
    if (!e.isTrusted || heading === null || waiting > 1) return;
    // The second tap of a double-tap keeps the first one's direction, even if you've just reached a corner
    const t = Date.now(), h = t - held.t < 400 ? held.h : heading; held = { h, t };
    // Let go of one tap before starting the next, as a finger would
    waiting++; tapping = tapping.then(() => tapMap(h, t)).then(() => { waiting--; }, () => { waiting--; });
  }
  async function tapMap(h, t) {
    const root = document.querySelector('#christmastownroot'), me = document.querySelector('#world .svgImageWrap.you') || document.querySelector('.svgImageWrap.you');
    const b = me && me.getBoundingClientRect();
    if (!root || !b || !b.width) { ui.hint.textContent = 'Can\u2019t find you on Torn\u2019s map, so tap the map itself.'; return; }
    const size = b.width > 12 && b.width < 130 ? b.width : 30;
    const x = b.left + b.width / 2 + DIRS[h][0] * size * 1.3, y = b.top + b.height / 2 - DIRS[h][1] * size * 1.3;
    ui.root.style.pointerEvents = 'none'; ui.hud.style.pointerEvents = 'none';
    const el = document.elementFromPoint(x, y);
    ui.root.style.pointerEvents = ''; ui.hud.style.pointerEvents = '';
    if (!el || !root.contains(el)) { ui.hint.textContent = 'Scroll so your character is on screen, then press again.'; return; }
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
    return nav.empty.has(b) || (((nav.wall.get(a) || 0) >> i) & 1) || (((nav.wall.get(b) || 0) >> j) & 1);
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
      const empty = new Set(), solid = /\/(Ground|River|Road|Indoor Carpets|Paths|Bridge|Area [^/]+)\//;
      for (const t of d.tiles) {
        if (t[5]) continue;
        const name = String(d.pictures[t[4]]), dark = VOID.has(name.split('library/')[1]);
        if (!dark && !solid.test(name)) continue;
        for (let x = Math.floor(t[0]); x < t[0] + t[2]; x++) for (let y = Math.ceil(t[1]); y > t[1] - t[3]; y--) { if (dark) empty.add(at(x, y)); else empty.delete(at(x, y)); }
      }
      for (const st of tour.steps) {
        if (st.at) empty.delete(at(st.at.x, st.at.y));
        for (const l of st.legs) { const m = Math.max(Math.abs(l[2] - l[0]), Math.abs(l[3] - l[1])); for (let k = 0; k <= m; k++) empty.delete(at(Math.round(l[0] + (l[2] - l[0]) * k / m), Math.round(l[1] + (l[3] - l[1]) * k / m))); }
      }
      // Entrances: walking onto one drops you somewhere else
      const doors = new Map(), avoid = new Set();
      for (const e of d.entrances || []) {
        const k = at(e.x, e.y);
        if (e.hazard) avoid.add(k); else { if (!doors.has(k)) doors.set(k, []); doors.get(k).push([e.toX, e.toY]); }
      }
      nav = { id, seen, wall, empty, doors, avoid, key: '', path: null };
      guideDraw();
    } catch (_) { /* no wall data: the arrow falls back to a straight line */ }
  }
  // Cheapest walk from p to any square in goals (a Set). Each turn costs a little, so it prefers long straight runs
  function findWay(p, goals) {
    const heap = [], cost = new Map(), from = new Map(), TURN = 1.5;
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
      const out = d !== 8 && nav.doors.get(at(x, y));
      if (out) {
        for (const [tx, ty] of out) { const nk = at(tx, ty) * 9 + 8, nc = c + 4; if (nc < (cost.has(nk) ? cost.get(nk) : Infinity)) { cost.set(nk, nc); from.set(nk, k); push([nc, tx, ty, 8]); } }
        continue;
      }
      for (let i = 0; i < 8; i++) {
        const nx = x + DIRS[i][0], ny = y + DIRS[i][1], n = at(nx, ny), goal = goals.has(n);
        if (!nav.seen.has(n) || shut(x, y, i) || (nav.avoid.has(n) && !goal)) continue;
        const nk = n * 9 + i, nc = c + 1 + (d !== 8 && d !== i ? TURN : 0);
        if (nc < (cost.has(nk) ? cost.get(nk) : Infinity)) { cost.set(nk, nc); from.set(nk, k); push([nc, nx, ny, i]); }
      }
    }
    return null;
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
    if (n.to && far(n.p, n.to)) add('rect', { x: n.to.x * 30 + 3, y: -n.to.y * 30 + 3, width: 24, height: 24, rx: 5, fill: '#ff2d3533', stroke: RED, 'stroke-width': 2.5 });
    // A small arrow beside you, pointing the way
    if (n.to && far(n.p, n.to)) {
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
  const norm = (t) => String(t).toLowerCase().replace(/[^a-z]/g, '').replace(/snowglobe$/, '');
  const own = new Set(Array.isArray(saved.own) ? saved.own : []);
  const has = (n) => own.has(norm(n));
  let key = KEYOK.test(PDA_KEY) ? PDA_KEY : '';
  if (!key) try { key = localStorage.getItem(STORE + 'Key') || ''; } catch (_) {}
  const fromPda = KEYOK.test(PDA_KEY);
  let checkedAt = 0;
  async function check() {
    if (!key) return;
    ui.gstat.textContent = 'Checking with Torn…';
    try {
      const url = 'https://api.torn.com/v2/user/christmastown?comment=ct-finder&key=' + encodeURIComponent(key);
      let d;
      try { d = await (await realFetch.call(PW, url, { credentials: 'omit' })).json(); } catch (_) { d = await pdaGet(url); }
      if (d.error) {
        if (!fromPda && [2, 16, 18].includes(d.error.code)) { key = ''; try { localStorage.removeItem(STORE + 'Key'); } catch (_) {} }
        ui.gstat.textContent = d.error.code === 2 ? 'Torn doesn\u2019t recognise that key.' : d.error.code === 16 ? 'That key can\u2019t read Christmas Town. Use a Minimal key.' : 'Torn said: ' + d.error.error;
      } else {
        const c = d.christmastown;
        own.clear(); c.snow_globes.forEach((g) => own.add(norm(g.name)));
        checkedAt = Date.now();
        if (!fromPda) try { localStorage.setItem(STORE + 'Key', key); } catch (_) {}
        const t = c.today || {}, todo = [!t.santa_visited && 'Santa', !t.wheel_spun && 'the wheel', !t.present_picked && 'your present'].filter(Boolean);
        ui.gstat.textContent = 'Up to date. ' + (todo.length ? 'Still to do today: ' + todo.join(', ') + '.' : 'Santa, wheel and present all done today.');
      }
    } catch (_) { ui.gstat.textContent = 'Couldn\u2019t reach Torn. Your last saved ticks are shown.'; }
    globes();
  }
  function globes() {
    if (!ui) return;
    saved.own = [...own]; save();
    const rows = maps.filter((m) => GLOBES[m.id]).sort((a, b) => has(GLOBES[a.id]) - has(GLOBES[b.id]));
    ui.globes.textContent = rows.length ? 'Globes ' + rows.filter((m) => has(GLOBES[m.id])).length + '/' + rows.length : 'Globes';
    ui.keyform.hidden = !!key; ui.keynote.hidden = !!key; ui.forget.hidden = !key || fromPda; ui.refresh.hidden = !key;
    for (const o of ui.select.options) { const m = maps.find((q) => q.id === o.value); if (m) o.textContent = (has(GLOBES[m.id]) ? '✓ ' : '') + m.name; }
    ui.list.textContent = '';
    for (const m of rows) {
      const n = GLOBES[m.id], g = guideFor(m.id), row = document.createElement('div'), a = document.createElement('button'), t = document.createElement('button'), b = document.createElement('b'), s = document.createElement('span');
      row.className = 'row' + (has(n) ? ' on' : ''); a.type = t.type = 'button'; a.className = 'name'; t.className = 'tick';
      b.textContent = n; s.textContent = m.name + (g ? ' · walkthrough' : ' · map only'); a.append(b, s);
      a.onclick = () => { ui.gpanel.hidden = true; saved.map = m.id; saved.target = null; save(); loadMap(m.id); };
      t.textContent = has(n) ? '✓' : ''; t.disabled = !!key; t.setAttribute('aria-label', n + ' collected'); t.setAttribute('aria-pressed', has(n));
      t.onclick = () => { if (has(n)) own.delete(norm(n)); else own.add(norm(n)); const y = ui.gpanel.scrollTop; globes(); ui.gpanel.scrollTop = y; };
      row.append(a, t); ui.list.append(row);
    }
  }
  function offer() {
    if (!ui) return;
    const g = guideFor(saved.map), on = tour && g && tour.id === g.id;
    ui.start.hidden = !g;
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
  function onGameData(data) {
    const md = data && data.mapData;
    if (!md) return;
    if (md.map && md.map.id && String(md.map.id) !== liveMap) {
      liveMap = String(md.map.id);
      netPos = null;
      if (saved.map !== liveMap) { saved.map = liveMap; saved.target = null; save(); }
      you = null; last = null; badge(); guideDraw();
      if (open) loadMap(liveMap);
    }
    netPos = posFrom(md) || posFrom(data) || netPos;
    learn(posFrom(md), md.currentBlocking);
    tick();
  }
  const realFetch = PW.fetch;
  if (typeof realFetch === 'function') {
    PW.fetch = function (...args) {
      const p = realFetch.apply(this, args);
      try {
        const url = String((args[0] && args[0].url) || args[0] || '');
        if (/christmas_town\.php\?q=(move|initMap)/.test(url)) {
          p.then((r) => r.clone().json()).then(onGameData).catch(() => {});
        }
      } catch (_) {}
      return p;
    };
  }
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
      if (n.p && n.to && far(n.p, n.to)) {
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
    ui.button.textContent = t ? (me ? way(me, t).arrow + ' ' : '📍 ') + t.x + ', ' + t.y : '📍 Find';
  }
  function tick() {
    const p = domPos() || netPos;
    if (tour) lightUp();
    if (tour && !open && you && (!world || !world.isConnected)) guideDraw();   // Torn redrew its map
    if (!p || (you && you.x === p.x && you.y === p.y)) return;
    you = p;
    badge(); follow();
    if (open && map) { describe(); draw(); }
  }

  /* ---------- panel ---------- */
  const CSS = `
  #kctf{all:initial;font-family:Arial,sans-serif}
  #kctf *{box-sizing:border-box;font-family:inherit}
  #kctf .btn{position:fixed;left:10px;bottom:84px;z-index:999990;border:2px solid #fff;border-radius:24px;background:#b3202a;color:#fff;font-size:16px;font-weight:700;padding:0 16px;height:46px;box-shadow:0 2px 8px rgba(0,0,0,.45);cursor:pointer}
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
  #kctf .gpanel{position:absolute;inset:0;z-index:2;overflow-y:auto;background:#0f1822;padding:10px 12px 20px;font-size:15px;line-height:1.4}
  #kctf .gpanel p{margin:0 0 8px} #kctf .gpanel a{color:#8fc7ff} #kctf .gpanel .bar{padding:0 0 8px}
  #kctf .row{display:flex;align-items:center;gap:10px;border-bottom:1px solid #2a3d50}
  #kctf .row .name{flex:1;min-height:54px;border:0;background:none;color:#fff;text-align:left;font-size:16px;padding:4px 0;cursor:pointer}
  #kctf .row .name span{display:block;font-size:14px;color:#b3c2cf}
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
  #kctf .info{padding:10px 12px 4px;font-size:15px;line-height:1.4;min-height:52px}
  #kctf .info b{font-size:18px}
  #kctf .credit{padding:0 12px max(8px,env(safe-area-inset-bottom));font-size:12px;color:#a9bac9}
  #kctf .credit a{color:#8fc7ff}`;

  function build() {
    if (ui || !document.body) return;
    const root = document.createElement('div');
    root.id = 'kctf';
    root.innerHTML = `<style>${CSS}</style>
      <button class="btn" type="button">📍 Find</button>
      <div class="panel" role="dialog" aria-label="Christmas Town finder">
        <form class="bar"><input type="text" autocomplete="off" enterkeyhint="search" placeholder="e.g. 77, 48" aria-label="Co-ordinate">
          <button class="go" type="submit">Find</button><button class="x" type="button" aria-label="Close">✕</button></form>
        <div class="recent"></div>
        <div class="bar" style="padding-top:0"><select aria-label="Map"></select><button class="me" type="button">Me</button><button class="globes" type="button">Globes</button></div>
        <div class="mapbox"><canvas></canvas><div class="zoom">
          <button type="button" data-z="1.6" aria-label="Zoom in">+</button><button type="button" data-z="0.625" aria-label="Zoom out">−</button>
          <button type="button" data-z="fit" aria-label="Show whole map">⤢</button></div>
          <div class="gpanel" hidden><p class="gstat" aria-live="polite">Tap a circle to tick off a globe, or add your key to fill these in from Torn.</p>
            <form class="bar keyform"><input type="password" autocomplete="off" placeholder="Torn API key" aria-label="Torn API key"><button type="submit">Check</button></form>
            <p class="keynote"><a href="https://www.torn.com/preferences.php#tab=api?step=addNewKey&amp;title=CT%20Finder&amp;user=christmastown" target="_blank" rel="noopener">Make a key</a>. Minimal access is enough. It is kept only on this device, sent only to Torn, and used only to read your Christmas Town inventory.</p>
            <div class="bar"><button class="refresh" type="button">Refresh</button><button class="forget" type="button">Forget key</button></div>
            <div class="list"></div></div></div>
        <div class="info" aria-live="polite"></div>
        <button class="start" type="button" hidden></button>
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
    ui = { root, button: q('.btn'), panel: q('.panel'), form: q('form'), input: q('input'), recent: q('.recent'),
      select: q('select'), me: q('.me'), canvas: q('canvas'), info: q('.info'),
      start: q('.start'), globes: q('.globes'), gpanel: q('.gpanel'), gstat: q('.gstat'), keyform: q('.keyform'), keynote: q('.keynote'), refresh: q('.refresh'), forget: q('.forget'), list: q('.list'),
      hud: q('.hud'), walk: q('.walk'), needle: q('.hud svg path'), move: q('.move'), hint: q('.hint'), step: q('.step'), prev: q('.prev'), done: q('.done'), jump: q('.more select'), thanks: q('.thanks') };
    const flip = () => { ui.hud.classList.toggle('up', !!saved.up); q('.flip').textContent = saved.up ? 'Move to bottom' : 'Move to top'; };
    flip();
    q('.flip').onclick = () => { saved.up = !saved.up; save(); flip(); };
    q('.dots').onclick = () => { q('.more').hidden = !q('.more').hidden; };
    q('.exit').onclick = () => { q('.more').hidden = true; leave(); };
    q('.full').onclick = () => { saved.map = tour.map; save(); toggle(true); };
    ui.walk.onclick = press;
    ui.prev.onclick = () => go(tour.i - 1);
    ui.done.onclick = () => (tour.i === tour.steps.length - 1 ? finish() : go(tour.i + 1));
    ui.jump.onchange = () => { go(+ui.jump.value); q('.more').hidden = true; };
    ui.start.onclick = () => { const g = guideFor(saved.map); if (!g) return; if (tour && tour.id === g.id) toggle(false); else begin(g.id); };
    ui.globes.onclick = () => { ui.gpanel.hidden = !ui.gpanel.hidden; if (!ui.gpanel.hidden) { globes(); if (key && Date.now() - checkedAt > 60000) check(); } };
    ui.refresh.onclick = check;
    ui.forget.onclick = () => { key = ''; checkedAt = 0; try { localStorage.removeItem(STORE + 'Key'); } catch (_) {} ui.gstat.textContent = 'Key removed.'; globes(); };
    ui.keyform.onsubmit = (e) => {
      e.preventDefault(); const i = q('.keyform input'), k = i.value.trim();
      if (!KEYOK.test(k)) { ui.gstat.textContent = 'A Torn key is 16 letters and numbers.'; return; }
      key = k; i.value = ''; check();
    };
    ui.hud.addEventListener('keydown', (e) => e.stopPropagation());

    // Keep typing from also walking your character
    for (const ev of ['keydown', 'keyup', 'keypress']) ui.panel.addEventListener(ev, (e) => { if (e.key === 'Escape' && ev === 'keydown') toggle(false); e.stopPropagation(); });
    ui.button.onclick = () => toggle(true);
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
  const start = () => { build(); tick(); setInterval(tick, 300); if (saved.tour) begin(saved.tour); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
