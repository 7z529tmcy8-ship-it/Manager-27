# Rif Empire – Version 0.1

Wirtschaftssimulation in Voxel-Grafik (Three.js, ohne Build-Schritt). Fiktive Küstenregion Marsa Taziri: eigene
Plantage ausbauen, Personal führen, Finanzen steuern, Immobilien kaufen und auf Ereignisse reagieren. Alle Personen,
Orte und Firmen sind erfunden; Abläufe sind abstrakte Spielmechanik.

- Starten: `npm start`, dann http://localhost:4180
- Tests: `npm test` (Wirtschaft, Ereignisse, Speichern)
- Hosting: Vercel baut mit `node tools/build.mjs` nach `dist/`

## Aufbau
- `src/sim/` – reine Simulation: `economy.js` (Stundentakt, Schätzung, Aktionen), `news.js` (Lagen und Nachrichten im Hintergrund, ohne Popups), `shop.js` (Online-Shop), `veleane.js` (Schmuckshop-Modus VELEANE), `lab.js` (Untergrund-Labor), `data.js`, `save.js`
- `src/world/` – Voxel-Welt: `map.js` (Gelände, Fluss, Küste, Straßen), `world.js` (Dörfer, Hafen, Vegetation, Immobilien),
  `farm.js` (Plantage, wächst mit dem Ausbau), `life.js` (Figuren, Fahrzeuge, Boote, Polizei, Staub), `voxel.js`, `models.js`
- `src/ui/` – Oberfläche: `ui.js` (Topbar, Reiter, Regler, Menü), `shopapp.js` (Shop-App im Vollbild), `velapp.js` + `studio.js` (VELEANE-Handy, Creative Studio), `icons.js` (eigene Voxel-Icons)
