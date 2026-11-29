// ==UserScript==
// @name         Kraken Recruiter
// @namespace    kraken.recruiter
// @version      1.2.0
// @description  Find faction recruits in Torn: filter players by level, estimated battle stats, last action, Donator status, Xanax use and their faction's ranked war tier (lower than yours, lost their last war), then message them with your own template. Keeps a log of who you've contacted.
// @author       -TheKraken- [3616083]
// @match        https://www.torn.com/*
// @grant        GM_xmlhttpRequest
// @connect      api.torn.com
// @connect      ffscouter.com
// @downloadURL  https://raw.githubusercontent.com/JaySquire22/krakens-war-room-scripts/main/kraken-recruiter.user.js
// @updateURL    https://raw.githubusercontent.com/JaySquire22/krakens-war-room-scripts/main/kraken-recruiter.user.js
// @run-at       document-end
// ==/UserScript==

/*
 * Kraken Recruiter — Copyright (c) 2026 -TheKraken- [3616083]. All rights reserved.
 * This script is the intellectual property of -TheKraken-. It may not be copied,
 * modified, redistributed or sold without written permission.
 *
 * Data use: only talks to api.torn.com and ffscouter.com. Your API key, results and
 * contacted log are stored on this device only. Messages are never sent for you:
 * the script fills in the compose box and you press Send yourself.
 */

(function () {
  'use strict';

  const VERSION = '1.2.0';
  const PREFIX = 'krec_';
  const API_GAP_MS = 1300;   // ~46 Torn calls/min, leaves room for War Room / Boot Bot on the same key
  const FF_GAP_MS = 1100;
  const DETAIL_TTL = 24 * 3600 * 1000;   // a looked-up player is reused for 24h
  const FAC_TTL = 12 * 3600 * 1000;

  // ───────────────────────── storage ─────────────────────────
  // Torn's localStorage is shared with Torn and every other script and is often full (writes then
  // fail silently), so everything lives in memory + this script's own IndexedDB database.
  const IDB = {
    db: null,
    open() {
      if (this.db) return Promise.resolve(true);
      return new Promise((res) => {
        try {
          if (!window.indexedDB) return res(false);
          const r = indexedDB.open('kraken-recruiter', 1);
          r.onupgradeneeded = () => r.result.createObjectStore('kv');
          r.onsuccess = () => { this.db = r.result; res(true); };
          r.onerror = () => res(false);
          r.onblocked = () => res(false);
        } catch (e) { res(false); }
      });
    },
    all() {
      return new Promise((res) => {
        const out = {};
        if (!this.db) return res(out);
        try {
          const q = this.db.transaction('kv').objectStore('kv').openCursor();
          q.onsuccess = () => { const c = q.result; if (c) { out[c.key] = c.value; c.continue(); } else res(out); };
          q.onerror = () => res(out);
        } catch (e) { res(out); }
      });
    },
    op(fn) {
      return new Promise((res) => {
        if (!this.db) return res(false);
        try { const tx = this.db.transaction('kv', 'readwrite'); fn(tx.objectStore('kv')); tx.oncomplete = () => res(true); tx.onerror = () => res(false); tx.onabort = () => res(false); }
        catch (e) { res(false); }
      });
    },
  };
  const lsSet = (k, v) => { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const lsDel = (k) => { try { localStorage.removeItem(PREFIX + k); } catch (e) { /* ignore */ } };
  const SMALL = new Set(['settings', 'pending', 'me']); // also mirrored to localStorage when there's room (backup + other tabs)
  const S = {
    mem: {}, idb: false,
    get(k, d) { const v = this.mem[k]; return v == null ? d : v; },
    set(k, v) {
      this.mem[k] = v;
      const clone = v == null ? v : JSON.parse(JSON.stringify(v));
      IDB.op((st) => st.put(clone, k)).then((ok) => { if (!ok) lsSet(k, v); });
      if (SMALL.has(k)) lsSet(k, v);
      return true;
    },
    del(k) { delete this.mem[k]; IDB.op((st) => st.delete(k)); lsDel(k); },
    async load() {
      this.idb = await IDB.open();
      const fromDb = await IDB.all();
      // anything in localStorage (older versions, or the small mirrors) — newest wins for small keys
      try {
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const name = localStorage.key(i);
          if (!name || !name.startsWith(PREFIX)) continue;
          const k = name.slice(PREFIX.length);
          let v; try { v = JSON.parse(localStorage.getItem(name)); } catch (e) { continue; }
          if (fromDb[k] === undefined || (SMALL.has(k) && this.idb === false)) fromDb[k] = v;
          if (k === 'pending' && v && (!fromDb.pending || (v.at || 0) > (fromDb.pending.at || 0))) fromDb.pending = v;
          if (!SMALL.has(k) && this.idb) { await IDB.op((st) => st.put(v, k)); localStorage.removeItem(name); } // free Torn's storage
        }
      } catch (e) { /* ignore */ }
      this.mem = fromDb;
    },
  };

  const DEFAULT_BODY = 'Hi {name}!\n\nWe\'re recruiting at {myfaction} and you look like a great fit. We\'re active, we war, and we look after our members.\n\nFancy a chat about joining? Just reply here.\n\n{me}';
  const DEFAULTS = {
    apiKey: '',
    ffKey: '',               // blank = use the Torn key
    dockIcon: true,
    source: 'losers',        // losers | hof | ffs | factions | ids
    hofCat: 'level',
    factionIds: '',
    pasteIds: '',
    minLevel: 15,
    maxLevel: 100,
    minStats: '',
    maxStats: '',
    keepUnknownStats: false,
    activeHours: 24,         // 0 = any
    minAgeDays: 0,
    factionMode: 'below',    // any | none | below (ranked lower than ours) | tier
    maxTier: 2,              // index into TIERS (tier mode)
    allowFactionless: true,  // below/tier modes: factionless players pass too
    lostMode: 'first',       // ignore | first | only — players whose faction lost its last ranked war
    skipLeaders: true,
    needDonator: false,
    minXanPerDay: 0,
    hideContacted: true,
    maxResults: 25,
    maxLookups: 150,
    untilFound: true,        // keep going until maxResults found (safety cap UNTIL_CAP look-ups)
    hideSeenDays: 7,         // don't show the same person again for this many days (0 = off)
    skipBusy: false,         // skip players in hospital, jail or travelling
    facRescanDays: 3,        // War losers: a faction already read is skipped for this many days
    sortBy: 'stats',
    subject: 'Invite to {myfaction}',
    body: DEFAULT_BODY,
  };
  const cfg = () => Object.assign({}, DEFAULTS, S.get('settings', {}));
  const saveCfg = (patch) => S.set('settings', Object.assign(cfg(), patch));

  const TIERS = ['Unranked', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'];
  const HOF_CATS = { level: 'Level', networth: 'Networth', rank: 'Rank', attacks: 'Attacks won', defends: 'Defends', offences: 'Crimes', revives: 'Revives', traveltime: 'Travel time', busts: 'Busts' };
  const SOURCES = { losers: 'War losers', hof: 'Hall of Fame', ffs: 'FF Scouter', factions: 'Faction members', ids: 'Pasted IDs' };
  const UNTIL_CAP = 1500;

  // ───────────────────────── helpers ─────────────────────────
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const nowS = () => Math.floor(Date.now() / 1000);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtN = (n, d = 0) => (n == null || isNaN(n) ? '–' : Number(n).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d }));
  const maskKey = (k) => (k ? '••••••••••••' + k.slice(-4) : 'none');
  const ids = (s) => Array.from(new Set(String(s || '').split(/[^0-9]+/).filter(Boolean).map(Number))).filter((n) => n > 0);

  function fmtBig(n) {
    if (n == null || isNaN(n) || n <= 0) return '–';
    const u = [[1e12, 't'], [1e9, 'b'], [1e6, 'm'], [1e3, 'k']];
    for (const [v, s] of u) if (n >= v) { const x = n / v; return (x >= 100 ? Math.round(x) : x.toFixed(x >= 10 ? 1 : 2).replace(/\.?0+$/, '')) + s; }
    return String(Math.round(n));
  }
  // "1.5b", "750k", "2,000,000" → number (null when blank)
  function parseBig(s) {
    s = String(s == null ? '' : s).trim().toLowerCase().replace(/,/g, '');
    if (!s) return null;
    const m = s.match(/^(\d+(?:\.\d+)?)\s*([kmbt]?)$/);
    if (!m) return NaN;
    return Number(m[1]) * ({ '': 1, k: 1e3, m: 1e6, b: 1e9, t: 1e12 }[m[2]]);
  }
  function ago(ts) {
    if (!ts) return '–';
    const s = nowS() - ts;
    if (s < 60) return 'now';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 172800) return Math.floor(s / 3600) + 'h ago';
    return Math.floor(s / 86400) + 'd ago';
  }
  function tierIndex(name) {
    if (!name) return 0;
    const n = String(name).toLowerCase();
    const i = TIERS.findIndex((t) => n.startsWith(t.toLowerCase()));
    return i < 0 ? 0 : i;
  }
  function findDeep(obj, pred, depth = 0) {
    if (!obj || typeof obj !== 'object' || depth > 6) return undefined;
    for (const k of Object.keys(obj)) {
      const v = obj[k];
      const hit = pred(k, v, obj);
      if (hit !== undefined) return hit;
      if (v && typeof v === 'object') { const r = findDeep(v, pred, depth + 1); if (r !== undefined) return r; }
    }
    return undefined;
  }
  // personal stat by name — v1 {xantaken: 5} or v2 [{name:'xantaken', value:5}] / nested groups
  function stat(j, name) {
    const a = findDeep(j, (k, v) => (k === name && typeof v === 'number' ? v : undefined));
    if (a !== undefined) return a;
    const b = findDeep(j, (k, v, p) => (p && p.name === name && k === 'value' && typeof v === 'number' ? v : undefined));
    return b === undefined ? null : b;
  }

  // ───────────────────────── Torn API ─────────────────────────
  class ApiError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
  let lastCall = 0, apiCalls = 0, onWait = null;

  async function api(path, key) {
    key = key || cfg().apiKey;
    if (!key) throw new ApiError(2, 'No API key set — add it in Settings');
    for (let attempt = 0; attempt < 7; attempt++) {
      const wait = lastCall + API_GAP_MS - Date.now();
      if (wait > 0) await sleep(wait);
      lastCall = Date.now(); apiCalls++;
      const url = 'https://api.torn.com/' + path + (path.includes('?') ? '&' : '?') + 'key=' + encodeURIComponent(key) + '&comment=KrakenRecruiter';
      let j;
      try { const r = await fetch(url); j = await r.json(); }
      catch (e) { if (attempt < 3) { await sleep(3000 * (attempt + 1)); continue; } throw new ApiError(-1, 'Network error: ' + e.message); }
      if (j && j.error) {
        const code = j.error.code;
        if (code === 5 || code === 8 || code === 9 || code === 17) {
          const back = Math.min(60000, 8000 * Math.pow(1.6, attempt));
          if (onWait) onWait(back);
          await sleep(back); continue;
        }
        throw new ApiError(code, j.error.error || 'API error ' + code);
      }
      return j;
    }
    throw new ApiError(5, 'Too many requests — gave up after retries');
  }

  // FF Scouter (plain fetch; falls back to GM_xmlhttpRequest if the browser blocks it)
  let ffLast = 0;
  async function ffGet(path) {
    const key = cfg().ffKey || cfg().apiKey;
    if (!key) throw new Error('No key for FF Scouter');
    const wait = ffLast + FF_GAP_MS - Date.now(); if (wait > 0) await sleep(wait);
    ffLast = Date.now();
    const url = 'https://ffscouter.com/api/v1/' + path + (path.includes('?') ? '&' : '?') + 'key=' + encodeURIComponent(key);
    let d;
    try { const r = await fetch(url); d = await r.json(); }
    catch (e) {
      if (typeof GM_xmlhttpRequest !== 'function') throw new Error('FF Scouter unreachable');
      d = await new Promise((res, rej) => GM_xmlhttpRequest({ method: 'GET', url, onload: (r) => { try { res(JSON.parse(r.responseText)); } catch (x) { rej(new Error('FF Scouter bad reply')); } }, onerror: () => rej(new Error('FF Scouter unreachable')) }));
    }
    if (d && !Array.isArray(d) && d.error) {
      let e = String(d.error);
      if (d.code === 6 || /key/i.test(e)) e = "FF Scouter doesn't recognise this key. Sign up once at ffscouter.com with it, then try again.";
      throw new Error(e);
    }
    return d;
  }
  // estimated battle stats for a list of IDs → {id: {bs, human}} (null bs = no estimate)
  async function ffStats(list) {
    const out = {};
    for (let i = 0; i < list.length; i += 100) {
      const ch = list.slice(i, i + 100);
      const d = await ffGet('get-stats?targets=' + ch.join(','));
      const rows = Array.isArray(d) ? d : (d && (d.data || d.targets || d.results)) || [];
      ch.forEach((id) => { out[id] = { bs: null, human: '' }; });
      rows.forEach((r) => { const id = Number(r.player_id || r.id); if (id) out[id] = { bs: Number(r.bs_estimate) || null, human: r.bs_estimate_human || '' }; });
    }
    return out;
  }

  // ───────────────────────── keys ─────────────────────────
  function candidateKeys() {
    const out = [];
    const add = (k) => { if (k && /^[A-Za-z0-9]{16}$/.test(k) && /[A-Za-z]/.test(k) && /[0-9]/.test(k) && !out.includes(k)) out.push(k); };
    add('###PDA-APIKEY###');
    try {
      const re = /(?:^|[^A-Za-z0-9])([A-Za-z0-9]{16})(?=[^A-Za-z0-9]|$)/g;
      for (let i = 0; i < localStorage.length; i++) {
        const name = localStorage.key(i);
        if (!name || name.startsWith(PREFIX) || !/key|api|war|kraken|room|torn|boot|ff/i.test(name)) continue;
        const v = localStorage.getItem(name) || '';
        if (v.length > 50000) continue;
        let m; re.lastIndex = 0;
        while ((m = re.exec(v))) add(m[1]);
      }
    } catch (e) { /* ignore */ }
    return out.slice(0, 8);
  }
  async function verifyKey(key) {
    try {
      const j = await api('v2/user/basic', key);
      const name = findDeep(j, (k, v) => (k === 'name' && typeof v === 'string' ? v : undefined));
      const id = findDeep(j, (k, v) => (k === 'id' && typeof v === 'number' ? v : undefined));
      let fac = '';
      try { const f = await api('v2/faction/basic', key); fac = findDeep(f, (k, v) => (k === 'name' && typeof v === 'string' ? v : undefined)) || ''; } catch (e) { /* not in a faction */ }
      S.set('me', { name, id, fac });
      return { ok: true, name, id, fac };
    } catch (e) { return { ok: false, reason: e.message }; }
  }
  async function autoDetectKey() {
    const keys = candidateKeys();
    for (const k of keys) {
      setStatus('Checking key ' + maskKey(k) + '…');
      const v = await verifyKey(k);
      if (v.ok) { saveCfg({ apiKey: k }); return v; }
    }
    return { ok: false, reason: keys.length ? 'None of the keys stored on this device worked — paste yours below.' : 'No key found on this device — paste yours below.' };
  }

  // ───────────────────────── contacted log & caches ─────────────────────────
  const getLog = () => S.get('contacted', {});            // id → {n, s, t, note, lv}
  const saveLog = (l) => S.set('contacted', l);
  const STATUSES = ['Messaged', 'Replied', 'Joined', 'Declined', 'Skipped'];
  function setContact(id, patch) {
    const l = getLog(); l[id] = Object.assign({ s: 'Messaged', t: nowS() }, l[id] || {}, patch); saveLog(l);
  }
  function getCache(name) { return S.get(name, {}); }
  function putCache(name, map, max) {
    const k = Object.keys(map);
    if (k.length > max) k.sort((a, b) => (map[a].at || 0) - (map[b].at || 0)).slice(0, k.length - max).forEach((x) => delete map[x]);
    if (!S.set(name, map)) { // storage full: keep the newest half
      k.sort((a, b) => (map[a].at || 0) - (map[b].at || 0)).slice(0, Math.floor(k.length / 2)).forEach((x) => delete map[x]);
      S.set(name, map);
    }
  }

  // ───────────────────────── player detail ─────────────────────────
  function parseDetail(j, id) {
    const str = (key) => findDeep(j, (k, v) => (k === key && typeof v === 'string' ? v : undefined));
    const num = (key) => findDeep(j, (k, v) => (k === key && typeof v === 'number' ? v : undefined));
    const don = (() => {
      const st = findDeep(j, (k, v) => (k === 'donator_status' ? (v || '') : undefined));
      if (st !== undefined) return st ? 1 : 0;
      const d = findDeep(j, (k, v) => (k === 'donator' && (typeof v === 'number' || typeof v === 'boolean') ? v : undefined));
      return d === undefined ? null : d ? 1 : 0;
    })();
    const fac = findDeep(j, (k, v) => (k === 'faction' && v && typeof v === 'object' && !Array.isArray(v) ? v : undefined)) || {};
    const la = findDeep(j, (k, v) => (k === 'last_action' && v && typeof v === 'object' ? v : undefined)) || {};
    const st = findDeep(j, (k, v) => (k === 'status' && v && typeof v === 'object' && v.state !== undefined ? v : undefined)) || {};
    const fid = Number(fac.faction_id || fac.id || num('faction_id') || 0) || 0;
    return {
      id, at: Date.now(),
      n: str('name') || '', lv: num('level') || 0, rk: (typeof j.rank === 'string' ? j.rank : (j.profile && typeof j.profile.rank === 'string' ? j.profile.rank : str('rank'))) || '',
      age: num('age') || 0, don,
      fid, fn: fac.faction_name || (fid ? fac.name : '') || '', pos: fac.position || '', fd: fac.days_in_faction || 0,
      la: Number(la.timestamp || la.time) || 0, ls: la.status || '',
      st: st.state || '', sd: st.description || '',
      xan: stat(j.personalstats || j, 'xantaken'), ref: stat(j.personalstats || j, 'refills'),
      nw: stat(j.personalstats || j, 'networth'), aw: stat(j.personalstats || j, 'attackswon'), as: stat(j.personalstats || j, 'activestreak'),
    };
  }
  async function playerDetail(id) {
    const c = getCache('det'); const hit = c[id];
    if (hit && Date.now() - hit.at < DETAIL_TTL) return hit;
    let d;
    try { d = parseDetail(await api('user/' + id + '?selections=profile,personalstats'), id); }
    catch (e) {
      if (e.code === 2) throw e;
      // v1 gone or refused: v2 equivalents
      const p = await api('v2/user/' + id + '/profile');
      let f = {}; try { f = await api('v2/user/' + id + '/faction'); } catch (x) { /* ignore */ }
      let ps = {}; try { ps = await api('v2/user/' + id + '/personalstats?stat=xantaken,refills,networth,attackswon,activestreak'); } catch (x) { /* ignore */ }
      d = parseDetail(Object.assign({}, p, { faction: (f && f.faction) || undefined, personalstats: ps }), id);
    }
    c[id] = d; putCache('det', c, 2500);
    return d;
  }
  async function factionInfo(fid) {
    const c = getCache('fac'); const hit = c[fid];
    if (hit && Date.now() - hit.at < FAC_TTL) return hit;
    const j = await api('v2/faction/' + fid + '/basic');
    const rank = findDeep(j, (k, v) => (k === 'rank' && v && typeof v === 'object' ? v : undefined)) || {};
    const d = { at: Date.now(), n: findDeep(j, (k, v) => (k === 'name' && typeof v === 'string' ? v : undefined)) || '', tier: rank.name || 'Unranked', div: rank.division || 0,
      lvl: typeof rank.level === 'number' ? rank.level : null, mem: num0(findDeep(j, (k, v) => (k === 'members' && typeof v === 'number' ? v : undefined))) };
    c[fid] = Object.assign({}, hit || {}, d); putCache('fac', c, 600);
    return c[fid];
  }
  const tierLabel = (f) => (f ? f.tier + (f.div ? ' ' + (['', 'I', 'II', 'III'][f.div] || f.div) : '') : '');
  // compare factions by Torn's rank level when it's given, otherwise by tier only (Bronze < Silver < …)
  function rankOf(f) { return f && typeof f.lvl === 'number' && f.lvl > 0 ? { by: 'lvl', v: f.lvl } : { by: 'tier', v: tierIndex(f && f.tier) }; }
  function isLower(f, mine) {
    const a = rankOf(f), b = rankOf(mine);
    if (a.by === 'lvl' && b.by === 'lvl') return a.v < b.v;
    return tierIndex(f.tier) < tierIndex(mine.tier);
  }
  // the faction's most recent finished ranked war → {lost, end, opp} (null = none on record)
  const LOST_DAYS = 30;
  async function lastWar(fid) {
    const c = getCache('fac'); const hit = c[fid];
    if (hit && hit.lw !== undefined && Date.now() - (hit.lwAt || 0) < FAC_TTL) return hit.lw;
    let lw = null;
    try {
      const j = await api('v2/faction/' + fid + '/rankedwars?limit=5&sort=DESC');
      let rows = j.rankedwars || j.wars || findDeep(j, (k, v) => (Array.isArray(v) ? v : undefined)) || [];
      if (!Array.isArray(rows)) rows = Object.keys(rows).map((id) => Object.assign({ id }, rows[id]));
      const now = nowS();
      const w = rows.map((r) => r.war ? Object.assign({}, r, r.war) : r)
        .filter((r) => Number(r.end) > 0 && Number(r.end) <= now)
        .sort((a, b) => Number(b.end) - Number(a.end))[0];
      if (w) {
        let facs = w.factions || [];
        if (!Array.isArray(facs)) facs = Object.keys(facs).map((id) => Object.assign({ id: Number(id) }, facs[id]));
        const opp = facs.find((x) => Number(x.id || x.faction_id) !== Number(fid));
        const winner = Number(w.winner || (w.war && w.war.winner) || 0);
        lw = { lost: !!winner && winner !== Number(fid), end: Number(w.end), opp: opp ? opp.name || '' : '' };
      }
    } catch (e) { if (e.code === 2) throw e; lw = null; }
    const c2 = getCache('fac'); c2[fid] = Object.assign({}, c2[fid] || { at: 0 }, { lw, lwAt: Date.now() }); putCache('fac', c2, 600);
    return lw;
  }
  const recentLoss = (lw) => !!(lw && lw.lost && nowS() - lw.end < LOST_DAYS * 86400);
  async function myFaction() {
    const hit = S.get('myfac', null);
    if (hit && Date.now() - hit.at < FAC_TTL) return hit;
    const j = await api('v2/faction/basic');
    const rank = findDeep(j, (k, v) => (k === 'rank' && v && typeof v === 'object' ? v : undefined)) || {};
    const d = { at: Date.now(), fid: findDeep(j, (k, v) => (k === 'id' && typeof v === 'number' ? v : undefined)) || 0, n: findDeep(j, (k, v) => (k === 'name' && typeof v === 'string' ? v : undefined)) || '',
      tier: rank.name || 'Unranked', div: rank.division || 0, lvl: typeof rank.level === 'number' ? rank.level : null };
    S.set('myfac', d);
    return d;
  }
  // faction-based checks for a known faction ID (0 = factionless). Returns {why, f, lw}
  async function facCheck(fid, c, mine) {
    const ranked = c.factionMode === 'below' || c.factionMode === 'tier';
    if (!fid) {
      if (ranked && !c.allowFactionless) return { why: 'factionless' };
      if (c.lostMode === 'only') return { why: 'nolost' };
      return {};
    }
    if (c.factionMode === 'none') return { why: 'faction' };
    if (mine && mine.fid && fid === mine.fid) return { why: 'ours' };
    let f = null; try { f = await factionInfo(fid); } catch (e) { if (e.code === 2) throw e; }
    if (f && c.factionMode === 'below' && mine && !isLower(f, mine)) return { why: 'tier', f };
    if (f && c.factionMode === 'tier' && tierIndex(f.tier) > c.maxTier) return { why: 'tier', f };
    let lw = null;
    if (c.lostMode !== 'ignore') { lw = await lastWar(fid); if (c.lostMode === 'only' && !recentLoss(lw)) return { why: 'nolost', f, lw }; }
    return { f, lw };
  }
  const num0 = (v) => (typeof v === 'number' ? v : null);

  // ───────────────────────── candidate sources ─────────────────────────
  // Each source returns {next(): Promise<array|null>, label}. Array items: {id, n, lv, la, fid, rk, age, bs}
  function hofRows(j) {
    let rows = j.hof || j.halloffame || findDeep(j, (k, v) => (Array.isArray(v) ? v : undefined)) || [];
    if (!Array.isArray(rows)) rows = Object.values(rows);
    return rows.map((r) => ({ id: Number(r.id || r.player_id), n: r.username || r.name || '', lv: Number(r.level) || 0, la: Number(r.last_action) || 0,
      fid: Number(r.faction_id) || 0, rk: r.rank_name || '', age: Number(r.age_in_days) || 0, val: Number(r.value) || 0 })).filter((r) => r.id);
  }
  async function hofAt(cat, offset, limit) { return hofRows(await api('v2/torn/hof?cat=' + cat + '&limit=' + limit + '&offset=' + offset)); }

  // first offset in the level Hall of Fame where level <= maxLevel (list is highest first)
  async function levelStart(maxLevel) {
    if (maxLevel >= 100) return 0;
    const cache = S.get('lvlStart', {});
    const hit = cache[maxLevel];
    if (hit && Date.now() - hit.at < 3 * 86400000) return hit.o;
    setStatus('Finding level ' + maxLevel + ' in the Hall of Fame…');
    let lo = 0, hi = 1000;
    for (;;) { const r = await hofAt('level', hi, 1); if (!r.length || r[0].lv <= maxLevel) break; lo = hi; hi *= 2; if (hi > 5e7) break; }
    while (hi - lo > 50) { const mid = Math.floor((lo + hi) / 2); const r = await hofAt('level', mid, 1); if (r.length && r[0].lv > maxLevel) lo = mid; else hi = mid; }
    cache[maxLevel] = { o: lo, at: Date.now() }; S.set('lvlStart', cache);
    return lo;
  }

  // v2 ranked war list → [{id,start,end,winner,factions:[{id,name}]}]
  function warRows(j) {
    let raw = j.rankedwars || j.wars || findDeep(j, (k, v) => (Array.isArray(v) ? v : undefined)) || [];
    if (!Array.isArray(raw)) raw = Object.keys(raw).map((id) => Object.assign({ id: Number(id) }, raw[id]));
    return raw.map((w) => {
      const inner = w.war || w;
      let facs = w.factions || inner.factions || [];
      if (!Array.isArray(facs)) facs = Object.keys(facs).map((id) => Object.assign({ id: Number(id) }, facs[id]));
      return { id: Number(w.id || w.war_id), start: Number(inner.start) || 0, end: Number(inner.end) || 0, winner: Number(inner.winner != null ? inner.winner : w.winner) || 0,
        factions: facs.map((f) => ({ id: Number(f.id || f.faction_id), name: f.name || '' })) };
    }).filter((w) => w.start);
  }
  function memberRows(j, fid) {
    let m = j.members || []; if (!Array.isArray(m)) m = Object.keys(m).map((id) => Object.assign({ id: Number(id) }, m[id]));
    return m.map((x) => ({ id: Number(x.id || x.player_id), n: x.name || '', lv: Number(x.level) || 0, la: Number(x.last_action && (x.last_action.timestamp || x.last_action.time)) || 0,
      fid, pos: x.position || '', st: (x.status && x.status.state) || '', fd: Number(x.days_in_faction) || 0 })).filter((x) => x.id);
  }
  // remember a faction's last war result so lastWar() doesn't need its own call
  function noteWar(fid, lw) {
    const c = getCache('fac'); const cur = c[fid] || { at: 0 };
    if (cur.lw && cur.lw.end >= lw.end && Date.now() - (cur.lwAt || 0) < FAC_TTL) return;
    c[fid] = Object.assign({}, cur, { lw, lwAt: Date.now() }); putCache('fac', c, 600);
  }

  function makeSource(c, ctx) {
    if (c.source === 'losers') {
      const done = S.get('facDone', {}); // fid → when its members were last read
      const queue = [], queued = new Set();
      let to = null, finished = false, lastMin = Infinity;
      const cutoff = nowS() - LOST_DAYS * 86400;
      async function fill() {
        while (!queue.length && !finished) {
          setStatus('Reading recent ranked wars…');
          const rows = warRows(await api('v2/torn/rankedwars?limit=100&sort=DESC' + (to ? '&to=' + to : '')));
          if (!rows.length) { finished = true; break; }
          const minStart = Math.min(...rows.map((w) => w.start));
          if (minStart >= lastMin) { finished = true; } // paging stopped moving
          lastMin = minStart; to = minStart - 1;
          const now = nowS();
          rows.sort((a, b) => b.end - a.end).forEach((w) => {
            if (!w.end || w.end > now || !w.winner) return;      // still running / no result
            if (w.end < cutoff) return;
            w.factions.forEach((f) => {
              const opp = w.factions.find((x) => x.id !== f.id);
              const lost = f.id !== w.winner;
              noteWar(f.id, { lost, end: w.end, opp: opp ? opp.name : '' });
              if (!lost || queued.has(f.id)) return;
              queued.add(f.id);
              if (done[f.id] && Date.now() - done[f.id] < c.facRescanDays * 86400000) { ctx.bump('facSeen'); return; }
              queue.push({ fid: f.id, name: f.name, end: w.end, opp: opp ? opp.name : '' });
            });
          });
          if (rows.every((w) => w.end && w.end < cutoff)) finished = true;
        }
      }
      return {
        label: 'War losers',
        async next() {
          for (;;) {
            await fill();
            const L = queue.shift();
            if (!L) return null;
            if (ctx.stopped()) return null;
            // check the faction itself first: one call can rule out every member
            const fc = await facCheck(L.fid, c, ctx.mine);
            if (fc.why) { ctx.bump(fc.why === 'tier' ? 'facTier' : fc.why); continue; }
            setStatus('Reading members of ' + (L.name || 'faction ' + L.fid) + ' (lost ' + ago(L.end) + ')…');
            const rows = memberRows(await api('v2/faction/' + L.fid + '/members?striptags=true'), L.fid);
            done[L.fid] = Date.now();
            Object.keys(done).forEach((k) => { if (Date.now() - done[k] > 30 * 86400000) delete done[k]; });
            S.set('facDone', done);
            ctx.facs++;
            rows.forEach((r) => { r.fc = fc; });
            return rows;
          }
        },
      };
    }
    if (c.source === 'hof') {
      const curKey = 'cur_' + c.hofCat + '_' + (c.hofCat === 'level' ? c.minLevel + '_' + c.maxLevel : '');
      let offset = null, done = false;
      return {
        label: 'Hall of Fame (' + (HOF_CATS[c.hofCat] || c.hofCat) + ')',
        async next() {
          if (done) return null;
          if (offset == null) {
            const saved = S.get(curKey, null);
            offset = saved != null ? saved : (c.hofCat === 'level' ? await levelStart(c.maxLevel) : 0);
          }
          const rows = await hofAt(c.hofCat, offset, 100);
          if (!rows.length) { done = true; S.del(curKey); return null; }
          offset += rows.length; S.set(curKey, offset);
          if (c.hofCat === 'level' && rows[rows.length - 1].lv < c.minLevel) { done = true; S.del(curKey); } // past the bottom of the range: start over next time
          return rows;
        },
      };
    }
    if (c.source === 'ffs') {
      const lo = Math.max(1, c.minLevel), hi = Math.max(lo, c.maxLevel);
      const n = Math.min(8, Math.max(1, Math.ceil((hi - lo + 1) / 8)));
      const bands = []; for (let i = 0; i < n; i++) { const a = lo + Math.floor(i * (hi - lo + 1) / n), b = lo + Math.floor((i + 1) * (hi - lo + 1) / n) - 1; if (b >= a) bands.push([a, b]); }
      let i = 0;
      return {
        label: 'FF Scouter',
        async next() {
          if (i >= bands.length) return null;
          const [a, b] = bands[i++];
          const d = await ffGet('get-targets?minff=1&maxff=3&minlevel=' + a + '&maxlevel=' + b + '&inactiveonly=0&factionless=' + (c.factionMode === 'none' ? 1 : 0) + '&limit=50');
          return ((d && d.targets) || []).map((t) => ({ id: Number(t.player_id), n: t.name || '', lv: Number(t.level) || 0, la: Number(t.last_action) || 0, fid: c.factionMode === 'none' ? 0 : null, bs: Number(t.bs_estimate) || null, bsh: t.bs_estimate_human || '' })).filter((t) => t.id);
        },
      };
    }
    if (c.source === 'factions') {
      const list = ids(c.factionIds); let i = 0;
      return {
        label: 'Faction members',
        async next() {
          if (i >= list.length) return null;
          const fid = list[i++];
          setStatus('Reading members of faction ' + fid + '…');
          return memberRows(await api('v2/faction/' + fid + '/members?striptags=true'), fid);
        },
      };
    }
    const list = ids(c.pasteIds); let i = 0;
    return { label: 'Pasted IDs', async next() { if (i >= list.length) return null; const ch = list.slice(i, i + 50); i += 50; return ch.map((id) => ({ id })); } };
  }

  // ───────────────────────── filters ─────────────────────────
  const LEADER = /^(leader|co-leader)$/i;
  // quick checks on what the source already told us (no API cost). Unknown values pass.
  const BUSY = /hospital|jail|travel|abroad|federal/i;
  function preCheck(p, c, log, seen) {
    if (c.hideContacted && log && log[p.id]) return 'contacted';
    if (seen && c.hideSeenDays && seen[p.id] && nowS() - seen[p.id] < c.hideSeenDays * 86400) return 'seen';
    if (c.skipBusy && p.st && BUSY.test(p.st)) return 'busy';
    if (p.lv && (p.lv < c.minLevel || p.lv > c.maxLevel)) return 'level';
    if (c.activeHours && p.la && nowS() - p.la > c.activeHours * 3600) return 'inactive';
    if (c.minAgeDays && p.age && p.age < c.minAgeDays) return 'age';
    if (c.factionMode === 'none' && p.fid) return 'faction';
    if (c.skipLeaders && p.pos && LEADER.test(p.pos)) return 'leader';
    return null;
  }
  function statsCheck(bs, c) {
    const mn = parseBig(c.minStats), mx = parseBig(c.maxStats);
    if (mn == null && mx == null) return null;
    if (bs == null) return c.keepUnknownStats ? null : 'nostats';
    if (mn != null && !isNaN(mn) && bs < mn) return 'stats';
    if (mx != null && !isNaN(mx) && bs > mx) return 'stats';
    return null;
  }
  function detailCheck(d, c) {
    const pre = preCheck({ id: d.id, lv: d.lv, la: d.la, age: d.age, fid: d.fid, pos: d.pos, st: d.st }, c, null, null);
    if (pre) return pre;
    if (c.needDonator && d.don === 0) return 'donator';
    if (c.minXanPerDay > 0) { const x = xanPerDay(d); if (x != null && x < c.minXanPerDay) return 'xanax'; }
    return null;
  }
  const xanPerDay = (d) => (d.xan == null || !d.age ? null : d.xan / Math.max(1, d.age));

  // ───────────────────────── scan ─────────────────────────
  let scanning = false, stopReq = false;
  const R = { list: [], meta: null };
  const saveResults = () => { S.set('results', R.list.filter((r) => !r.pend).slice(0, 300)); S.set('resultsMeta', R.meta); };
  const REJECT_LABEL = { contacted: 'already contacted', level: 'level', inactive: 'inactive', age: 'account age', rank: 'rank', faction: 'in a faction', leader: 'faction leaders', nostats: 'no stat estimate', stats: 'stats', donator: 'not Donator', xanax: 'low Xanax', tier: 'faction ranked too high', facTier: 'whole factions ranked too high', facSeen: 'factions read recently', seen: 'shown recently', busy: 'hospital/jail/travelling', ours: 'our own faction', factionless: 'factionless', nolost: 'faction didn\'t just lose', error: 'lookup failed' };

  async function runScan(fresh) {
    if (scanning) return;
    const c = cfg();
    if (!c.apiKey) { tab = 'settings'; render(); setStatus('Add your API key first.'); return; }
    const mn = parseBig(c.minStats), mx = parseBig(c.maxStats);
    if ((mn != null && isNaN(mn)) || (mx != null && isNaN(mx))) { setStatus('Stats must look like 500k, 25m or 1.5b'); return; }
    if (c.source === 'factions' && !ids(c.factionIds).length) { setStatus('Enter at least one faction ID.'); return; }
    if (c.source === 'ids' && !ids(c.pasteIds).length) { setStatus('Paste at least one player ID.'); return; }
    const wantStats = mn != null || mx != null;
    scanning = true; stopReq = false; apiCalls = 0;
    if (fresh) { R.list = []; }
    R.meta = { at: nowS(), src: SOURCES[c.source], rej: {}, looked: 0, seen: 0 };
    tab = 'results'; render(); refreshIcon();
    const rej = R.meta.rej, bump = (k) => { rej[k] = (rej[k] || 0) + 1; };
    const have = new Set(R.list.map((r) => r.id));
    onWait = (ms) => setStatus('Torn asked us to slow down — waiting ' + Math.round(ms / 1000) + 's…');
    let mine = null;
    if (c.factionMode === 'below') {
      try { mine = await myFaction(); } catch (e) { mine = null; }
      if (!mine || !mine.fid) { scanning = false; setStatus('Couldn\'t read your faction\'s rank — check your key, or pick another faction option.'); render(); return; }
    }
    const ctx = { mine, bump, facs: 0, stopped: () => stopReq };
    const src = makeSource(c, ctx);
    const cap = c.untilFound ? UNTIL_CAP : c.maxLookups;
    const startCount = R.list.length, found = () => R.list.length - startCount;
    const seen = S.get('seen', {});
    let emptyPages = 0;
    const show = () => { saveResults(); if (tab === 'results') renderBody(); refreshIcon(); };
    try {
      while (!stopReq && found() < c.maxResults && R.meta.looked < cap) {
        setStatus('Fetching candidates from ' + src.label + '…');
        let batch = await src.next();
        if (!batch) break;
        const log = getLog();
        batch = batch.filter((p) => { if (have.has(p.id)) return false; const r = preCheck(p, c, log, seen); if (r) { bump(r); return false; } return true; });
        R.meta.seen += batch.length;
        if (!batch.length) {
          // pages where nobody passes are cheap but can go on a long way — cap them
          if (++emptyPages >= 40) { setStatus('40 pages in a row had nobody matching — try looser filters.'); break; }
          continue;
        }
        emptyPages = 0;
        // battle stat estimates for the whole batch in one FF Scouter call (shown on every card)
        const need = batch.filter((p) => p.bs === undefined).map((p) => p.id);
        if (need.length) {
          setStatus('Getting stat estimates for ' + need.length + ' players…');
          try { const st = await ffStats(need); batch.forEach((p) => { if (st[p.id]) { p.bs = st[p.id].bs; p.bsh = st[p.id].human; } }); }
          catch (e) { if (wantStats) { setStatus('FF Scouter: ' + e.message); stopReq = true; break; } }
        }
        batch = batch.filter((p) => { const r = statsCheck(p.bs == null ? null : p.bs, c); if (r) { bump(r); return false; } return true; });
        // best-looking first: highest estimate, then most recently active
        batch.sort((x, y) => (y.bs || 0) - (x.bs || 0) || (y.la || 0) - (x.la || 0));
        for (const p of batch) {
          if (stopReq || found() >= c.maxResults || R.meta.looked >= cap) break;
          // faction known from the source: check it before spending a player look-up
          let fc = p.fc || null;
          if (!fc && p.fid != null && (c.factionMode !== 'any' || c.lostMode === 'only')) {
            fc = await facCheck(p.fid, c, mine);
            if (fc.why) { bump(fc.why); continue; }
          }
          // show the card straight away; Donator / Xanax etc. fill in once the look-up is back
          const f0 = fc && fc.f, lw0 = fc && fc.lw;
          const row = { id: p.id, n: p.n || '', lv: p.lv || 0, la: p.la || 0, fid: p.fid || 0, pos: p.pos || '', fd: p.fd || 0, st: p.st || '', age: p.age || 0,
            bs: p.bs == null ? null : p.bs, bsh: p.bsh || '', fn: (f0 && f0.n) || '', ftier: tierLabel(f0), don: null, xan: null, pend: 1,
            lost: recentLoss(lw0) ? 1 : 0, lwEnd: lw0 ? lw0.end : 0, lwOpp: lw0 ? lw0.opp : '', lwRes: lw0 ? (lw0.lost ? 'L' : 'W') : '' };
          R.list.push(row); have.add(row.id); show();
          R.meta.looked++;
          setStatus('Checking ' + (p.n || '#' + p.id) + ' — ' + (found() - 1) + ' found so far · ' + R.meta.looked + ' looked up' + (ctx.facs ? ' · ' + ctx.facs + ' factions' : ''));
          const drop = (why) => { bump(why); const i = R.list.indexOf(row); if (i >= 0) R.list.splice(i, 1); show(); };
          let d;
          try { d = await playerDetail(p.id); } catch (e) { if (e.code === 2) { drop('error'); throw e; } drop('error'); continue; }
          const why = detailCheck(d, c);
          if (why) { drop(why); continue; }
          if (!fc || p.fid !== d.fid) fc = await facCheck(d.fid, c, mine);
          if (fc.why) { drop(fc.why); continue; }
          let f = fc.f || null;
          if (d.fid && !f) { try { f = await factionInfo(d.fid); } catch (e) { /* show without */ } }
          const lw = fc.lw || null;
          Object.assign(row, d, { bs: row.bs, bsh: row.bsh, ftier: tierLabel(f), fn: d.fn || (f && f.n) || '', pend: 0,
            lost: recentLoss(lw) ? 1 : 0, lwEnd: lw ? lw.end : 0, lwOpp: lw ? lw.opp : '', lwRes: lw ? (lw.lost ? 'L' : 'W') : '' });
          delete row.pend;
          seen[row.id] = nowS();
          show();
        }
      }
      // keep the seen list tidy
      const keepS = nowS() - 60 * 86400; Object.keys(seen).forEach((k) => { if (seen[k] < keepS) delete seen[k]; });
      S.set('seen', seen);
      const reason = stopReq ? 'Stopped.' : found() >= c.maxResults ? 'Found ' + found() + ' new.' : R.meta.looked >= cap ? 'Hit the look-up limit (' + cap + ').' : src.label + ' has no one else matching right now.';
      setStatus(reason + ' ' + R.list.length + ' candidate' + (R.list.length === 1 ? '' : 's') + ' • ' + apiCalls + ' Torn calls');
    } catch (e) {
      setStatus('Scan stopped: ' + e.message);
    } finally {
      S.set('seen', S.get('seen', {}));
      R.list = R.list.filter((r) => !r.pend); // a stopped look-up leaves no half-filled card
      scanning = false; onWait = null; saveResults(); render(); refreshIcon();
    }
  }

  function sorted(list) {
    const c = cfg(), k = c.sortBy;
    const val = (r) => k === 'stats' ? (r.bs || 0) : k === 'xan' ? (xanPerDay(r) || 0) : k === 'level' ? r.lv : k === 'active' ? r.la : k === 'age' ? r.age : 0;
    const lostFirst = c.lostMode !== 'ignore';
    return list.slice().sort((a, b) => (lostFirst ? (b.lost || 0) - (a.lost || 0) : 0) || val(b) - val(a));
  }

  // ───────────────────────── messaging ─────────────────────────
  function fillTemplate(t, r) {
    const me = S.get('me', {}) || {};
    return String(t || '').replace(/\{(\w+)\}/g, (m, k) => ({ name: r.n, level: r.lv, faction: r.fn || 'no faction', myfaction: me.fac || 'our faction', me: me.name || '' }[k] ?? m));
  }
  function messagePlayer(r) {
    const c = cfg();
    const subject = fillTemplate(c.subject, r), body = fillTemplate(c.body, r);
    S.set('pending', { id: r.id, subject, body, at: Date.now() });
    try { navigator.clipboard.writeText(body).catch(() => {}); } catch (e) { /* not allowed here */ } // backup if the box can't be filled
    setContact(r.id, { n: r.n, lv: r.lv, s: 'Messaged', t: nowS() });
    const url = 'https://www.torn.com/messages.php#/p=compose&XID=' + r.id;
    const w = window.open(url, '_blank');
    if (!w) location.href = url;
    toast('Opening a message to ' + r.n + ' — check it, then press Send');
    render();
  }
  // on Torn's compose page: fill in the pending message (never presses Send)
  function setField(el, v) {
    if (!el) return false;
    if (el.isContentEditable) { el.focus(); el.innerHTML = esc(v).replace(/\n/g, '<br>'); el.dispatchEvent(new Event('input', { bubbles: true })); return true; }
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value').set; setter.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  function composeFill() {
    if (!/messages\.php/.test(location.pathname) || !/compose/i.test(location.hash)) return;
    const p = S.get('pending', null);
    if (!p || Date.now() - p.at > 15 * 60000) return;
    const m = location.hash.match(/XID=(\d+)/i); if (m && Number(m[1]) !== p.id) return;
    let tries = 0;
    const iv = setInterval(() => {
      if (++tries > 40) { clearInterval(iv); toast('Couldn\'t find the message box — the message is copied, just paste it.', 6000); return; }
      const subj = document.querySelector('input[name="subject"], input#subject, input[placeholder*="ubject" i], .subject input');
      let body = document.querySelector('textarea[name="message"], textarea#message, textarea.mail-body, form textarea');
      if (!body) {
        const fr = document.querySelector('iframe[id*="mce" i], .tox-edit-area iframe, .mce-edit-area iframe');
        try { if (fr && fr.contentDocument && fr.contentDocument.body) body = fr.contentDocument.body; } catch (e) { /* cross-origin */ }
      }
      if (!body) body = document.querySelector('[contenteditable="true"]');
      if (!subj && !body) return;
      clearInterval(iv);
      if (subj && !subj.value) setField(subj, p.subject);
      if (body && !(body.value || body.textContent || '').trim()) {
        if (body.tagName === 'BODY') { body.innerHTML = esc(p.body).replace(/\n/g, '<br>'); } else setField(body, p.body);
      }
      S.del('pending');
      toast('🧲 Message filled in — check it, then press Send', 6000);
    }, 500);
  }

  // ───────────────────────── UI ─────────────────────────
  const CSS = `
  #kr-icon{position:fixed;z-index:2147483646;width:46px;height:46px;border-radius:50%;background:#14181f;border:2px solid #2e86c1;
    display:flex;align-items:center;justify-content:center;font-size:22px;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.6);user-select:none;touch-action:none}
  #kr-icon.kr-docked{border-width:1px;box-shadow:0 0 5px rgba(46,134,193,.5)}
  #kr-icon .kr-badge{position:absolute;top:-6px;right:-6px;background:#2e86c1;color:#fff;font:bold 11px/18px Arial;min-width:18px;height:18px;border-radius:9px;text-align:center;padding:0 4px}
  #kr-icon.kr-busy{animation:krp 1.2s infinite}@keyframes krp{50%{box-shadow:0 0 12px #2e86c1}}
  #kr-panel{position:fixed;z-index:2147483647;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,96vw);height:min(88vh,780px);
    background:#14181f;color:#e6e6e6;border:1px solid #2c3340;border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.7);display:flex;flex-direction:column;font:13px Arial,sans-serif}
  #kr-panel *{box-sizing:border-box}
  #kr-head{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#0d1015;border-bottom:1px solid #2c3340;border-radius:10px 10px 0 0;cursor:move}
  #kr-head b{font-size:15px;flex:1}#kr-head small{color:#8a93a3}
  .kr-x{background:none;border:none;color:#e6e6e6;font-size:20px;cursor:pointer;padding:0 4px}
  #kr-tabs{display:flex;border-bottom:1px solid #2c3340}
  #kr-tabs button{flex:1;background:none;border:none;color:#8a93a3;padding:9px 0;font-weight:bold;cursor:pointer;border-bottom:2px solid transparent}
  #kr-tabs button.on{color:#fff;border-bottom-color:#2e86c1}
  #kr-status{padding:6px 12px;color:#9fb3c8;font-size:12px;border-bottom:1px solid #222833;min-height:26px}
  #kr-body{flex:1;overflow:auto;padding:10px 12px}
  .kr-btn{background:#232a36;color:#e6e6e6;border:1px solid #39424f;border-radius:6px;padding:7px 11px;cursor:pointer;font-weight:bold}
  .kr-btn.blue{background:#1b4f72;border-color:#2e86c1}.kr-btn.red{background:#7d1f17;border-color:#c0392b}.kr-btn:disabled{opacity:.5}
  .kr-btn.sm{padding:4px 8px;font-size:12px}
  .kr-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:8px 0}
  .kr-h{font-weight:bold;color:#5dade2;margin:14px 0 4px;text-transform:uppercase;font-size:11px;letter-spacing:.5px}
  .kr-set{display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid #222833;gap:10px}
  .kr-set label{flex:1}.kr-set small{display:block;color:#8a93a3}
  .kr-set input[type=text],.kr-set input[type=number],.kr-set input[type=password],.kr-set select{background:#0d1015;color:#e6e6e6;border:1px solid #39424f;border-radius:5px;padding:6px;width:120px}
  .kr-set .pair{display:flex;gap:4px;align-items:center}.kr-set .pair input{width:70px}
  #kr-panel textarea{background:#0d1015;color:#e6e6e6;border:1px solid #39424f;border-radius:5px;padding:6px;width:100%;font:12px Arial}
  #kr-panel input.wide{width:100%}
  .kr-sw{position:relative;width:44px;height:24px;flex:0 0 44px;cursor:pointer}
  .kr-sw input{display:none}.kr-sw span{position:absolute;inset:0;background:#7d1f17;border-radius:12px;transition:.2s}
  .kr-sw span:before{content:'';position:absolute;width:18px;height:18px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.2s}
  .kr-sw input:checked+span{background:#1e8449}.kr-sw input:checked+span:before{transform:translateX(20px)}
  .kr-card{background:#1b212b;border-left:4px solid #2e86c1;border-radius:6px;padding:8px 10px;margin-bottom:7px}
  .kr-card.done{border-left-color:#5d6d7e;opacity:.75}
  .kr-card .top{display:flex;gap:6px;align-items:baseline}
  .kr-card a.nm{font-weight:bold;color:#fff;text-decoration:underline dotted}
  .kr-card .bs{margin-left:auto;font-weight:bold;color:#58d68d;white-space:nowrap}
  .kr-card .meta{color:#9aa4b4;font-size:12px;margin-top:3px;line-height:1.55}
  .kr-tag{display:inline-block;font-size:11px;padding:1px 6px;border-radius:4px;margin:3px 4px 0 0;background:#2f3a4a;color:#b9c7d8}
  .kr-tag.ok{background:#1d4a2e;color:#a9e8bf}.kr-tag.bad{background:#5a1d17;color:#ffb3a8}
  .kr-muted{color:#8a93a3;font-size:12px}
  .kr-toast{position:fixed;z-index:2147483647;left:50%;bottom:70px;transform:translateX(-50%);background:#0d1015;color:#fff;border:1px solid #2e86c1;
    padding:10px 14px;border-radius:8px;font:13px Arial;box-shadow:0 4px 14px rgba(0,0,0,.6);max-width:90vw}
  .kr-chips{display:flex;gap:5px;flex-wrap:wrap;margin:4px 0}
  .kr-chip{padding:6px 11px;border-radius:14px;background:#232a36;border:1px solid #39424f;color:#e6e6e6;cursor:pointer;font:bold 12px Arial;-webkit-appearance:none;appearance:none;touch-action:manipulation}
  .kr-chip.on{background:#2e86c1;border-color:#2e86c1;color:#fff}
  `;

  let tab = 'search', statusText = '';
  function toast(msg, ms) { const t = document.createElement('div'); t.className = 'kr-toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), ms || 3500); }
  function setStatus(s) { statusText = s; const el = document.getElementById('kr-status'); if (el) el.textContent = s; }
  const panelOpen = () => !!document.getElementById('kr-panel');

  function makeDraggable(el, handle, storeKey, onTap) {
    let sx, sy, ox, oy, moved = false, down = false;
    const start = (x, y) => { down = true; moved = false; sx = x; sy = y; const r = el.getBoundingClientRect(); ox = r.left; oy = r.top; };
    const move = (x, y, e) => {
      if (!down || el.classList.contains('kr-docked')) return;
      if (Math.abs(x - sx) + Math.abs(y - sy) > 6) moved = true;
      if (!moved) return;
      e && e.preventDefault();
      el.style.transform = 'none';
      el.style.left = Math.max(0, Math.min(window.innerWidth - 40, ox + x - sx)) + 'px';
      el.style.top = Math.max(0, Math.min(window.innerHeight - 40, oy + y - sy)) + 'px';
      el.style.right = el.style.bottom = '';
    };
    const end = (e) => {
      if (!down) return; down = false;
      if (moved) { if (storeKey) S.set(storeKey, { l: el.style.left, t: el.style.top }); }
      else if (onTap) { if (e && e.type === 'touchend' && e.cancelable) e.preventDefault(); onTap(); }
    };
    handle.addEventListener('mousedown', (e) => { if (e.target.closest('button,input,select,textarea,a')) return; start(e.clientX, e.clientY); });
    window.addEventListener('mousemove', (e) => move(e.clientX, e.clientY, e));
    window.addEventListener('mouseup', end);
    handle.addEventListener('touchstart', (e) => { if (e.target.closest('button,input,select,textarea,a')) return; const t = e.touches[0]; start(t.clientX, t.clientY); }, { passive: true });
    handle.addEventListener('touchmove', (e) => { const t = e.touches[0]; move(t.clientX, t.clientY, e); }, { passive: false });
    handle.addEventListener('touchend', end, { passive: false });
  }

  function buildIcon() {
    if (document.getElementById('kr-icon')) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const ic = document.createElement('div'); ic.id = 'kr-icon'; ic.title = 'Kraken Recruiter';
    ic.innerHTML = '🧲<span class="kr-badge" style="display:none"></span>';
    floatIcon(ic); document.body.appendChild(ic);
    let lastToggle = 0;
    makeDraggable(ic, ic, 'iconPos', () => { if (Date.now() - lastToggle < 600) return; lastToggle = Date.now(); if (panelOpen()) closePanel(); else openPanel(); });
    ['click', 'mousedown', 'touchstart', 'touchend', 'pointerdown'].forEach((ev) => ic.addEventListener(ev, (e) => e.stopPropagation()));
    refreshIcon(); applyDock();
    let raf = 0;
    window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; applyDock(); }); }, { passive: true });
    window.addEventListener('resize', () => applyDock());
    setInterval(applyDock, 700);
  }
  function floatIcon(ic) {
    const pos = S.get('iconPos', null);
    ic.style.width = ic.style.height = ic.style.fontSize = '';
    if (pos) { ic.style.left = pos.l; ic.style.top = pos.t; ic.style.right = ic.style.bottom = ''; }
    else { ic.style.left = ic.style.top = ''; ic.style.right = '12px'; ic.style.bottom = '210px'; }
  }
  // Dock in Torn's top bar to the right of War Room / Boot Bot, same method as Boot Bot
  function dockSpot() {
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const logos = Array.from(document.querySelectorAll('[class*="logo" i], [id*="logo" i], a[href="/index.php"], a[href="https://www.torn.com/index.php"]'))
      .filter((el) => !el.closest('#kr-icon, #kr-panel, #bb-icon, #bb-panel, [id^="tws-"], [class*="tws-"]'));
    for (const logo of logos) {
      const r = logo.getBoundingClientRect();
      if (r.width < 40 || r.height < 15 || r.height > 120 || r.left > vw * 0.4) continue;
      if (r.top + window.scrollY > 400) continue;
      let bar = logo.parentElement;
      while (bar && bar !== document.body) {
        const b0 = bar.getBoundingClientRect();
        if (b0.width >= vw * 0.9 && b0.height >= r.height * 0.8 && b0.height <= Math.max(r.height * 2.2, 90)) break;
        bar = bar.parentElement;
      }
      if (!bar || bar === document.body) continue;
      const br = bar.getBoundingClientRect();
      let leftEdge = r.right, rightEdge = br.right;
      bar.querySelectorAll('*').forEach((el) => {
        const er = el.getBoundingClientRect();
        if (!er.width || !er.height || er.width > br.width * 0.5 || er.bottom <= br.top || er.top >= br.bottom) return;
        if (er.left + er.width / 2 < br.left + br.width * 0.45) leftEdge = Math.max(leftEdge, er.right);
        else rightEdge = Math.min(rightEdge, er.left);
      });
      const size = Math.round(Math.max(26, Math.min(36, br.height - 4)));
      const top = br.top + (br.height - size) / 2;
      let left = leftEdge + 14;
      ['#tws-panel.tws-mini-dock', '#bb-icon.bb-docked'].forEach((sel) => {
        const o = document.querySelector(sel);
        if (o) { const or = o.getBoundingClientRect(); if (or.width && Math.abs((or.top + or.height / 2) - (top + size / 2)) < size) left = Math.max(left, or.right + 10); }
      });
      if (typeof document.elementsFromPoint === 'function') {
        for (let tries = 0; tries < 6; tries++) {
          let blockRight = 0;
          [[0.1, 0.5], [0.5, 0.5], [0.9, 0.5], [0.5, 0.15], [0.5, 0.85]].forEach(([fx, fy]) => {
            const x = left + size * fx, y = top + size * fy;
            if (x < 0 || y < 0 || x >= vw || y >= window.innerHeight) return;
            document.elementsFromPoint(x, y).forEach((el) => {
              if (el === bar || el.contains(bar) || el.closest('#kr-icon, #kr-panel')) return;
              const er = el.getBoundingClientRect();
              if (er.width < 6 || er.width > 160 || er.height > 100) return;
              blockRight = Math.max(blockRight, er.right);
            });
          });
          if (!blockRight) break;
          left = blockRight + 10;
        }
      }
      if (left + size > rightEdge - 6) continue;
      return { left, top, size };
    }
    return null;
  }
  let docked = false;
  function applyDock() {
    const ic = document.getElementById('kr-icon'); if (!ic) return;
    const spot = cfg().dockIcon ? dockSpot() : null;
    if (spot) {
      ic.classList.add('kr-docked'); ic.style.right = ic.style.bottom = '';
      ic.style.width = ic.style.height = spot.size + 'px'; ic.style.fontSize = Math.round(spot.size * 0.5) + 'px';
      ic.style.left = Math.round(spot.left) + 'px'; ic.style.top = Math.round(spot.top) + 'px';
      docked = true;
    } else if (docked) { docked = false; ic.classList.remove('kr-docked'); floatIcon(ic); }
  }
  function refreshIcon() {
    const ic = document.getElementById('kr-icon'); if (!ic) return;
    const b = ic.querySelector('.kr-badge'); const log = getLog();
    const n = R.list.filter((r) => !log[r.id]).length;
    if (n) { b.style.display = ''; b.textContent = n; } else b.style.display = 'none';
    ic.classList.toggle('kr-busy', scanning);
  }

  function openPanel() {
    if (panelOpen()) return;
    const p = document.createElement('div'); p.id = 'kr-panel';
    p.innerHTML = `<div id="kr-head"><b>🧲 Kraken Recruiter</b><small>v${VERSION}</small><button class="kr-x" data-a="close" title="Minimise">–</button></div>
      <div id="kr-tabs"><button data-t="search">Search</button><button data-t="results">Results</button><button data-t="contacted">Contacted</button><button data-t="settings">Settings</button></div>
      <div id="kr-status"></div><div id="kr-body"></div>`;
    document.body.appendChild(p);
    const pos = S.get('panelPos', null);
    if (pos && window.innerWidth > 700) { p.style.transform = 'none'; p.style.left = pos.l; p.style.top = pos.t; }
    makeDraggable(p, p.querySelector('#kr-head'), 'panelPos');
    p.addEventListener('click', onClick);
    p.addEventListener('change', onChange);
    // keep taps inside the panel away from Torn's own page handlers (they were swallowing some taps on phones)
    ['click', 'mousedown', 'touchstart', 'touchend', 'pointerdown', 'pointerup'].forEach((ev) => p.addEventListener(ev, (e) => e.stopPropagation()));
    if (!cfg().apiKey) tab = 'settings';
    render();
  }
  function closePanel() { const p = document.getElementById('kr-panel'); if (p) p.remove(); }

  function render() {
    const p = document.getElementById('kr-panel'); if (!p) return;
    p.querySelectorAll('#kr-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
    const cnt = R.list.length; p.querySelector('[data-t="results"]').textContent = 'Results' + (cnt ? ' (' + cnt + ')' : '');
    document.getElementById('kr-status').textContent = statusText;
    renderBody();
  }
  function renderBody() {
    const body = document.getElementById('kr-body'); if (!body) return;
    const top = body.scrollTop;
    body.innerHTML = tab === 'search' ? searchHTML() : tab === 'results' ? resultsHTML() : tab === 'contacted' ? contactedHTML() : settingsHTML();
    body.scrollTop = top;
  }

  const sw = (k, on) => `<label class="kr-sw"><input type="checkbox" data-k="${k}"${on ? ' checked' : ''}><span></span></label>`;
  const num = (k, v, w) => `<input type="number" data-k="${k}" value="${esc(v)}" min="0"${w ? ' style="width:' + w + 'px"' : ''}>`;
  const txt = (k, v, ph) => `<input type="text" data-k="${k}" value="${esc(v)}" placeholder="${esc(ph || '')}" autocomplete="off" autocapitalize="off" spellcheck="false">`;
  const sel = (k, opts, v) => `<select data-k="${k}">${Object.keys(opts).map((o) => `<option value="${esc(o)}"${String(o) === String(v) ? ' selected' : ''}>${esc(opts[o])}</option>`).join('')}</select>`;
  const arrOpts = (a) => a.reduce((o, x, i) => (o[i] = x, o), {});

  function searchHTML() {
    const c = cfg();
    const srcHelp = {
      losers: 'Finds factions that lost a ranked war in the last ' + LOST_DAYS + ' days (most recent first), checks each faction\'s rank once, then reads all its members in one go. Each search moves on to factions you haven\'t read yet.',
      hof: 'Reads Torn\'s Hall of Fame 100 players at a time. Each new search carries on where the last one stopped, so you keep seeing fresh names.',
      ffs: 'Asks FF Scouter for players in your level range (people roughly your strength or weaker). Needs your key registered at ffscouter.com.',
      factions: 'Checks every member of the factions you list — handy for small or dying factions.',
      ids: 'Checks the exact players you paste (IDs or profile links).',
    }[c.source];
    const activeOpts = { 0: 'Any time', 1: '1 hour', 6: '6 hours', 24: '24 hours', 72: '3 days', 168: '7 days' };
    return `
      <div class="kr-h">Where to look</div>
      <div class="kr-chips">${Object.keys(SOURCES).map((s) => `<button type="button" class="kr-chip${c.source === s ? ' on' : ''}" data-src="${s}">${SOURCES[s]}</button>`).join('')}</div>
      <div class="kr-muted">${srcHelp}</div>
      ${c.source === 'hof' ? `<div class="kr-set"><label>Hall of Fame list<small>Level works best with the level filter</small></label>${sel('hofCat', HOF_CATS, c.hofCat)}</div>` : ''}
      ${c.source === 'factions' ? `<div style="margin-top:6px"><textarea data-k="factionIds" rows="2" placeholder="Faction IDs, e.g. 12345, 67890">${esc(c.factionIds)}</textarea></div>` : ''}
      ${c.source === 'ids' ? `<div style="margin-top:6px"><textarea data-k="pasteIds" rows="3" placeholder="Player IDs or profile links">${esc(c.pasteIds)}</textarea></div>` : ''}

      <div class="kr-h">Player</div>
      <div class="kr-set"><label>Level</label><span class="pair">${num('minLevel', c.minLevel)}<span>to</span>${num('maxLevel', c.maxLevel)}</span></div>
      <div class="kr-set"><label>Battle stats (estimate)<small>e.g. 50m to 1.5b — blank = any. From FF Scouter</small></label><span class="pair">${txt('minStats', c.minStats, 'min')}${txt('maxStats', c.maxStats, 'max')}</span></div>
      <div class="kr-set"><label>Keep players with no estimate</label>${sw('keepUnknownStats', c.keepUnknownStats)}</div>
      <div class="kr-set"><label>Last action within</label>${sel('activeHours', activeOpts, c.activeHours)}</div>
      <div class="kr-set"><label>Account age at least (days)<small>0 = any</small></label>${num('minAgeDays', c.minAgeDays)}</div>
      <div class="kr-set"><label>Donator only<small>Donator pack or subscriber</small></label>${sw('needDonator', c.needDonator)}</div>
      <div class="kr-set"><label>Xanax per day at least<small>Lifetime Xanax ÷ account age. 0 = off</small></label><input type="number" step="0.1" min="0" data-k="minXanPerDay" value="${esc(c.minXanPerDay)}"></div>

      <div class="kr-h">Current faction</div>
      <div class="kr-chips">${[['below', 'Ranked below ours'], ['tier', 'Up to a tier…'], ['none', 'Factionless only'], ['any', 'Any']].map(([v, l]) => `<button type="button" class="kr-chip${c.factionMode === v ? ' on' : ''}" data-fm="${v}">${l}</button>`).join('')}</div>
      ${c.factionMode === 'below' ? `<div class="kr-muted">${(() => { const m = S.get('myfac', null); return m && m.n ? 'Your faction: <b>' + esc(m.n) + '</b> — ' + esc(tierLabel(m)) + '. Only players in lower-ranked factions are shown.' : 'Reads your faction\'s ranked war rank (e.g. Gold II) when you search, and only shows players in factions ranked below it.'; })()}</div>` : ''}
      ${c.factionMode === 'tier' ? `<div class="kr-set"><label>Highest ranked-war tier</label>${sel('maxTier', arrOpts(TIERS), c.maxTier)}</div>` : ''}
      ${c.factionMode === 'below' || c.factionMode === 'tier' ? `<div class="kr-set"><label>Include factionless players</label>${sw('allowFactionless', c.allowFactionless)}</div>` : ''}
      <div class="kr-set"><label>Factions that lost their last war<small>Ranked war lost in the last ${LOST_DAYS} days — often unhappy members. Uses 1 extra call per faction</small></label>${sel('lostMode', { ignore: 'Ignore', first: 'Show first', only: 'Only these' }, c.lostMode)}</div>
      <div class="kr-set"><label>Skip faction leaders &amp; co-leaders</label>${sw('skipLeaders', c.skipLeaders)}</div>
      <div class="kr-set"><label>Hide people already contacted</label>${sw('hideContacted', c.hideContacted)}</div>

      <div class="kr-h">Limits</div>
      <div class="kr-set"><label>Stop after this many new matches</label>${num('maxResults', c.maxResults)}</div>
      <div class="kr-set"><label>Keep going until that many are found<small>Off = stop after a set number of look-ups</small></label>${sw('untilFound', c.untilFound)}</div>
      ${c.untilFound ? '' : `<div class="kr-set"><label>Most players to look up<small>Each look-up is 1 Torn call (about 1.3s)</small></label>${num('maxLookups', c.maxLookups)}</div>`}
      <div class="kr-set"><label>Don't show the same person again for (days)<small>0 = off. Keeps each search fresh</small></label>${num('hideSeenDays', c.hideSeenDays)}</div>
      <div class="kr-set"><label>Skip hospital, jail &amp; travelling</label>${sw('skipBusy', c.skipBusy)}</div>
      ${c.source === 'losers' ? `<div class="kr-set"><label>Skip factions read in the last (days)</label>${num('facRescanDays', c.facRescanDays)}</div>` : ''}

      <div class="kr-row" style="margin-top:12px">
        ${scanning ? '<button class="kr-btn red" data-a="stop">⏹ Stop</button>' : '<button class="kr-btn blue" data-a="scan">🔎 Find candidates</button><button class="kr-btn" data-a="scanFresh">Clear results &amp; search</button>'}
      </div>
      ${c.source === 'hof' ? '<div class="kr-row"><button class="kr-btn sm" data-a="resetCur">↺ Start the Hall of Fame from the top again</button></div>' : ''}
      ${c.source === 'losers' ? '<div class="kr-row"><button class="kr-btn sm" data-a="resetFac">↺ Read every losing faction again</button></div>' : ''}
      <p class="kr-muted">Each player who passes the quick checks takes one Torn call (about 1.3s), so ${c.maxResults} matches usually take a few minutes. Cards appear as soon as they're found. You can keep using Torn in another tab while it runs — leaving this page stops the search (results are kept).</p>`;
  }

  function cardHTML(r, log) {
    const lg = log[r.id];
    const x = xanPerDay(r);
    const tags = [];
    if (r.pend) tags.push('<span class="kr-tag">⏳ checking…</span>');
    if (r.don === 1) tags.push('<span class="kr-tag ok">Donator</span>'); else if (r.don === 0) tags.push('<span class="kr-tag bad">No Donator</span>');
    if (r.st && r.st !== 'Okay') tags.push('<span class="kr-tag">' + esc(r.sd || r.st) + '</span>');
    if (r.lost) tags.push('<span class="kr-tag bad">💔 Lost last war' + (r.lwOpp ? ' vs ' + esc(r.lwOpp) : '') + ' · ' + ago(r.lwEnd) + '</span>');
    else if (r.lwRes === 'W') tags.push('<span class="kr-tag">Won last war</span>');
    if (lg) tags.push('<span class="kr-tag ok">' + esc(lg.s) + ' ' + ago(lg.t) + '</span>');
    const fac = r.fid ? `<a href="https://www.torn.com/factions.php?step=profile&ID=${r.fid}" target="_blank" style="color:#9fb3c8">${esc(r.fn || 'Faction ' + r.fid)}</a>${r.ftier ? ' (' + esc(r.ftier) + ')' : ''}${r.pos ? ' · ' + esc(r.pos) : ''}${r.fd ? ' · ' + r.fd + 'd' : ''}` : '<span class="pos" style="color:#58d68d">No faction</span>';
    return `<div class="kr-card${lg ? ' done' : ''}">
      <div class="top"><a class="nm" href="https://www.torn.com/profiles.php?XID=${r.id}" target="_blank">${esc(r.n || '#' + r.id)}</a><span class="kr-muted">[${r.id}] Lv ${r.lv}</span>
        <span class="bs" title="FF Scouter estimate">${r.bs ? esc(r.bsh || fmtBig(r.bs)) : '<span class="kr-muted">stats ?</span>'}</span></div>
      <div class="meta">${r.age ? fmtN(r.age) + ' days old · ' : ''}active ${ago(r.la)}<br>
        ${fac}<br>
        Xanax ${r.xan == null ? '?' : fmtN(r.xan)}${x != null ? ' (' + x.toFixed(2) + '/day)' : ''} · Refills ${r.ref == null ? '?' : fmtN(r.ref)} · Attacks won ${r.aw == null ? '?' : fmtN(r.aw)}${r.nw ? ' · NW $' + fmtBig(r.nw) : ''}${r.as ? ' · Streak ' + r.as + 'd' : ''}
        <div>${tags.join('')}</div></div>
      <div class="kr-row" style="margin-bottom:0">
        <button class="kr-btn blue sm" data-msg="${r.id}">✉ Message</button>
        ${lg ? '' : `<button class="kr-btn sm" data-skip="${r.id}">Not for us</button>`}
        <button class="kr-btn sm" data-copy="${r.id}">Copy message</button>
      </div></div>`;
  }

  function resultsHTML() {
    const log = getLog(), m = R.meta;
    const sortOpts = { stats: 'Est. stats', xan: 'Xanax/day', level: 'Level', active: 'Last action', age: 'Account age' };
    let h = `<div class="kr-row">${scanning ? '<button class="kr-btn red sm" data-a="stop">⏹ Stop</button>' : '<button class="kr-btn blue sm" data-a="scan">🔎 Find more</button>'}
      <span class="kr-muted" style="margin-left:auto">Sort</span><select data-k="sortBy" style="background:#0d1015;color:#e6e6e6;border:1px solid #39424f;border-radius:5px;padding:4px">${Object.keys(sortOpts).map((k) => `<option value="${k}"${cfg().sortBy === k ? ' selected' : ''}>${sortOpts[k]}</option>`).join('')}</select></div>`;
    if (m) {
      const rj = Object.keys(m.rej || {}).filter((k) => m.rej[k]).map((k) => (REJECT_LABEL[k] || k) + ' ' + m.rej[k]).join(' · ');
      h += `<div class="kr-muted" style="margin-bottom:8px">Last search: ${esc(m.src)} · ${m.looked} looked up${rj ? '<br>Filtered out: ' + esc(rj) : ''}</div>`;
    }
    if (!R.list.length) return h + `<p class="kr-muted">${scanning ? 'Searching… matches appear here as they\'re found.' : 'No candidates yet. Set your filters in Search and tap Find candidates.'}</p>`;
    return h + sorted(R.list).map((r) => cardHTML(r, log)).join('') + '<div class="kr-row"><button class="kr-btn sm" data-a="clearRes">Clear results</button></div>';
  }

  function contactedHTML() {
    const log = getLog(); const keys = Object.keys(log).sort((a, b) => log[b].t - log[a].t);
    const counts = STATUSES.map((s) => s + ' ' + keys.filter((k) => log[k].s === s).length).join(' · ');
    if (!keys.length) return '<p class="kr-muted">Nobody yet. Anyone you message from Results (or mark "Not for us") is logged here so they don\'t show up again.</p>';
    return `<div class="kr-muted" style="margin-bottom:8px">${keys.length} logged · ${counts}</div>` + keys.map((id) => {
      const l = log[id];
      return `<div class="kr-card${l.s === 'Joined' ? '' : ' done'}" style="opacity:1;border-left-color:${l.s === 'Joined' ? '#27ae60' : l.s === 'Replied' ? '#f1c40f' : l.s === 'Declined' || l.s === 'Skipped' ? '#5d6d7e' : '#2e86c1'}">
        <div class="top"><a class="nm" href="https://www.torn.com/profiles.php?XID=${id}" target="_blank">${esc(l.n || '#' + id)}</a><span class="kr-muted">[${id}]${l.lv ? ' Lv ' + l.lv : ''} · ${ago(l.t)}</span></div>
        <div class="kr-row" style="margin-bottom:0"><select data-st="${id}" style="background:#0d1015;color:#e6e6e6;border:1px solid #39424f;border-radius:5px;padding:4px">${STATUSES.map((s) => `<option${s === l.s ? ' selected' : ''}>${s}</option>`).join('')}</select>
          <input type="text" data-note="${id}" value="${esc(l.note || '')}" placeholder="Note" style="flex:1;min-width:100px;background:#0d1015;color:#e6e6e6;border:1px solid #39424f;border-radius:5px;padding:5px">
          <button class="kr-btn sm" data-msg="${id}">✉</button><button class="kr-btn sm red" data-del="${id}">✕</button></div></div>`;
    }).join('');
  }

  function settingsHTML() {
    const c = cfg(), me = S.get('me', null);
    return `
      <div class="kr-h">API key</div>
      <p class="kr-muted">Your key is saved on this device only. It's used for Torn's API and FF Scouter (register it once at <a href="https://ffscouter.com" target="_blank" style="color:#5dade2">ffscouter.com</a> for stat estimates). A Limited key is plenty.</p>
      <div class="kr-set"><label>Torn key<small>${c.apiKey ? 'Saved: ' + maskKey(c.apiKey) + (me && me.name ? ' (' + esc(me.name) + (me.fac ? ', ' + esc(me.fac) : '') + ')' : '') : 'Not set'}</small></label></div>
      <div class="kr-row"><input type="password" id="kr-key" class="wide" placeholder="Paste your 16-character key" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1;background:#0d1015;color:#e6e6e6;border:1px solid #39424f;border-radius:5px;padding:6px"><button class="kr-btn blue" data-a="saveKey">Save</button></div>
      <div class="kr-row"><button class="kr-btn sm" data-a="detect">Find my key on this device</button>${c.apiKey ? '<button class="kr-btn sm red" data-a="delKey">Remove key</button>' : ''}</div>
      <div class="kr-set"><label>Separate FF Scouter key (optional)<small>Leave blank to use the Torn key</small></label><input type="password" data-k="ffKey" value="${esc(c.ffKey)}" autocomplete="off"></div>

      <div class="kr-h">Message template</div>
      <p class="kr-muted">Fills Torn's message box when you tap ✉ Message — you still press Send. Use {name}, {level}, {faction}, {myfaction}, {me}.</p>
      <div class="kr-set" style="border:none"><label>Subject</label></div><input type="text" class="wide" data-k="subject" value="${esc(c.subject)}" style="background:#0d1015;color:#e6e6e6;border:1px solid #39424f;border-radius:5px;padding:6px">
      <div class="kr-set" style="border:none"><label>Message</label></div><textarea data-k="body" rows="7">${esc(c.body)}</textarea>
      <div class="kr-row"><button class="kr-btn sm" data-a="resetTpl">Reset template</button></div>

      <div class="kr-h">General</div>
      <div class="kr-set"><label>Dock icon in Torn's top bar<small>Sits next to War Room / Boot Bot when there's room; floats otherwise</small></label>${sw('dockIcon', c.dockIcon)}</div>
      <div class="kr-row"><button class="kr-btn sm" data-a="clearCache">Clear saved look-ups</button><button class="kr-btn sm" data-a="forgetSeen">Forget who's been shown</button><button class="kr-btn sm red" data-a="clearLog">Clear contacted log</button></div>
      <p class="kr-muted" style="margin-top:14px">Kraken Recruiter v${VERSION} © -TheKraken- [3616083]. Not to be copied or redistributed without permission. Only contacts api.torn.com and ffscouter.com. Never sends messages for you.</p>`;
  }

  function findRow(id) { id = Number(id); return R.list.find((r) => r.id === id) || (() => { const l = getLog()[id]; const d = getCache('det')[id]; return Object.assign({ id, n: (l && l.n) || '', lv: (l && l.lv) || 0 }, d || {}); })(); }

  async function onClick(e) {
    const t = e.target.closest('[data-t],[data-a],[data-src],[data-fm],[data-msg],[data-skip],[data-copy],[data-del]');
    if (!t) return;
    if (t.dataset.t) { tab = t.dataset.t; render(); return; }
    if (t.dataset.src) { saveCfg({ source: t.dataset.src }); renderBody(); return; }
    if (t.dataset.fm) { saveCfg({ factionMode: t.dataset.fm }); renderBody(); return; }
    if (t.dataset.msg) { messagePlayer(findRow(t.dataset.msg)); return; }
    if (t.dataset.skip) { const r = findRow(t.dataset.skip); setContact(r.id, { n: r.n, lv: r.lv, s: 'Skipped', t: nowS() }); renderBody(); refreshIcon(); return; }
    if (t.dataset.copy) {
      const r = findRow(t.dataset.copy);
      try { await navigator.clipboard.writeText(fillTemplate(cfg().body, r)); toast('Message copied'); } catch (x) { toast('Copy not allowed here'); }
      return;
    }
    if (t.dataset.del) { const l = getLog(); delete l[t.dataset.del]; saveLog(l); renderBody(); refreshIcon(); return; }
    const a = t.dataset.a;
    if (a === 'close') closePanel();
    else if (a === 'scan') runScan(false);
    else if (a === 'scanFresh') runScan(true);
    else if (a === 'stop') { stopReq = true; setStatus('Stopping…'); }
    else if (a === 'resetCur') { const c = cfg(); S.del('cur_' + c.hofCat + '_' + (c.hofCat === 'level' ? c.minLevel + '_' + c.maxLevel : '')); toast('Next search starts from the top of the list'); }
    else if (a === 'resetFac') { S.del('facDone'); toast('Next search reads every losing faction again'); }
    else if (a === 'forgetSeen') { S.del('seen'); toast('Everyone can show up again'); }
    else if (a === 'clearRes') { R.list = []; R.meta = null; saveResults(); render(); refreshIcon(); }
    else if (a === 'saveKey') {
      const k = (document.getElementById('kr-key').value || '').trim();
      if (!/^[A-Za-z0-9]{16}$/.test(k)) { setStatus('That doesn\'t look like a 16-character key.'); return; }
      setStatus('Checking key…');
      const v = await verifyKey(k);
      if (v.ok) { saveCfg({ apiKey: k }); setStatus('Key saved — hi ' + v.name + '!'); tab = 'search'; } else setStatus('Key failed: ' + v.reason);
      render();
    } else if (a === 'detect') {
      const v = await autoDetectKey();
      setStatus(v.ok ? 'Found and saved your key (' + v.name + ').' : v.reason); render();
    } else if (a === 'delKey') { saveCfg({ apiKey: '' }); S.del('me'); setStatus('Key removed.'); render(); }
    else if (a === 'resetTpl') { saveCfg({ subject: DEFAULTS.subject, body: DEFAULTS.body }); renderBody(); }
    else if (a === 'clearCache') { S.del('det'); S.del('fac'); S.del('lvlStart'); S.del('myfac'); toast('Saved look-ups cleared'); }
    else if (a === 'clearLog') { if (confirmTap(t)) { saveLog({}); renderBody(); refreshIcon(); toast('Contacted log cleared'); } }
  }
  // two-tap confirm (no browser dialogs)
  function confirmTap(btn) {
    if (btn.dataset.armed) return true;
    btn.dataset.armed = '1'; const old = btn.textContent; btn.textContent = 'Tap again to confirm';
    setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = old; } }, 3000);
    return false;
  }

  function onChange(e) {
    const t = e.target;
    if (t.dataset.st) { setContact(t.dataset.st, { s: t.value }); renderBody(); return; }
    if (t.dataset.note) { setContact(t.dataset.note, { note: t.value.slice(0, 200) }); return; }
    const k = t.dataset.k; if (!k) return;
    let v = t.type === 'checkbox' ? t.checked : t.value;
    if (t.type === 'number') v = v === '' ? DEFAULTS[k] : Math.max(0, Number(v));
    if (['maxTier', 'activeHours'].includes(k)) v = Number(v);
    if (k === 'minLevel' || k === 'maxLevel') v = Math.min(100, Math.max(1, Math.round(v)));
    if (k === 'maxResults' || k === 'maxLookups') v = Math.max(1, Math.round(v));
    if (k === 'hideSeenDays' || k === 'facRescanDays') v = Math.round(v);
    saveCfg({ [k]: v });
    if (k === 'dockIcon') applyDock();
    if (['sortBy', 'hofCat', 'lostMode', 'maxTier', 'untilFound'].includes(k)) renderBody();
  }

  // ───────────────────────── start ─────────────────────────
  async function start() {
    if (!document.body) return setTimeout(start, 200);
    await S.load();
    R.list = S.get('results', []); R.meta = S.get('resultsMeta', null);
    buildIcon();
    composeFill();
    window.addEventListener('hashchange', composeFill);
  }
  start();
  window.__KRECRUITER__ = { cfg, saveCfg, runScan, parseDetail, parseBig, tierIndex, facCheck, rankOf, lastWar, preCheck, detailCheck, statsCheck, levelStart, makeSource, R, getLog, fillTemplate };
})();
