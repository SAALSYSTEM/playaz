// Guten Rutsch! – Blitzerfoto: macht aus dem Bild der Szene ein Schwarzweißfoto mit Messzeile. Reiner Spaß, kein amtliches Aussehen.
const F = '"Fredoka","Barlow",sans-serif', fmt = (n) => Math.round(n).toLocaleString('de-DE');

export function entwickeln(roh, d, ziel) {                      // roh = Farbbild der Szene, d = { v, name, meter, datum }, ziel = Zeichenfläche
  const w = ziel.width, h = ziel.height, k = w / 720, g = ziel.getContext('2d', { willReadFrequently: true }), hb = h * 0.8;
  g.save(); g.fillStyle = '#10131c'; g.fillRect(0, 0, w, h); g.drawImage(roh, 0, 0, roh.width, roh.height, 0, 0, w, hb);
  const im = g.getImageData(0, 0, w, Math.round(hb)), p = im.data; let r = 7;
  for (let i = 0; i < p.length; i += 4) { r = (r * 16807) % 2147483647; let l = (p[i] * 0.32 + p[i + 1] * 0.56 + p[i + 2] * 0.12 - 118) * 1.22 + 122 + (r % 25 - 12); l = Math.max(8, Math.min(250, l)); p[i] = l * 1.02; p[i + 1] = l; p[i + 2] = l * 0.95; }
  g.putImageData(im, 0, 0); const v = g.createRadialGradient(w / 2, hb * 0.5, hb * 0.3, w / 2, hb * 0.5, hb * 0.78); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = v; g.fillRect(0, 0, w, hb);
  g.textBaseline = 'middle'; g.fillStyle = '#10131c'; g.fillRect(0, 0, w, 62 * k); g.fillStyle = '#ffe27a'; g.font = `600 ${27 * k}px ${F}`; g.textAlign = 'left'; g.fillText(`Köln, ${d.name}`, 22 * k, 33 * k); g.textAlign = 'right'; g.fillText(d.datum, w - 22 * k, 33 * k);
  g.textAlign = 'left'; g.save(); g.translate(26 * k, hb - 78 * k); g.fillStyle = '#e02b2b'; g.beginPath(); g.roundRect(0, 0, 330 * k, 98 * k, 20 * k); g.fill(); g.fillStyle = '#fff'; g.font = `700 ${66 * k}px ${F}`; const t = String(d.v); g.fillText(t, 20 * k, 53 * k); const b = g.measureText(t).width; g.font = `600 ${32 * k}px ${F}`; g.fillText('km/h', 32 * k + b, 60 * k); g.restore();
  g.save(); g.translate(424 * k, hb - 30 * k); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 46 * k, 0, 7); g.fill(); g.lineWidth = 13 * k; g.strokeStyle = '#e02b2b'; g.beginPath(); g.arc(0, 0, 38 * k, 0, 7); g.stroke(); g.fillStyle = '#10131c'; g.textAlign = 'center'; g.font = `700 ${40 * k}px ${F}`; g.fillText('30', 0, 3 * k); g.restore();
  g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `700 ${46 * k}px ${F}`; g.fillText('Guten Rutsch!', 26 * k, hb + 70 * k); g.fillStyle = '#ffe27a'; g.font = `600 ${31 * k}px ${F}`; g.fillText(`${fmt(d.meter)} m weit gerutscht. Schaffst du mehr?`, 26 * k, hb + 114 * k); g.fillStyle = '#aebbd8'; g.font = `500 ${25 * k}px ${F}`; g.fillText('playsaal.com', 26 * k, hb + 152 * k);
  g.restore(); return ziel;
}
