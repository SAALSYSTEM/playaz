# Mau-Mau

Kartenspiel ab 6 Jahren, Spielpfad **`/spiele/mau-mau`** (Hochformat, auch Querformat und Rechner). Am Tisch sitzen 2 bis 6: **mit Freunden per Link**, **in offener Runde gegen echte Leute** oder **allein gegen Computer**. Eigenes Kartendeck: Herz ist eine Rockband, Karo ein Rennteam, Pik eine Gruselbande, Kreuz eine Waldbande. Maskottchen ist eine Katze mit Sonnenbrille. Die Mitspieler sind die zehn Figuren aus [Hitzköpfe](HITZKOEPFE.md).

## Regeln

- Jeder bekommt sechs Karten. Bis drei Spieler ein Blatt (32 Karten), ab vier zwei Blätter (64), damit der Stapel auch nach vielen Siebenern reicht. Oben liegt am Anfang nie eine Sonderkarte.
- **Ablegen:** gleiche Farbe oder gleicher Wert. Passt nichts, eine Karte ziehen. Kann man danach legen, darf man das sofort oder behält die Karte. Freiwillig ziehen ist erlaubt (das Spiel fragt einmal nach).
- **Sieben:** Der Nächste zieht zwei Karten und ist fertig. Mit eigener Sieben gibt er weiter: vier, sechs, acht …
- **Acht:** Der Nächste setzt aus. Zu zweit ist man gleich noch einmal dran.
- **Bube:** passt auf alles außer auf einen Buben („Bube auf Bube stinkt“), dazu wünscht man sich eine Farbe.
- **Mau:** Wer seine vorletzte Karte legt, tippt auf die Katze (vorher im eigenen Zug oder kurz danach). Wer es vergisst, kann 4,8 Sekunden lang ertappt werden und zieht dann eine Strafkarte. Ertappen geht mit derselben Katze: Sie schlägt nach 0,65 Sekunden Alarm.
- **Kronen:** Jede gewonnene Runde gibt eine Krone. Wer drei hat, ist Mau-Mau-Meister, danach fangen alle neu an. Den nächsten Anfang macht, wer die meisten Karten übrig hatte.

Eine Runde dauert etwa eineinhalb bis drei Minuten. In der Simulation sind es im Mittel 19 Züge zu zweit und 45 zu sechst.

## Bedienung

- Passende Karten leuchten und stehen höher. Antippen legt, seitlich wischen wählt eine andere, nach oben ziehen wirft die Karte auf die Ablage. Passt sie nicht, sagt das Spiel, was gebraucht wird.
- Ab etwa zehn Karten liegen sie auf dem Handy in zwei Reihen. Auch bei 24 Karten bleibt von jeder ein Streifen antippbar.
- Mitspieler antippen: Tomate, Torte, Blumen oder Wecker werfen. Wer Strafkarten bekommt, sieht kurz „Rache!“.
- Rechner: Pfeile wählen, Enter legt, Leertaste zieht, M ruft „Mau“, 1 bis 4 wünscht eine Farbe, Esc öffnet das Menü.

## Wer sitzt am Tisch

- **Mitspieler suchen:** immer zu viert, ohne Namen und ohne Chat. Kommt 30 Sekunden lang niemand dazu, füllen Computer auf. Bis 60 Sekunden nach dem Start rückt der Nächste, der sucht, für einen Computer nach. Nach der Runde geht es am selben Tisch weiter mit allen, die „Nächste Runde“ tippen (9 Sekunden Zeit, sobald der Erste getippt hat).
- **Mit Freunden:** Link oder sechsstelliger Code, bis zu sechs Leute. Der Gastgeber stellt ein, wie viele Computer mitspielen. Kommt jemand mitten in der Runde, löst er einen Computer ab oder ist ab der nächsten Runde dabei.
- **Gegen Computer:** läuft ganz im Browser, mit Pause und schnellerem Tempo.
- **Wer trödelt oder verschwindet:** 18 Sekunden je Zug. Nach zwei verpassten Zügen spielt der Computer weiter, bis man sich wieder rührt. Bricht die Verbindung ab, bleibt der Platz reserviert.
- Jede Figur hat ein Temperament (`ART` in `regeln.js`): Pia jagt gern mit Siebenern, Trude merkt fast jedes vergessene „Mau“, Olli und Bodo vergessen es selbst oft. Computer kennen nur ihre eigene Hand und was offen liegt (Test).

## Technik

| Datei | Aufgabe |
| --- | --- |
| `regeln.js` | Regeln, Computer und Ablauf eines Tischs, ohne DOM und Netz. **Läuft im Browser und im Worker** |
| `tisch.js` | Anordnung für jede Spielerzahl und jeden Bildschirm (`anordnung`, `handPlaetze`), Karten und ihre Bewegungen |
| `karten.js` | Aufbau einer Karte. Zahl, Zeichen, Muster und Wirkung zeichnet das Spiel, nur die Figuren sind Bilder |
| `game.js` | Menü, Warteraum, Runde, Werfen, Ende. Spielt Nachrichten nacheinander ab und gleicht danach mit dem Stand ab. Die eigene Karte fliegt sofort, ohne auf den Server zu warten |
| `netz.js` | Quelle der Partie: `Solo` (Browser) oder `Leitung` (WebSocket mit Wiederverbinden) |
| `ton.js`, `sprueche.js`, `bilder.js` | Klänge, Ausrufe, Bildadressen |

Eine Karte ist eine Zahl: `k % 8` ist der Wert, `(k % 32) >> 3` die Farbe.

Bilder: ChatGPT, Vorlage in `design/mau-mau/PROMPTS.md`, aufbereitet von `tools/mau-mau-assets.py`. Figuren, Wurfsachen und Spielzimmer liegen bei Hitzköpfe. Alle Klänge entstehen im Browser, auch das „Mau“. Musik vorläufig „Cheerful Game Zoo“ von Denis Pavlov (Pixabay), gemeinsame Datei mit „Ab in den Stall!“. Eigenes Lied: Datei nach `sound/` legen und `MUSIK` in `ton.js` ändern. Eigener Katzenlaut: `mau: 'mau.mp3'` in `DATEIEN` eintragen.

**Speicher:** `maumau.v1` (Figur, Name, Runden, Siege, Meistertitel, Ertappte; mit Konto abgeglichen). Der Platz am Tisch liegt nur im Tab (`sessionStorage`, `maumau.tisch`).

## Live-Tische

- `src/mau-mau.js` (Cloudflare, Klasse `MauTisch`, Bindung `MAU`, Migration `mau-v1`), aufgebaut wie Hitzköpfe: ein Objekt je Tisch, eines vermittelt offene Runden, eines zählt. Keine Tabelle in Supabase.
- Gemischt wird auf dem Server. Jeder bekommt nur seine eigenen Karten geschickt: `sicht` und `ereignisse` in `regeln.js` schneiden alles andere heraus. Erst am Ende der Runde liegen die Hände offen.
- `POST /api/mau-mau/neu`, `/rein` und `/suche` geben Code und geheimen Platzschlüssel zurück, danach WebSocket `/api/mau-mau/ws?code=…` mit `hallo` als erster Nachricht. `GET /offen` zeigt, ob jemand wartet, `GET /stats` liefert nur Summen.
- Ein Tisch wird gelöscht, wenn niemand mehr da ist, spätestens 45 Minuten nach dem letzten Start. Adressen mit `?tisch=` stehen auf noindex.
- KI-Assistenten können einen Tisch reservieren ([KI_ANBINDUNG.md](KI_ANBINDUNG.md)).

## Prüfen

- `node --test tests/mau-mau-sim.test.mjs` (Regeln, 750 ganze Runden, Tischablauf, niemand sieht fremde Karten)
- `node --test tests/mau-mau-browser.test.mjs` (ganze Runden mit dem Finger, Sonderkarten, „Mau“, 17 Bildschirmgrößen, Tastatur, Klänge, ohne Server)
- `npx wrangler dev --local --port 8787`, dann `MAU_LOCAL=http://127.0.0.1:8787 node --test tests/mau-mau-tisch.test.mjs` (bis zu drei Handys an einem Tisch, offene Runde)
- Safari: Apples Browser-Technik lässt sich hier mit `apt-get install webkit2gtk-driver xvfb` und Selenium (`webdriver.WebKitGTK`) prüfen. Damit gefunden: Fenster mit `display:grid` zieht Safari ohne `align-content:start` auf volle Höhe; ohne 3D zeigte jede Karte ihre Rückseite.

Testhilfen: `?schnell` (kein Ton, keine Hinweise), `window.__mm`.

**Einmalig nach dem Veröffentlichen:** SQL aus `supabase/migrations/20270102100000_mau_mau.sql` im SQL Editor ausführen (Katalog, Favoriten, Spielstand im Konto).
