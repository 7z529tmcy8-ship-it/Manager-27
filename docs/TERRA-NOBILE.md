# Terra Nobile – Wein & Trüffel

Zweites Spiel im selben Projekt (Ordner `nobile/`). Beim ersten Start fragt die Seite: **Rif Empire** oder **Terra Nobile**.
Die Wahl wird gemerkt; „Spiel wechseln“ im Menü beider Spiele führt zurück zur Auswahl (`?wahl`). Beide Spiele speichern getrennt
(`rif-empire-v1` und `terra-nobile-v1`). Alles ist erfunden: Orte, Restaurants, Firmen. Ein Spiel von Up!Studios.

## Ablauf
- Ein Spieljahr hat 12 Tage, jeder Tag ist ein Monat. Start: März 2027.
- **Weinlese automatisch:** im September (späte Sorten im Oktober) gehen Helfer, später Raupe, Vollernter und Drohnen durch die Reihen.
  Danach gärt der Wein 2 Tage und kommt in den Keller.
- **Keller:** jede Partie hat Punkte (Jahrgangswetter, Kelterhaus, Terroir, Sorte). Wein wird mit dem Alter wertvoller bis zum Höhepunkt;
  dort kommt er von selbst in den Verkauf. Regel für neue Jahrgänge: alles verkaufen, gute lagern, alles lagern.
- **Verkauf jeden Abend 18 Uhr:** Lieferverträge (Restaurants, Hotels, Yachten) → Vinothek → Online-Weinhandlung → Weinhändler → Export per Schiff.
- **Trüffel:** Haine mit geimpften Eichen; nach 6 Tagen suchen die Hunde jeden Tag von selbst. Frische Trüffel verlieren an Wert;
  alle 3 Tage um 10 Uhr ist Markt (Versteigerung). Alte Trüffel gehen an die Manufaktur (Öl, Salz, Butter) oder an den Händler.
  Der Weiße Trüffel wächst nur wild im Eichenwald der Riviera.
- **Rebschule:** zwei Reben veredeln plus Zutaten (Meersalz bis Goldstaub). Jede Eigenschaft kommt von einem Elternteil, Zutaten verschieben
  Werte, manchmal Mutation (Mondtrauben, Goldbeeren, Perlwein …) oder Fehlschlag. Ab Stufe 2 auch Trüffel-Sporen (Mondtrüffel, Rubintrüffel …).
  Bis zu 30 eigene Sorten; sie wandern beim Umzug mit.
- **14 Gebäude/Ausbauten** mit je 10 Stufen, jede Stufe sichtbar auf dem Hof. Welt 1 bis Stufe 5, Welt 2 bis Stufe 10.

## Welten
| Welt | Ort | Besonderheit | Preis |
|---|---|---|---|
| Riviera di Lucentera | Italien, Bucht mit bunten Häusern, Küstenbahn, Terrassen | Weißer Trüffel wild, Wochenmarkt | Start |
| Côte des Lavandes | Frankreich, rote Felsen, Bergdorf, Lavendel-Hochland | Trüffelmarkt (+30 %), Périgord-Trüffel | 1,2 Mio € |

Weitere Welten sind geplant, aber noch nicht gebaut.

## Technik
- `nobile/src/sim/` Logik ohne Browser (getestet in `tests/nobile.test.mjs`).
- `nobile/src/world/` Karte (1-m-Kacheln, 320 × 320 m), Gelände mit Trockenmauern, Dorf, Weingut, Leben (Zug, Lieferwagen, Möwen).
- `nobile/src/ui/` Oberfläche (Papier, Weinrot, Olive, Gold), eigene SVG-Icons, keine Emojis, keine Popups (nur kurze Hinweise).
- Nutzt `src/world/voxel.js` und `src/ui/sound.js` aus Rif Empire mit.
