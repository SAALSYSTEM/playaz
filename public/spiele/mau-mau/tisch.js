// Mau-Mau – der Spieltisch: wer wo sitzt, wo die Karten liegen und wie sie fliegen. Kennt keine Regeln.
import { karte, ordnung } from './karten.js';
import { adresse } from './bilder.js';
const klemme = (v, a, b) => Math.max(a, Math.min(b, v)), ZWISCHEN = 30;              // so breit bleibt auf der Hand von jeder Karte mindestens sichtbar, sonst gibt es zwei Reihen

// Anordnung für n Spieler auf einem Bildschirm w × h. rand = sichere Bereiche des Geräts. Alle Angaben sind Mittelpunkte.
// Ich sitze unten, die anderen der Reihe nach im Uhrzeigersinn: links beginnend, oben herum nach rechts.
export function anordnung(n, w, h, { o = 0, u = 0, l = 0, r = 0 } = {}) {
  const quer = w > h, m = n - 1, cx = l + (w - l - r) / 2, kh = quer ? klemme(h * 0.29, 92, 176) : klemme(Math.min(h * 0.2, w * 0.33), 84, 166), kw = kh / 1.5, handH = kh * 1.2 + 10, handY = h - u - 6 - handH;
  const katze = quer ? klemme(h * 0.2, 70, 108) : klemme(Math.min(w * 0.21, h * 0.13), 64, 98), zeile = quer ? 34 : katze * 0.94, oben = o + 6, unten = handY - zeile, hoch = unten - oben;
  const ph = Math.min(kh * (quer || m < 3 ? 1.08 : m > 3 ? 0.98 : 0.92), hoch * (quer ? 0.86 : 0.4)), pw = ph / 1.5, luecke = pw * 0.17;
  let b = quer ? klemme(h * 0.15, 54, 112) : Math.min([0, 0.3, 0.25, 0.218, 0.2, 0.18][m] * w, [0, 0.175, 0.142, 0.14, 0.122, 0.112][m] * h, 128), cy = oben + hoch * (quer ? 0.65 : m > 1 ? 0.73 : 0.69), sitze;
  if (cy - ph / 2 - oben > b * 1.143 + 32) {                                        // Platz über den Karten: alle im Halbkreis
    const rx = Math.min((w - l - r) / 2 - b / 2 - (quer ? 64 : 5), 480), ry = cy - oben - b * 0.58 - 11;                        // 11 für die Kronen über dem Kopf
    sitze = [[], [90], [133, 47], [154, 90, 26], [161, 122, 58, 19], [164, 129, 90, 51, 16]][m].map((a) => ({ x: cx + Math.cos(a * Math.PI / 180) * rx, y: cy - Math.sin(a * Math.PI / 180) * ry }));
  } else {                                                                          // flaches Querformat: links und rechts neben den Karten
    cy = oben + hoch / 2; const links = Math.ceil(m / 2), ab = pw + luecke + 12, bis = (w - l - r) / 2 - 58; b = Math.min(b, hoch * 0.62, (bis - ab) / links); const innen = ab + b / 2, aussen = bis - b / 2; sitze = Array.from({ length: m }, (_, i) => { const li = i < links, c = li ? links : m - links, j = li ? links - 1 - i : i - links, q = c > 1 ? j / (c - 1) : 0.45; return { x: cx + (li ? -1 : 1) * (innen + (aussen - innen) * q), y: cy + (q - 0.6) * Math.max(0, hoch - b * 1.143 - 20) * 0.5 }; });
  }
  const B = quer ? Math.min(w - l - r - 2 * (katze + 30), 900) : w - l - r - 22;
  return {
    quer, kw, kh, b, cx, cy, pw, ph, sitze, oben, unten, hand: { x: cx, y: handY, b: B, h: handH, reihe: 1 + Math.floor((B - kw) / ZWISCHEN) }, stapel: { x: cx - (pw + luecke) / 2, y: cy }, ablage: { x: cx + (pw + luecke) / 2, y: cy },
    katze: quer ? { x: w - r - katze / 2 - 12, y: h - u - katze / 2 - 22, g: katze } : { x: w - r - katze / 2 - 8, y: handY - katze / 2 - 1, g: katze }, ich: quer ? { x: l + 46, y: h - u - 46, g: klemme(h * 0.13, 48, 72) } : { x: l + 33, y: handY - zeile / 2 - 2, g: 46 },
    status: quer ? { x: cx, y: handY - zeile / 2 + 3, b: Math.min(B, 560) } : { x: l + 62 + (w - l - r - 62 - katze - 14) / 2, y: handY - zeile / 2 - 2, b: w - l - r - 62 - katze - 14 }
  };
}
// Plätze der k Handkarten: eine Reihe als Fächer, bei vielen Karten zwei Reihen mit etwas kleineren Karten
export function handPlaetze(k, L) {
  const { x, y, b, h, reihe } = L.hand, zwei = k > reihe, s = zwei ? 0.8 : 1, kw = L.kw * s, kh = L.kh * s, erste = zwei ? Math.ceil(k / 2) : k, l = [];
  for (let i = 0; i < k; i++) {
    const c = i < erste ? erste : k - erste, t = (i < erste ? i : i - erste) - (c - 1) / 2, ab = c > 1 ? Math.min(kw * 0.84, (b - kw) / (c - 1)) : 0, q = c > 1 ? t / ((c - 1) / 2) : 0;
    l.push({ x: x + t * ab, y: zwei && i < erste ? y + 12 + kh / 2 : y + h - kh / 2 - (zwei ? 2 : 5) + (zwei ? 0 : q * q * Math.min(c, 8) * kh * 0.006), r: zwei ? 0 : q * Math.min(9, c * 1.3), s, w: kw, h: kh });
  }
  return l;
}

export function Tisch(wurzel) {
  const T = { L: null, hand: [], liegt: [], sitze: [], ruhig: false, tempo: 1, n: 0 }, $ = (w) => wurzel.querySelector(w), eSitze = $('#sitze'), eKarten = $('#karten'), eStapel = $('#stapel');
  const warte = (ms) => new Promise((r) => setTimeout(r, ms / T.tempo)); T.warte = warte;

  // ---------------------------------------------------------------- Karten bewegen
  const lage = (o) => `translate3d(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px,0) rotate(${o.r.toFixed(2)}deg) scale(${o.s.toFixed(3)})`;
  function bewege(o, ziel, ms = 0, hoch = 0) {
    const von = o.a?.playState === 'running' ? getComputedStyle(o.el).transform : lage(o), alt = { ...o }; Object.assign(o, ziel); const nach = lage(o); o.el.style.transform = nach; if (ziel.z !== undefined) o.el.style.zIndex = ziel.z; o.a?.cancel(); o.a = null;
    if (!ms || T.ruhig) return Promise.resolve();
    const mitte = hoch ? [{ offset: 0.5, transform: lage({ x: (alt.x + o.x) / 2, y: (alt.y + o.y) / 2 - hoch, r: (alt.r + o.r) / 2, s: Math.max(alt.s, o.s) * 1.14 }) }] : [];
    o.a = o.el.animate([{ transform: von }, ...mitte, { transform: nach }], { duration: ms / T.tempo, easing: hoch ? 'ease-in-out' : 'cubic-bezier(.25,.8,.35,1)' }); return o.a.finished.catch(() => { });
  }
  function neu(k, ort, zu = true) { const el = karte(k); el.classList.toggle('zu', zu); eKarten.append(el); const o = { k, el, a: null, r: 0, s: 1, ...ort }; bewege(o, {}); return o; }
  const wende = (o, zu) => o.el.classList.toggle('zu', zu), weg = (o) => o.el.remove();
  const amStapel = () => ({ x: T.L.stapel.x, y: T.L.stapel.y - 4, s: T.L.pw / T.L.kw, r: 0, z: 200 }), amSitz = (v) => { const p = T.L.sitze[v - 1]; return { x: p.x, y: p.y + T.L.b * 0.36, s: T.L.b * 0.3 / T.L.kw, r: 0, z: 200 }; };
  const schief = (k) => ({ r: ((k * 37) % 23) - 11, dx: ((k * 13) % 9) - 4, dy: ((k * 29) % 7) - 3 });
  const aufAblage = (k) => { const s = schief(k); return { x: T.L.ablage.x + s.dx, y: T.L.ablage.y + s.dy, r: s.r, s: T.L.pw / T.L.kw }; };

  // ---------------------------------------------------------------- Aufbau
  T.groesse = (w, h, rand) => {
    if (!T.n) return; const L = T.L = anordnung(T.n, w, h, rand), st = wurzel.style; for (const [k, v] of Object.entries({ '--e': L.kw / 10, '--pw': L.pw, '--b': L.b, '--katze': L.katze.g, '--ich': L.ich.g })) st.setProperty(k, v.toFixed(2) + 'px');
    const setze = (e, p) => { e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; }; T.sitze.forEach((s, v) => { if (v) setze(s.el, L.sitze[v - 1]); }); setze(eStapel, L.stapel); setze($('#ablage'), L.ablage); setze($('#katze'), L.katze); setze($('#ich'), L.ich); const e = $('#status'); setze(e, L.status); e.style.width = L.status.b + 'px';
    T.liegt.forEach((o) => bewege(o, aufAblage(o.k))); T.ordne(0);
  };
  // sitze[0] bin ich (Bild unten links), danach die anderen im Uhrzeigersinn
  T.setze = (sitze, tippe) => {
    T.n = sitze.length; eKarten.replaceChildren(); T.hand = []; T.liegt = []; eSitze.replaceChildren();
    T.sitze = sitze.map((s, v) => {
      const el = v ? document.createElement('button') : $('#ich'); el.style.setProperty('--f', s.farbe[0]); el.style.setProperty('--d', s.farbe[1]); if (!v) { el.querySelector('img').src = adresse('kopf-' + s.figur); return { el, v }; }
      el.type = 'button'; el.className = 'sitz'; el.innerHTML = `<i class="ring"></i><i class="figur" style="background-image:url(${adresse('figur-' + s.figur)})"></i><img class="npc" alt="" src="${adresse('roboter')}" hidden><span class="faecher"></span><span class="zahl"></span><b class="name"></b><u class="kronen"></u>`; el.onclick = () => tippe(v, el); eSitze.append(el); return { el, v, zahl: -1, uhr: 0 };
    });
  };
  T.pose = (v, p, ms = 1500) => { const s = T.sitze[v]; if (!v || !s) return; clearTimeout(s.uhr); const f = s.el.querySelector('.figur'); f.dataset.p = p; if (ms) s.uhr = setTimeout(() => { f.dataset.p = 0; }, ms / T.tempo); };
  T.zahl = (v, n) => {                                                              // Karten in der Hand der anderen: kleiner Fächer und Zahl
    const s = T.sitze[v]; if (!v || !s || s.zahl === n) return; s.zahl = n; const f = s.el.querySelector('.faecher'), k = Math.min(n, 9); f.style.setProperty('--k', k); while (f.children.length > k) f.lastChild.remove(); while (f.children.length < k) { const i = document.createElement('i'); i.style.setProperty('--i', f.children.length); f.append(i); }
    const z = s.el.querySelector('.zahl'); z.textContent = n; z.hidden = !n; s.el.classList.toggle('letzte', n === 1 && !T.gibt);
  };
  T.stapelHoehe = (n) => { eStapel.dataset.h = n > 20 ? 4 : n > 8 ? 3 : n > 2 ? 2 : n; };

  // ---------------------------------------------------------------- Meine Hand
  T.ordne = (ms = 220) => {                                                         // Karten in den Fächer legen; passende stehen höher, die unter dem Finger am höchsten
    const P = handPlaetze(T.hand.length, T.L); T.hand.forEach((o, i) => { const p = o.platz = P[i], hebt = o.gewaehlt ? 0.26 : o.geht ? 0.1 : 0; if (o.zieht) return; bewege(o, { x: p.x, y: p.y - p.h * hebt, r: o.gewaehlt ? p.r * 0.3 : p.r, s: p.s * (o.gewaehlt ? 1.14 : 1), z: o.gewaehlt ? 190 : 100 + i }, ms); });
  };
  const einsortieren = (o) => { const i = T.hand.findIndex((x) => ordnung(x.k) > ordnung(o.k)); if (i < 0) T.hand.push(o); else T.hand.splice(i, 0, o); };
  T.zeigeHand = (ids) => { for (const o of T.hand) if (!ids.includes(o.k)) weg(o); T.hand = T.hand.filter((o) => ids.includes(o.k)); for (const k of ids) if (!T.hand.some((o) => o.k === k)) einsortieren(neu(k, { x: T.L.hand.x, y: T.L.hand.y + T.L.kh, s: 1 }, false)); T.ordne(0); };
  T.markiere = (geht) => { for (const o of T.hand) { o.geht = !!geht && geht(o.k); o.el.classList.toggle('geht', o.geht); o.el.classList.toggle('matt', !!geht && !o.geht); } T.ordne(); };
  T.treffer = (x, y) => { for (let i = T.hand.length - 1; i >= 0; i--) { const p = T.hand[i].platz; if (Math.abs(x - p.x) <= p.w / 2 && y >= p.y - p.h * 0.62 && y <= p.y + p.h / 2 + 30) return T.hand[i]; } return null; };
  T.waehle = (o) => { let neu = false; for (const x of T.hand) { const an = x === o; if (!!x.gewaehlt !== an) { x.gewaehlt = an; x.el.classList.toggle('gewaehlt', an); neu = true; } } if (neu) T.ordne(110); };
  T.folge = (o, x, y) => { o.zieht = true; bewege(o, { x, y: y - T.L.kh * 0.28, r: 0, s: 1.16, z: 195 }); };
  T.lasse = (o) => { o.zieht = false; };
  T.schuettle = (o) => { o.el.firstChild.animate([0, -7, 7, -5, 5, 0].map((d) => ({ transform: `translateX(${d}px)` })), { duration: 320 }); };

  // ---------------------------------------------------------------- Was passiert
  function lande(o) { T.liegt.push(o); while (T.liegt.length > 4) weg(T.liegt.shift()); T.liegt.forEach((x, i) => { x.el.style.zIndex = 10 + i; x.el.className = 'karte'; }); }
  T.zeigeAblage = (ids) => { for (const o of T.liegt) weg(o); T.liegt = []; for (const k of ids) lande(neu(k, aufAblage(k), false)); };
  T.lege = async (v, k, ms) => {                                                    // Karte fliegt von der Hand oder vom Platz v auf die Ablage
    let o; if (v === 0) { o = T.hand.find((x) => x.k === k); if (o) { T.hand.splice(T.hand.indexOf(o), 1); o.gewaehlt = o.zieht = false; o.el.className = 'karte'; o.el.style.zIndex = 200; T.ordne(); } } if (!o) { o = neu(k, v ? amSitz(v) : { x: T.L.hand.x, y: T.L.hand.y, z: 200 }, v > 0); await null; o.el.offsetWidth; wende(o, false); }
    T.fliegt = o; await bewege(o, { ...aufAblage(k), z: 200 }, ms, T.L.kh * 0.3); if (T.fliegt === o) T.fliegt = null; if (!o.el.isConnected) return; lande(o); o.el.firstChild.animate([{ scale: 1.1 }, { scale: 1 }], { duration: 130 / T.tempo });
  };
  T.ziehe = async (v, n, ids, ms, klang) => {                                       // Karten fliegen vom Stapel auf die Hand (mit Bild) oder zu den anderen (verdeckt)
    const fluege = []; for (let i = 0; i < n; i++) {
      klang?.(i); if (v === 0) { const o = neu(ids[i], amStapel()); einsortieren(o); o.neu = true; const P = handPlaetze(T.hand.length, T.L), p = P[T.hand.indexOf(o)]; o.platz = p; for (const [j, x] of T.hand.entries()) if (x !== o && !x.zieht) bewege(x, { x: P[j].x, y: P[j].y - P[j].h * (x.geht ? 0.1 : 0), r: P[j].r, s: P[j].s, z: 100 + j }, 200); await null; o.el.offsetWidth; wende(o, false); fluege.push(bewege(o, { x: p.x, y: p.y, r: p.r, s: p.s }, ms, T.L.kh * 0.2).then(() => { o.neu = false; if (T.hand.includes(o)) o.el.style.zIndex = 100 + T.hand.indexOf(o); })); }
      else { const o = neu(null, amStapel()), z = amSitz(v); fluege.push(bewege(o, { ...z, r: 20 * (Math.random() - 0.5) }, ms).then(() => { weg(o); T.zahl(v, (T.sitze[v].zahl || 0) + 1); })); }
      if (i < n - 1) await warte(ms * 0.45);
    } await Promise.all(fluege);
  };
  T.oeffne = async (k, ms) => { const o = neu(k, amStapel()); await null; o.el.offsetWidth; wende(o, false); await bewege(o, { ...aufAblage(k), z: 200 }, ms, 30); if (o.el.isConnected) lande(o); };   // erste offene Karte der Runde
  T.mische = async () => {                                                          // Ablage zurück auf den Stapel
    const oben = T.liegt.pop(), rest = T.liegt; T.liegt = oben ? [oben] : []; await Promise.all(rest.map((o, i) => { wende(o, true); return bewege(o, { ...amStapel(), z: 30 + i, r: 0 }, 380 + i * 60, 40).then(() => weg(o)); })); eStapel.classList.remove('mischt'); eStapel.offsetWidth; eStapel.classList.add('mischt');
  };
  T.ort = (v) => { const p = v ? { x: T.L.sitze[v - 1].x, y: T.L.sitze[v - 1].y } : T.L.ich; return { x: p.x, y: p.y }; };
  T.leere = () => { eKarten.replaceChildren(); T.hand = []; T.liegt = []; };
  return T;
}
