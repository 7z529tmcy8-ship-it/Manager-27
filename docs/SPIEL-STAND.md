# Rif Empire – aktueller Stand (Briefing für andere KIs)

> Zweck dieses Dokuments: Eine andere KI soll das Spiel verstehen und **passende neue Ideen** entwickeln, die zur Philosophie, zum Design und zum bestehenden Code passen. Stand: 21. Dezember 2026.

---

## 1. Was ist das Spiel?

**Rif Empire** ist eine **Wirtschafts- und Aufbausimulation in Voxel-Grafik** (Minecraft-artige Klötzchen, Three.js) für **Handy (iPhone, hochkant) und Tablet/PC**, gespielt im Browser.

- Man startet mit einem kleinen Hof in **Marsa Taziri** (fiktiver Ort im Rif-Gebirge, Marokko) und baut eine **fiktive Cannabis-Plantage** zu einem Imperium aus.
- Später zieht man durch **8 Welten** (Marokko → Wüste → Florida → Russland → Tropen → Karibik → Amazonas → Mexiko/San Delgado) und baut jedes Mal eine neue Farm auf.
- Spielgefühl: entspannter Idle-/Tycoon-Mix wie gute Mobile-Games: sofortige Rückmeldung, sichtbarer Fortschritt, „juicy“ Belohnungsmomente.
- Sprache: **komplett Deutsch**, einfache, lockere Texte.

### Zielgruppe & Ton
- Jugendliche/junge Erwachsene, Mobile-Spieler.
- Ton: locker, comic-haft, ein bisschen frech, nie brutal oder realistisch-düster.

---

## 2. Harte Regeln (Philosophie & No-Gos)

Diese Regeln gelten für jede neue Idee:

1. **Alles ist fiktiv und abstrakt.** Keine echten Anbau- oder Verarbeitungsanleitungen, keine realen Abläufe. Spielmechanik ist bewusst vereinfacht.
2. **Keine harten Drogen.** Keine echten Namen harter Drogen im Spiel. **Koka nur als Blätter und Koka-Tee**, keine Verarbeitung zu Pulver.
3. **Cannabis-Sortennamen dürfen echt sein** (z. B. „OG Kush“, „Blue Dream“).
4. **Keine echten Marken, Logos, Firmen oder echten Waffennamen.** Waffen heißen generisch (Pistole, Schrotflinte …).
5. **Gewalt nur comic-haft.** Beim Überfall-Minispiel kippen Getroffene einfach um, kein Blut.
6. **Keine Steuern- oder Legal-Business-Themen**, keine Bürokratie-Mechaniken.
7. **Keine nervigen Popups, keine Zwangsentscheidungen, keine Ziel-Leiste**, die drängelt. Hinweise sind kurz und nicht blockierend (Toasts).
8. **Keine Emojis in der Oberfläche.** Alle Icons sind eigene Voxel- oder SVG-Icons.
9. **Kein Entwickler- oder Cheat-Knopf** im Spiel.
10. **Kamera dreht sich nicht beim Zoomen mit zwei Fingern.**
11. **Spielstände bleiben kompatibel**: Neue Felder bekommen Standardwerte beim Laden.
12. Alle Personen, Orte und Firmen sind erfunden (Hinweis im Menü).

---

## 3. Design & Look

- **Voxel-Stil**: Alles besteht aus Quadern (1 Voxel = 0,25 m). Modelle sind Listen von Boxen; viele Boxen werden je Material zu **einem Mesh** zusammengefasst (wenig Draw-Calls).
- **Materialgruppen**: matt, Glas (transparent), Chrom/Metall (spiegelt), leuchtend (Nachtlichter, Neon).
- **Tag-Nacht-Zyklus** mit Dämmerung, Nachtlichtern, Lampen, Neon.
- **UI**: dunkles **Navy-Design** (dunkelblau), runde Karten, kräftige Akzentfarbe Orange-Rot, gut lesbare Schrift, Bottom-Sheet-Menüs auf dem Handy.
- **Unten Navigation**: Welt · Plantage · Geld · Team. Oben: Geld, Gewinn/Tag, Tag/Uhrzeit, Tempo (Pause, 1×, 2×, 4×), Menü (☰).
- **Statuschips**: Polizei-Aufmerksamkeit (Balken), Online-Shop (Bestellungen), Nachrichten.
- **Splash-Screen** (Studio-Logo) mindestens 3 Sekunden, ohne Ladebalken.
- **Fotomodus** (im Menü): alle Menüs aus, Spiel pausiert, Regler für Tageszeit/Neigung/Drehung/Weite, Foto teilen/speichern.
- **„Juicy“-Prinzip**: Jede Aktion hat sofortige Rückmeldung (Ton, Animation), einen großen Moment (z. B. Enthüllung im Mischkessel, Münzregen bei Ernte) und eine sichtbare Belohnung. Lange Animationen sind überspringbar.

---

## 4. Kern-Spielschleife

1. **Felder** bepflanzen (Sorten wählen) → Pflanzen wachsen sichtbar (Stufen, Blüte, Farbe der Sorte).
2. **Ernte** (mit Animation: Blüten fliegen ins Trockenhaus/Lager) → Ware ins **Lager**.
3. **Verkauf**: jeden Abend um 18 Uhr kaufen Händler aus dem Lager (Nachfrage begrenzt). Dazu Export-Wege (siehe unten).
4. **Geld** in Ausbau stecken: Gebäude-Stufen, mehr Felder, Land, Gewächshäuser, Personal.
5. **Risiko managen**: Polizei-Aufmerksamkeit, Rivalen, Stimmung der Leute, Lagerplatz.
6. **Weiterziehen** in die nächste Welt, wenn genug Geld da ist.

### Steuerung über Regler (Plantage)
Löhne · Arbeitsintensität · Qualitätsinvestition · Wartungsbudget · Automatisierung · Ausbauinvestition · Finanzreserve · Risikobereitschaft. Jede Änderung zeigt sofort neue Schätzungen. Die echten Folgen entwickeln sich über Spieltage.

### Wichtige Werte
Geld (DH), Vermögen, Gewinn/Tag, Lager (kg, Kapazität), Qualität, Ruf, Stimmung der Belegschaft, Polizei-Aufmerksamkeit, Kredit/Schulden (Pleite möglich).

### Zeit
1 Spielstunde = 1,25 s bei 1×. Ein Tag = 30 s bei 1× bzw. 7,5 s bei 4×.

---

## 5. Welten (Progression)

Jede Welt hat eine **Stufen-Obergrenze** („Cap“). Man sieht dort nur Upgrades bis zu dieser Stufe; höhere zeigen „ab Welt X“. Beim Weiterziehen zahlt man den Preis, startet mit einer **neuen Farm** und bekommt **10 % des Vermögens** als Startgeld. Alte Welten bleiben gespeichert und können besucht werden. Eigene Sorten bleiben in ihrer Welt.

| # | Welt | Stadt | Max. Stufe | Preis | Besonderheit |
|---|---|---|---|---|---|
| 1 | Marokko – Rif | Marsa Taziri | 4 | – | grüne Hügel, Olivenhaine, Küste |
| 2 | Marokko – Wüste | Ksar Tamdult | 7 | 5 Mio | Dünen, Oase; Residenz und Nachtclub möglich |
| 3 | Florida-Lagune | Mangrove Key | 10 | 25 Mio | Sumpf, Mangroven, Holzhäuser auf Pfählen; Marina; **Koka ab hier** |
| 4 | Russland – Taiga | Beresowka | 13 | 70 Mio | Schnee, Birken, Blockhäuser |
| 5 | Tropen-Insel | Isla Verde | 15 | 200 Mio | Dschungel, Vulkan, Kolonialhäuser |
| 6 | Karibik-Atoll | Coral Cay | 20 | 350 Mio | Inseln mit Hängebrücken, Fähren, Wasserflugzeug; **Frachthafen**; Gebäude bis Stufe 20 |
| 7 | Amazonas-Dschungel | Puerto Selva | 20 | 600 Mio | breiter brauner Fluss, Tafelberg mit Wasserfall, Regenwald, Flussboote, Tiere, Regenschauer. Flusshafen an der Flussbiegung (8 Stufen, ~1,2 Mrd, bis 30.000 kg zum 2,5-fachen Preis), Klappbrücke öffnet sich für die Frachter. Sammlergarten im Baumhausimperium (ab Stufe 2, 30 Mio): offene Plattform in den Baumkronen (14 m, Steg zum Pool-Baum, Aufzug), 9 Sockel für alle Exoten, entdeckte drehen sich leuchtend, unentdeckte als Silhouette, Prestige +15 und +4 je Fund (`src/world/sammler.js`, Sammlung in `s.collection`). 4 Sammler-Exoten nur per Rezept ab Welt 7, immer mythisch, anbaubar: Amazonas-Herz, Galaxieblüte, Diamantkrone, Phönixblüte (Formen in `src/world/exotics.js`) |
| 8 | Mexiko – San Delgado | San Delgado | 25 | 1,2 Mrd | dichte Stadt im Raster: Zentrum mit Kirche, Hangviertel aus Backstein, Industrie, Strandpromenade, Villen am Berg, Autobahn mit Tunnel. Felder sind Dachgärten auf Häusern, Nachbarblocks kaufbar. Keine Residenz/Club/Marina, dafür Hacienda del Sol auf dem Berg (8 Stufen Landhaus bis Imperio del Sol, 25 Bauteile, 6 Farbgruppen, Pferde auf der Koppel, zusammen ~3 Mrd). Güterbahnhof auf der Terrasse nördlich der Autobahn (8 Stufen Abstellgleis bis Zentralbahnhof, ~3 Mrd, bis 40.000 kg zum 2,8-fachen Preis, Züge aus dem Tunnel, ab Stufe 7 zwei Züge mit E-Loks; nutzt `s.port`, Code in `src/world/railyard.js`). Außengelände als Stadtversionen (`src/world/plotcity.js`). Hofgebäude in Stadtform, Hauptgebäude bis Stufe 25 (nur hier), Seilbahn mit 3 Stationen und 14 Gondeln, Stadtverkehr mit Ampeln, Fußgänger, Hunde, Fußball, Autobahnverkehr, Flugzeug, Klimageräte mit drehenden Ventilatoren an den Hausfronten, 14 Straßenverkäufer mit Karren und Schirm (tagsüber, mit Kundschaft), Staubwolken hinter Fahrzeugen auf Schotterwegen |
| 9 | Thailand – Koh Sawan | Koh Sawan | 30 | 3 Mrd | sechs Inseln zwischen Kalkfelsen, Jade Palace statt Residenz |
| 10 | Terra Grande | Terra Grande | 35 | 10 Mrd | 1.120-m-Karte mit allen Landschaften, Großprojekte, Mega-Farm |
| 11 | Saint-Valéry (Bonus) | Saint-Valéry | 35 | 15 Mrd | Pariser Dächer. **Farben:** Viertel mit eigenem Grundton (Creme, Sand/Ocker, Rosé/Pfirsich, Hellgrau/Salbei, `parisStone`), Dächer in hellem/dunklem Zink, Schiefer, selten Ziegel und Kupfer-Patina an Eckhäusern (`parisRoof`), mehr Tür- und Markisenfarben, Fensterläden und Geranien. **Ausbauten mit Pariser Namen** (`upFor`, `plotTypesFor`: Kurierdienst statt Hangar, Concierge statt Festung, Brasserie statt Rinderfarm, Adressen statt Wiesen). **Ganze Stadt bebaut:** 45 Blocks aus dem Straßennetz (Flood-Fill), geschlossener Blockrand mit ~460 Haussmann-Häusern (`hausLite`, 3–4 OG, Mansarde, Läden, Balkone), **Belebte Innenhöfe** (`pariscourts.js`, je Block per Zufall einer von drei Stilen): Jardin (Rasen mit Kieskreuz, Brunnen, grüne Bänke, Lavendel, spielende Kinder), Cour pavée (Bistrotische, Wäscheleine, Geranien, Nachbarn im Gespräch), Atelierhof (Skulptur, lange Tafel mit Gästen, Lichterkette, Oliven in Kübeln); überall Platanen, grüne Mülltonnen, Fahrräder, Topfpflanzen, Katzen. Zukauf-Grundstücke sind Pariser Häuser (`parisplot.js`: Verkaufsbanner, Gerüst, Dachgarten, Entrepôt, Kurierdienst, Brasserie). **Markthalle** (`parishalle.js`): Versandzentrum als Gusseisen-Glas-Halle mit vier Pavillons um eine Ladestraße, 8 eigene Stufennamen (`HALLE_LEVELS`/`vzLevels`), Uhrturm = Drohnenturm, Lkw über Rue des Lilas/Rue Haute. **Sternplatz** (`parisetoile.js`): Kreisverkehr (r 26, Insel r 11) mit eigenem Bogen „Arc de Saint-Valéry“, Fahrspuren kreisen gegen den Uhrzeigersinn (`viaEtoile`), Häuser am Platz bekommen Fassaden zum Platz. Immobilien als Pariser Häuser (`PARIS_PROPS`, `parisprops.js`). **Basilika** auf der Butte und **Aussichtsturm** „Tour de l'Argent“ am Südufer (`parislandmarks.js`, eigene Designs; Kuppeln aus geneigten Platten über `dome()`). **Jardin de l'Argent** (französischer Garten mit Becken, Parterres, Karussell, Café-Kiosk, Olivenhain) und **Square Valmont** mit Musikpavillon (`parisparks.js`). **Fluss:** Bücherkisten der Bouquinistes auf beiden Brüstungen, sechs Hausboote, Laternen an den Quais, Fußgängerbrücke mit Liebesschlössern (`FOOTBRIDGE`, x −35). **Straßendetails** in der ganzen Stadt (`parisstreets.js`): Platanen/Laternen am Boulevard, Laternen an allen Rues, Litfaßsäulen, Trinkbrunnen, Mietrad-Stationen, Zeitungskioske, Metro, Cafés, Zebrastreifen an allen Kreuzungen. **Leben** (`parislife.js`): 130 Fußgänger auf allen Gehwegen und Parkwegen (`PARIS_ROUTES.city/park`, instanziert), Busse und Taxis, drehendes Karussell, Musiker im Pavillon mit Zuhörern. **Nacht:** Lichtschein um alle Laternen (`LAMP_POS`), Spiegelungen im Fluss, goldenes Glitzern und Suchscheinwerfer am Turm, Basilika und Bogen angestrahlt. Felder als Dachterrassen auf Haussmann-Häusern mit Zink-Mansarden, Stegen und gläsernen Aufzügen; Nachbarhäuser kaufbar (Westblock, Südblock, Ostblock, Nord-Dachgärten). Boulevard Saint-Valéry mit Platanen, Cafés, Kiosk und Metro, Rue des Ateliers mit Graffiti, Gerüst und Bauarbeitern, Fluss l'Argent mit Quais, Bücherkisten, Hausbooten und drei Steinbrücken. Kein Nachtclub und kein Dachkonzert (Dachkonzert Dez. 2026 entfernt). **Kein Farm-Hof mehr:** Lager, Trockner, Presse, Brunnen, Bewässerung, Werkstatt, Unterkunft, Labor, Solar, Versandhaus, Stadtpalais und Garage sind Pariser Häuser in vier Blöcken (a1–a4, getrennt durch Rue de la Ferme und Rue du Marché); Antippen öffnet die Verwaltung. Ausbau zeigt sich architektonisch (1–3 Obergeschosse, Schilder, Blumenkästen, Glashallen, Dachgärten, Pool, Kuppel, Lande-/Drohnenplatz). Hof-Felder liegen auf Dächern. Straßen, Wege und Fahrzeugrouten laufen nur zwischen den Blöcken (Tests prüfen Überschneidungen). Keine Residenz, Marina oder Bucht. Code: `parisfarm.js` (Betriebshäuser), `paris.js` (Plan, Gelände), `pariscity.js` (Häuser, Straßen, Kulisse), `parisroof.js` (Feld-Häuser), `parislife.js`. Saint-Valéry ist die letzte Welt. Rest der Stadt vorerst als vereinfachte Kulisse. |
| 12 | Italien – Porto Vesta | Porto Vesta | 35 | 30 Mrd | **Hafenstadt im Neapel-Stil** (Theme `napoli`, `NAPOLI_WORLD = 11`), im Aufbau. Phase 1 fertig: Daten, Ortsnamen (`LOCAL.napoli`), Gegner Clan Vitale (Don Salvo Vitale), Mittelmeer-Farben, Vulkan Monte Vesta mit Krater im Nordosten (`VESTA`, `napoliRelief`, Aschefarben), hohe Pastellhäuser mit grünen Fensterläden, Eisenbalkonen, Wäscheleinen und Dachterrassen (`napoliHouse`), Schirmpinien, Zypressen, Zitronen- und Olivenbäume. Phase 2 fertig: Stadtplan in `src/world/napoli.js` (Kais, Wellenbrecher, Festungsinsel, Ebene mit 8 Straßen, 9 Tuff-Terrassen am Hang mit Treppen, Vorstadt-Absätze am Vesta-Fuß `vorMask`), Altstadt in `napolicity.js` (Zeilenhäuser `vHouse` mit Läden, Balkonen, Wäsche, Dachterrassen; 6 Kirchen mit Majolika-Kuppeln; Piazza mit Basilika und Kolonnade; Castello mit Rundtürmen; Sternfestung oben; Hotelreihe am Lungomare; Vorstadt-Weiler mit Weinbergen), Großhafen in `napoliport.js` (Darsena mit Fischerbooten und Fischhalle, Marina, Stazione Marittima mit Fähren und Tragflügelboot, Containerterminal mit 4 Containerbrücken, Stapeln, Portalkränen, Frachter, Lagerhallen, Gleisen, Zolltor; Wellenbrecher mit Leuchttürmen). Etwa 290 Häuser, 630k Dreiecke gesamt (Paris: 1029k). Phase 3 fertig: Schmuggel-Terminal (`VESTA_PORT_LEVELS`, 8 Stufen von 0,6 bis 35 Mrd, über `portLevels`/`buildPort`; Darstellung in `src/world/vesta.js`: eigener Containerblock mit gelber Markierung, Halle mit Schild, Portalkran, Flutlicht, Fahnen, Kranhäuser in deiner Farbe; am großen Kai liegt sonst ein fremder Frachter, an Abfahrtstagen kommt dein Schiff mit Streifen in deiner Farbe von Osten; ab Stufe 5 fahren nachts Schnellboote aus der Darsena um die Festungsinsel hinaus), Villa Vitale als Sitz des Gegners (Tuffmauer, Eisentor, Zypressen-Allee, rosa Villa mit Loggia, Pool, Schirmpinien). Firmenschilder zeigen jetzt den Ort der jeweiligen Welt statt immer Marsa Taziri. Identitäts-Update fertig: (1) eigene Architektur je Viertel in `napolicity.js` (Altstadt, Hafenviertel mit Werkstätten und Bars, Hangviertel mit Außentreppen, Villenviertel `buildVillen` mit 6 Villen, Vulkansiedlungen aus dunklem Lavastein `lavaHouse`), verwitterte Fassaden, Läden im Erdgeschoss (Pizzeria, Bar, Obst, Fisch, Werkstatt, Basso), Klimageräte, Rollläden mit erfundenen Graffiti, Wandbilder, Dachaufbauten; Requisiten in Napoli-Form (`NAP_PROPS`). (2) Monte Vesta als Naturereignis: Logik `src/sim/vesta.js` (alle 60–120 Spieltage, A Unruhe 3 Tage, B Ausbruch 2 Tage, C Auswirkungen 4 Tage, D Erholung 5 Tage; Zustand `s.vesta` wird bei alten Ständen nachträglich angelegt; Hafen beim Ausbruch zu, beim Aufräumen halb; kein Besitz wird zerstört; Hinweise nur als kurze Toasts für A und B), Darstellung `src/world/vulkan.js` + Lavaströme `vestaflow.js` (Rauch- und Aschewolke als Instanzen, Lavabrocken, Ströme entlang der Rinnen bis vor die Weiler, roter Himmel, Ascheregen, Beben, Grollen und Explosionen in `sound.js`, fliehende Vögel, Sperren mit Rettungswagen, Gerüste mit Arbeitern, Asche auf Straßen, erkaltete Lava bleibt als dunkler Fels). (3) Stadtleben `napolilife.js` + Wegenetz `napolinet.js`: rund 96 Roller, Kleinwagen und Dreirad-Lieferwagen im Rechtsverkehr auf den echten Straßen (wenden am Straßenende und vor Sperren), etwa 260 Passanten plus Plauder-Gruppen auf Piazza, Plätzen und Promenade (nachts wenige, beim Beben bleiben sie stehen und schauen zum Berg, beim Ausbruch eilig), große Fähre legt an, läuft aus, kommt zurück und setzt rückwärts an, Tragflügelboot zu den Inseln; alles instanziert und aus der Ferne ausgeblendet. Die alten Pickups und der Eselskarren in `life.js` sind in Porto Vesta jetzt Kleinwagen, Dreirad und Roller. Geplant: eigene Villa, Stufen 36–40. |

Ziel-Spielzeit: etwa **1–2 Stunden pro Welt bei 4×**, mit gut ausgebauter Farm. Die echte Spielzeit (je Welt und gesamt) steht im Menü unter „Spielzeit“ (`s.playSec`).

**Ortsnamen je Welt** (`LOCAL` und `localOf(s)` in `data.js`): Dorf, Hafen, Hain, Bank, Presse-Stadt und Kunden-Städte passen zur Welt. Texte (Ereignisse, Club, Bank, Sprungziele im Welt-Menü, Shop-Kunden) nehmen diese Namen statt fest „Marsa Taziri“.

**Amazonas-Extras**: Außengelände am Fluss bekommen Bootsanleger (Logistik mit Frachtbooten statt Lkw), der Fuhrpark hat einen eigenen Steg. Schiffe fahren auf eigenen Spuren, die Klappbrücke wird vor dem Öffnen gesperrt (Leute gehen schnell runter, Autos warten).

**San Delgado-Extras**: Autobahn-Ausfahrten zu Güterbahnhof und Versandzentrum (Lkw kommen über die Autobahn), Treppe zur Seilbahn-Bergstation. **Gondel antippen**: Die Kamera fährt mit der Gondel mit, Karte ziehen beendet das.

**Gegner-Familie je Welt**: Welt 1–3 **Driss El Mansouri** (Gut El Mansouri), Welt 4 **Viktor Götting** (die Göttings), Welt 5–7 **Samir Ayri** (Familie Ayri).

---

## 6. Gebäude & Upgrades

Die Farm ist ein **zusammenhängendes Anwesen** mit Mauern, Toren, einer Hauptstraße mit Palmen- und Lampenallee und Bauzeilen. Jedes Gebäude hat **sichtbare Meilensteine**: Es wächst mit jeder Stufe sichtbar, bis Stufe 15 bzw. 20.

| Upgrade | Stufen | Wirkung (vereinfacht) |
|---|---|---|
| Lagerhalle | 20 | Lagerplatz |
| Bewässerung | 20 | Wachstum |
| Trockenhaus | 20 | Qualität |
| Werkstatt | 20 | Automatisierung |
| Unterkünfte | 20 | Betten, Stimmung |
| Haschpresse | 20 | Mehr Wert der Ernte; Hasch-Linien |
| Tiefbrunnen | 20 | Hitze-Schutz, Wachstum |
| Solarfeld | 20 | Stromkosten, Labor |
| Fuhrpark | 20 | Transport (Eselskarren → … → Insel-Flughafen) |
| Sicherung | 20 | Ruhe, Schutz |
| Erntemaschinen | 7 | Handkorb → … → Ernte-Roboter → Schwarm-Ernte (fahren sichtbar übers Feld) |
| Sprinkler | 6 | Kreisregner → … → Nebelanlage → Regenmacher (mit Regenbögen) |
| Dein Anwesen | 3 | Bauernhaus → Villa → Luxus-Anwesen |

**Gebäude-Optik (Umbau läuft in Etappen)**: Etappe 1 ist fertig – generische Upgrade-Deko ist weg (Flutlichtmasten, Schornsteine, Neon, Antennen, Goldkuppeln, Radarturm, Laternen- und Pollerwald, sinnlose Türme an Lager und Versandhaus). Pro Gebäude gibt es nur noch ein Schild und ab Stufe 6 zwei Pflanzkübel. Gewächshaus-Lichter bleiben. Etappen 2–5 (regionale Architektur, Gewächshäuser, Gesamtbild der Farm) sind geplant; Werte und Spielstände bleiben gleich.

**Extras** (14 kleine Ausbauten an Gebäuden): Hochregale, Gabelstapler, Klimaraum, Geheimer Keller, Vakuum-Verpackung, Umluft-Ventilatoren, Curing-Raum, Ersatzteillager, Notstrom, Kantine, Innenhof mit Schatten, Kameras, Wachhunde, Feine Siebe.

**Gewächshaus-Stufen pro Feld (8)**: Folientunnel → Glashaus → Hightech-Halle → Lichtgerüst → Hydro-Becken → Terrassen → Biodom → Schwebegarten.

**Land**: 4 Landstücke dazukaufen (Fluss, West, Süd, Nord) für mehr Felder.

**Außengelände**: 10 Grundstücke (Westwiese, Nordterrasse, Flussgarten …). Auf jedes kommt ein Typ mit 6 Stufen: **Außenfarm, Außenlager, Logistikzentrum oder Rinderfarm** (sauberes Geld aus Fleisch).

**Immobilien im Dorf**: Wohnhaus, Souk-Stand, Garage, Olivenhain, Fischerboot, Café am Hafen, Gästehaus. Sie bringen Einkommen.

---

## 7. Sorten, Labor & Mischkessel

- **29 Basis-Sorten** in Seltenheiten: gewöhnlich · selten · episch · legendär · mythisch (plus „eigene Kreuzung“). Beispiele: Beldia, Ketama Gold, Northern Lights, White Widow, Amnesia Haze, OG Kush, Gelato.
- **6 Koka-Sorten** (ab Welt 3, nur Blätter bzw. Koka-Tee): Anden-Grün, Yungas-Rot, Nebelwald, Inka-Gold, Kondorblatt, Sonnentempel. Koka wächst als Busch mit Beeren. Dazu gibt es einen Trockenplatz im Hof.
- Jede Sorte hat Werte: Wachstum, Ertrag, Preis, Auffälligkeit, Pflegebedarf, Höhe, Farbe (Blätter, Blüten, spätes Färben).
- **Sortenbuch** (kompakte Liste): Filter Alle · Eigene (x/40) · Favoriten, Umschalter Hanf/Koka, Stern für Favoriten (`s.favs`). „Bearbeiten“: mehrere eigene Sorten löschen (mit Rückgängig, gibt Plätze frei; Sorten auf Feldern bleiben geschützt) und ungenutzte Basissorten ausblenden (`s.hidden`, Besitz bleibt).
- **Neue Sorten aus dem Mischkessel** haben natürliche Optik (`nat`): Blatt- und Blütenfarben aus einer natürlichen Palette, zweiter Blattton (`leaf2`), Wuchsform (`form` 0 kompakt / 1 mittel / 2 schlank / 3 Busch / 4 Tannenbaum), Blattform (`leaf` normal / schmal / breit / gezackt), Blütenform (`budShape` dicht / lang / luftig / rund). Mutationen und Exoten behalten ihre Effektfarben und Effekte (Neon, Gold, Frost-Glitzer, Kristalle, Partikel). Ältere Sorten und entdeckte Exoten behalten ihr Aussehen.

### Untergrund-Labor (unter dem Hof)
Bunker mit Aufzug → Gen-Labor → Klimakammern → Hochsicherheits-Labor. Mit 3D-Ansicht im Querschnitt.

### Mischkessel (Kreuzen)
- Man wirft mindestens 1 eigene Sorte plus weitere Sorten oder **„Zeug“** (37 Zutaten, z. B. Honig, Minze, Chili, Knicklicht, Mondstaub, Bergkristall, Diamantstaub) hinein und tippt auf „Mischen“. Danach kühlt der Kessel ab.
- Ergebnis: neue eigene Sorte mit gemischten Werten. Manchmal ein **Fehlschlag**, manchmal eine **Mutation**.
- **Mutationen**: Neonblüte, Goldblüte, Riesenwuchs, Frostkönig, Geisterpflanze, Feuerblüte.
- **Exoten** (selten, eigene Optik auf dem Feld; neue Exoten wachsen auf dem natürlichen Pflanzenkörper, alle Effekte bleiben):
  - **Kristallblüte**: leuchtende Kristalle
  - **Regenbogen**: jede Etage eine Farbe
  - **Drachenfrucht**: pink mit Stacheln
  - **Neonpuls**: leuchtet und pulsiert
  - **Goldregen**: Metall-Gold mit Diamanten, tropfender Goldregen, Münzregen bei der Ernte. Nur per Rezept in Welt 6+, immer mythisch, teuerste Sorte.
- **Enthüllung** mit großem Moment: Karte poppt auf, Exoten bekommen einen drehenden Regenbogen- oder Gold-Rahmen.
- **Rezeptbuch**: 17 kaufbare Rezepte (200.000 DH bis 40 Mio). Sie garantieren eine Mutation oder Mindest-Seltenheit und füllen den Kessel automatisch. Beispiele: Goldrausch, Eiszeit, Kristallnacht, Drachenei, Mythos, Koka-König, Goldregen.

---
- **Vielfalt (Vererbung, Aromen, Namen):** Jede Eigenschaft (Ertrag, Wert, Höhe, Breite …) kommt von *einem* Elternteil statt vom Mittelwert; je 6 % Chance auf einen schwachen oder starken Ausreißer. Jede neue Sorte hat zwei Aromen (`aroma`: zitrus, beere, diesel, erde, kiefer, suess, wuerzig, tropisch) – geerbt, von Zutaten geschoben (z. B. Kokos/Sternfrucht → tropisch), selten zufällig. Das Hauptaroma gibt einen kleinen Effekt und färbt die Blüte leicht. Ältere Sorten bekommen ein festes, aus der ID abgeleitetes Aroma. Farben sind fließend (Mischfarbe + nächste Naturfarbe), mit 16 % (Blatt) bzw. 30 % (Blüte) Chance auf eine ganz andere Naturfarbe (lila, fast schwarz, rosa, weiß bereift, bernstein …). Namen entstehen aus Elternnamen, Aroma-Wörtern und typischen Endungen (Kush, Haze, Diesel, Cookies …), selten mit Zusatz wie #5, XL, Auto.

## 8. Verkauf & Export

- **Großhandel**: abends um 18 Uhr, begrenzte Nachfrage. Marktpreis schwankt.
- **Online-Shop** (eigene App im Spiel, wie ein Shop-Backend):
  - Darknet-Shop (teuer, riskanter) oder Tarn-Shop (wirkt wie Kräuterladen).
  - Shop-Baukasten (Startseite aus Blöcken) und Handy-Browser mit Produktseite, Warenkorb, Live-Käufern.
  - **Versandzentrum** am Kartenrand (jede Welt, 8 Stufen, viel mehr Pack-Kapazität), siehe unten.
  - Eigener Shop-Name, Theme (Clean, Dark, Street, Souk), Produkte und Preise, Werbung.
  - Bestellungen, Bewertungen, Packstation.
  - Versand: Kurier, Paketbox, Express-Drohne oder **Pizza-Roller** (Ware im Pizzakarton).
  - Versandhaus auf der Farm, Lieferwagen und Roller fahren sichtbar.
- **Hasch-Linien** (Presse): Gold-Siegel, Atlas-Kristall, Sultan-Reserve, Saharastern, Mondsiegel. Sie sind auch Shop-Produkte.
- **Eigene Marke** (5 Stufen: Stempel → … → Kultmarke): Symbol und Farbe wählbar, Schilder vor Lager, Presse und Versandhaus, mehr Preis und Ruf.
- **Schmuggel-Bucht** (5 Stufen: Fischerboot → … → Halbtaucher): Boote fahren nachts raus (22–5 Uhr), Verkauf um 3 Uhr mit Aufpreis. Die Küstenwache kann eine Fahrt abfangen.
- **Flusshafen** (Amazonas, 8 Stufen, Klappbrücke) und **Güterbahnhof** (San Delgado, 8 Stufen, Züge aus dem Tunnel) nutzen dieselbe Logik wie der Frachthafen (`s.port`).
- **Frachthafen** (nur Karibik, 8 Stufen: Holzsteg → … → Mega-Terminal):
  - Eigene Hafeninsel vor dem Riff mit Hängebrücke.
  - Kräne laden, Frachter legen um 18 Uhr ab (mit Schleppern). Ladung bis 20.000 kg, bis +120 % Preis.
  - Lkw, Hubwagen, Leuchtturm, Logo-Halle.

---

## 9. Team, Sicherheit & Gefahren

- **Personal** mit Namen und Rollen. Stimmung hängt an Lohn, Arbeitszeit und Unterkünften. Folgen: Streik, Kündigung, Arbeitsunfall.
- **Wachen** mit Arsenal (Schlagstock, Pistole, Schrotflinte, Sturmgewehr): Schutz vor Überfall und Sabotage. Schwere Waffen erhöhen die Polizei-Aufmerksamkeit.
- **Überfall-Minispiel** auf das Gut des Rivalen: Gegner tauchen an Fenstern auf, man tippt sie an. Comic-Stil, kostenlos. Gewinn bringt Beute aus dem Tresor und 30 Tage Ruhe.
- **Lagen und Ereignisse** (laufen einige Tage, nicht blockierend):
  - Ermittlung gegen den Betrieb, Unmut in der Belegschaft, Mehltau, Preiskampf der Brüder Tazi
  - Rivale wirbt Händler ab, Nachfrage-Boom, Großkunde im Hafen, Hitzewelle, Journalistin recherchiert
  - Einmalig: Lager-Überfall, Sabotage, Dorffest, Gerüchte, Bankangebot
- **Pleite**, wenn die Schulden über dem Kreditrahmen liegen.

---

## 10. Luxus & Prestige

- **Residenz** (ab Welt 2) als Baukasten:
  - 3 Stile: Maurischer Palast, Hacienda, Glasvilla, mit eigenen Farben.
  - 25 Bauteile: Flügel, Turm, Dachterrasse, Pools, Lagune, Palmenallee, Goldstatue, Labyrinth, Prunktor, Helipad, Garage, Raubkatzen- und Giraffengehege, Flamingos, Kuppel, goldene Fassade, Tresor (Goldbarren je nach Bargeld).
  - Autos: Sportwagen, Geländewagen, Pick-up in Farben.
  - Prestige-Wert.
- **Nachtclub** in der Stadt (5 Stufen bis Mega-Club, Dachpool, Neonfarben): Einnahmen nachts.
- **Privat-Marina** (4 Stufen, ab Welt 3): Speedboot → Superyacht → Yachthafen.
- **Großprojekte in Terra Grande** (nur Welt 10, Menü Immobilien → Großprojekte; Prestige und Touristen-Einnahmen: jede Stufe zahlt sich in etwa 40 Spieltagen ab, `gpIncome`, Kategorie „Tourismus“; der Flughafen verdient über Luftfracht – jeden Abend ein Flug, ab 250 Mio, Stufe 1–2 ohne Zoll): jedes wächst über seine Stufen mit neuen Flügeln und Anlagen (`src/world/gp_*.js`, Daten `GP` in `data.js`, Zustand `s.gp`).
  - Private Luxusinsel (6 Stufen, Farben für Fassade/Dach/Pool): Palast mit Kuppel und Ehrenhof, Parterre-Garten, Poollandschaft, Gästevillen, Yachthafen, Golfplatz, Orangerie, Helipad, Autogalerie, Sammlergarten.
  - Safari-Reservat (5): Camp, Lodge am Hang, Rundhütten auf Stelzen, zwei Wasserlöcher, Jeeps, Löwenfelsen, Ballon.
  - Freizeitpark (5): Karussell, Riesenrad am See, Westernstadt mit Wildwasserbahn, Holzachterbahn mit Zug, Tempelbereich und Freifallturm.
  - Staudamm & Bergsee (5): Bogenmauer, Kraftwerk, Umspannwerk, Überlauf mit Wasserfall, Ausflugsschiff.
  - Winterresort (5): Chaletdorf, Kapelle, Grandhotel, Kabinenseilbahn, Sessellift, Pisten, Gipfelrestaurant, Eisbahn.
  - Baumhausimperium (5): Urwaldriesen, Plattformen, Hängebrücken, Flusssteg, Aufzug, Kronenpalast über dem Blätterdach.
  - **Koh Sawan (Welt 9): Jade Palace** auf der Luxusinsel statt Residenz (6 Stufen, `gp_jadethai.js`, Projekt `jadepalast`): Prunktor, Palasthalle, Hofgalerien, goldene Chedis, Thronhalle, Bootshaus mit Barke, Wächterfiguren, vergoldete Dächer.
  - Flughafen (5, mit Luftfracht-Export um 21 Uhr, Zollrisiko): Piste, Rollweg, Terminal mit Fluggastbrücken, Tower, Hangars, Bahnhalt, Parkhaus, Frachtzentrum, Hotel; startende und landende Flugzeuge.
  - Jade Palace (5): Thai-Palasthalle, Hofgalerien, Lotusbecken, goldene Chedi, Thronhalle, Bootshaus mit Barke, Laternen.

---

## 11. Welt-Leben (Atmosphäre)

- Figuren laufen herum (Arbeiter, Wachen, Dorfbewohner), Kühe auf Rinderfarmen.
- Fahrzeuge: Lkw, Pick-ups, Frachtflieger, Hubschrauber, Drohnen, Pizza-Roller.
- Atoll: Fähren und Wasserflugzeug. Dschungel: Flussboote, Papageien, Tukane, Affen, Kaimane, Regenschauer, Morgennebel, Wasserfall.
- Jede Welt hat eine eigene **Farbpalette, Himmel, Vegetation und Hausstil**:
  - Lehmhäuser (Marokko)
  - Florida-Holzhäuser auf Pfählen
  - Russische Blockhäuser
  - Tropen-Kolonialhäuser
  - Karibik mit bunten Blechdächern
  - Dschungel-Stelzenhäuser mit Palmstroh

---

## 12. Technik (für Code-Ideen)

- **Reine ES-Module + Three.js, kein Build-Schritt.** Läuft per statischem Server. Hosting auf Vercel (`node tools/build.mjs` kopiert in `dist/`).
- **Simulation getrennt von Grafik**:
  - `src/sim/`: `data.js` (alle Zahlen und Inhalte), `economy.js` (Stundentakt, Kauf-Funktionen), `lab.js` (Kessel, Mutationen, Rezepte), `news.js` (Ereignisse), `shop.js`, `goals.js`, `save.js` (localStorage, je Welt ein Slot).
  - `src/world/`: Voxel-Modelle (`voxel.js` Baukasten, `models.js`), Karte (`map.js`: Höhe, Wasser, Farben je Welt), `world.js` (Gelände, Häuser, Vegetation), `farm.js` (Felder, Pflanzen als InstancedMesh, Gebäude, Meilensteine), eigene Module für Residenz, Club, Marina, Schmuggel-Bucht, Frachthafen, Atoll-Verkehr, Dschungel-Leben, Stadt San Delgado (`city.js`) und Dachgarten-Viertel (`barrio.js`).
  - `src/ui/`: `ui.js` (alle Menüs), `shopapp.js`, `kessel.js`, `raid.js`, `icons.js` (Voxel- und SVG-Icons).
- **Neue Systeme** folgen dem Muster:
  1. Daten in `data.js`
  2. Logik mit `buildX(s)` / `xHour` in `economy.js`
  3. Standardwert in `save.js`
  4. Menü in `ui.js`
  5. Modell als statischer VB plus bewegte Teile mit `tick()` in `world/`
  6. Test in `tests/economy.test.mjs`
- **Tests**: `npm test` (node --test), aktuell 65 Tests (u. a. „keine Felder/Grundstücke im Wasser“, Güterbahnhof, Sammler-Exoten, Versandzentrum).
- **Welten-Check**: `node tools/weltcheck.cjs <0-7>` (Server auf Port 4180) baut alles aus und meldet Gebäude im Wasser, schwebende Teile, Überschneidungen, Straßen durch Häuser und Fahrzeuge an Land. Stand: alle 8 Welten 0 Funde.
- **Leistung**: Zielgerät iPhone. Viele Dinge sind instanziert oder zusammengefasst. Der Dschungel ist die schwerste Welt (~2.800 Bäume).
  - San Delgado hat eine **Fernansicht** (`src/world/farlod.js`): ab ~200 m Kameraabstand werden Stadt und Farm je Material zu wenigen Meshes zusammengefasst (Kamera-Ebenen: 0 normal, 1 kleine Figuren, 2 Fernkopie, 3 Originale nur nah). Kleine Figuren erst ab 300 m aus, ihre Schatten nur unter 150 m. Gemessen mit Schattenpass: Übersicht 220 m von ~630 auf ~170 Zeichenaufrufe, 450 m von ~900 auf ~200.
  - Im Labor/Mischkessel rechnet die Welt nicht mit (kein Ruckeln beim Mischen).

---

## 13. Arbeitsweise mit dem Entwickler

- **Interaktiv**: Erst eine Idee mit Optionen präsentieren (2–4 Varianten), dann entscheidet der Entwickler, dann wird gebaut.
- Ideen sollen **sichtbar** sein (Voxel-Modell, Animation), **mehrere Ausbaustufen** haben und sich **logisch in die Welt einfügen** (Lage, Wege, keine Überschneidungen).
- Neue Inhalte sollen zum **Welten-Fortschritt** passen: späte Welten = größere, spektakulärere Dinge.

---

## 14. Offene Felder für neue Ideen (Anregungen)

- Eigene Besonderheit pro Welt (wie Hafen im Atoll): z. B. Russland Eisbrecher-Route, Wüste Karawanen, Florida Airboats.
- Dschungel-Extras, die noch nicht gebaut sind: Baumhaus-Anlage mit Hängebrücken und Seilrutschen, Bio-Anbau (Bienen, Kompost, Mischkultur), Ruinen.
- Saisons, Wetter-Ereignisse in anderen Welten, Tierwelt pro Welt.
- Sammel-Ziele (Sortenbuch komplett, Exoten-Sammlung), Erfolge, Rekordbuch.
- Neue Exoten-Sorten mit eigenem „juicy“ Look.
- Mehr Minispiele (comic-haft, kurz, freiwillig).
- Endgame nach Welt 8 (Prestige-Neustart, Weltkarte, Imperium-Übersicht).
- Gebäude-Optik Etappen 2–5 (regionale Architektur je Welt, Gewächshäuser, Gesamtbild).

## Versandzentrum (jede Welt)
Großes Logistikgelände am Kartenrand (`src/world/vz.js`, Gelände `VZSITE` in `map.js`): Ostrand am Straßenende (Land-Karten, Fernstraße aus der Karte), Palmeninsel mit Kaimauer und Brücke (Atoll), nordwestlich an der Autobahn (San Delgado). 8 Stufen (+250 bis +4.500 Pakete pro Tag zur Shop-Kapazität), Preis je Welt (`VZ_FACTOR`, Welt 1 ~140 Mio gesamt, Welt 8 ~2 Mrd), Lkw fahren aus der Karte, ab Stufe 7 Drohnen. Kauf im Shop (Einstellungen) oder per Antippen in der Welt; Zustand `s.vz`.

**Paris-Atmosphäre** (Welt 11): Trikoloren (`tricolore`, `flagMast`, `wallFlag` in `pariscity.js`) im Sternbogen und auf der Attika, an der Markthalle, auf der Turmspitze und am Konzerthaus; blaue Straßenschilder an Eckhäusern; je Ladenhaus ein typischer Laden (Boulangerie, Fromagerie, Fleuriste, Pâtisserie, Café, Primeur, Librairie, Crêperie) mit Schild und Auslage.

## Entfernt (Dezember 2026)
Welt 12 „A New Life“ (Immobilien-Tycoon, Vermietungsportal Logis, Festival Empire) und das Dachkonzert in Saint-Valéry wurden auf Wunsch des Spielers gelöscht. Saint-Valéry ist wieder die letzte Welt. Alte Spielstände aus Welt 12 werden beim Laden nach Saint-Valéry gesetzt (vorhandener Stand dort, sonst frischer Start), das Geld aus Welt 12 kommt mit (`save.js`). Das alte Fabrikgelände am Südrand bleibt als Kulisse. Alter Stand zum Zurückholen: Commit `934b8c5`.
