# Portal Theme: Arbeiten mit Upfront

Stand: 5. Dezember 2026. Dieses Handbuch begleitet den Community-Portal-Entwurf
für die Test-Hauptwebsite: mit Begrüßung, gemischten Gruppen, Community-Aktionen,
echten Aktivitäten, Gruppen, Mitgliedern und Veranstaltungen.

## 1. Theme erstellen und wieder öffnen

1. In der Website-Verwaltung das **Upfront-Builder-Dashboard** öffnen.
2. Unter **Neues Theme erstellen** den Namen **Portal Theme** eingeben.
3. **Mit dem Bauen beginnen** wählen.
4. Ein bereits angelegtes Theme unter **Bestehendes Theme bearbeiten** öffnen.

Portal Theme wurde über dieses Dashboard angelegt und auf der Test-Hauptwebsite
aktiviert. Das Dashboard kennzeichnet es als aktives Theme.

![Upfront-Dashboard mit Theme-Erstellung und dem aktiven Portal Theme](portal-01-theme-erstellen.png)

Die Gestaltung erfolgt mit den Upfront-Werkzeugen. Für den Entwurf wurden keine
zusätzlichen Child-Theme-Dateien manuell angelegt oder bearbeitet. Der Builder
speichert seine Layouts und Assets weiterhin auf seinem regulären Weg.

## 2. Gemischte Gruppen zusammenstellen

Text, Bild, Button und Icon bleiben normale Upfront-Elemente. Eine Gruppe hält
ihre Anordnung zusammen; sie ersetzt weder die Elementeinstellungen noch deren
Darstellungs-Presets.

1. Elemente im Raster platzieren.
2. **Umschalt** gedrückt halten und die gewünschten Elemente anklicken.
3. Weitere Umschalt-Klicks ändern die Auswahl; ein erneuter Klick wählt ein
   ausgewähltes Element wieder ab.
4. In der kompakten Aktionsleiste **Gruppieren** wählen. Die Schaltfläche lässt
   sich auch mit der Tastatur aktivieren.
5. Mit **Auswahl aufheben** die Auswahl ohne Gruppierung verwerfen.

![Vier gemischte Elemente und die Gruppieren-Aktion](portal-02-elemente-gruppieren.png)

### Warum manchmal weitere Elemente ausgewählt werden

Upfront bildet eine zusammenhängende rechteckige Gruppe. Zwischenliegende
Elemente werden deshalb beim Erweitern der Auswahl mit erfasst. Wird anschließend
ein Element in der Mitte abgewählt, ist **Gruppieren** gesperrt und die
Aktionsleiste erklärt die Auswahllücke. Das verhindert, dass unbeteiligte Elemente
beim Gruppieren unbemerkt verschoben werden.

Gruppen können auf diesem Auswahlweg nicht über mehrere Regionen hinweg
gebildet werden. Bereits gruppierte Kindelemente werden nicht versehentlich als
weitere äußere Gruppierung ausgewählt.

## 3. Inhalte bearbeiten

Die gewohnte Upfront-Bearbeitung bleibt bestehen. Einzelne Inhalte werden mit den
vorhandenen Elementwerkzeugen bearbeitet; es gibt keine zusätzliche
„Gruppeninhalt bearbeiten“-Leiste.

Falls die Gruppe als Ganzes ausgewählt ist, stehen die vorhandenen Gruppenaktionen
im **Mehr-Menü** zur Verfügung. Der bisherige Gruppenmodus wird mit **Fertig**
beendet. Diese Aktion ist jetzt eine tastaturbedienbare Schaltfläche.

Umschalt-Klick greift nicht in ein gerade bearbeitetes Textfeld, Eingabefelder oder
Bedienelemente ein.

![Text, Button, Bild und Icon in einer nativen Upfront-Gruppe](portal-03-gemischte-gruppe.png)

### Woher kommt der Gruppenhintergrund?

Im bisherigen Portal-Entwurf stammen der weiße Gruppenhintergrund, der Rahmen,
die Rundungen und der Schatten aus dem **globalen Theme-CSS**. Die Regel
`#page .upfront-module-group` betrifft alle Gruppen; sie steht deshalb nicht im
CSS eines einzelnen Gruppen-Presets. Für unterschiedlich gestaltete,
wiederverwendbare Gruppen sollten diese Angaben im jeweiligen Gruppen-Preset
gepflegt werden. Eine automatische Verschiebung der bisherigen Gestaltung wurde
nicht vorgenommen.

## 4. Verschieben und Einrasten

### Raster einblenden

**Grid umschalten** durchläuft bei wiederholtem Anklicken drei Stufen:

1. **Einfach:** das bisherige dezente Muster.
2. **Technisch:** deutlichere Spaltenkanten, blau markierte native
   Spalten-Innenabstände und das tatsächliche Höhenraster. Jede fünfte
   Rasterzeile erhält eine stärkere Linie. Bei fünf Pixeln Basisraster
   sind die feinen Linien fünf und die stärkeren Linien 25 Pixel voneinander
   entfernt.
3. **Aus:** die Hilfsanzeige verschwindet. Danach beginnt der Zyklus von vorn.

Solange das Raster eingeblendet ist, zeigen dünne Rahmenschatten die Boxen der
Elemente und ihrer Wrapper: im einfachen Muster dezent grau, in der technischen
Stufe blau. Die vorhandene Kennzeichnung ausgewählter oder gerade
größenveränderter Elemente bleibt erhalten. Bei **Aus** verschwinden auch
diese Hilfsrahmen.

![Technisches Raster mit dünnen Rahmenschatten an Element- und Wrapperboxen](portal-12-raster-boxen.png)

**Alt + G** und die Rasteraktion im Kontextmenü durchlaufen denselben Zyklus.
Der Schalter zeigt im Tooltip die nächste Aktion; ein blauer Strich kennzeichnet
die technische Stufe. Die gewählte Stufe bleibt bei Regions- und
Breakpointwechseln aktiv und verwendet deren aktuelle Spaltenzahl und
Rasterabstände.

Diese Stufen ändern ausschließlich die Hilfsanzeige: Positionen, Abstände,
Inhalte, Einrastverhalten und die fertige Website bleiben unverändert.
Der native Wechsel per Klick, **Alt + G** und erneutem Klick wurde im Builder
geprüft; Layoutmodell und gemessene Elementboxen blieben unverändert.
Automatisierte Regressionstests decken zusätzlich ersetzte Seitenleisten,
Breakpointwechsel und das Nachführen der Rasterabstände ab.

### Elemente platzieren

Es wurden keine neuen Drag-Griffe eingeführt. Elemente werden weiterhin auf die
gewohnte Weise verschoben.

Beim Ziehen zeigen die vorhandene Einfügemarkierung und eine kompakte
Rückmeldung:

- die Zielregion beziehungsweise die Begrenzung auf die aktuelle Gruppe;
- die Einfügeposition oder das Beibehalten der bisherigen Position;
- die vom nativen Raster berechnete Spaltenbreite.

![Native Einfügemarkierung und Rückmeldung mit zwölf Spalten](portal-04-rastervorschau.png)

Die angezeigte Breite ergibt sich aus dem tatsächlichen Upfront-Drop-Ziel.
Beim Loslassen wird das letzte Ziel nochmals berechnet, bevor die Anordnung
gespeichert wird. Im sichtbaren Test entsprach die Vorschau **12 Spalten**
anschließend der tatsächlichen Breite von **12 Spalten**.

### Unter zwei Spalten wieder eine breite Zeile

Für ein Element über die gesamte Gruppenbreite den Mauszeiger direkt unter
die **ganze Reihe** führen. Dort wird das vorhandene Ziel für eine neue volle
Zeile bevorzugt. Knapp oberhalb der Reihenkante bleibt das Einfügen in eine
einzelne Spalte möglich. Die angezeigte Spaltenzahl und die Breite der
Einfügemarkierung zeigen den Unterschied. Außerhalb einer Gruppe bezieht sich
die volle Breite auf die aktuelle Region.

Die Elementkanten haben eine unsichtbare Fangzone von zwölf Pixeln beziehungsweise
zwei Rasterzeilen. Bei sehr flachen Elementen wird sie begrenzt, damit das
seitliche Platzieren weiterhin erreichbar bleibt. Eine bereits markierte Gruppe
bleibt kurz über ihre Unterkante hinaus das Ziel, damit die volle neue Zeile
nicht nur auf einem einzelnen Pixel erreichbar ist. Weiter außerhalb wechselt
die Ablage wieder zur Region.

### Zusammenhängende freie Breite nutzen

Enden mehrere nebeneinanderliegende Spalten früher als ihre Nachbarn, kann ein
neues Element darunter deren zusammenhängende freie Breite nutzen. Das gilt
links, rechts und zwischen höheren Spalten. Bereits früher endende Spalten
werden mit einbezogen; eine höhere Spalte dazwischen begrenzt die freie Fläche.

Den Mauszeiger knapp unter die gemeinsame Unterkante führen. Die Rückmeldung
**Freie Rasterbreite nutzen** und die Einfügemarkierung zeigen die tatsächlich
verfügbare Spaltenzahl. Es gibt keine feste Vorgabe von acht oder zwölf Spalten.
Für die gesamte Reihe bleibt das bisherige Ziel für eine volle Zeile erhalten.
Beim Einfügen neuer Elemente richtet sich die Einfügemarkierung auch bei
unterschiedlichen Regionsbreiten nach dem Raster der Zielregion.

![Text über die freie Breite unter zwei Icon-Button-Spalten](portal-10-freie-rasterbreite.png)

Im sichtbaren Test wurde ein Text unter beide Aktionsspalten gezogen:
zwei Spalten für die Icons und acht für die Buttons ergeben zehn Spalten
beziehungsweise 450 Pixel für den Text. Der andere Einführungsblock blieb
unverändert. Nach nativem Speichern und Neuladen stimmten diese Breiten im
Builder und auf der Website überein; beide Icon-Button-Zeilen blieben 95 Pixel
hoch. Die dafür zusammengefasste Rasterfläche erhält keinen zusätzlichen
Kartenhintergrund, Rahmen oder Schatten.

Diese Erweiterung betrifft das Desktop-Grundraster. Die bisherigen
Umordnungsmöglichkeiten der kleineren Breakpoints bleiben bestehen.

### Kleine Arbeitsfenster

Das Desktop-Raster des Entwurfs ist 1080 Pixel breit. In einem schmaleren Fenster
passt es zusammen mit der Seitenleiste nicht vollständig auf den Bildschirm.
Dann ist horizontales Scrollen nötig; alternativ steht die native
Responsive-Ansicht für die jeweiligen kleineren Layouts zur Verfügung.

Diese Einschränkung wurde nicht durch Skalieren des Rasters oder besondere
Child-Theme-Regeln kaschiert. Die Änderungen sind keine pauschale Behebung aller
denkbaren Rasterprobleme.

Bei der Prüfung fiel außerdem eine falsche Größenannahme der Browsersteuerung
auf. Nach deren Angleichung an das tatsächlich sichtbare Fenster wurden die
normalen Klicks und Drags erneut geprüft. Das ist eine Korrektur des Testaufbaus,
kein Theme-Fix.

### Benachbarte Elemente bündig ausrichten

Nach dem Loslassen beim Verschieben oder Größenändern werden unmittelbar
benachbarte Elemente derselben Rasterreihe verglichen. Sind Oberkanten und Höhen
höchstens zwei Rasterzeilen auseinander, können ihre Boxen bündig einrasten.
Beim üblichen Fünf-Pixel-Raster entspricht das zehn Pixeln.

Die gemeinsame Mindesthöhe wird auf die nächste ausreichende Rasterhöhe
angehoben. Symbole und Bilder werden dabei nicht skaliert und Inhalte nicht
abgeschnitten. Auch nachfolgende passende Elementpaare werden von oben nach
unten geprüft, damit sich kleine Höhenunterschiede nicht durch eine ganze
Spalte fortsetzen.

Das Angleichen gilt nur innerhalb der aktuellen Reihe und des aktiven
Breakpoints. Größere Höhenunterschiede, nicht benachbarte Spalten und allein
stehende Inhalte bleiben unverändert. Kleine Oberkantenversätze werden über die
vorhandenen Rasterabstände ausgeglichen, nicht über zusätzliche freie
Pixelpositionen.

![Bündige Icon-Button-Zeilen nach nativer Größenänderung](portal-09-buendige-kanten.png)

In dieser Prüfung waren beide Icon-Button-Paare jeweils 95 Pixel hoch.
Ober- und Unterkanten stimmten im Builder sowie auf der gespeicherten Website
überein. Das Angleichen blieb nach dem Neuladen erhalten. Abgebrochene
Ziehvorgänge aus der Seitenleiste werden vom Kantenabgleich ausgenommen.

Die Ausrichtung wird im Layout gespeichert und ergänzt die oben beschriebene
Ablage über zusammenhängende freie Rasterbreite.

### Elemente direkt in eine bestehende Gruppe ziehen

Ein neues Element aus der Seitenleiste oder ein bisher ungruppiertes Element
lässt sich direkt im Inneren einer bestehenden Gruppe platzieren. Die Gruppe
wird als Ziel markiert. Anschließend wie gewohnt am gewünschten Einrastziel
loslassen: Das Element gehört danach zur Gruppe und verwendet deren Raster.
Eine zusätzliche Bestätigung oder das vorherige Auflösen der Gruppe ist nicht
erforderlich.

Seitlich am Gruppenrand bleibt die normale Platzierung neben der Gruppe erhalten.
Beim Herausziehen vor dem Loslassen wechselt die Ablage wieder zur Region.
Die Erweiterung gilt im Desktop-Grundraster; kleinere Breakpoints behalten ihre
bisherige Umordnungsbedienung.

Das ist nicht mit Gruppen innerhalb von Gruppen zu verwechseln. Das Verschieben
einer kompletten Gruppe in eine andere Gruppe wird dadurch nicht freigeschaltet.

![Einrasten eines Kindelements im nativen Gruppenraster](portal-06-gruppen-snap.png)

## 5. Eine komplette Gruppe duplizieren

1. Die Gruppe auswählen.
2. Ihr vorhandenes **Mehr-Menü** öffnen.
3. Das Symbol mit dem Tooltip **Gruppe duplizieren** anklicken.

![Duplizieren im vorhandenen Gruppenmenü](portal-05-gruppe-duplizieren.png)

Die Kopie erscheint als neue Baugruppe nach dem Wrapper der Ausgangsgruppe.
Sie enthält dieselben Elemente, Inhalte, Rasterbreiten und Preset-Zuordnungen.
Elemente, Wrapper und über Modelle vergebene Anker erhalten neue Kennungen.
Interne Verweise und zugehörige CSS-Selektoren werden angepasst.

Bei einer lokalen Ausgangsgruppe sind die Inhalte der Kopie unabhängig. Ausgewählte Darstellungs-Presets bleiben
jedoch bewusst dieselben Upfront-Presets: Wird ein gemeinsam verwendetes Preset
bearbeitet, wirkt dessen Gestaltung weiterhin auf alle damit verbundenen
Elemente.

### Globale Gruppen anlegen und wiederverwenden

1. Rechts auf die Gruppe klicken und **Als globale Gruppe speichern …** wählen.
   Dieselbe Aktion steht mit einer **Weltkugel** im vorhandenen Mehr-Menü der
   Gruppe; das Zahnrad bleibt den Einstellungen vorbehalten.
2. Einen Namen eingeben oder das einzige Namensfeld leer lassen. Ohne eigene
   Eingabe wird **Gruppe1**, anschließend **Gruppe2** usw. vorgeschlagen.
3. Wie gewohnt **Theme speichern** beziehungsweise das Layout speichern.

Unter **Ziehbare Elemente** erscheint der zusätzliche Tab **Gruppen**, sobald
globale Gruppen vorhanden sind. Eine Kachel von dort ins native Raster ziehen.
Sie enthält die gesamte Baugruppe einschließlich verschachtelter Gruppen,
Inhalte, Wrapper und Preset-Zuordnungen. Jede eingefügte Instanz hat eigene
Element-, Wrapper- und Ankerkennungen, bleibt aber mit derselben Quelle verbunden.

![Globale Baugruppen als ziehbare Kacheln im Gruppen-Tab](portal-13-globale-gruppen.png)

Eine globale Gruppe bearbeiten und erneut normal speichern: Das aktualisiert
die vorhandene gemeinsame Gruppe, statt eine weitere anzulegen. Bereits
geöffnete Layouts übernehmen den gemeinsamen Stand beim Neuladen. Die eigene
Rasterposition der jeweiligen Instanz bleibt erhalten.

Unter **Theme-Einstellungen → Verschiedenes → Globale Gruppen** öffnet sich
das vorhandene Verwaltungsfenster. Neben **Globalen Regionen** und **Lightboxes**
enthält es einen eigenen Bereich **Globale Gruppen**. Auch der bisherige
Zugang über **Globale Regionen** zeigt alle drei Bereiche. Die Gesamtübersicht
behält ihre drei Spalten. Nur das separate Fenster zum Benennen und Speichern
einer Gruppe ist schmal und an seinen Inhalt angepasst. Die drei Zugänge in
der Seitenleiste stehen mit einheitlichen Breiten, Höhen und Abständen untereinander.

![Einheitlich ausgerichtete Zugänge unter Verschiedenes](portal-17-globale-schaltflaechen.png)

- Mit dem Stift eine Gruppe umbenennen; **Enter** oder Verlassen des Felds
  bestätigt, **Esc** bricht ab. Die gemeinsame Kennung und alle Verknüpfungen bleiben erhalten.
- Mit dem Papierkorb eine Quelle nach Bestätigung aus der Bibliothek entfernen.
  Bereits eingefügte Gruppen bleiben als lokale, unabhängige Kopien erhalten.
  Auch das spätere Speichern eines älteren Layouts legt die Quelle nicht erneut an.
- Änderungen an gespeicherten Bibliothekseinträgen gelten unmittelbar. Noch
  nicht gespeicherte neue Gruppen werden beim nächsten normalen Speichern angelegt.

![Gemeinsame Verwaltung für globale Regionen, Lightboxes und globale Gruppen](portal-14-gruppenverwaltung.png)

Auch **Gruppe duplizieren** erhält bei einer globalen Ausgangsgruppe die
Verknüpfung. Soll eine Kopie unabhängig werden, im Gruppenmenü
**Verknüpfung lösen** wählen und normal speichern. Die anderen Instanzen bleiben
global verbunden. Der Globus-Tooltip zeigt **„Global verknüpft mit …“** mit dem
Namen der gemeinsamen Vorlage und weist auf die Wirkung für alle verknüpften
Kopien hin. Bei lokalen Gruppen steht dort ausdrücklich **„Nicht verknüpft“**.
Ein Klick auf den Globus benennt eine verknüpfte Vorlage um oder speichert eine
lokale Gruppe als neue globale Vorlage.

![Kompaktes Namensfenster mit bündigem Eingabefeld und Speichern-Button](portal-16-gruppenname.png)

Die **durchtrennte Kette** löst nur die globale Verknüpfung;
**Gruppierung aufheben** zerlegt dagegen die Gruppe in ihre Elemente.

![Gruppenaktionen mit Quellnamen im Globus-Tooltip und eigener durchtrennter Kette zum Entkoppeln](portal-15-gruppenaktionen.png)
Ein CSS-Preset allein ist weiterhin keine gespeicherte
Baugruppe; die Gruppenbibliothek speichert die tatsächliche Kombination.

Eine eigene Variante in den Pool aufnehmen: **Verknüpfung lösen**, die lokale
Gruppe anpassen und anschließend erneut **Als globale Gruppe speichern …**
wählen. Mit einem neuen Namen entsteht eine neue globale Vorlage mit eigener
Kennung. Die ursprüngliche Vorlage und ihre bisherigen Instanzen bleiben
unverändert.

Pro Speichervorgang nur eine Instanz derselben globalen Gruppe bearbeiten.
Wurden mehrere Kopien unterschiedlich verändert, meldet der Editor den Konflikt,
statt stillschweigend eine davon zu überschreiben. Die Ladeanzeige schließt sich
bei einem Speicherfehler wieder, damit der Editor bedienbar bleibt. Technische
Vorschaucaches und eine nicht aktivierte Padding-Sperre zählen nicht als
inhaltliche Änderungen.

## 6. Echte Community-Inhalte gestalten

Unter **Plugins** stehen die nativen Community- und Veranstaltungselemente zur
Verfügung. Sie benutzen wie andere Upfront-Elemente das Positionsraster und
ihre jeweiligen Darstellungs-Presets.

- Die Aktivitätswall zeigt echte Beiträge statt erfundener Beispielkarten.
- Gruppen und Mitglieder stammen aus der Testwebsite.
- Die Anzahl lässt sich in den Elementeinstellungen ändern; die Darstellung
  reagiert bereits vor dem Speichern.
- Die Mitgliederliste verwendet im Portal das helle Preset und fünf Einträge
  pro Seite. Die Aktivitätswall lädt zunächst fünf Beiträge.
- Veranstaltungen verwenden das Preset **Portal Termine**. Gibt es keine
  passenden Veranstaltungen, bleibt die echte Leermeldung sichtbar.

Die Community-Vorschau sieht wie die Website aus, bleibt beim Gestalten aber
inaktiv: Formulare, Beitrittsaktionen und Profilverweise sollen im Builder keine
echten Community-Aktionen auslösen. Die fertige Website bleibt interaktiv.

### Zwei Aktionen mit je einem Icon

Die erste gemischte Gruppe enthält Text, ein Bild, zwei Icons und zwei Buttons.
Die Icons stehen zwischen Bild und Aktionsspalte. **Community entdecken** führt
zur Aktivitätswall, **Menschen finden** zur Mitgliederliste. Der andere
Einführungsblock führt mit **Gruppen entdecken** zur Gruppenübersicht.
Die folgende frühere Aufnahme zeigt sechs Elemente und zwei manuell auf
114 Pixel angeglichene Icon-Button-Zeilen. Den späteren automatischen
Kantenabgleich mit jeweils 95 Pixel hohen Zeilen zeigt Abschnitt 4.

![Gemischte Gruppe mit zwei Icon-Button-Aktionen im Builder](portal-07-zwei-aktionen.png)

## 7. Nachladende Inhalte und Höhen

Die Höhe wurde mit echten nachladenden Aktivitätsbildern geprüft. Beim Wechsel
auf zehn Beiträge wuchs das Element schrittweise von 4510 auf 7747 Pixel. Der
Abstand zur nachfolgenden Reihe blieb dabei immer null: keine Überlappung.

Nach **Abbrechen** kehrte die Einstellung auf die gespeicherten fünf Beiträge
zurück. Auch die Höhe schrumpfte wieder auf 3478 Pixel, ohne Restlücke am Ende
der Region. Für die vollständige Prüfung wurden die Bilder durch normales
Scrollen sichtbar gemacht; weiter unten liegende Lazy-Load-Bilder laden nicht
allein durch Warten.

Diese Messung bestätigt den untersuchten Inhalt und Ablauf, nicht pauschal jede
beliebige Plugin-Kombination oder echte Gruppenverschachtelung.

### Gemischte Raster-Spielwiese

Eine native Kopie der zweiten Gruppe wurde mit acht Elementtypen geprüft:
Text, Bild, Buttons, Icons, Akkordeon, Tabs, Community-Gruppen und Veranstaltungen.
Links stehen die Aktionen und das Akkordeon auf 16 Spalten, rechts Bild, Tabs
und echte Community-Gruppen auf acht Spalten. Die Veranstaltungsliste erhält
darunter eine volle 24-Spalten-Zeile.

Das Akkordeon wurde mit der Maus aus der automatisch gebildeten Rasterfläche
heraus- und wieder unter die Aktionsspalten gezogen. Die drei benachbarten
Button-Icon-Paare wurden dabei auf 90, 95 und 95 Pixel angeglichen. Die
Rasterfläche selbst fügt keinen zusätzlichen Gruppenhintergrund hinzu.

Beim Website-Abgleich wurde ein Exportfehler verschachtelter Rastergruppen
gefunden und in Upfront sowie im Builder korrigiert. Der automatische
Rekonstruktionstest prüft drei Ebenen, Reihenfolge, Wrapper und responsive
Breiten. Der erneute native Export und dessen Website-Abnahme stehen noch aus:
Während der parallelen Bearbeitung bleibt der offene Einstellungs- und
CSS-Entwurf unangetastet. Diese Prüfung ist deshalb noch keine allgemeine
Freigabe sämtlicher Elementkombinationen.

## 8. Login gestalten

Unter **Darstellung** zuerst den gewünschten Formularbereich wählen:
Formular-Wrapper, Feldbeschriftungen, Eingabefelder, Schaltfläche,
Passwort-Hinweis, Anmelde-Auslöser oder Abmelde-Link. Die Seitenleiste zeigt
nur die dazugehörigen Optionen. Bei **Schaltfläche** gehören Hintergrund,
Typografie, Rahmen und Rundungen zusammen; der Wrapper-Hintergrund erscheint
dort nicht mehr zusätzlich.

![Login-Seitenleiste mit ausschließlich den Optionen der Schaltfläche](portal-11-login-stile.png)

**Static**, **Hover** und **Focus** gestalten den Normalzustand, die
Mausberührung und den Tastaturfokus. Die Beschriftungs-Fokusregeln reagieren
auch auf das zugehörige Eingabefeld. Beschriftungen bleiben direkt im Layout
bearbeitbar, einschließlich Anführungszeichen.

Die Grundgestaltung erhält klarere Abstände, gerundete Felder, eine höhere
Anmeldeschaltfläche und einen sichtbaren Tastaturfokus. Bestehende Preset-Daten
werden nicht überschrieben; ausdrücklich gesetzte Farben, Rahmen und Rundungen
behalten Vorrang. Die Grundabstände werden auch bei bestehenden Formularen
aktualisiert. Eine Änderung eines gemeinsam verwendeten Presets wirkt wie
gewohnt auf alle damit verbundenen Login-Elemente.

Im CSS-Editor beginnen die Elementselektoren direkt ohne zusätzliche
Überschrift. Tooltips und das Einfügen der Selektoren bleiben erhalten.

Die korrigierte Bereichsauswahl wurde in der echten Seitenleiste bestätigt.
Automatisierte Tests prüfen alle sieben Bereiche, erzeugte Schriftregeln,
die Grundgestaltung beider Schaltflächenvarianten und bearbeitbare
Beschriftungen. Neu geladene Grund- und Fokusstyles benötigen ein Neuladen
des Editors; ein offener CSS-Entwurf wird dafür nicht verworfen.

## 9. Seitenleiste: Vorschlag, nicht umgesetzt

Für schmale Arbeitsfenster bietet sich eine bewusst bediente Seitenleiste an:
per Klick öffnen und schließen, beim Bearbeiten geöffnet bleiben und optional
auf großen Bildschirmen anheften. Eingeklappt könnte eine Symbolleiste bleiben.
Auf kleinen Bildschirmen wäre sie eine absichtlich geöffnete Überlagerung.

Das native Raster sollte dabei nicht heimlich verkleinert oder skaliert werden.
Dieser größere Umbau gehört nicht zu den hier umgesetzten Änderungen.

## 10. Speichern und Prüfstand

Mit **Theme speichern** den Entwurf über den Builder sichern. Vor weiteren
Aktionen warten, bis der jeweilige Lade- beziehungsweise Exportvorgang
abgeschlossen ist.

Die bestätigten Framework-Änderungen sind unter **1.4.2** in den Änderungslisten
dokumentiert; die Theme-Versionsnummer wurde nicht angehoben.

Geprüft wurden:

- Umschalt-Auswahl, Abwählen, Regionswechsel und Schutz aktiver Textbearbeitung;
- gesperrtes Gruppieren bei einer Auswahllücke;
- Gruppieren einer gemischten Auswahl per Enter;
- ursprüngliche Modulreihenfolge und Berechnung des letzten Drop-Ziels;
- Duplizieren mit unabhängigen Kennungen und erhaltenen Preset-Zuordnungen;
- sichtbares Duplizieren einer Vier-Elemente-Gruppe ohne gemeinsame Element-IDs;
- sichtbares Duplizieren einer globalen Gruppe mit gleicher Breite von 540 Pixeln,
  anschließend Entkoppeln mit sofort aktualisiertem Tooltip;
- Ändern einer globalen Testgruppe, normales Speichern und Neuladen: beide
  verknüpften Instanzen zeigten den geänderten Text bei unveränderten Kennungen;
- Umbenennen einer Bibliotheksquelle mit erhaltener Kennung und Entfernen mit
  erhaltenen lokalen Kopien; die temporären Prüfgruppen wurden danach entfernt;
- sichtbares Einrasten mit übereinstimmender 12-Spalten-Vorschau und Ablage;
- sichtbares Einfügen neuer Buttons und Icons direkt in die bestehende Gruppe;
- Gruppenzugehörigkeit im echten Layoutmodell statt nur optischer Nähe;
- echte Community-Vorschau mit Anzahl- und Presetänderungen;
- Höhenwachstum und Rückkehr zur vorherigen Höhe nach nachgeladenen Bildern;
- JavaScript-Regressionstests, Syntaxprüfung und Neubau der Editor-Styles.

![Gespeicherter Portal-Einstieg auf der Website](portal-08-website.png)

### Noch offene Bildabweichung

Beim abschließenden Website-Abgleich wurde ein veralteter Bildzuschnitt
sichtbar: Der Builder zeigt das Foto mit etwa 149 × 250 Pixeln, die Website
dasselbe exportierte Bild dagegen mit etwa 149 × 58 Pixeln. Die Modulhöhe und
die beiden Icon-Button-Zeilen bleiben erhalten, aber der sichtbare Bildausschnitt
ist noch nicht identisch. Eine vollständige WYSIWYG-Abnahme steht deshalb aus.

Der nächste Prüfschritt ist, den Ausschnitt im nativen Bildeditor zu übernehmen
und den anschließenden Export erneut zu vergleichen. Während der parallelen
Bearbeitung durch den Betreiber wurde nicht weiter in das Layout eingegriffen.
Auch zusätzliche Testelemente in den gruppierten Blöcken wurden nicht entfernt.

Die Website-Aufnahme zeigt die angemeldete Testumgebung einschließlich ihrer
vorhandenen Debug- und Chatleisten. Diese gehören nicht zum gestalteten
Portal-Layout und wurden für den Screenshot nicht versteckt.

Eine Bibliothek benannter kompletter Baugruppen, der vorgeschlagene
Seitenleistenumbau und echte Gruppen-in-Gruppen bleiben gesonderte Erweiterungen.
Die Screenshots dokumentieren den geprüften Portal-Entwurf; eine gestalterische
Abnahme durch den Betreiber ersetzen sie nicht.
