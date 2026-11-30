# Wellenjagd

Bootspiel im Browser (iPad, Handy, PC): Verfolgungsjagd auf dem Wasser. Reines JavaScript (ES-Module) + Three.js,
**kein Build-Schritt**, installierbare Web-App.

**Stand: Schritt 1 – die Wasserwelt** (noch keine Boote, keine Verfolger). Der Skill `boot-entwickeln` liegt in
`.claude/skills/boot-entwickeln/SKILL.md` und führt durch jedes neue Boot.

## Starten
```
python3 -m http.server 4180      # dann http://localhost:4180
```
Steuerung der Welt-Vorschau: Ziehen = verschieben · Zwei Finger / Mausrad = Zoom · WASD, Q/E drehen · M = Draufsicht.
Adresse mit `?seed=123&karte=hafen` öffnet eine bestimmte Welt.

## Aufbau
| Datei | Inhalt |
|---|---|
| `src/rng.js` | mulberry32, Hash, Wert-Rauschen, fbm – alles deterministisch aus dem Seed |
| `src/world/tiles.js` | Kacheltypen mit Physik (Höchsttempo, Grip, Bremsen, Schaden, Strömung); Kachel 4 × 4 m, Chunk 16 × 16 |
| `src/world/biomes.js` | Landschaften (Meer, Fluss, Hafen, Mangroven, Seen) mit Farben, Himmel, Nebel, Licht; Karten |
| `src/world/gen.js` | Weltgenerator: Landschafts-Gewichte, Land-Funktionen, Fluss-Netz, Kacheltypen, Stege, Brücken, Deko |
| `src/world/models.js` | Modelle als Quader-Listen `[x, y, z, B, H, T, Farbe, Neigung, Drehung]`, 1 Klötzchen = 0,25 m |
| `src/world/chunks.js` | Chunk-Meshes (Land-Schachbrett, Wasser-Shader mit Glanz/Schaum/Strömung, Deko je Materialgruppe) |
| `src/main.js` | Szene, Licht, feste 60-Hz-Logik, Kamera, Oberfläche, Draufsicht, Test-Zugang `window.__wj` |

## Prüfen
```
npm test                                   # Welt-Tests (Determinismus, Erreichbarkeit, Kacheltypen, Tempo)
node tools/topview.mjs 7 gemischt 768 0 0 bilder/draufsicht.png    # Draufsicht als Bild
node tools/welt-bilder.cjs 390 844 test    # Bilder im Spiel + Leistung (Playwright, Seite muss laufen)
node tools/boot-ansichten.cjs nachtwal     # drei Ansichten eines Boots + Test auf allen Karten
```
Three.js r170 liegt in `vendor/` (MIT-Lizenz, siehe `vendor/three-LICENSE.txt`).
