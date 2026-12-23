# Welt 12 „A New Life“ – Überarbeitung: einfach, groß, motivierend

Stand: Vorschlag. Logik, Wirtschaft und Speicherstände bleiben gleich, geändert werden nur Bedienung, Führung und Belohnungen.

## 1. Ziel

Welt 12 soll sich wie ein gutes Handy-Tycoon-Spiel anfühlen:
- In unter 5 Sekunden ist klar, was als Nächstes zu tun ist.
- Jede Entscheidung braucht 1–2 Tipps.
- Jeder Kauf und jeder fertige Umbau fühlt sich wie eine Belohnung an.

Die Tiefe (Etagen, Einheiten, Vorlagen, Blocks, Komplexe) bleibt erhalten. Sie wird aber erst gezeigt, wenn man sie will.

## 2. Was heute nervt

| Problem | Wo |
|---|---|
| Zu viele kleine Knöpfe und Chips nebeneinander | Hausfenster, Verwaltung, Etagen-Editor |
| Man muss Etagen und Einheiten verstehen, bevor man Geld verdient | Etagen-Editor |
| Es ist unklar, welcher Ausbau sich lohnt | Umbau-Liste zeigt Preis, aber nicht klar „+X pro Monat“ |
| Die Mehrfachauswahl ist immer da und verwirrt | Häuser-Reiter |
| Es gibt kein Ziel und keinen roten Faden nach dem ersten Hauskauf | Welt-Reiter |
| Fertige Baustellen gehen unter | nur ein Eintrag in den Nachrichten |

## 3. Grundregeln für alle Menüs

1. **Ein Ding pro Zeile:** eine Karte und ein großer Knopf rechts, keine drei Chips nebeneinander.
2. **Große Ziele zum Tippen:** Knöpfe mindestens 48 px hoch, Schrift 15–16 px, Titel 18 px.
3. **Jeder Preis mit Wirkung:** immer „kostet X · bringt +Y/Monat · Z Tage“, dazu „lohnt sich nach N Monaten“.
4. **Profi-Sachen eingeklappt:** Etagen, Zusammenlegen/Teilen, Vorlagen und Mehrfachauswahl liegen hinter „Profi“ oder „Mehr“.
5. **Eine Empfehlung:** überall, wo es sinnvoll ist, gibt es einen hervorgehobenen Knopf „Empfohlen“ in Orange.
6. **Keine Popups, die stören:** Bestätigen durch zweimal Tippen oder über die feste Leiste unten.
7. **Gleicher Stil:** dunkles Navy, orange Akzente, Voxel/SVG-Icons, keine Emojis.

## 4. Neuer Aufbau

Unten bleiben drei Reiter, mit neuen Inhalten.

### 4.1 Reiter „Welt“ → Zentrale
- **Kopfkarte:** Geld pro Monat (groß, zählt hoch), Hauswert gesamt, Belegung als Balken.
- **„Dein nächster Schritt“:** eine große orange Karte mit genau einer Empfehlung, zum Beispiel:
  - „Kauf dein erstes Haus – Rue des Lilas 12, 14 Mio, bringt 180 Tsd/Monat“
  - „Baustelle fertig in Rue Haute 3 – ansehen“
  - „Aufzug in Bd. Saint-Valéry 8 lohnt sich am meisten: +140 Tsd/Monat für 3,5 Mio“
  - „5 Bewerber warten bei Logis“
  - „Noch 1 Haus, dann gehört dir der ganze Block (−10 %)“
- **Ziele (Karriere-Leiter):** drei offene Ziele mit Fortschrittsbalken und Belohnung (siehe 6).
- **Orte:** die Knöpfe zum Hinfliegen bleiben, als waagerechte Leiste.
- **Nachrichten:** die letzten drei.
- **Neustart:** bleibt ganz unten.

### 4.2 Reiter „Häuser“ → drei große Reiter: Meine · Kaufen · Regler

**Meine** (ersetzt die heutige Verwaltung):
- Große Karten pro Haus mit diesen Angaben:
  - Adresse,
  - Nutzung als Icon und Wort,
  - Geld pro Monat,
  - Belegungsbalken,
  - Stern-Badge, wenn es ein Luxusviertel ist,
  - orangener Punkt bei „Hier geht was“ (Baustelle fertig, Ausbau empfohlen, leer).
- **Filter als 4 große Tabs:** Alle · Braucht Aufmerksamkeit · Baustelle · Bringt am meisten.
- **Sortierung:** ein Knopf, der umschaltet.
- **„Mehrere bearbeiten“:** ein Knopf ganz unten. Erst er schaltet die heutige Mehrfachauswahl samt Vorlagen frei.

**Kaufen:**
- Die drei Listen „Beste Lage“, „Günstig“ und „Block vervollständigen“ bleiben.
- Jede Karte zeigt „lohnt sich nach N Monaten“.
- Der Knopf zeigt die Bank-Finanzierung gleich mit an: „Kaufen · 14 Mio (Bank leiht bis 5,6 Mio)“.

**Regler:** bleibt, aber mit größeren Schiebern und einer Live-Vorschau „vorher/nachher“ in einer Zeile.

### 4.3 Hausfenster (Antippen auf der Karte oder in der Liste)

Oben stehen ein großes Bild-Icon der Nutzung, die Adresse, die Lage-Sterne und „+X/Monat“. Darunter folgen drei Reiter.

**Reiter 1 – Übersicht**
- Drei Kennzahlen groß: Geld/Monat, Belegung, Wohnqualität.
- **„Empfohlen“-Karte:** der beste nächste Ausbau für genau dieses Haus (Logik in 5.2).
- **„Was soll das Haus sein?“:** 5 große Profil-Karten (Logik in 5.1). Die aktive ist markiert, ein Tipp öffnet eine Vorschau mit Kosten, Dauer und neuem Ertrag. „Umbauen“ steht in der festen Leiste unten.
- Ist eine Baustelle offen: ein Fortschrittsbalken mit Tagen. Ist sie fertig: die Belohnungskarte aus 6.

**Reiter 2 – Ausbauen**
- Alle Umbauten (Fassade, Balkone, Aufzug, Dachterrasse, Penthouse, Pool, Lobby, Hofgarten, Licht, Solar und die großen Ausbauten) als große Karten.
- Jede Karte zeigt Icon, Name, „+Y/Monat“, Preis, Dauer und „lohnt nach N Monaten“.
- Gesperrte Karten sind grau mit Grund („braucht Aufzug“). Ein Tipp auf eine gesperrte Karte springt zur benötigten Karte.
- Reihenfolge: zuerst, was sich am schnellsten lohnt.
- Zusammenlegen mit Nachbarn (Komplexe) kommt als eigener Abschnitt unten, nur wenn möglich.

**Reiter 3 – Etagen (Profi)**
- Der heutige Etagenstapel, aber groß: eine Zeile pro Etage, Farbe = Nutzung.
- Ein Tipp auf eine Etage öffnet unten ein Fach:
  - 6 große Nutzungs-Knöpfe mit Icon (Miete, Ferien, Büro, Laden, Café/Restaurant, Hotel),
  - 3 Knöpfe für die Ausstattung (Standard/Gehoben/Luxus),
  - „Übernehmen“.
- Teilen, Zusammenlegen, Maisonette und Namen liegen unter „Mehr“.
- Die feste Leiste unten zeigt Änderungen, Kosten, Tage und den neuen Ertrag, dazu „Verwerfen“ und „Umbauen“.

## 5. Neue Logik (nur Hilfsfunktionen, keine neue Wirtschaft)

### 5.1 Haus-Profile (Einfach-Modus)
Ein Profil ist eine fest eingebaute Vorlage aus Rollen (gibt es schon: `ROLES`, `applyRoles`, `previewPlan`, `applyPlan`).

| Profil | Erdgeschoss | Etagen | Oben/Penthouse | Dach | Braucht |
|---|---|---|---|---|---|
| Wohnhaus | Miete | Miete | Miete (Luxus, wenn Penthouse) | Terrasse | – |
| Ferienwohnungen | Café | Ferien | Ferien Luxus | Dachbar | Dachterrasse für die Bar |
| Hotel | Hotel-Lobby/Restaurant | Hotel | Suite | Dachrestaurant | Lobby, Aufzug |
| Büros & Läden | Laden | Büro | Büro Gehoben | Terrasse | – |
| Gemischt | Café/Laden | Miete | Ferien | Terrasse | – |

- Fehlt etwas, das das Profil braucht, steht in der Vorschau: „Braucht Aufzug (+3,5 Mio, 3 Tage) – mitbauen?“. Mit einem Tipp wird beides gebaut.
- Neue Funktion `profilePlan(s, id, profile)` → Plan, danach `previewPlan` und `applyPlan` wie heute.

### 5.2 „Nächster bester Schritt“
`bestNext(s, id)` vergleicht für ein Haus:
- alle baubaren Umbauten,
- alle Profile,

und nimmt das mit der kürzesten Amortisation (Kosten / Mehrertrag pro Monat). Eine Baustelle, die gerade läuft, schließt das Haus aus.

`bestNextAll(s)` für die Zentrale nimmt die erste passende Regel in dieser Reihenfolge:
1. fertige Baustelle ansehen,
2. wartende Bewerber,
3. Block fast komplett,
4. bester Ausbau über alle Häuser,
5. Haus kaufen, wenn genug Geld da ist.

### 5.3 „Lohnt sich nach N Monaten“
`payback(cost, plus)` = aufrunden(cost / plus) Monate (= Spieltage). Es wird überall gleich angezeigt.

## 6. Spielgefühl und Belohnungen

- **Baustelle fertig:** Statt nur einer Nachricht erscheint im Hausfenster und in der Zentrale eine Karte „Fertig! Rue Haute 3 bringt jetzt +140 Tsd/Monat“, mit kurzem Zahl-Hochzählen und Ton. Antippen fliegt zum Haus. Sie stört nicht und verschwindet von selbst.
- **Hauskauf:** Die Kamera fliegt zum Haus, auf dem Dach weht kurz eine Fahne in Firmenfarbe, und eine Zahl zeigt „+X/Monat“.
- **Geld pro Monat oben:** Die Zahl zählt beim Monatswechsel sichtbar hoch.
- **Karriere-Leiter** (Ziele mit Belohnung, z. B. Bonusgeld oder Rabatt, immer 3 sichtbar):
  1. Erstes Haus kaufen
  2. Erster Umbau
  3. 1 Mio Miete pro Monat
  4. Ersten Block komplett
  5. Erstes Luxusviertel
  6. Erstes Hotel
  7. Festivalgelände kaufen
  8. Erstes ausverkauftes Konzert
  9. 10 Mio pro Monat
  10. 50 Häuser
  11. 100 Mio pro Monat
  12. Ganze Straße
- **Ränge** für die Firma, sichtbar in der Zentrale: Kleinvermieter → Hausbesitzer → Immobilienhändler → Bauträger → Stadtentwickler → Immobilien-Tycoon.

## 7. Die ersten 10 Minuten (Einstieg)

1. Ankunft in Welt 12: Die Zentrale zeigt groß „Kauf dein erstes Haus“ und darunter 3 vorgeschlagene günstige Häuser. Ein Tipp fliegt zum Haus.
2. Nach dem Kauf öffnet sich das Hausfenster auf der Übersicht: „Was soll das Haus sein?“ mit „Wohnhaus“ als Empfehlung.
3. Nach dem ersten Monat: „Dein erster Mietmonat: +X“ und das nächste Ziel.
4. Logis (Bewerber) wird erst erklärt, wenn die ersten Bewerber da sind.

Es gibt keine Tutorial-Popups, alles läuft über die Karte „Dein nächster Schritt“.

## 8. Technik und Grenzen

- Betroffene Dateien:
  - `src/ui/ui.js` (Zentrale, Hausfenster, Kaufen),
  - `src/ui/immomanage.js` (Meine, Etagen-Fach),
  - neues `src/sim/immoguide.js` (`profilePlan`, `bestNext`, `bestNextAll`, `payback`, Ziele, Ränge),
  - `style.css` (größere Klassen `im2-*`).
- Wirtschaft, Preise, `o.plan`, `o.mods`, Speicherformat: **unverändert**. Ziele speichern nur `s.immo.goals = { done: [...] }` (fehlt das, ist es leer).
- Alle heutigen Funktionen bleiben erreichbar (Profi/Mehr).
- Getestet wird an 390×844 hochkant, Knöpfe ≥ 48 px, kein waagerechtes Scrollen außer bei bewussten Leisten.
- Tests:
  - Profile ergeben gültige Pläne ohne Probleme (`planProblems` leer),
  - `bestNext` wählt die kürzeste Amortisation,
  - Ziele werden einmal vergeben,
  - alte Stände laden ohne Fehler.

## 9. Reihenfolge

1. **Phase A:** `immoguide.js` mit Profilen, bester Schritt, Amortisation und Tests.
2. **Phase B:** Hausfenster neu (3 Reiter, Profile, Ausbau-Karten, feste Leiste).
3. **Phase C:** Häuser-Reiter „Meine“ als große Karten, Filter-Tabs, „Mehrere bearbeiten“ eingeklappt.
4. **Phase D:** Zentrale mit „Dein nächster Schritt“, Ziele und Ränge.
5. **Phase E:** Belohnungen (Baustelle fertig, Hauskauf, Hochzählen), Einstieg, Bildkontrolle, Doku.

## 10. Fertig ist es, wenn

- Ein neuer Spieler ohne Erklärung in 3 Tipps ein Haus kauft und es zum Wohnhaus macht.
- Jeder Ausbau zeigt „bringt +Y/Monat“ und „lohnt nach N Monaten“.
- Im Hausfenster sind ohne Aufklappen höchstens 8 Knöpfe zu sehen.
- Alle bisherigen Funktionen (Etagen, Vorlagen, Mehrfachauswahl, Komplexe, Logis) funktionieren weiter.
- Alte Spielstände laden, alle Tests sind grün, die Screenshots sind geprüft.
