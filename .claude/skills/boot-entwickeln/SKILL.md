---
name: boot-entwickeln
description: Geführte Entwicklung eines neuen Boots für das Bootspiel „Wellenjagd“ (Three.js-Klötzchen-Boote). Nutze diesen Skill IMMER, wenn ein neues Boot, Schiff, Jetski, U-Boot, eine Yacht oder ein anderes Wasserfahrzeug ins Spiel soll – auch bei „mach ein Boot wie …“, „neues Fahrzeug fürs Wasser“, „Boot nach diesem Foto“ oder wenn ein Bild von einem Boot geschickt wird. Fragt erst alles mit Auswahl-Fragen ab und baut erst, wenn alles beantwortet ist.
---

# Boot entwickeln (Wellenjagd)

Ziel: Jedes neue Boot entsteht gleich geführt – erst fragen, dann planen, dann bauen, dann prüfen. Nie bauen, bevor
alle Fragen beantwortet sind und ein angekündigtes Foto da ist. Fragen immer mit dem Auswahl-Werkzeug
(AskUserQuestion), **höchstens 4 Fragen pro Runde**; „Other“ für eigene Antworten gibt es automatisch.

## Runde 1 – Was für ein Boot?
1. **Gruppe:** Schnell & sportlich · Groß & robust · Alltag & Luxus · Ausgefallen
2. **Genaue Art** (je nach Gruppe, als zweite Frage in derselben oder der nächsten Runde):
   - Schnell: Speedboot · Rennboot (Offshore) · Jetski · Tragflügelboot
   - Robust: Schlepper · Küstenwache-Kreuzer · Fischkutter · Luftkissenboot
   - Luxus: Yacht · Sportyacht · Segelboot/Katamaran · Hausboot
   - Ausgefallen: Amphibienfahrzeug · U-Boot (taucht kurz ab) · Wikingerschiff · Fantasie
3. **Seltenheit:** Gewöhnlich (250) · Selten (600) · Episch (1500) · Legendär (4000) · Mythisch (nur Belohnung)
4. **Besonderheit:** mehr Münzen · Münz-Magnet · Rammbug · Turbo/Nitro · keine
5. **Hauptfarbe** (vier kräftige Vorschläge passend zur Art)

Wenn die Gruppe noch offen ist, Gruppe + Seltenheit + Besonderheit + Farbe zuerst fragen, die genaue Art danach.

## Runde 2 – Vorbild und Name
- **Vorbild/Foto:** Gibt es ein Foto? Wenn ja: „Schick es mir, ich warte damit.“ Dann wirklich warten.
  Ähnliche Boote, die schon in der Garage sind, nennen und fragen, worin sich das neue unterscheiden soll.
- **Details zur Besonderheit:** z. B. wie stark der Turbo, wie groß der Magnet-Radius, Rammbug-Form.
- **Name:** genau 3 abgewandelte, eigene Vorschläge. **Nie echte Marken oder Modellnamen** (auch nicht leicht verändert
  erkennbar), keine echten Personen.

## Plan zusammenfassen (vor dem Bauen, in einfachen Worten)
Bei einem Foto zuerst die **Konturen ablesen** und aufschreiben:
- **Rumpfform:** V-Rumpf · Katamaran (zwei Rümpfe) · flach (Hausboot, Luftkissen) · rund (U-Boot)
- **Bug:** spitz/hochgezogen/stumpf · **Deck:** offen, Sitzbänke, Liegefläche
- **Kabine/Brücke:** Lage, Höhe, Scheiben · **Heck:** Motor (Außenborder, Innenborder, Düse), Plattform
- **Aufbauten:** Mast, Radarbügel, Reling, Kran, Rettungsring, Antennen, Lichter
Dazu: Werte (siehe unten), Besonderheit, Farbe, Name. Dann bauen.

## Bauen
- Modell = Liste von Quadern wie in `src/world/models.js`: `[x, y, z, Breite, Höhe, Tiefe, Farbschlüssel, Neigung, Drehung]`,
  1 Klötzchen = 0,25 m, x/z = Mitte, y = Unterkante. Farbschlüssel aus `PALETTE` (oder dort neue anlegen, mit
  Materialgruppe matt · lack · glas · chrom · leuchten · rueck).
- **Große Flächen als durchgehende Platten** (Deck, Rumpfseiten, Scheiben) – keine Treppen aus vielen kleinen Klötzen.
  Schräge Flächen (Bug, Frontscheibe) mit „Neigung“ statt Stufen.
- Motorboote bekommen eine **Heckwelle** (Kielwasser-Partikel), Segelboote **Mast und Segel** (Segel als dünne,
  geneigte Platte). Lichter: Positionslichter rot (backbord, links) und grün (steuerbord, rechts), Toplicht weiß.
- Größen grob: Jetski 3 m, Speedboot 6–8 m, Yacht 14–20 m, Schlepper 10–12 m. Wasserlinie bei y = 0; der Rumpf
  reicht etwas darunter (−0,25 bis −0,75 m).
- **Werte nach Seltenheit** (Grundwerte, Art verschiebt sie):

  | Seltenheit | Höchsttempo | Beschleunigung | Lenkung | Grip | Masse | Leben |
  |---|---|---|---|---|---|---|
  | Gewöhnlich | 22–26 m/s | 6–8 | 1,6–1,9 | 0,7–0,8 | 1,0 | 100 |
  | Selten | 25–29 | 7–9 | 1,7–2,0 | 0,75–0,85 | 1,0 | 115 |
  | Episch | 28–33 | 8–11 | 1,8–2,2 | 0,8–0,9 | 1,1 | 130 |
  | Legendär | 31–36 | 10–13 | 1,9–2,4 | 0,85–0,95 | 1,2 | 150 |
  | Mythisch | 34–40 | 12–15 | 2,0–2,6 | 0,9–1,0 | 1,3 | 170 |

  Art: schnell = mehr Tempo, weniger Leben · robust = mehr Masse/Leben/Rammkraft, weniger Tempo · Jetski = beste
  Lenkung, wenig Leben · **Tiefgang** (`stats.draft`): 'flach' (Jetski, Schlauchboot, Speedboot, Luftkissen) fährt über
  Flachwasser, Sandbank und Riff ohne Bremsen/Schaden, 'tief' (Yachten, Kutter, Schlepper) wird dort langsamer · Luftkissenboot = fährt über Sandbänke/Matsch ohne Bremsen · U-Boot = kurz abtauchen
  (Verfolger verlieren es) · Segelboot = langsamer, aber Rückenwind-Bonus.
- Physik der Kacheln steht in `src/world/tiles.js` (maxSpeed, grip, brake, damage, push) – ein Boot darf das nicht
  ändern, nur seine eigenen Werte.

## Prüfen
1. **Drei Ansichten rendern** (seitlich, schräg von vorn, von oben) mit Playwright und mit dem Foto vergleichen.
2. **Im Spiel fahren** (Test-Zugang `window.__wj`): offenes Meer, enger Fluss, Hafen mit Stegen, Mangroven.
3. **Alle Karten testen** (Gemischt, Inselmeer, Flüsse, Hafenstadt, Mangroven, Seen): Boot erscheint, nichts flackert,
   Bildrate stabil. Dreiecke des Modells nennen (Ziel: unter 3000).
4. `node --test tests/*.test.mjs` muss grün sein. Dann hochladen (Commit + Push).

## Abschluss
- Die drei Bilder schicken.
- **Ehrlich sagen, was vom Foto abweicht** (z. B. „Scheibe ist flacher“, „Radarbügel vereinfacht“) und warum.
- Werte in einer kleinen Tabelle zeigen.
