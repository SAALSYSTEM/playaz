// Schneemann-Werkstatt – Regeln ohne Browser: Teile und Plätze, Wünsche (immer erfüllbar), Sterne,
// Geschenke (jedes Teil genau einmal), Park, Tagesgeschenk, Spielstand. Dazu: alle Bilder sind vorhanden.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  TEILE, TEIL_IDS, START_TEILE, GESCHENKE, KUNDEN_IDS, PLAETZE, EBENEN, REITER, KUGELN, PARK_MAX, STERN_TEILE,
  anlegen, abnehmen, teileAm, wunschFuer, wunschText, wunschErfuellt, sterne, geschenkAuspacken, offeneGeschenke,
  auftragFertig, parkAufnehmen, tagesgeschenkDa, heute, freshSave, sanitizeSave
} from '../public/spiele/schneemann-werkstatt/engine.js';

const IMG = new URL('../public/spiele/schneemann-werkstatt/img/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.json', IMG)));
function zufall(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }

test('Katalog: jedes Teil hat Platz, Reiter und Bild; Geschenke decken alle übrigen Teile genau einmal ab', () => {
  for (const id of TEIL_IDS) {
    const t = TEILE[id];
    assert.ok(t.platz === 'hand' || PLAETZE[t.platz], id + ': Platz');
    assert.ok(REITER.some((r) => r.id === t.reiter), id + ': Reiter');
    assert.ok(manifest[t.bild || id], id + ': Bild im Manifest');
    assert.ok(t.name && t.mit, id + ': Texte');
  }
  for (const k of ['astarm_links', 'astarm_rechts', 'dorfplatz', 'geschenk_geschlossen', 'geschenk_geoeffnet', 'stern_gold', 'stern_grau', ...KUGELN.map((k) => k.id), ...KUNDEN_IDS]) {
    assert.ok(manifest[k], k + ' fehlt im Manifest');
    assert.ok(existsSync(new URL(k + '.webp', IMG)), k + '.webp fehlt');
  }
  const ohneStart = TEIL_IDS.filter((k) => !TEILE[k].start).sort();
  assert.deepEqual(GESCHENKE.slice().sort(), ohneStart);
  assert.equal(new Set(GESCHENKE).size, GESCHENKE.length);
  for (const p of Object.keys(PLAETZE)) assert.ok(EBENEN.includes(p), p + ' wird gezeichnet');
});

test('Anlegen: ein Teil je Platz, Ersetzen meldet das alte Teil, zwei Hände', () => {
  const b = {};
  assert.deepEqual(anlegen(b, 'bommelmuetze_rot'), { platz: 'hut', weg: null });
  assert.deepEqual(anlegen(b, 'zylinder'), { platz: 'hut', weg: 'bommelmuetze_rot' });
  assert.equal(anlegen(b, 'reisigbesen').platz, 'hand_r');
  assert.equal(anlegen(b, 'laterne').platz, 'hand_l');
  // beide Hände voll: ersetzt rechts
  assert.deepEqual(anlegen(b, 'gitarre'), { platz: 'hand_r', weg: 'reisigbesen' });
  // dasselbe Teil in die andere Hand wandert, statt doppelt zu erscheinen
  anlegen(b, 'gitarre', -1);
  assert.equal(b.hand_l, 'gitarre'); assert.equal(b.hand_r, undefined);
  assert.equal(abnehmen(b, 'hut'), 'zylinder');
  assert.deepEqual(teileAm(b).sort(), ['gitarre']);
});

test('Wünsche: nur gesammelte Teile, verschiedene Plätze, höchstens zwei Handteile, neues Geschenk zuerst', () => {
  const rnd = zufall(7);
  for (let lauf = 0; lauf < 40; lauf++) {
    const s = freshSave();
    for (let n = 0; n < 30; n++) {
      const w = wunschFuer(s, rnd);
      assert.ok(KUNDEN_IDS.includes(w.kunde));
      assert.notEqual(w.kunde, s.letzterKunde);
      assert.ok(w.teile.length >= 1 && w.teile.length <= 3, 'Anzahl');
      if (s.auftraege === 0) assert.equal(w.teile.length, 1, 'erster Wunsch ist ganz einfach');
      for (const k of w.teile) assert.ok(s.teile.includes(k), k + ' noch nicht gesammelt');
      const pl = w.teile.map((k) => TEILE[k].platz).filter((p) => p !== 'hand');
      assert.equal(new Set(pl).size, pl.length, 'doppelter Platz');
      assert.ok(w.teile.filter((k) => TEILE[k].platz === 'hand').length <= 2);
      if (s.neu) assert.ok(w.teile.includes(s.neu), 'neues Geschenk wird gewünscht');
      assert.match(wunschText(w), /^Ich wünsche mir einen Schneemann mit .+!$/);
      // erfüllen: alle Teile anlegen -> immer möglich
      const b = {};
      for (const k of w.teile) anlegen(b, k);
      assert.ok(wunschErfuellt(b, w), 'Wunsch muss erfüllbar sein: ' + w.teile.join(','));
      auftragFertig(s, b, w);
      geschenkAuspacken(s);
    }
  }
});

test('Sterne: Wunsch, Gesicht, genug Teile', () => {
  const w = { kunde: 'hase_muetzchen', teile: ['bommelmuetze_rot'] };
  const b = {};
  assert.equal(sterne(b, w), 0);
  anlegen(b, 'bommelmuetze_rot'); assert.equal(sterne(b, w), 1);
  for (const k of ['kohleaugen_paar', 'moehrennase', 'kohlemund']) anlegen(b, k);
  assert.equal(sterne(b, w), 2);
  assert.ok(STERN_TEILE > 4);
  for (const k of ['ringelschal_rot', 'astarme', 'reisigbesen']) anlegen(b, k);
  assert.ok(teileAm(b).length >= STERN_TEILE);
  assert.equal(sterne(b, w), 3);
});

test('Fortschritt: Geschenke der Reihe nach, danach keine mehr; Park begrenzt; Tagesgeschenk einmal am Tag', () => {
  const s = freshSave();
  assert.equal(s.teile.length, START_TEILE.length);
  const gefunden = [];
  let k; while ((k = geschenkAuspacken(s))) gefunden.push(k);
  assert.deepEqual(gefunden, GESCHENKE);
  assert.equal(s.teile.length, TEIL_IDS.length);
  assert.equal(offeneGeschenke(s).length, 0);
  assert.equal(tagesgeschenkDa(s), false, 'nichts mehr zu verschenken');
  const t = freshSave();
  assert.equal(tagesgeschenkDa(t, '2026-12-13'), true);
  t.tag = '2026-12-13';
  assert.equal(tagesgeschenkDa(t, '2026-12-13'), false);
  assert.equal(tagesgeschenkDa(t, '2026-12-14'), true);
  assert.match(heute(new Date(2026, 11, 3)), /^2026-12-03$/);
  for (let i = 0; i < PARK_MAX + 5; i++) parkAufnehmen(t, { hut: 'bommelmuetze_rot' }, 'fuchs_schal');
  assert.equal(t.park.length, PARK_MAX);
  assert.equal(t.gebaut, PARK_MAX + 5);
});

test('Spielstand: kaputte Daten werden repariert, Startteile bleiben, Park wird gesäubert', () => {
  assert.deepEqual(sanitizeSave(null), freshSave());
  assert.deepEqual(sanitizeSave('quatsch'), freshSave());
  const s = sanitizeSave({ teile: ['krone', 'gibtsnicht', 'krone'], neu: 'krone', auftraege: -3, sterne: '7', park: [{ b: { hut: 'krone', nase: 'xx', foo: 'krone' }, k: 'drache' }, null, { b: 5 }], tag: 12, mute: 1, stimme: false });
  for (const k of START_TEILE) assert.ok(s.teile.includes(k));
  assert.equal(s.teile.filter((k) => k === 'krone').length, 1);
  assert.equal(s.neu, 'krone');
  assert.equal(s.auftraege, 0); assert.equal(s.sterne, 7);
  assert.deepEqual(s.park, [{ b: { hut: 'krone' }, k: null }]);
  assert.equal(s.gebaut, 1);
  assert.equal(s.tag, ''); assert.equal(s.mute, true); assert.equal(s.stimme, false);
  const neu = sanitizeSave(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(neu, s, 'Speichern und Laden ändern nichts');
});
