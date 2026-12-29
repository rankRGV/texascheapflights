/* The homepage: Texas made of real fares, one airport choice shared by the whole page, and the signup forms. */
import { clamp, fareMap, pull, spring } from './fare-map.js';

const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
const { ports, fares, emails, covers = {}, site = '', demo = false } = JSON.parse($('#home-data').textContent);
const hero = $('.first'), tx = $('#tx'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');
const phone = innerWidth < 760, small = () => innerWidth <= 900, RATIO = 0.62, VB = [136, 295, 397, 393];
/* degrees onto the Texas in the logo */
const PORTS = Object.fromEntries(Object.entries(ports).map(([c, [name, lat, lon]]) => [c, { name, u: (lon + 106.65) / 13.14, v: (36.5 - lat) / 10.66 }]));
const short = (c) => PORTS[c].name.split(/ [(/]/)[0], day = (s) => new Date(s + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const track = (name, data) => window.tcfTrack?.(name, data);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const dealLink = (e, id) => { e.href = `${site}/deal/${id}`; return e; };

/* ---------- tiles ---------- */
const ctx = document.createElement('canvas').getContext('2d'), path = new Path2D($('#txp').getAttribute('d'));
const lay = (g) => { /* each row is spread evenly between the two borders, so the outline stays crisp */
  const o = [], rows = Math.round(VB[3] / (g * RATIO * 1.05));
  for (let r = 0; r < rows; r++) { const y = VB[1] + (r + 0.5) * (VB[3] / rows); let a = null;
    for (let x = VB[0] - 1; x <= VB[0] + VB[2] + 2; x++) { const on = ctx.isPointInPath(path, x, y); if (on && a === null) a = x; if (!on && a !== null) { const len = x - a, n = Math.floor(len / g + 0.3); for (let k = 0; k < n; k++) o.push({ u: (a + ((k + 0.5) * len) / n - VB[0]) / VB[2], v: (y - VB[1]) / VB[3] }); a = null; } } }
  return o; };
const want = Math.min(phone ? 74 : 128, fares.length);
let lo = 10, hi = 80; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; lay(m).length > want ? (lo = m) : (hi = m); }
const spots = want ? lay(hi) : [], GAP = hi / VB[2], ranked = {}, left = {};
for (const c in PORTS) { ranked[c] = fares.filter((x) => x.o === c); left[c] = [...ranked[c]]; }
const far = (t, c) => Math.hypot(t.u - PORTS[c].u, t.v - PORTS[c].v), nearest = (t, list = Object.keys(PORTS)) => list.reduce((a, b) => (far(t, b) < far(t, a) ? b : a));
/* every airport first gets its four best fares on the tiles closest to it, then the rest fill up */
for (let round = 0; round < 4; round++) for (const c in PORTS) { const free = spots.filter((q) => !q.x); if (left[c].length && free.length) free.reduce((a, b) => (far(b, c) < far(a, c) ? b : a)).x = left[c].shift(); }
for (const t of spots) if (!t.x) { const some = Object.keys(PORTS).filter((c) => left[c].length); if (some.length) t.x = left[nearest(t, some)].shift(); }
const tiles = spots.filter((t) => t.x);

const GOLD = ['#e3b650', '#eec263', '#d9ad46'], tone = (x, i) => (x.p < 100 ? '#fff3cf' : GOLD[i % 3]);
/* tiles are tiny, so they carry the price, plus the city where there's room; the cards have the rest */
const draw = (c, w, h, i) => {
  const x = tiles[i].x, put = (text, y, px, room) => { c.font = `900 ${px}px Satoshi`; const k = Math.min(1, room / c.measureText(text).width); c.font = `900 ${px * k}px Satoshi`; c.fillText(text, w * 0.07, y); };
  c.fillStyle = tone(x, i); c.fillRect(0, 0, w, h); c.fillStyle = '#1b2a3d'; c.textBaseline = 'middle';
  c.letterSpacing = -w * 0.018 + 'px'; put('$' + x.p, h * (phone ? 0.53 : 0.36), w * (phone ? 0.5 : 0.41), w * 0.86); c.letterSpacing = '0px';
  if (!phone) put(x.d, h * 0.77, w * 0.17, w * 0.87);
};

/* ---------- motion ---------- */
let pick = '', over = '', since = null, now = 0, flying = new Map(), targets = [], map = null, area = null;
const plane = $('.plane'), art = plane.querySelector('svg'), tag = $('#tag'), px = spring(-200), py = spring(560), pa = spring(-0.3), TOUR = ['AMA', 'ELP', 'SAT', 'HOU', 'MFE'];
let face = 1, busy = 16; /* the map drifts until this second, then comes to rest */
const drift = (T) => (calm ? 0 : clamp((busy + 2 - T) / 2));
const rel = (e, box) => { const r = e.getBoundingClientRect(); return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2, w: r.width, h: r.height }; };
const rnd = tiles.map((_, i) => [1, 2, 3].map((k) => { const v = Math.sin((i + 1) * 127.1 * k) * 43758.5; return v - Math.floor(v); }));
const step = (T, dt, box) => {
  now = T; since ??= T; area = rel(tx, box); targets = flying.size ? $$('.card').map((e) => rel(e, box)) : [];
  /* the plane goes where you point; before that it takes one short tour */
  const c = pick || over || (calm ? 'MFE' : T > 2.4 ? TOUR[Math.min(TOUR.length - 1, Math.floor((T - 2.4) / 2.6))] : ''), q = c ? PORTS[c] : { u: 0.5, v: 0.45 }, w = plane.offsetWidth;
  /* once you choose, it parks beside your fares instead of on them; El Paso sits by the words, so there it goes below */
  const far = pick ? Math.max(w, area.w * 0.2) : 0, below = q.u < 0.1, aside = below ? 0 : q.u < 0.5 ? -far : far;
  const gx = area.x + (q.u - 0.5) * area.w + aside - w / 2, gy = area.y + (q.v - 0.5) * area.h - w * 0.62 + (below ? far : 0);
  if (calm) { px.x = gx; py.x = gy; pa.x = 0; } else { pull(px, gx, 13, 0.92, dt); pull(py, gy, 13, 0.92, dt); if (Math.abs(px.v) > 24) face = px.v > 0 ? 1 : -1; pull(pa, clamp(py.v / 900, -0.4, 0.5), 40, 0.8, dt); }
  plane.style.transform = `translate3d(${px.x.toFixed(1)}px,${(py.x + drift(T) * Math.sin(T * 1.5) * 3).toFixed(1)}px,0)`; art.style.transform = `scaleX(${face}) rotate(${pa.x.toFixed(3)}rad)`; plane.style.visibility = 'visible';
  const say = c ? short(c) : ''; if (tag.textContent !== say) tag.textContent = say; tag.classList.toggle('up', q.v > 0.8);
};
/* where a tile wants to be: x, y, toward you, three turns, width, height, opacity, bend */
const place = (i, T, box) => {
  const t = tiles[i], r = rnd[i], slot = targets[flying.get(i)], w = GAP * area.w * 0.95;
  /* a chosen tile flies over the others, lies flat on its slot and stays there; then the real card fades in on top of it */
  if (slot) return [slot.x - box.w / 2, box.h / 2 - slot.y, calm ? 0 : 90 * clamp(1 - (now - since) / 0.9), 0, 0, 0, slot.w, slot.w * RATIO, 1, 0];
  const x = area.x - box.w / 2 + (t.u - 0.5) * area.w, y = box.h / 2 - area.y - (t.v - 0.5) * area.h;
  if (!calm && T < 0.1 + t.u * 0.7 + r[0] * 0.5) return [x - box.w * 0.55 - r[0] * 300, y - 160 + r[1] * 420, 260 * r[2], r[1], -1.1, (r[0] - 0.5) * 1.4, w * 1.5, w * 1.5 * RATIO, 0, 0.25];
  const live = pick || over, mine = live && t.x.o === live, k = drift(T);
  return [x, y + k * Math.sin(T * 1.1 + t.u * 9) * 1.6, mine ? 40 : 0, mine ? -0.12 : k * Math.sin(T * 0.7 + i) * 0.06, k * Math.sin(T * 0.6 + t.u * 7) * 0.1, 0, w, w * RATIO, pick && !mine ? 0.62 : 1, 0];
};

/* ---------- one airport for the whole page ---------- */
const selects = $$('[data-from]'), about = $('#about'), send = $('#send'), today = new Date();
const many = (c) => covers[c]?.includes(' and '), note = $('#email-note');
function showHero(c, lead) { /* lead: the fare they tapped, otherwise that airport's best */
  since = null; flying = new Map(); over = ''; pick = c; busy = now + 4; hero.classList.toggle('picked', !!c);
  $('.ask').classList.toggle('sr', !!c); for (const q of ['#found', '#waitlist-form', '#also']) $(q).hidden = !c;
  const box = $('#slots'); box.textContent = ''; $('#home-airport').value = c;
  if (c) {
    const best = lead ?? ranked[c][0], city = short(c), more = ranked[c].filter((x) => x !== best).slice(0, small() ? 2 : 3), h = $('#fare'); h.textContent = '';
    if (best) {
      const old = (today - new Date(best.f + 'T12:00:00')) / 864e5 > 21; h.append(`${city} to ${best.d}. `, el('b', '', `$${best.p}.`));
      about.textContent = ''; about.append(`${best.a}, round trip${best.w ? `, ${best.w}` : ''}. `, dealLink(el('a', '', `We found it ${day(best.f)}`), best.id), `, so ${old ? 'it’s probably gone' : 'it may be gone'}. Want the next one?`);
    } else { h.textContent = `${city} is on the list.`; about.textContent = 'We don’t have a fare to show you yet. Want the first one?'; }
    note.classList.remove('bad'); $('#email').removeAttribute('aria-invalid');
    note.textContent = note.dataset.say = `One email a week${many(c) ? ` with fares from ${covers[c]}` : ''}, plus an alert when something rare pops up. We don’t sell your email address. Unsubscribe anytime.`;
    send.textContent = `Email me ${city} fares`; $('#alsoh').textContent = `Also found from ${city}`; $('#also').hidden = !more.length;
    more.forEach((x, n) => {
      const i = tiles.findIndex((t) => t.x === x), e = dealLink(el('a', i < 0 ? 'card' : 'card tile'), x.id); if (i >= 0) flying.set(i, n); e.style.backgroundColor = tone(x, Math.max(i, 0));
      e.append(el('span', 'p', '$' + x.p), ' ', el('span', 'd', x.d), ' ', el('span', 'a', `${x.a}, ${day(x.f)}`)); box.append(e);
    });
  }
  map?.changed();
}
function showEmail(c) {
  if (!$('#rows')) return;
  const rows = emails[c] || [], list = $('#rows'), city = short(c); list.textContent = ''; $('#mail-from').value = c;
  $('#subject').textContent = rows.length ? `${short(rows[0].o)} to ${rows[0].d} for $${rows[0].p}` : 'No email this week';
  $('#quiet').hidden = rows.length > 0; $('#quiet').textContent = `Nothing ${many(c) ? 'near' : 'from'} ${city} was good enough this week, so we wouldn’t email you. We’d check again next week.`;
  $('#mail-join').textContent = `Email me ${city} fares`;
  for (const x of rows) {
    const li = el('li'), a = dealLink(el('a'), x.id), t = el('span', 't'); t.append(el('strong', '', `${short(x.o)} to ${x.d}`), el('span', '', `${x.a}, ${x.when}`));
    if (x.avg) t.append(el('em', '', `Google’s average: $${x.avg}`)); a.append(t, el('b', '', '$' + x.p)); li.append(a); list.append(li);
  }
}
function choose(c, from, lead) {
  if (c && !PORTS[c]) return;
  /* only the part they used is read aloud, and it stays where it is on screen while the top of the page changes size */
  const mail = from === 'mail', spot = mail ? $('#mail-from') : from === 'close' ? $('#close-airport') : null, was = spot?.getBoundingClientRect().top;
  $('#found').setAttribute('aria-live', spot ? 'off' : 'polite'); $('#subject')?.setAttribute('aria-live', mail ? 'polite' : 'off');
  showHero(c, lead); for (const s of selects) if (s.id !== 'mail-from') s.value = c; if (c) showEmail(c);
  if (spot) scrollBy({ top: spot.getBoundingClientRect().top - was, behavior: 'instant' });
  if (from === 'map') { $('#fare').focus({ preventScroll: true }); track('airport_selected', { airport: c, location: 'homepage_map' }); }
  if ((from === 'map' || from === 'airport') && small()) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
}
$('#airport').addEventListener('change', (e) => choose(e.target.value, 'airport'));
$('#close-airport').addEventListener('change', (e) => choose(e.target.value, 'close'));
$('#mail-from')?.addEventListener('change', (e) => { choose(e.target.value, 'mail'); track('airport_selected', { airport: e.target.value, location: 'homepage_email_example' }); });
$('#mail-join')?.addEventListener('click', () => { if (pick !== $('#mail-from').value) choose($('#mail-from').value); });

/* the fare under the pointer, or just the closest airport between tiles */
const at = (e) => {
  const r = tx.getBoundingClientRect(), p = { u: (e.clientX - r.left) / r.width, v: (e.clientY - r.top) / r.height }, W = GAP / 2, H = (GAP * RATIO * r.width) / r.height / 2;
  const x = map?.drawn && !hero.classList.contains('bare') ? tiles.find((t) => !flying.has(tiles.indexOf(t)) && Math.abs(t.u - p.u) < W && Math.abs(t.v - p.v) < H)?.x : undefined;
  return { c: x?.o ?? nearest(p), x };
};
tx.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !pick) { const { c } = at(e); if (c !== over) { over = c; busy = Math.max(busy, now + 3); if (calm) map?.changed(); } } });
tx.addEventListener('pointerleave', () => { over = ''; });
tx.addEventListener('click', (e) => { const { c, x } = at(e); choose(c, 'map', x); });

/* ---------- signup ---------- */
const params = new URLSearchParams(location.search);
for (const form of $$('[data-tcf-form]')) {
  const said = form.querySelector('[role=status]'), button = form.querySelector('button'), mail = form.querySelector('[type=email]');
  button.disabled = false; said.dataset.say ??= said.textContent;
  const fail = (text, field) => { said.textContent = text; said.classList.add('bad'); field?.setAttribute('aria-invalid', 'true'); field?.focus(); };
  const clear = () => { if (!said.classList.contains('bad')) return; said.classList.remove('bad'); said.textContent = said.dataset.say; for (const f of form.querySelectorAll('[aria-invalid]')) f.removeAttribute('aria-invalid'); };
  form.addEventListener('input', clear);
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); const airport = form.elements.airport.value, email = mail.value.trim(), label = button.textContent;
    if (!airport) return fail('Pick your airport first, so we know which fares to send.', form.querySelector('select'));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('That address is missing something. It should look like you@home.com.', mail);
    if (demo) { said.textContent = 'This is a preview, so nothing was sent or saved.'; return; }
    clear(); button.disabled = true; button.textContent = 'Signing you up';
    const stop = (text) => { button.disabled = false; button.textContent = label; fail(text); };
    let res; try { res = await fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, airport }) }); }
    catch { return stop('That didn’t go through. Check your connection and try again.'); }
    const result = await res.json().catch(() => ({}));
    if (res.status === 400) return stop('That email or airport didn’t work. Check both and try again.');
    if (res.status === 429) return stop('That’s a lot of tries in a row. Wait a minute and try again.');
    if (!res.ok) { console.error('Signup error:', res.status, result.error); return stop('Something broke on our end, so you’re not signed up yet. Try again in a minute.'); }
    if (params.get('source') === 'valley-hub' && result.subscriberRecorded === true) track('valley_hub_signup_confirmed', { airport });
    try { sessionStorage.setItem('tcf-joined', airport); } catch { /* storage is off; the welcome page just won't count this one */ }
    location.href = `/welcome?airport=${encodeURIComponent(airport)}${result.welcomeSent === false ? '&email=late' : ''}`;
  });
}

/* ---------- start ---------- */
if ($('#mail-from')) showEmail($('#mail-from').value);
/* People arriving from an airport page already told us where they fly from. So did anyone who picked before this script loaded. */
const origin = document.referrer.startsWith(location.origin) ? document.referrer.match(/\/(?:guides|deals\/from)\/([a-z]{3})\b/i)?.[1] : '', start = ($('#airport').value || $('#close-airport').value || params.get('airport') || origin || '').toUpperCase();
if (PORTS[start]) choose(start); else if (location.hash === '#waitlist') addEventListener('load', () => setTimeout(() => $('#airport').focus({ preventScroll: true }), 50)); /* after the browser's own jump */
$$('a[href="#waitlist"]').forEach((a) => a.addEventListener('click', () => setTimeout(() => (pick ? $('#email') : $('#airport')).focus({ preventScroll: true }), calm ? 0 : 500)));
const bare = () => hero.classList.add('bare');
fareMap(hero, { count: tiles.length, ratio: RATIO, cell: phone ? [320, 198] : [420, 260], draw, place, step, calm, lead: (i) => flying.get(i), lost: bare }).then((m) => { map = m; if (!m.drawn) bare(); }).catch(bare);
const bars = $('.bars'); if (bars) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { bars.classList.add('in'); io.disconnect(); } }, { threshold: 0.5 }).observe(bars);
